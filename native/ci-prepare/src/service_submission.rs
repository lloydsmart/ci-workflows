//! Local observations of one fixed request to establish ci-recover.
//! No response authorises submission, resubmission or workload creation.
//! The earlier basis is fixed for the original request. Later evidence
//! can never upgrade it.
//! Supply every observation in order, including late contradictions.
//! Preserve the original evidence and recording failures separately.
//! This in-memory summary cannot detect omissions or replacement records.
//! No report restores progress, proves recovery or wider non-creation,
//! or releases capacity.

#[derive(Clone, Copy, Debug)]
enum RequestBasis {
    MissingPriorEvidence,
    DependsOnThisService,
    // Earlier fixed authority, prior protection reference, expiry and
    // protected manager association supplied for this request.
    BoundRequest,
}

#[derive(Debug)]
enum Observation {
    // Positive evidence that this local send was prevented before hand-off.
    WithheldHere,
    // The send path was entered. Actual submission may still be unknown.
    SendEntered,
    Interrupted,
    // Both replies refer to the original request and its manager.
    JobAccepted,
    RequestRejected,
    InvalidReply,
}

#[must_use]
#[derive(Debug, PartialEq, Eq)]
enum Response {
    RefuseRequest,
    ReportLocalPrevention,
    ReportJobAcceptance,
    // A rejection cannot rule out partial effects.
    StopOnRejection,
    StopUncertain,
}

mod record {
    use self::Prefix::*;
    use super::{Observation, RequestBasis, Response};

    // Only Empty and Pending can still acquire a reportable outcome.
    // Every extension of a completed or broken prefix is uncertain.
    enum Prefix {
        Empty,
        Pending,
        Prevented,
        Accepted,
        Rejected,
        Broken,
    }

    #[must_use]
    pub(super) struct Record {
        basis: RequestBasis,
        prefix: Prefix,
    }

    impl Record {
        pub(super) fn new(basis: RequestBasis) -> Self {
            Self {
                basis,
                prefix: Empty,
            }
        }

        pub(super) fn observe(&mut self, observation: &Observation) {
            use super::Observation::*;

            self.prefix = match (&self.prefix, observation) {
                (Empty, WithheldHere) => Prevented,
                (Empty, SendEntered) => Pending,
                (Pending, JobAccepted) => Accepted,
                (Pending, RequestRejected) => Rejected,
                _ => Broken,
            };
        }

        pub(super) fn mark_continuity_lost(&mut self) {
            self.prefix = Broken;
        }

        // Exhaustion of separate evidence recording must be reported
        // even if the last observation supported a favourable report.
        pub(super) fn mark_recording_exhausted(&mut self) {
            self.prefix = Broken;
        }

        pub(super) fn response(&self) -> Response {
            use super::RequestBasis::*;

            match (self.basis, &self.prefix) {
                (MissingPriorEvidence | DependsOnThisService, Empty) => Response::RefuseRequest,
                (_, Prevented) => Response::ReportLocalPrevention,
                (BoundRequest, Accepted) => Response::ReportJobAcceptance,
                (BoundRequest, Rejected) => Response::StopOnRejection,
                _ => Response::StopUncertain,
            }
        }
    }
}

// Independent G3 reference for complete ordinary histories.
#[cfg(test)]
fn g3(basis: RequestBasis, history: &[Observation]) -> Response {
    use Observation::*;
    use RequestBasis::*;

    match (basis, history) {
        (MissingPriorEvidence | DependsOnThisService, []) => Response::RefuseRequest,
        (_, [WithheldHere]) => Response::ReportLocalPrevention,
        (BoundRequest, [SendEntered, JobAccepted]) => Response::ReportJobAcceptance,
        (BoundRequest, [SendEntered, RequestRejected]) => Response::StopOnRejection,
        _ => Response::StopUncertain,
    }
}

#[cfg(test)]
mod tests {
    use super::record::Record;
    use super::{Observation, RequestBasis, Response, g3};
    use super::{Observation::*, RequestBasis::*, Response::*};

    fn replay(basis: RequestBasis, history: &[Observation]) -> Record {
        let mut record = Record::new(basis);
        for observation in history {
            record.observe(observation);
        }
        record
    }

    fn respond(basis: RequestBasis, history: &[Observation]) -> Response {
        replay(basis, history).response()
    }

    #[test]
    fn the_new_service_cannot_supply_earlier_protection() {
        for basis in [MissingPriorEvidence, DependsOnThisService] {
            assert_eq!(respond(basis, &[]), RefuseRequest);
            assert_eq!(respond(basis, &[WithheldHere]), ReportLocalPrevention);
            assert_eq!(
                respond(basis, &[SendEntered, JobAccepted]),
                StopUncertain
            );
        }
    }

    #[test]
    fn prevention_requires_a_positive_local_observation() {
        assert_eq!(respond(BoundRequest, &[WithheldHere]), ReportLocalPrevention);
        assert_eq!(respond(BoundRequest, &[]), StopUncertain);
        assert_eq!(respond(BoundRequest, &[Interrupted]), StopUncertain);
    }

    #[test]
    fn silence_cannot_distinguish_the_two_manager_histories() {
        // The same prefix covers an absent job and an actionable queued
        // job, including one that becomes active after a manager restart.
        assert_eq!(respond(BoundRequest, &[SendEntered]), StopUncertain);
        assert_eq!(
            respond(BoundRequest, &[SendEntered, Interrupted]),
            StopUncertain
        );
    }

    #[test]
    fn a_matching_reply_reports_only_its_own_outcome() {
        assert_eq!(
            respond(BoundRequest, &[SendEntered, JobAccepted]),
            ReportJobAcceptance
        );
        assert_eq!(
            respond(BoundRequest, &[SendEntered, RequestRejected]),
            StopOnRejection
        );
    }

    #[test]
    fn contradictory_replies_preserve_uncertainty_in_either_order() {
        let acceptance_first = [SendEntered, JobAccepted, RequestRejected];
        assert_eq!(
            respond(BoundRequest, &acceptance_first[..2]),
            ReportJobAcceptance
        );
        assert_eq!(respond(BoundRequest, &acceptance_first), StopUncertain);

        let rejection_first = [SendEntered, RequestRejected, JobAccepted];
        assert_eq!(
            respond(BoundRequest, &rejection_first[..2]),
            StopOnRejection
        );
        assert_eq!(respond(BoundRequest, &rejection_first), StopUncertain);
    }

    #[test]
    fn a_duplicate_send_cannot_obtain_another_favourable_response() {
        let history = [SendEntered, JobAccepted, SendEntered, JobAccepted];
        assert_eq!(respond(BoundRequest, &history[..2]), ReportJobAcceptance);
        assert_eq!(respond(BoundRequest, &history[..3]), StopUncertain);
        assert_eq!(respond(BoundRequest, &history), StopUncertain);
    }

    #[test]
    fn incomplete_or_contradictory_histories_preserve_uncertainty() {
        let histories: &[&[super::Observation]] = &[
            &[RequestRejected],
            &[JobAccepted],
            &[WithheldHere, SendEntered],
            &[WithheldHere, JobAccepted],
            &[SendEntered, InvalidReply],
            &[SendEntered, SendEntered, JobAccepted],
            &[SendEntered, Interrupted, JobAccepted],
            &[SendEntered, JobAccepted, JobAccepted],
        ];

        for history in histories {
            assert_eq!(respond(BoundRequest, history), StopUncertain, "{history:?}");
        }
    }

    #[test]
    fn incremental_responses_match_g3_through_four_observations() {
        fn check(basis: RequestBasis, history: &mut [Observation], len: usize) -> usize {
            let prefix = &history[..len];
            assert_eq!(
                respond(basis, prefix),
                g3(basis, prefix),
                "{basis:?} {prefix:?}"
            );

            let mut cases = 1;
            if len < history.len() {
                for next in [
                    WithheldHere,
                    SendEntered,
                    Interrupted,
                    JobAccepted,
                    RequestRejected,
                    InvalidReply,
                ] {
                    history[len] = next;
                    cases += check(basis, history, len + 1);
                }
            }
            cases
        }

        // The enumeration depth applies only to this test.
        let mut history = [Interrupted, Interrupted, Interrupted, Interrupted];
        let mut cases = 0;
        for basis in [MissingPriorEvidence, DependsOnThisService, BoundRequest] {
            cases += check(basis, &mut history, 0);
        }
        assert_eq!(cases, 4_665);
    }

    #[test]
    fn a_pending_reply_cannot_upgrade_the_original_basis() {
        for (basis, expected) in [
            (MissingPriorEvidence, StopUncertain),
            (DependsOnThisService, StopUncertain),
            (BoundRequest, ReportJobAcceptance),
        ] {
            let mut record = Record::new(basis);
            record.observe(&SendEntered);
            assert_eq!(record.response(), StopUncertain);
            // Only construction accepts a basis.
            record.observe(&JobAccepted);
            assert_eq!(record.response(), expected);
        }
    }

    fn assert_stays_uncertain(mut record: Record, suffix: &[Observation]) {
        assert_eq!(record.response(), StopUncertain);
        for observation in suffix {
            record.observe(observation);
            assert_eq!(record.response(), StopUncertain);
        }
    }

    #[test]
    fn a_successful_looking_suffix_cannot_repair_interruption() {
        let record = replay(BoundRequest, &[SendEntered, Interrupted]);
        assert_stays_uncertain(
            record,
            &[JobAccepted, SendEntered, JobAccepted, WithheldHere],
        );
    }

    #[test]
    fn continuity_loss_and_recording_exhaustion_prevent_later_reports() {
        let prefixes: &[(RequestBasis, &[Observation])] = &[
            (MissingPriorEvidence, &[]),
            (DependsOnThisService, &[]),
            (BoundRequest, &[]),
            (BoundRequest, &[SendEntered]),
            (BoundRequest, &[WithheldHere]),
            (BoundRequest, &[SendEntered, JobAccepted]),
            (BoundRequest, &[SendEntered, RequestRejected]),
        ];
        let suffixes: &[&[Observation]] = &[
            &[WithheldHere],
            &[JobAccepted],
            &[RequestRejected],
            &[SendEntered, JobAccepted],
            &[SendEntered, RequestRejected],
        ];

        for fail in [
            Record::mark_continuity_lost,
            Record::mark_recording_exhausted,
        ] {
            for &(basis, prefix) in prefixes {
                for &suffix in suffixes {
                    let mut record = replay(basis, prefix);
                    assert_eq!(record.response(), g3(basis, prefix));
                    fail(&mut record);
                    assert_stays_uncertain(record, suffix);
                }
            }
        }
    }
}
