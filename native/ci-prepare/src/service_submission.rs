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

// Opaque synthetic references only. No native encoding or authentication.
type Id = core::num::NonZeroU64;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Request {
    original: Id,
    correlation: Id,
    manager: Id,
    boot: Id,
    association: Id,
    // Changes on loss and re-establishment of association continuity.
    generation: Id,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Outcome {
    Acceptance,
    Rejection,
    Unknown,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Job {
    // Original job identity in this request and manager scope.
    Identified(Id),
    // Describes the reply only. Partial effects can still survive.
    NoneReported,
    Unknown,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Reply {
    request: Request,
    response: Id,
    outcome: Outcome,
    job: Job,
    // Separate reference to the account of surviving obligations.
    obligations: Option<Id>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Evidence {
    original: Option<Reply>,
    // Independently supplied protected observation at receipt, including
    // the actual manager association. Agreement cannot prove its origin.
    observed: Option<Reply>,
}

enum Event {
    // Positive evidence that this local send was prevented before hand-off.
    WithheldHere,
    // The send path was entered. Actual submission may still be unknown.
    SendEntered,
    Interrupted,
    Reply(Evidence),
}

#[cfg(test)]
#[derive(Debug)]
enum Observation {
    WithheldHere,
    SendEntered,
    Interrupted,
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
    use super::{Event, Evidence, Job, Outcome, Request, RequestBasis, Response};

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
        request: Option<Request>,
        first_reply: Option<Evidence>,
        prefix: Prefix,
    }

    impl Record {
        pub(super) fn bind(basis: RequestBasis, request: Option<Request>) -> Self {
            Self {
                basis,
                request,
                first_reply: None,
                prefix: Empty,
            }
        }

        fn attribute(&self, evidence: &Evidence) -> Prefix {
            let (RequestBasis::BoundRequest, Some(request), Some(reply)) =
                (self.basis, self.request, evidence.original)
            else {
                return Broken;
            };
            if reply.request != request
                || evidence.observed != Some(reply)
                || reply.obligations.is_none()
            {
                return Broken;
            }
            match (reply.outcome, reply.job) {
                (Outcome::Acceptance, Job::Identified(_)) => Accepted,
                (Outcome::Rejection, Job::NoneReported) => Rejected,
                _ => Broken,
            }
        }

        pub(super) fn ingest(&mut self, event: &Event) {
            use super::Event::*;

            // Retain the first offer, even if invalid. The caller must
            // preserve all originals, including subsequent contradictions.
            if let Reply(evidence) = event {
                self.first_reply.get_or_insert(*evidence);
            }
            self.prefix = match (&self.prefix, event) {
                (Empty, WithheldHere) => Prevented,
                (Empty, SendEntered) => Pending,
                (Pending, Reply(evidence)) => self.attribute(evidence),
                _ => Broken,
            };
        }

        #[cfg(test)]
        pub(super) fn first_reply(&self) -> Option<Evidence> {
            self.first_reply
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
    use super::{Event, Evidence, Id, Job, Outcome, Reply, Request};
    use super::{Observation, RequestBasis, Response, g3};
    use super::{Observation::*, RequestBasis::*, Response::*};

    fn id(value: u64) -> Id {
        Id::new(value).unwrap()
    }

    fn request() -> Request {
        Request {
            original: id(1),
            correlation: id(2),
            manager: id(3),
            boot: id(4),
            association: id(5),
            generation: id(6),
        }
    }

    fn accepted() -> Reply {
        Reply {
            request: request(),
            response: id(7),
            outcome: Outcome::Acceptance,
            job: Job::Identified(id(8)),
            obligations: Some(id(9)),
        }
    }

    fn rejected() -> Reply {
        Reply {
            request: request(),
            response: id(10),
            outcome: Outcome::Rejection,
            job: Job::NoneReported,
            obligations: Some(id(11)),
        }
    }

    fn agreeing(reply: Reply) -> Evidence {
        Evidence {
            original: Some(reply),
            observed: Some(reply),
        }
    }

    // Expand the six G3 symbols into fixtures for the real input path.
    impl Record {
        fn new(basis: RequestBasis) -> Self {
            Self::bind(basis, Some(request()))
        }

        fn observe(&mut self, observation: &Observation) {
            self.ingest(&match observation {
                WithheldHere => Event::WithheldHere,
                SendEntered => Event::SendEntered,
                Interrupted => Event::Interrupted,
                JobAccepted => Event::Reply(agreeing(accepted())),
                RequestRejected => Event::Reply(agreeing(rejected())),
                InvalidReply => Event::Reply(Evidence {
                    original: None,
                    observed: None,
                }),
            });
        }
    }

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

    fn invalid(evidence: Evidence) {
        let mut record = replay(BoundRequest, &[SendEntered]);
        record.ingest(&Event::Reply(evidence));
        assert_eq!(record.first_reply(), Some(evidence));
        assert_stays_uncertain(record, &[JobAccepted, SendEntered, RequestRejected]);
    }

    #[test]
    fn each_binding_must_survive_even_when_identifiers_are_recycled() {
        let r = request();
        let other = id(20);
        for reply in [accepted(), rejected()] {
            for changed in [
                Request { original: other, ..r },
                Request { correlation: other, ..r },
                Request { manager: other, ..r },
                Request { boot: other, ..r },
                Request { association: other, ..r },
                Request { generation: other, ..r },
            ] {
                let stale = Reply { request: changed, ..reply };
                invalid(agreeing(stale));
                invalid(Evidence {
                    observed: Some(stale),
                    ..agreeing(reply)
                });
            }
            let mut unbound = Record::bind(BoundRequest, None);
            unbound.ingest(&Event::SendEntered);
            unbound.ingest(&Event::Reply(agreeing(reply)));
            assert_stays_uncertain(unbound, &[JobAccepted, SendEntered, JobAccepted]);
        }
    }

    #[test]
    fn missing_or_conflicting_reply_evidence_cannot_be_repaired() {
        invalid(agreeing(Reply { job: Job::NoneReported, ..accepted() }));
        invalid(agreeing(Reply { job: accepted().job, ..rejected() }));
        for reply in [accepted(), rejected()] {
            let e = agreeing(reply);
            invalid(Evidence { original: None, ..e });
            invalid(Evidence { observed: None, ..e });
            invalid(agreeing(Reply { outcome: Outcome::Unknown, ..reply }));
            invalid(agreeing(Reply { job: Job::Unknown, ..reply }));
            invalid(agreeing(Reply { obligations: None, ..reply }));
            for changed in [
                Reply { response: id(21), ..reply },
                Reply { job: Job::Identified(id(22)), ..reply },
                Reply { obligations: Some(id(23)), ..reply },
            ] {
                invalid(Evidence { original: Some(changed), ..e });
                invalid(Evidence { observed: Some(changed), ..e });
            }
        }
        invalid(Evidence {
            original: Some(rejected()),
            observed: Some(accepted()),
        });
    }

    #[test]
    fn learn_the_job_once_and_preserve_the_first_reply_after_contradiction() {
        let another = Reply { job: Job::Identified(id(24)), ..accepted() };
        for (reply, expected) in [
            (accepted(), ReportJobAcceptance),
            (another, ReportJobAcceptance),
            (rejected(), StopOnRejection),
        ] {
            let first = agreeing(reply);
            let mut early = Record::new(BoundRequest);
            early.ingest(&Event::Reply(first));
            assert_stays_uncertain(early, &[SendEntered, JobAccepted]);

            for later in [first, agreeing(accepted()), agreeing(rejected())] {
                let mut record = replay(BoundRequest, &[SendEntered]);
                record.ingest(&Event::Reply(first));
                assert_eq!(record.response(), expected);
                record.ingest(&Event::Reply(later));
                assert_eq!(record.first_reply(), Some(first));
                assert_stays_uncertain(record, &[SendEntered, JobAccepted]);
            }
        }
    }
}
