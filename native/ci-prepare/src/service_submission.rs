//! Local observations of one fixed request to establish ci-recover.
//! No response authorises submission, resubmission or workload creation.
//! The earlier basis is fixed for the original request. Later evidence
//! can never upgrade it.
//! The caller retains and supplies the complete ordered history, never a suffix.
//! No report restores progress, proves wider non-creation or releases capacity.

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

// Classify the observed history at this point. Preserve the originals
// separately, including any later contradictory observations.
fn respond(basis: RequestBasis, history: &[Observation]) -> Response {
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
    use super::{Observation::*, RequestBasis::*, Response::*, respond};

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
}
