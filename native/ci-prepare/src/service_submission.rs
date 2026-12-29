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
    // Synthetic claim of earlier fixed authority, protection, expiry and
    // protected manager association. The proposal still needs checking.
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

// Synthetic distinctions only. Other denotes a mismatch and carries
// no operation or service instructions.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Operation {
    EstablishRecovery,
    Other,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Template {
    // Exact fixed template, failing on conflict, without auxiliary units.
    CiRecover(Id),
    Other,
}

// Local ci-prepare offer and context. No wire layout is implied.
// Request.original stands for the original form. The manager and its
// association are part of Request. No later job or effect belongs here.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Offer {
    request: Request,
    operation: Operation,
    template: Template,
    activation_constraint: Id,
    deadline: u64,
}

// Dependence on this send, service or reply must be supplied explicitly.
// Numeric equality across roles says nothing about independence.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Prior {
    Missing,
    Circular(Id),
    Earlier(Id),
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Proposal {
    offer: Offer,
    authority: Prior,
    protection: Prior,
    custody: Prior,
    // Earliest expiry under earlier and enclosing limits.
    expiry: u64,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct SendEvidence {
    offered: Option<Offer>,
    // Separately supplied local observation, including the actual endpoint.
    observed: Option<Offer>,
    // Latest possible entry on the same synthetic scale as both limits.
    // Supply None for missing or incomparable timing.
    latest: Option<u64>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Sends {
    Zero,
    One(SendEvidence),
    Repeated(SendEvidence),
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
    SendEntered(SendEvidence),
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
    use super::{Event, Evidence, Job, Operation, Outcome, Prior, Proposal, RequestBasis};
    use super::{Response, SendEvidence, Sends, Template};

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
        // Independent earlier binding and original proposal. Neither
        // can be learnt from entry into the send path or from a reply.
        expected: Option<Proposal>,
        proposal: Option<Proposal>,
        sends: Sends,
        first_reply: Option<Evidence>,
        prefix: Prefix,
    }

    impl Record {
        pub(super) fn bind(
            basis: RequestBasis,
            expected: Option<Proposal>,
            proposal: Option<Proposal>,
        ) -> Self {
            Self {
                basis,
                expected,
                proposal,
                sends: Sends::Zero,
                first_reply: None,
                prefix: Empty,
            }
        }

        fn matches_send(&self, send: &SendEvidence) -> bool {
            let (RequestBasis::BoundRequest, Some(p), Some(latest)) =
                (self.basis, self.proposal, send.latest)
            else {
                return false;
            };
            self.expected == Some(p)
                && matches!(p.authority, Prior::Earlier(_))
                && matches!(p.protection, Prior::Earlier(_))
                && matches!(p.custody, Prior::Earlier(_))
                && p.offer.operation == Operation::EstablishRecovery
                && matches!(p.offer.template, Template::CiRecover(_))
                && send.offered == Some(p.offer)
                && send.observed == Some(p.offer)
                && latest < p.offer.deadline.min(p.expiry)
        }

        fn attribute(&self, evidence: &Evidence) -> Prefix {
            let (RequestBasis::BoundRequest, Some(expected), Some(reply)) =
                (self.basis, self.expected, evidence.original)
            else {
                return Broken;
            };
            if reply.request != expected.offer.request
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

            // Count observed entries even after failure. An all-missing
            // first account still occupies the first position.
            if let SendEntered(send) = event {
                self.sends = match self.sends {
                    Sends::Zero => Sends::One(*send),
                    Sends::One(first) | Sends::Repeated(first) => Sends::Repeated(first),
                };
            }
            // Preserve both first accounts. The caller must retain all
            // originals, including subsequent contradictions.
            if let Reply(evidence) = event {
                self.first_reply.get_or_insert(*evidence);
            }
            self.prefix = match (&self.prefix, event) {
                (Empty, WithheldHere) => Prevented,
                (Empty, SendEntered(send)) if self.matches_send(send) => Pending,
                (Pending, Reply(evidence)) => self.attribute(evidence),
                _ => Broken,
            };
        }

        #[cfg(test)]
        pub(super) fn sends(&self) -> Sends {
            self.sends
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
    use super::{Offer, Operation, Prior, Proposal, SendEvidence, Sends, Template};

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

    fn offer() -> Offer {
        Offer {
            request: request(),
            operation: Operation::EstablishRecovery,
            template: Template::CiRecover(id(12)),
            activation_constraint: id(13),
            deadline: 30,
        }
    }

    fn proposal() -> Proposal {
        Proposal {
            offer: offer(),
            authority: Prior::Earlier(id(14)),
            protection: Prior::Earlier(id(15)),
            custody: Prior::Earlier(id(16)),
            expiry: 40,
        }
    }

    fn send_for(offer: Offer) -> SendEvidence {
        SendEvidence {
            offered: Some(offer),
            observed: Some(offer),
            latest: Some(20),
        }
    }

    fn send() -> SendEvidence {
        send_for(offer())
    }

    fn missing() -> SendEvidence {
        SendEvidence {
            offered: None,
            observed: None,
            latest: None,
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
            Self::bind(basis, Some(proposal()), Some(proposal()))
        }

        fn observe(&mut self, observation: &Observation) {
            self.ingest(&match observation {
                WithheldHere => Event::WithheldHere,
                SendEntered => Event::SendEntered(send()),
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
            let mut unbound = Record::bind(BoundRequest, None, Some(proposal()));
            unbound.ingest(&Event::SendEntered(send()));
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

    fn invalid_send(expected: Option<Proposal>, original: Option<Proposal>, first: SendEvidence) {
        let check = |reply: Reply| {
            let mut record = Record::bind(BoundRequest, expected, original);
            record.ingest(&Event::SendEntered(first));
            assert_eq!(record.sends(), Sends::One(first));
            assert_eq!(record.response(), StopUncertain);

            let evidence = agreeing(reply);
            record.ingest(&Event::Reply(evidence));
            assert_eq!(record.response(), StopUncertain, "{expected:?} {original:?} {first:?}");
            record.observe(&SendEntered);
            assert_eq!(record.sends(), Sends::Repeated(first));
            assert_eq!(record.first_reply(), Some(evidence));
            assert_stays_uncertain(record, &[JobAccepted, SendEntered, RequestRejected]);
        };
        let bound = expected.map_or_else(request, |p| p.offer.request);
        let proposed = original.map_or_else(request, |p| p.offer.request);
        for reply in [accepted(), rejected()] {
            check(Reply { request: bound, ..reply });
            if proposed != bound {
                check(Reply { request: proposed, ..reply });
            }
        }
    }

    #[test]
    fn earlier_references_cannot_come_from_the_offer_or_reply() {
        let p = proposal();
        invalid_send(None, Some(p), send());
        invalid_send(Some(p), None, send());
        invalid_send(None, None, send());
        for reference in [Prior::Missing, Prior::Circular(id(17)), Prior::Earlier(id(18))] {
            for changed in [
                Proposal { authority: reference, ..p },
                Proposal { protection: reference, ..p },
                Proposal { custody: reference, ..p },
            ] {
                invalid_send(Some(p), Some(changed), send());
                invalid_send(Some(changed), Some(p), send());
                if !matches!(reference, Prior::Earlier(_)) {
                    invalid_send(Some(changed), Some(changed), send());
                }
            }
        }
        invalid_send(Some(p), Some(Proposal { expiry: 41, ..p }), send());

        for basis in [MissingPriorEvidence, DependsOnThisService] {
            let mut record = Record::bind(basis, None, None);
            assert_eq!(record.response(), RefuseRequest);
            record.observe(&WithheldHere);
            assert_eq!(record.response(), ReportLocalPrevention);
            assert_eq!(record.sends(), Sends::Zero);
        }
    }

    #[test]
    fn even_agreement_cannot_change_the_fixed_recovery_operation_or_template() {
        for changed in [
            Offer { operation: Operation::Other, ..offer() },
            Offer { template: Template::Other, ..offer() },
        ] {
            let p = Some(Proposal { offer: changed, ..proposal() });
            invalid_send(p, p, send_for(changed));
        }
    }

    #[test]
    fn compare_each_local_operand_with_the_earlier_original_and_binding() {
        fn substituted(changed: Offer) {
            let p = Some(proposal());
            let other = Some(Proposal { offer: changed, ..proposal() });
            let offered = SendEvidence { offered: Some(changed), ..send() };
            let observed = SendEvidence { observed: Some(changed), ..send() };
            let both = send_for(changed);
            for evidence in [offered, observed, both] {
                invalid_send(p, p, evidence);
            }
            invalid_send(p, other, both);
            invalid_send(other, p, send());
        }

        let r = request();
        let other = id(25);
        for request in [
            Request { original: other, ..r },
            Request { correlation: other, ..r },
            Request { manager: other, ..r },
            Request { boot: other, ..r },
            Request { association: other, ..r },
            Request { generation: other, ..r },
        ] {
            substituted(Offer { request, ..offer() });
        }
        let o = offer();
        substituted(Offer { operation: Operation::Other, ..o });
        substituted(Offer { template: Template::Other, ..o });
        substituted(Offer { template: Template::CiRecover(other), ..o });
        substituted(Offer { activation_constraint: other, ..o });
        substituted(Offer { deadline: 31, ..o });
    }

    #[test]
    fn a_valid_entry_cannot_be_replayed_in_another_generation() {
        let request = Request { generation: id(26), ..request() };
        let offer = Offer { request, ..offer() };
        let next = Some(Proposal { offer, ..proposal() });
        invalid_send(next, next, send());

        let first = send_for(offer);
        let mut record = Record::bind(BoundRequest, next, next);
        record.ingest(&Event::SendEntered(first));
        let reply = agreeing(Reply { request, ..accepted() });
        record.ingest(&Event::Reply(reply));
        assert_eq!(record.response(), ReportJobAcceptance);
        record.ingest(&Event::SendEntered(first));
        assert_eq!(record.sends(), Sends::Repeated(first));
        assert_eq!(record.first_reply(), Some(reply));
        record.ingest(&Event::Reply(reply));
        assert_eq!(record.response(), StopUncertain);
    }

    #[test]
    fn missing_or_expired_entry_cannot_support_either_outcome() {
        let p = Some(proposal());
        for first in [
            missing(),
            SendEvidence { offered: None, ..send() },
            SendEvidence { observed: None, ..send() },
            SendEvidence { latest: None, ..send() },
        ] {
            invalid_send(p, p, first);
        }

        // Vary which bound expires first.
        for (expiry, limit) in [(10, 10), (40, 30)] {
            let earlier = Some(Proposal { expiry, ..proposal() });
            for latest in [limit, limit + 1, u64::MAX] {
                invalid_send(earlier, earlier, SendEvidence { latest: Some(latest), ..send() });
            }
            let mut record = Record::bind(BoundRequest, earlier, earlier);
            record.ingest(&Event::SendEntered(SendEvidence {
                latest: Some(limit - 1),
                ..send()
            }));
            record.observe(&JobAccepted);
            assert_eq!(record.response(), ReportJobAcceptance);
        }
    }

    #[test]
    fn entry_count_and_first_evidence_survive_failure_in_either_order() {
        let failures: [fn(&mut Record); 5] = [
            Record::mark_continuity_lost,
            Record::mark_recording_exhausted,
            |r| r.observe(&Interrupted),
            |r| r.observe(&InvalidReply),
            |r| r.observe(&WithheldHere),
        ];
        for fail in failures {
            for before in [true, false] {
                for first in [missing(), SendEvidence { observed: None, ..send() }, send()] {
                    let mut record = Record::new(BoundRequest);
                    if before {
                        fail(&mut record);
                    }
                    assert_eq!(record.sends(), Sends::Zero);
                    record.ingest(&Event::SendEntered(first));
                    if !before {
                        fail(&mut record);
                    }
                    assert_eq!(record.response(), StopUncertain);
                    assert_eq!(record.sends(), Sends::One(first));
                    for next in [first, send(), missing()] {
                        record.ingest(&Event::SendEntered(next));
                        assert_eq!(record.sends(), Sends::Repeated(first));
                        assert_eq!(record.response(), StopUncertain);
                    }
                    assert_stays_uncertain(record, &[JobAccepted, SendEntered, RequestRejected]);
                }
            }
        }
    }
}
