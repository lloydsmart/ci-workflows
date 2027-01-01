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
    // Original ci-prepare actor, fixed in the earlier binding.
    submitter: Id,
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

// Separate synthetic originals. Neither a local event nor an effect
// establishes the instant of submission. Supply omissions explicitly.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Rights {
    // Only this exact, irrevocably fixed effect, no residual choice.
    Fixed(Id),
    // A usable discretionary creation right, including restored copies.
    Discretion(Id),
    Unknown,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Act {
    observation: Id,
    // Actual submitting actor and operation, including actual manager.
    submitter: Option<Id>,
    offer: Option<Offer>,
    // Inclusive effective interval on the entry scale, None if unordered.
    when: Option<(u64, u64)>,
    // Independent claim of the applicable, still unspent authority and
    // continuing protection at this act. Identity alone cannot prove it.
    // A valid hand-off spends the grant. At an effect, None makes
    // no new claim and supplies no proof of authority.
    current: Option<Id>,
    disposition: Id,
    rights: Rights,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Independent {
    Unresolved(Id),
    // Earliest point at which the manager could act independently.
    Actionable(Act),
    // Separate actual manager consequence, even for an invalid request.
    // Supply a job only if independently identified.
    Effect(Act, Option<Id>),
    // Earliest possible loss of this binding's final owner.
    OwnerLost(Option<u64>),
}

#[derive(Default)]
struct Exposure {
    unresolved: Option<Id>,
    submission: Option<Act>,
    effect: Option<Act>,
    first_job: Option<Id>,
    // A repeated account could represent a distinct act, even if equal.
    further: Option<Independent>,
    overflow: bool,
    repeated_submission: bool,
    repeated_effect: bool,
    withheld_here: bool,
    rejection_seen: bool,
    // Sticky even beyond the slots. Retain all originals separately.
    matched_submission: bool,
    unbound: bool,
    fixed: Option<Id>,
    discretion: Option<Id>,
    unknown_rights: bool,
    owner_lost: bool,
    loss_bound: Option<u64>,
}

#[must_use]
#[derive(Debug, PartialEq, Eq)]
enum Assessment {
    // No observation of the hand-off. Exercise remains possible.
    Unresolved,
    // Actual submission observed, possibly substituted or unauthorised.
    // The original opportunity remains at least possibly consumed.
    Unsupported,
    // Historical evidence only. Covers no subsequent act.
    ExactCommitment,
}

mod record {
    use self::Prefix::*;
    use super::{Act, Assessment, Exposure, Independent, Rights};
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
        exposure: Exposure,
        met_terms: bool,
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
                exposure: Exposure::default(),
                met_terms: false,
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

            self.exposure.withheld_here |= matches!(event, WithheldHere);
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
                self.exposure.rejection_seen |= [evidence.original, evidence.observed]
                    .iter()
                    .flatten()
                    .any(|r| r.outcome == Outcome::Rejection);
            }
            self.prefix = match (&self.prefix, event) {
                (Empty, WithheldHere) => Prevented,
                (Empty, SendEntered(send)) if self.matches_send(send) => Pending,
                (Pending, Reply(evidence)) => self.attribute(evidence),
                _ => Broken,
            };
        }

        fn covers(&self, act: Act) -> bool {
            let (Some(p), Sends::One(send), Some((start, end)), Some(authority)) =
                (self.expected, self.sends, act.when, act.current)
            else {
                return false;
            };
            self.matches_send(&send)
                && p.authority == Prior::Earlier(authority)
                && matches!(send.latest, Some(entry) if entry < start)
                && start <= end
                && end < p.expiry.min(p.offer.deadline)
                && matches!(act.rights, Rights::Fixed(_))
        }

        pub(super) fn independent(&mut self, event: Independent) {
            use Independent::*;

            let (act, repeated) = match event {
                Unresolved(reference) => {
                    self.exposure.unresolved.get_or_insert(reference);
                    return;
                }
                OwnerLost(earliest) => {
                    let e = &mut self.exposure;
                    e.loss_bound = if e.owner_lost {
                        // None sorts first, preserving uncertainty.
                        e.loss_bound.min(earliest)
                    } else {
                        earliest
                    };
                    e.owner_lost = true;
                    return;
                }
                Actionable(act) => {
                    let repeated = self.exposure.submission.is_some();
                    self.exposure.repeated_submission |= repeated;
                    if !repeated {
                        // Check once. Later entry cannot repair a missing one.
                        self.met_terms = self.covers(act) && self.exposure.effect.is_none();
                        self.exposure.submission = Some(act);
                    }
                    (act, repeated)
                }
                Effect(act, job) => {
                    let e = &mut self.exposure;
                    let repeated = e.effect.is_some();
                    e.repeated_effect |= repeated;
                    e.effect.get_or_insert(act);
                    e.first_job = e.first_job.or(job);
                    (act, repeated)
                }
            };
            let e = &mut self.exposure;
            if repeated {
                e.overflow |= e.further.is_some();
                e.further.get_or_insert(event);
            }
            let bound = matches!(self.expected, Some(p)
                if Some(p.offer) == act.offer && Some(p.submitter) == act.submitter);
            e.matched_submission |= bound && matches!(event, Actionable(_));
            e.unbound |= !bound;
            match act.rights {
                Rights::Fixed(id) => e.fixed = e.fixed.or(Some(id)),
                Rights::Discretion(id) => e.discretion = e.discretion.or(Some(id)),
                Rights::Unknown => e.unknown_rights = true,
            }
        }

        // Only the independent earlier expectation can identify this offer.
        pub(super) fn bound_recovery(&self, offer: super::Offer) -> bool {
            matches!((self.basis, self.expected), (RequestBasis::BoundRequest, Some(p))
                if p.offer == offer
                    && matches!(p.authority, Prior::Earlier(_))
                    && matches!(p.protection, Prior::Earlier(_))
                    && matches!(p.custody, Prior::Earlier(_))
                    && offer.operation == Operation::EstablishRecovery
                    && matches!(offer.template, Template::CiRecover(_)))
        }

        pub(super) fn exposure(&self) -> &Exposure {
            &self.exposure
        }

        pub(super) fn assessment(&self) -> Assessment {
            let e = &self.exposure;
            let Some(act) = e.submission else {
                return Assessment::Unresolved;
            };
            let ordered = !e.owner_lost
                || matches!((act.when, e.loss_bound), (Some((_, end)), Some(loss)) if end < loss);
            // A subsequent effect cannot repair the hand-off. Even a
            // consistent one still needs its own independent accounting.
            let consistent = match e.effect {
                None => true,
                Some(effect) => {
                    effect.observation != act.observation
                        && effect.current.is_none()
                        && effect.rights == act.rights
                        && matches!((act.when, effect.when),
                            (Some((_, end)), Some((a, b))) if end < a && a <= b)
                }
            };
            let reply = self.first_reply.and_then(|r| r.original);
            let job_agrees = match (e.first_job, reply) {
                (Some(job), Some(r)) => r.job == Job::Identified(job),
                _ => true,
            };
            if self.met_terms
                && e.matched_submission
                && consistent
                && job_agrees
                && !e.unbound
                && ordered
                && !matches!(self.prefix, Broken)
                && e.unresolved.is_none()
                && !e.repeated_submission
                && !e.repeated_effect
                && e.discretion.is_none()
                && !e.unknown_rights
            {
                Assessment::ExactCommitment
            } else {
                Assessment::Unsupported
            }
        }

        pub(super) fn accounting_history(&self) -> (bool, Sends, Option<Evidence>) {
            (matches!(self.prefix, Broken), self.sends, self.first_reply)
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

// One synthetic original, one ci-recover request and one competing demand.
// Supply all originals and adverse observations in order. No cross-account
// exclusion, persistence, authority, real backing or progress is established.
mod reservation {
    use super::record::Record;
    use super::{Act, Assessment, Event, Evidence, Id, Independent, Operation};
    use super::{Prior, Proposal, RequestBasis, SendEvidence, Sends, Template};

    // One additive resource. The ancestor bears the entire local load
    // plus its other liabilities. All increments can coexist.
    #[derive(Clone, Copy, Debug, PartialEq, Eq)]
    pub(super) struct Load {
        pub prior: u64,
        pub external: u64,
        pub working: u64,
        pub partial: u64,
        // Maximum further exposure from all queued and surviving rights,
        // including repeated exercise and retained copies of this request.
        pub surviving: u64,
        pub recovery: u64,
        pub competing: u64,
        pub ancestor_extra: u64,
        pub backing: [u64; 2],
    }

    impl Load {
        fn required(self, settled: bool) -> Option<[u64; 2]> {
            let mut local = self.prior.checked_add(self.external)?
                .checked_add(self.recovery)?
                .checked_add(self.competing)?;
            if !settled {
                local = local.checked_add(self.working)?
                    .checked_add(self.partial)?
                    .checked_add(self.surviving)?;
            }
            Some([local, local.checked_add(self.ancestor_extra)?])
        }
    }

    // Synthetic terms to account for even when protection is missing.
    #[derive(Clone, Copy, Debug, PartialEq, Eq)]
    pub(super) struct Grant {
        pub owner: Id,
        pub allocation: Id,
        pub generation: Id,
        // Original C.1.7 expectation. Its protection reference names this grant.
        pub proposal: Proposal,
        pub load: Load,
    }

    #[derive(Clone, Copy)]
    pub(super) enum Protection {
        Missing,
        Circular,
        Late,
        // Independent observation before ANY attributable commitment,
        // including effective exclusion and protected recovery headroom.
        Earlier(Grant),
    }

    #[derive(Debug, PartialEq, Eq)]
    pub(super) enum Cover {
        Missing,
        Circular,
        Late,
        Changed,
        Duplicate,
        Overflow,
        Insufficient,
        Matched,
    }

    // Earlier designation for the grant, including its owner, protection,
    // allocation and generation. One additive resource in one unit.
    #[derive(Clone, Copy, PartialEq, Eq)]
    pub(super) struct RecoveryScope {
        pub grant: Grant,
        pub backing: [Id; 2], // Original local and ancestor objects.
        pub resource: Id,
        pub unit: Id,
        pub constraint: Id, // Applicable recovery constraint, distinct from startup terms.
        pub routes: Id, // Original population of all applicable recovery routes.
    }

    #[derive(Clone, Copy)]
    pub(super) enum Measure {
        HardTotal, // Effective upper bound on simultaneous recovery across all routes.
        Configured,
        SingleRoute,
        Free,
        Occupied,
    }

    #[derive(Clone, Copy)]
    pub(super) struct Reading {
        pub original: Id,
        pub scope: RecoveryScope,
        pub measure: Measure,
        pub units: u64,
    }

    #[derive(Clone, Copy)]
    pub(super) struct LimitLink {
        pub original: Id,
        pub reading: Id,
        pub scope: RecoveryScope,
        pub submission: Act,
    }

    // One indivisible request charge. Supply a single independent account
    // through the stated acts, covering all original objects and routes.
    // Set independent only for fresh proof under continuing protection
    // through disposal and irreversible extinction of the original fixed
    // right on every route. A sighting, silence or expiry cannot supply it.
    #[derive(Clone, Copy)]
    pub(super) struct Settlement {
        pub grant: Grant,
        pub entry: SendEvidence,
        pub submission: Act,
        pub reply: Option<Evidence>,
        pub effect: Option<Act>,
        pub job: Option<Id>,
        pub at: u64,
        pub independent: bool,
        pub irreversible_disposal: bool,
        pub external_copies_gone: bool,
        // Includes queued, transferred and restored rights to use or recreate.
        pub rights_extinct: bool,
    }

    // One manager right to realise the original fixed effect. The actual
    // submission includes the entire offer and manager association.
    #[derive(Clone, Copy)]
    pub(super) struct QueuedRight {
        pub grant: Grant,
        pub submission: Act,
        pub fixed: Id,
    }

    pub(super) enum QueueFact {
        // One historical sighting. Inclusive effective bounds on the
        // submission and settlement scale, never the discovery time.
        // None means definite exposure with unavailable or incomparable time.
        Sighted(Option<(u64, u64)>),
        // Positive continuing survival through every settlement in this
        // history. A historical sighting alone cannot establish this.
        Survives,
    }

    #[derive(Default)]
    struct QueueEvidence {
        // Different sightings may supply the two maxima.
        latest_start: Option<u64>,
        latest_end: Option<u64>,
        unordered: bool,
        survives: bool,
    }

    #[derive(Debug, PartialEq, Eq)]
    pub(super) enum Fresh {
        Quarantined,
        Outstanding,
        NeedsIndependentAssessment,
    }

    use super::{BootstrapEvidence, Endpoint, RecoveryBinding, RecoveryExchange};
    use super::{BootstrapComparison, compare_bootstrap};
    use super::{RecoveryConstraint, RecoveryProperties, Startup, StartupSource};

    // Independently attribute every observation, including adverse ones.
    // None at input denotes missing, dependent or incomparable evidence.
    #[derive(Clone, Copy)]
    pub(super) struct Origin {
        pub grant: Grant,
        pub exchange: RecoveryExchange,
        pub endpoint: Endpoint,
    }

    #[derive(Clone, Copy, PartialEq, Eq)]
    pub(super) struct Holding {
        pub holder: Id,
        pub copy: Id, // Original acquisition, fresh even for the same process.
        pub at: u64,
    }

    #[derive(Clone, Copy)]
    pub(super) enum Survival {
        Usable,
        Constrained, // Still held, even if exercise is prevented.
        Queued,
        Delayed,
        Restored,
    }

    #[derive(Clone, Copy)]
    pub(super) enum Sighting {
        Possession, // May be constrained.
        LiveRight, // May be queued without possession.
    }

    pub(super) enum Fact<'a> {
        // Actual creation and historical possession are separate observations.
        Originals(&'a BootstrapEvidence, Option<(Id, u64)>),
        // Independent complete population at settlement. No extra copy
        // ever held and no derived rights, including outstanding sends.
        Empty(u64),
        // Independent exposure at one instant, even if reported before
        // Originals. Supply the observation time on the acquisition clock,
        // or None for definite exposure with missing or incomparable timing.
        Sighted(Holding, Sighting, Option<u64>),
        // Supply these after identifying the holding. Each time records
        // when an independent observer had established the stated fact
        // for that copy on the acquisition and settlement time scale.
        // A later confirmation does not move the original observation.
        Disposed(Holding, u64), // Independent irreversible disposal.
        Extinct(Holding, u64), // All routes, including reuse and restoration.
        // Positive continuing exposure on this endpoint, even if discovered
        // without the earlier acquisition record. Supply the actual
        // holder, copy and surviving exposure through settlement.
        Survives(Id, Id, Survival),
    }

    use std::sync::{Arc, OnceLock};

    // One extra launcher acquisition and one synthetic R -> T class 3
    // inventory claim. Identify the event and the original claim separately.
    #[derive(Clone, Copy)]
    pub(super) struct Closure {
        pub origin: Origin,
        pub launcher: Holding,
        pub event: Id,
        pub claim: Id,
    }

    impl Closure {
        fn covers(&self, o: Origin, h: Holding) -> bool {
            self.origin.grant == o.grant && self.origin.exchange == o.exchange
                && self.origin.endpoint == o.endpoint && self.launcher == h
        }

        fn matches(&self, other: Self) -> bool {
            self.covers(other.origin, other.launcher)
                && self.event == other.event && self.claim == other.claim
        }
    }

    // One allocation per designation. Keep only the first matching originals.
    struct Challenge {
        target: Closure,
        denial: OnceLock<Id>,
        right: OnceLock<Id>,
    }

    #[must_use]
    #[derive(Debug, PartialEq, Eq)]
    pub(super) enum ClosureComparison {
        Incomparable,
        Contradiction,
    }

    // Only reporting an identified live right can produce this reference.
    // It stays with that original and can affect only its own challenge.
    pub(super) struct ReportedRight {
        challenge: Arc<Challenge>,
        original: Id,
    }

    #[derive(Clone, Copy)]
    pub(super) struct Association {
        pub closure: Closure,
        pub sighting: Id,
        pub original: Id, // Independent observation linking these originals.
    }

    impl ReportedRight {
        // Supplemental evidence only, immediately or later. Supply None for
        // missing, dependent or incomparable evidence, including time alone.
        // Use one identity space for originals. Inequality cannot prove
        // independence. A queued right implies neither discretion nor exercise.
        pub(super) fn associate(&self, link: Option<Association>) {
            let Some(link) = link else { return };
            let c = &self.challenge;
            if c.target.matches(link.closure) && link.sighting == self.original
                && link.original != c.target.claim && link.original != self.original
            {
                c.right.get_or_init(|| self.original);
            }
        }
    }

    #[derive(Default)]
    struct Copies {
        binding: Option<RecoveryBinding>,
        created: bool,
        // Keep the first known value of each field only to detect contradictions.
        first_creator: Option<Id>,
        first_credentials: Option<Id>,
        first: Option<(Id, Option<(Id, u64)>)>,
        // First known copy and time for contradictions only. Custody still uses first.
        first_known: Option<(Id, u64)>,
        empty: Option<u64>, // Preserve the original for rechecks.
        // Repeating the original must not displace a distinct observation.
        latest_other_empty: Option<u64>,
        selected_empty: Option<u64>,
        // Only the first accepted times can support settlement.
        disposed: Option<u64>,
        extinct: Option<u64>,
        // Use the earliest times only to challenge sightings.
        earliest_disposal: Option<u64>,
        earliest_extinction: Option<u64>,
        // Keep sightings separate from the acquisition required for custody.
        sighted: Option<Holding>,
        latest_possession: Option<u64>,
        latest_right: Option<u64>,
        survivor: Option<(Id, Id)>,
        constrained: bool,
        exercise: Option<Survival>,
        earliest_claim: Option<u64>, // Adverse evidence only.
        reduced_before_scope: bool,
        custody_gap: bool, // Missing acquisition or uncertain exposure order.
        challenge: Option<Arc<Challenge>>,
        check: ExitCheck,
    }

    // One physical class 2 send, independently identified at every event.
    #[derive(Clone, Copy, PartialEq, Eq)]
    pub(super) struct MainResponse {
        pub grant: Grant,
        pub submission: Act,
        pub startup: Startup,
        pub exchange: RecoveryExchange,
        pub endpoint: Endpoint,
        pub physical: Id,
    }

    #[derive(Clone, Copy)]
    pub(super) enum CheckFact {
        Sent, // Timing of this physical response. Cannot establish the send.
        Exited(Id), // Original exit of this stable main.
        Attempted(Id), // Original verification attempt, regardless of outcome.
    }

    #[derive(Default)]
    struct ExitCheck {
        main_sent: bool,
        conflict: bool,
        fixed: bool,
        target: Option<(MainResponse, Id)>,
        sent: Option<(u64, u64)>,
        exit: Option<(Id, u64, u64)>,
        attempt: Option<(u64, u64)>,
        finding: Option<Id>,
    }

    impl Account {
        // Fix once before any timing reports, independently of all three.
        // Use the exact original attempt, never a reusable check number.
        // None includes a missing or dependent designation.
        pub(super) fn select_check(&mut self, earlier: Option<(MainResponse, Id)>) {
            let c = &mut self.copies.check;
            if !c.fixed {
                c.fixed = true;
                c.target = earlier;
            }
        }

        // One immutable original per event. Supply None for missing, dependent
        // or incomparable evidence. Bounds are inclusive effective times on
        // the effect clock. Retain all originals independently of this summary.
        pub(super) fn observe_check(
            &mut self,
            original: Option<(MainResponse, CheckFact, (u64, u64))>,
        ) {
            self.copies.check.fixed = true;
            let (Some((target, check)), Some((r, fact, (a, b)))) =
                (self.copies.check.target, original) else { return };
            if r != target || a > b
                || matches!(fact, CheckFact::Exited(id) if !self.distinct_originals(&r, id, check))
            {
                return;
            }
            let c = &mut self.copies.check;
            match fact {
                CheckFact::Sent => c.conflict |= *c.sent.get_or_insert((a, b)) != (a, b),
                CheckFact::Exited(id) => {
                    c.conflict |= *c.exit.get_or_insert((id, a, b)) != (id, a, b);
                }
                CheckFact::Attempted(id) if id == check => {
                    c.conflict |= *c.attempt.get_or_insert((a, b)) != (a, b);
                }
                _ => return,
            }
            self.compare_exit();
        }

        // Check retained originals only in their shared evidence space.
        // The supplier must still check every independently preserved original.
        fn other_original(&self, id: Id) -> bool {
            let p = self.grant.proposal;
            let c = &self.copies;
            let replies = self.record.accounting_history().2
                .map_or([None; 2], |e| [e.original, e.observed]);
            p.protection == Prior::Earlier(id) || p.offer.activation_constraint == id
                || replies.iter().flatten().any(|r| r.response == id || r.obligations == Some(id))
                || self.headroom_conflict().map(|x| x.0) == Some(id)
                || matches!(self.headroom_scope, Some(s)
                    if s.backing.contains(&id) || s.constraint == id || s.routes == id)
                || c.first_known.map(|x| x.0) == Some(id)
                || c.sighted.map(|h| h.copy) == Some(id)
                || c.survivor.map(|x| x.1) == Some(id)
                || matches!(&c.challenge, Some(k) if k.target.claim == id
                    || k.target.launcher.copy == id || k.right.get() == Some(&id))
        }

        // Check the same originals on exit intake and again at completion.
        // Distinct references alone cannot establish independence.
        fn distinct_originals(&self, r: &MainResponse, exit: Id, check: Id) -> bool {
            let Prior::Earlier(request) = r.exchange.request else { return false };
            let source = r.startup.source;
            let ids = [
                r.exchange.offer.request.original, r.submission.observation,
                source.effect.observation, source.original, r.endpoint.creation,
                request, r.physical, exit, check,
            ];
            ids.iter().enumerate().all(|(i, id)| {
                !ids[..i].contains(id) && !self.other_original(*id)
            })
        }

        fn compare_exit(&mut self) {
            let c = &self.copies.check;
            let (Some((r, check)), Some((a, b)), Some((exit, x, y)), Some((t, _))) =
                (c.target, c.sent, c.exit, c.attempt) else { return };
            let s = r.startup;
            let Some((_, end)) = s.source.effect.when else { return };
            let Some(binding) = self.copies.binding else { return };
            let manager_request = r.exchange.offer.request;
            if !c.main_sent || c.conflict || self.startup_conflict || self.response_conflict
                || self.grant != r.grant || self.record.exposure().submission != Some(r.submission)
                || !self.has_startup_basis(s.source) || self.first_startup != Some(s)
                || self.first_response != Some(r.physical) || binding.exchange != r.exchange
                || binding.designated.endpoint != Some(r.endpoint)
                || s.manager != manager_request.manager || s.boot != manager_request.boot
                || !matches!(self.constraint, Some(t) if t.image == s.image)
                || !(end < a && b < x && y < t)
                || !self.distinct_originals(&r, exit, check)
            {
                return;
            }
            self.copies.check.finding.get_or_insert(exit);
        }

        // Historical adverse evidence only. No readiness or final-owner inference.
        pub(super) fn exit_before_check(&self) -> Option<Id> {
            self.copies.check.finding
        }
    }

    impl Copies {
        fn holding(&self) -> Option<Holding> {
            let (holder, Some((copy, at))) = self.first? else { return None };
            Some(Holding { holder, copy, at })
        }

        // A claim covers every route even when custody cannot support a
        // reduction. Compare exposure times. Ends may be confirmed later.
        fn claim_conflict(&mut self) -> bool {
            let Some(at) = self.earliest_claim else { return false };
            let acquired = self.first_known.map(|(_, t)| t);
            let latest = acquired.max(self.latest_possession).max(self.latest_right);
            self.custody_gap |= latest == Some(at);
            // Even an untimed sighting cannot precede its acquisition.
            self.survivor.is_some() || latest > Some(at)
                || matches!(self.sighted, Some(h) if h.at > at)
        }

        fn clear(&self, at: u64) -> bool {
            if self.binding.is_none() {
                return true; // Original request-only fixture.
            }
            if !self.created || self.custody_gap || self.survivor.is_some() {
                return false;
            }
            if self.first.is_none() {
                return self.empty == Some(at) || self.latest_other_empty == Some(at)
                    || self.selected_empty == Some(at);
            }
            matches!((self.holding(), self.disposed, self.extinct),
                (Some(h), Some(d), Some(e)) if h.at < d && h.at < e && d < at && e < at)
        }
    }

    #[must_use]
    pub(super) struct Account {
        grant: Grant,
        cover: Cover,
        headroom_scope: Option<RecoveryScope>,
        first_shortfall: Option<(Id, u64)>,
        // Independent meaning of the original offer, fixed before any
        // commitment. Supply None for missing or dependent terms.
        constraint: Option<RecoveryConstraint>,
        record: Record,
        // The record holds the selected source's effect and job.
        startup_original: Option<Id>,
        first_startup: Option<Startup>,
        startup_conflict: bool,
        first_response: Option<Id>,
        response_conflict: bool,
        supported: bool,
        ever_reduced: bool, // Survives loss of current custody evidence.
        disputed: bool,
        queue: QueueEvidence,
        copies: Copies,
    }

    impl Account {
        // The competing demand is always charged. A claim on this very
        // protection grant cannot fund it a second time, even with slack.
        // Use None for competing_claim only when no competing claim exists.
        pub(super) fn bind(
            grant: Grant,
            constraint: Option<RecoveryConstraint>,
            basis: RequestBasis,
            proposed: Option<Proposal>,
            protection: Protection,
            competing_claim: Option<Id>,
        ) -> Self {
            let p = grant.proposal;
            let l = grant.load;
            let cover = match (basis, protection, p.protection) {
                (RequestBasis::MissingPriorEvidence, _, _)
                | (_, Protection::Missing, _)
                | (_, _, Prior::Missing) => Cover::Missing,
                (RequestBasis::DependsOnThisService, _, _)
                | (_, Protection::Circular, _)
                | (_, _, Prior::Circular(_)) => Cover::Circular,
                (_, Protection::Late, _) => Cover::Late,
                (_, Protection::Earlier(g), Prior::Earlier(id)) => {
                    if g != grant || proposed != Some(p)
                        || !matches!(p.authority, Prior::Earlier(_))
                        || !matches!(p.custody, Prior::Earlier(_))
                        || p.offer.operation != Operation::EstablishRecovery
                        || !matches!(p.offer.template, Template::CiRecover(_))
                    {
                        Cover::Changed
                    } else if competing_claim == Some(id) {
                        Cover::Duplicate
                    } else {
                        match l.required(false) {
                            None => Cover::Overflow,
                            Some([a, b]) if a <= l.backing[0] && b <= l.backing[1]
                                && l.recovery > 0 && l.working > 0 => Cover::Matched,
                            _ => Cover::Insufficient,
                        }
                    }
                }
            };
            let record = Record::bind(basis, Some(p), proposed);
            Self {
                grant,
                cover,
                headroom_scope: None,
                first_shortfall: None,
                constraint: constraint.filter(|t| record.bound_recovery(t.offer)),
                record,
                startup_original: None,
                first_startup: None,
                startup_conflict: false,
                first_response: None,
                response_conflict: false,
                supported: false,
                ever_reduced: false,
                disputed: false,
                queue: QueueEvidence::default(),
                copies: Copies::default(),
            }
        }

        // Supply the independent designation before any commitment. Use
        // bind alone for missing or dependent terms. No later selection.
        pub(super) fn bind_with_recovery_scope(
            grant: Grant,
            constraint: Option<RecoveryConstraint>,
            basis: RequestBasis,
            proposed: Option<Proposal>,
            protection: Protection,
            competing_claim: Option<Id>,
            earlier: RecoveryScope,
        ) -> Self {
            let mut a = Self::bind(grant, constraint, basis, proposed, protection, competing_claim);
            if a.cover == Cover::Matched && earlier.grant == grant {
                a.headroom_scope = Some(earlier);
            }
            a
        }

        // Supply after the exact hand-off, even after settlement. Require
        // independent originals for the reading and its application at that
        // act. Use None for gaps, self-reports, time or labels alone, or a
        // later loss. Identity checks cannot prove independence, effective
        // enforcement or complete route coverage. The protection, act, link
        // and reading originals share one reference space. Retain them separately.
        // This comparison requires four distinct originals.
        pub(super) fn observe_headroom(
            &mut self,
            link: Option<LimitLink>,
            reading: Option<Reading>,
        ) {
            let (Some(l), Some(r)) = (link, reading) else { return };
            let Prior::Earlier(protection) = self.grant.proposal.protection else { return };
            let act = l.submission;
            if self.headroom_scope != Some(l.scope) || r.scope != l.scope || l.reading != r.original
                || self.record.exposure().submission != Some(act)
                || self.record.assessment() != Assessment::ExactCommitment
                || act.observation == protection
                || [protection, act.observation, l.original].contains(&r.original)
                || [protection, act.observation].contains(&l.original)
            {
                return;
            }
            if matches!(r.measure, Measure::HardTotal) && r.units < self.grant.load.recovery {
                self.first_shortfall.get_or_insert((r.original, r.units));
                self.dispute();
            }
        }

        // First contrary original and bound only. Absence gives no assurance.
        pub(super) fn headroom_conflict(&self) -> Option<(Id, u64)> {
            self.first_shortfall
        }

        pub(super) fn cover(&self) -> &Cover {
            &self.cover
        }

        pub(super) fn history(&self) -> &Record {
            &self.record
        }

        // Retain the full supplied peak on dispute. It need not bound
        // unmodelled acts. None means unrepresentable, never zero.
        pub(super) fn retained(&self) -> Option<[u64; 2]> {
            self.grant.load.required(self.supported)
        }

        pub(super) fn quarantined(&self) -> bool {
            let e = self.record.exposure();
            self.cover != Cover::Matched || self.disputed || e.owner_lost
                || self.record.accounting_history().0 || e.unresolved.is_some()
                || self.record.assessment() == Assessment::Unsupported
                || (e.effect.is_some() && e.submission.is_none())
        }

        pub(super) fn fresh(&self) -> Fresh {
            if self.quarantined() {
                Fresh::Quarantined
            } else if self.supported {
                Fresh::NeedsIndependentAssessment
            } else {
                Fresh::Outstanding
            }
        }

        // Report contrary evidence even without a new settlement account.
        pub(super) fn dispute(&mut self) {
            self.disputed = true;
            self.supported = false;
        }

        // No status supplies fresh eligibility. Even a supported settlement
        // is provisional accounting only. Any suffix needs wider review.
        fn extend(&mut self) {
            self.disputed |= self.ever_reduced;
            self.supported = false;
        }

        pub(super) fn local(&mut self, event: Event) {
            self.extend();
            self.record.ingest(&event);
        }

        // Even an uncredited claim covers every route. A strictly later
        // effect disproves it. Overlap alone prevents a reduction.
        fn reconcile_effect(&mut self) {
            let Some(at) = self.copies.earliest_claim else { return };
            let Some((start, end)) = self.record.exposure().effect.and_then(|e| e.when) else {
                return;
            };
            if self.record.assessment() == Assessment::ExactCommitment {
                self.disputed |= start > at;
                self.supported &= end < at;
            }
        }

        pub(super) fn independent(&mut self, event: Independent) {
            self.extend();
            self.record.independent(event);
            self.reconcile_effect();
        }

        // Report after establishing the exact hand-off, in either order
        // with settlement. Some requires an independent original linking
        // the live manager right to this grant, request and submission.
        // Supply None for missing or dependent attribution, including
        // self-reports, matching numbers, times or a reply alone.
        pub(super) fn observe_queue(&mut self, original: Option<(QueuedRight, QueueFact)>) {
            let Some((right, fact)) = original else { return };
            let act = right.submission;
            if right.grant != self.grant || self.record.exposure().submission != Some(act)
                || act.rights != super::Rights::Fixed(right.fixed)
                || self.record.assessment() != Assessment::ExactCommitment
            {
                return;
            }
            let Some((_, submitted)) = act.when else { return };
            let q = &mut self.queue;
            match fact {
                QueueFact::Survives => q.survives = true,
                QueueFact::Sighted(Some((start, end))) if submitted < start && start <= end => {
                    q.latest_start = q.latest_start.max(Some(start));
                    q.latest_end = q.latest_end.max(Some(end));
                }
                // Missing, malformed or not strictly after the hand-off.
                QueueFact::Sighted(_) => q.unordered = true,
            }
            self.reconcile_queue();
        }

        // Every consistent claim counts, even without credit. One strictly
        // later sighting refutes it. All sightings must strictly precede
        // the earliest claim to leave a reduction intact.
        fn reconcile_queue(&mut self) {
            let Some(at) = self.copies.earliest_claim else { return };
            let q = &self.queue;
            if q.survives || q.latest_start > Some(at) {
                self.dispute();
            } else {
                self.supported &= !q.unordered && q.latest_end < Some(at);
            }
        }

        pub(super) fn restart(&mut self) {
            self.extend();
            self.record.mark_continuity_lost();
        }

        pub(super) fn recording_lost(&mut self) {
            self.extend();
            self.record.mark_recording_exhausted();
        }

        // The first call fixes this charge's earlier designation even
        // when the observation is missing. Supply it before settlement
        // on this route. Further calls cannot replace it.
        pub(super) fn bootstrap(
            &mut self,
            earlier: RecoveryBinding,
            observation: Option<(Origin, Fact<'_>)>,
        ) {
            self.bootstrap_for(earlier, observation, None);
        }

        // For a time other than the original or freshest alternative,
        // select it while supplying the observations or present its
        // independent original again. The target alone proves nothing.
        pub(super) fn bootstrap_for(
            &mut self,
            earlier: RecoveryBinding,
            observation: Option<(Origin, Fact<'_>)>,
            target: Option<u64>,
        ) {
            let _ = self.account_bootstrap(earlier, observation, target);
        }

        // Fix the earlier bootstrap binding first. Independently designate
        // the subject before either report. Neither report can select it.
        pub(super) fn select_closure(&mut self, target: Closure) {
            let Some(b) = self.copies.binding else { return };
            let o = target.origin;
            if o.grant == self.grant && o.exchange == b.exchange
                && Some(o.endpoint) == b.designated.endpoint
                && matches!(o.exchange.request, Prior::Earlier(_))
                && self.record.bound_recovery(o.exchange.offer)
            {
                self.copies.challenge.get_or_insert_with(|| Arc::new(Challenge {
                    target,
                    denial: OnceLock::new(),
                    right: OnceLock::new(),
                }));
            }
        }

        // Supply only an independently attributed original expressly denying
        // any live right from this acquisition at this event. Otherwise None.
        pub(super) fn observe_denial(&self, original: Option<Closure>) {
            let (Some(c), Some(denial)) = (&self.copies.challenge, original) else { return };
            if c.target.matches(denial) {
                c.denial.get_or_init(|| denial.claim);
            }
        }

        // Report each fresh independent sighting once here, even without a
        // link. This replaces ordinary Fact::Sighted for that observation.
        // Never derive a sighting from a claim. Supply None for a missing or
        // dependent identity. Retain all originals, references and gaps
        // separately. A later link needs only ReportedRight::associate.
        pub(super) fn report_sighting(
            &mut self,
            earlier: RecoveryBinding,
            o: Origin,
            h: Holding,
            what: Sighting,
            at: Option<u64>,
            original: Option<Id>,
        ) -> Option<ReportedRight> {
            self.bootstrap(earlier, Some((o, Fact::Sighted(h, what, at))));
            let c = self.copies.challenge.as_ref()?;
            let original = original?;
            if matches!(what, Sighting::LiveRight) && c.target.covers(o, h)
                && original != c.target.claim
            {
                Some(ReportedRight { challenge: Arc::clone(c), original })
            } else {
                None
            }
        }

        // Historical challenge only. No reception, closure or authority follows.
        pub(super) fn closure_comparison(&self) -> ClosureComparison {
            match &self.copies.challenge {
                Some(c) if c.denial.get().is_some() && c.right.get().is_some() =>
                    ClosureComparison::Contradiction,
                _ => ClosureComparison::Incomparable,
            }
        }

        fn has_startup_basis(&self, source: StartupSource) -> bool {
            let e = self.record.exposure();
            self.record.assessment() == Assessment::ExactCommitment
                && e.effect == Some(source.effect)
                && e.first_job == Some(source.job)
                && source.effect.offer == Some(self.grant.proposal.offer)
        }

        // Supply the independent original once the effect and job are known.
        // Omit this step if the reference depends on the evidence under review.
        pub(super) fn select_startup(&mut self, source: StartupSource) {
            if self.has_startup_basis(source) {
                self.startup_original.get_or_insert(source.original);
            }
        }

        // Account once, even if startup or the response cannot be compared.
        // Only attributed originals support comparison. Its result has no
        // bearing on independent custody, disposal or surviving rights.
        pub(super) fn observe_bootstrap(
            &mut self,
            earlier: RecoveryBinding,
            observation: Option<(Origin, Fact<'_>)>,
            original: Option<Startup>,
            effective: Option<(Startup, RecoveryProperties)>,
        ) -> BootstrapComparison {
            let Some((binding, evidence)) = self.account_bootstrap(earlier, observation, None)
            else {
                return BootstrapComparison::Incomparable;
            };
            // Keep the first attributable identity even across gaps elsewhere.
            // Never fill a missing original. Creation is independently comparable.
            let original = original.filter(|s| {
                self.startup_original == Some(s.source.original) && self.has_startup_basis(s.source)
            });
            if let Some(start) = original {
                self.startup_conflict |= *self.first_startup.get_or_insert(start) != start;

                // This fixture has one physical class 2 response. Use the same
                // attribution as compare_bootstrap even when other facts disagree.
                let key = binding.exchange;
                let sent = evidence.sent.filter(|s| {
                    s.act.exchange == key && s.act.startup.source == start.source
                        && evidence.response == Some((key, s.response))
                });
                if let Some(send) = sent {
                    let id = send.response;
                    self.response_conflict |= *self.first_response.get_or_insert(id) != id;
                }
                // Attribute startup identity even when the physical send is absent.
                let c = &mut self.copies.check;
                let actual = effective.map(|(s, _)| s);
                let changed = |s: Startup| s.source == start.source && s != start;
                c.conflict |= matches!(actual, Some(s) if changed(s))
                    || matches!(evidence.delivery, Some((a, _))
                        if a.exchange == key && changed(a.startup));

                if let Some(send) = sent {
                    // Never join two partial observations of the act.
                    let endpoint = binding.designated.endpoint;
                    c.conflict |= send.act.startup != start
                        || (send.act.endpoint.is_some() && send.act.endpoint != endpoint)
                        || matches!(send.sender, Some(p) if p != start.main);
                    c.main_sent |= actual == Some(start) && send.act.startup == start
                        && send.act.endpoint == endpoint && send.sender == Some(start.main);
                    self.compare_exit();
                }
                if self.startup_conflict || (sent.is_some() && self.response_conflict) {
                    return BootstrapComparison::Contradiction;
                }
            }
            compare_bootstrap(&self.record, self.constraint, original, effective, binding, evidence)
        }

        fn account_bootstrap<'a>(
            &mut self,
            earlier: RecoveryBinding,
            observation: Option<(Origin, Fact<'a>)>,
            target: Option<u64>,
        ) -> Option<(RecoveryBinding, &'a BootstrapEvidence)> {
            let c = &mut self.copies;
            if c.binding.is_none() {
                c.reduced_before_scope = self.ever_reduced;
                self.supported = false;
            }
            let b = *c.binding.get_or_insert(earlier);
            let (o, fact) = observation?;
            if o.grant != self.grant || o.exchange != b.exchange
                || Some(o.endpoint) != b.designated.endpoint
                || !matches!(o.exchange.request, Prior::Earlier(_))
                || !self.record.bound_recovery(o.exchange.offer)
            {
                return None;
            }
            let mut conflict = false;
            let mut originals = None;
            match fact {
                Fact::Originals(e, acquisition) => {
                    originals = Some((b, e));
                    if let Some((_, actual)) = e.created.filter(|(k, _)| *k == o.exchange) {
                        if actual.endpoint == Some(o.endpoint) {
                            c.created = true;
                            if let Some(id) = actual.creator {
                                conflict |= *c.first_creator.get_or_insert(id) != id;
                            }
                            if let Some(id) = actual.credentials {
                                conflict |= *c.first_credentials.get_or_insert(id) != id;
                            }
                        } else if actual.endpoint.is_some() {
                            conflict = true;
                        }
                    }
                    if let Some(holder) = e.retained_for(b) {
                        let (first, _) = *c.first.get_or_insert((holder, acquisition));
                        c.custody_gap |= acquisition.is_none();
                        conflict |= first != holder || c.empty.is_some() || c.reduced_before_scope;
                        if let Some(known) = acquisition {
                            conflict |= *c.first_known.get_or_insert(known) != known;
                        }
                    }
                }
                Fact::Empty(at) => {
                    if *c.empty.get_or_insert(at) != at {
                        c.latest_other_empty = c.latest_other_empty.max(Some(at));
                    }
                    if target == Some(at) {
                        c.selected_empty = Some(at);
                    }
                    conflict = c.first.is_some();
                }
                Fact::Sighted(h, what, at) => {
                    // Check the lower bound before taking a maximum.
                    conflict = *c.sighted.get_or_insert(h) != h
                        || matches!(at, Some(t) if t < h.at);
                    c.custody_gap |= at.is_none();
                    match what {
                        Sighting::Possession => c.latest_possession = c.latest_possession.max(at),
                        Sighting::LiveRight => c.latest_right = c.latest_right.max(at),
                    }
                }
                Fact::Disposed(h, at) if c.holding() == Some(h) && h.at < at => {
                    c.disposed.get_or_insert(at);
                    c.earliest_disposal = Some(c.earliest_disposal.map_or(at, |t| t.min(at)));
                }
                Fact::Extinct(h, at) if c.holding() == Some(h) && h.at < at => {
                    c.extinct.get_or_insert(at);
                    c.earliest_extinction = Some(c.earliest_extinction.map_or(at, |t| t.min(at)));
                }
                Fact::Survives(holder, copy, how) => {
                    let key = (holder, copy);
                    conflict = *c.survivor.get_or_insert(key) != key;
                    if matches!(how, Survival::Constrained) {
                        c.constrained = true;
                    } else {
                        c.exercise.get_or_insert(how);
                    }
                }
                _ => {}
            }
            if let Some(h) = c.sighted {
                conflict |= c.empty.is_some() || c.reduced_before_scope
                    || matches!(c.first, Some((holder, _)) if holder != h.holder)
                    || matches!(c.first_known, Some(known) if known != (h.copy, h.at))
                    || matches!(c.survivor, Some(key) if key != (h.holder, h.copy));

                // The latest sighting must precede the earliest end of its kind.
                for (latest, end) in [
                    (c.latest_possession, c.earliest_disposal),
                    (c.latest_right, c.earliest_extinction),
                ] {
                    if let (Some(seen), Some(end)) = (latest, end) {
                        conflict |= seen > end;
                        c.custody_gap |= seen == end;
                    }
                }
            }
            if let Some((holder, copy)) = c.survivor {
                conflict |= c.empty.is_some()
                    || matches!(c.first, Some((h, _)) if h != holder)
                    || matches!(c.first_known, Some((id, _)) if id != copy)
                    || (c.constrained && c.disposed.is_some())
                    || (c.exercise.is_some() && c.extinct.is_some());
            }
            conflict |= c.claim_conflict();
            self.supported &= !c.custody_gap && c.survivor.is_none();
            if conflict {
                self.dispute();
            }
            originals
        }

        pub(super) fn settlement(&mut self, s: Settlement) {
            let e = self.record.exposure();
            let (_, sends, reply) = self.record.accounting_history();
            let last = s.effect.unwrap_or(s.submission);
            let consistent = self.cover == Cover::Matched
                && self.record.assessment() == Assessment::ExactCommitment
                && s.grant == self.grant && Some(s.submission) == e.submission
                && sends == Sends::One(s.entry) && s.reply == reply
                && s.effect == e.effect && s.job == e.first_job
                && matches!(last.when, Some((_, end)) if end < s.at)
                && s.independent && s.irreversible_disposal
                && s.external_copies_gone && s.rights_extinct;
            let c = &mut self.copies;
            if consistent {
                c.earliest_claim = Some(c.earliest_claim.map_or(s.at, |t| t.min(s.at)));
            }
            self.disputed |= !consistent || c.claim_conflict();
            self.supported = !self.disputed && c.clear(s.at);
            self.reconcile_effect();
            self.reconcile_queue();
            self.ever_reduced |= self.supported;
        }
    }

    // The ancestor generation is independent of the grant generation.
    #[derive(Clone, Copy, PartialEq, Eq)]
    pub(super) struct Position {
        pub scope: RecoveryScope,
        pub ancestor_generation: Id,
    }

    // Independently designate these ordered originals before either
    // commitment, including both request bases and the common ancestor,
    // generation and effective limit. Assume separately attributable
    // additive increments that can coexist over the same interval,
    // including two independent recovery charges. Supply None for gaps,
    // dependence or possible double counting. IDs cannot prove these facts.
    pub(super) struct SeparateIncrements(pub [Position; 2]);

    #[must_use]
    pub(super) struct AncestorPair {
        originals: [Position; 2],
        first: Account,
    }

    #[derive(Clone, Copy, Debug, PartialEq, Eq)]
    pub(super) enum Demand {
        Within(u64),
        Exceeds(u64),
        Overflow,
    }

    #[must_use]
    #[derive(Debug, PartialEq, Eq)]
    pub(super) struct AncestorComparison {
        pub demand: Demand,
        pub quarantined: bool,
    }

    impl AncestorPair {
        // Bind once, before any observations. No later choice of account,
        // proposal, totals or clearance. Neither position can fund the other.
        pub(super) fn bind(
            earlier: Option<SeparateIncrements>,
            observed: [Position; 2],
            protection: [Protection; 2],
        ) -> Option<Self> {
            let SeparateIncrements(originals) = earlier?;
            let [left, right] = originals;
            let (a, b) = (left.scope, right.scope);
            let (g, h) = (a.grant, b.grant);
            if originals != observed || left.ancestor_generation != right.ancestor_generation
                || a.backing[1] != b.backing[1] || a.resource != b.resource || a.unit != b.unit
                || g.owner != h.owner || g.generation != h.generation
                || g.load.backing[1] != h.load.backing[1]
                || a.backing[0] == b.backing[0] || a.backing[0] == a.backing[1]
                || b.backing[0] == b.backing[1] || g.allocation == h.allocation
                || g.proposal.offer.request.original == h.proposal.offer.request.original
                || g.proposal.protection == h.proposal.protection
            {
                return None;
            }
            for l in [g.load, h.load] {
                if [l.prior, l.external, l.competing, l.ancestor_extra] != [0; 4] {
                    return None;
                }
            }

            // Check both original peaks individually. B remains an unsent
            // proposal. Keep only A's account for the entire history.
            let bind = |i: usize| {
                let s = originals[i].scope;
                Account::bind_with_recovery_scope(
                    s.grant, None, RequestBasis::BoundRequest,
                    Some(observed[i].scope.grant.proposal), protection[i], None, s,
                )
            };
            let first = bind(0);
            if first.cover != Cover::Matched || bind(1).cover != Cover::Matched {
                return None;
            }
            Some(Self { originals, first })
        }

        pub(super) fn local(&mut self, event: Event) {
            self.first.local(event);
        }

        pub(super) fn independent(&mut self, event: Independent) {
            self.first.independent(event);
        }

        pub(super) fn settlement(&mut self, proof: Settlement) {
            self.first.settlement(proof);
        }

        pub(super) fn restart(&mut self) {
            self.first.restart();
        }

        pub(super) fn observe_headroom(
            &mut self,
            link: Option<LimitLink>,
            reading: Option<Reading>,
        ) {
            self.first.observe_headroom(link, reading);
        }

        pub(super) fn observe_queue(&mut self, original: Option<(QueuedRight, QueueFact)>) {
            self.first.observe_queue(original);
        }

        #[cfg(test)]
        pub(super) fn evidence(&self) -> (&Account, [Position; 2]) {
            (&self.first, self.originals)
        }

        // Arithmetic only. Neither a bound nor absence of recorded
        // quarantine establishes eligibility, progress or authority.
        pub(super) fn compare(&self) -> AncestorComparison {
            let b = self.originals[1].scope.grant.load;
            let total = self.first.retained().and_then(|a| a[1].checked_add(b.required(false)?[1]));
            let demand = match total {
                Some(n) if n > b.backing[1] => Demand::Exceeds(n),
                Some(n) => Demand::Within(n),
                None => Demand::Overflow,
            };
            AncestorComparison { demand, quarantined: self.first.quarantined() }
        }
    }

    // Independent designation before either commitment. The half-open
    // interval covers the entire proposed coexistence of the two distinct
    // reservations. Neither execution overlap nor a B submission is implied.
    #[derive(Clone, Copy, PartialEq, Eq)]
    pub(super) struct JointScope {
        pub original: Id,
        pub positions: [Position; 2],
        pub constraint: Id,
        pub interval: (u64, u64),
    }

    #[derive(Clone, Copy)]
    pub(super) struct JointReading {
        pub original: Id,
        pub scope: JointScope,
        pub measure: Measure,
        pub units: u64,
    }

    // Per reading, for the proposal only. No result establishes historical
    // failure, adequate protection, progress or eligibility.
    #[must_use]
    #[derive(Debug, PartialEq, Eq)]
    pub(super) enum JointComparison {
        Incomparable,
        Overflow,
        Shortfall(u64),
        NoShortfall(u64),
    }

    #[must_use]
    pub(super) struct JointPair {
        pair: AncestorPair,
        earlier: Option<JointScope>,
        first_shortfall: Option<(Id, u64)>,
    }

    impl AncestorPair {
        // Supply None without independent earlier designation of one
        // enclosing constraint over both complete route populations.
        // Matching labels cannot establish separation or additivity.
        pub(super) fn bind_joint(
            earlier: Option<SeparateIncrements>,
            observed: [Position; 2],
            protection: [Protection; 2],
            joint: Option<JointScope>,
        ) -> Option<JointPair> {
            let pair = Self::bind(earlier, observed, protection)?;
            let [a, b] = observed.map(|p| p.scope);
            let earlier = joint.filter(|s| {
                s.positions == observed && s.interval.0 < s.interval.1
                    && a.constraint != b.constraint && a.routes != b.routes
            });
            Some(JointPair { pair, earlier, first_shortfall: None })
        }
    }

    impl JointPair {
        // Some requires independent immutable originals establishing the
        // effective hard total for this designation, the entire interval
        // and both complete populations. Check against all separately
        // preserved evidence, including past readings and omissions even
        // beyond the retained slots. Supply None if this is not established.
        // Findings are per reading and give no credit. A shortfall persists.
        pub(super) fn observe_recovery(
            &mut self,
            reading: Option<JointReading>,
        ) -> JointComparison {
            use JointComparison::*;
            let (Some(s), Some(r)) = (self.earlier, reading) else { return Incomparable };
            if r.scope != s || !matches!(r.measure, Measure::HardTotal)
                || s.original == s.constraint || [s.original, s.constraint].contains(&r.original)
                || matches!(self.first_shortfall, Some((id, n)) if id == r.original && n != r.units)
            {
                return Incomparable;
            }

            // Request, response, obligation, constraint, observation, protection,
            // backing and route originals share one reference space.
            let h = self.pair.first.history();
            let e = h.exposure();
            let further = match e.further {
                Some(Independent::Actionable(x) | Independent::Effect(x, _)) => Some(x),
                _ => None,
            };
            let (_, sends, reply) = h.accounting_history();
            let sent = match sends {
                Sends::One(x) | Sends::Repeated(x) => [x.offered, x.observed],
                Sends::Zero => [None; 2],
            };
            let replies = reply.map_or([None; 2], |x| [x.original, x.observed]);
            let [a, b] = self.pair.originals.map(|p| p.scope);
            for id in [s.constraint, s.original, r.original] {
                let alias = |o: &super::Offer| {
                    o.request.original == id || o.activation_constraint == id
                };
                if e.unresolved == Some(id)
                    || self.pair.first.headroom_conflict().map(|x| x.0) == Some(id)
                    || sent.iter().flatten().any(alias)
                    || [e.submission, e.effect, further].iter().flatten()
                        .any(|x| x.observation == id || x.offer.iter().any(alias))
                    || replies.iter().flatten().any(|x| {
                        x.request.original == id || x.response == id || x.obligations == Some(id)
                    })
                    || [a, b].iter().any(|p| {
                        let q = p.grant.proposal;
                        q.protection == Prior::Earlier(id) || alias(&q.offer)
                            || p.backing.contains(&id) || p.constraint == id || p.routes == id
                    })
                {
                    return Incomparable;
                }
            }

            // These amounts are already in ordinary demand. Settlement
            // leaves A's reservation intact and B is still unsent.
            match a.grant.load.recovery.checked_add(b.grant.load.recovery) {
                None => Overflow,
                Some(n) if n > r.units => {
                    self.first_shortfall.get_or_insert((r.original, r.units));
                    Shortfall(n)
                }
                Some(n) => NoShortfall(n),
            }
        }

        pub(super) fn first_shortfall(&self) -> Option<(Id, u64)> {
            self.first_shortfall
        }

        pub(super) fn pair(&self) -> &AncestorPair {
            &self.pair
        }

        pub(super) fn local(&mut self, event: Event) {
            self.pair.local(event);
        }

        pub(super) fn independent(&mut self, event: Independent) {
            self.pair.independent(event);
        }

        pub(super) fn settlement(&mut self, proof: Settlement) {
            self.pair.settlement(proof);
        }

        pub(super) fn restart(&mut self) {
            self.pair.restart();
        }

        pub(super) fn observe_headroom(
            &mut self,
            link: Option<LimitLink>,
            reading: Option<Reading>,
        ) {
            self.pair.observe_headroom(link, reading);
        }

        pub(super) fn observe_queue(&mut self, original: Option<(QueuedRight, QueueFact)>) {
            self.pair.observe_queue(original);
        }
    }
}

// Synthetic ci-recover startup only. Supply the earlier meaning of the
// offer's activation_constraint independently of both later accounts.
#[derive(Clone, Copy)]
struct RecoveryConstraint {
    offer: Offer,
    image: Id, // Required ci-recover image, no future process or invocation.
    properties: RecoveryProperties,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Principal {
    FixedUnprivileged(Id),
    Dynamic,
    Privileged,
}

// None means missing or incomparable for that particular property.
#[derive(Clone, Copy, Debug)]
struct RecoveryProperties {
    user: Option<Principal>,
    group: Option<Principal>,
    dedicated: Option<bool>,
    exclusive: Option<bool>, // No unexpected occupants of the dedicated identity.
    ambient_empty: Option<bool>,
    bounding_empty: Option<bool>,
    no_new_privileges: Option<bool>,
    no_workload_delegation: Option<bool>,
}

// Independent attribution to one original startup. The whole manager
// effect includes the actual offer and its request and association scope.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct StartupSource {
    effect: Act,
    job: Id,
    original: Id, // Reference to the original startup observation.
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Startup {
    source: StartupSource,
    // Actual identities, separately observed at this same startup.
    manager: Id,
    boot: Id,
    service: Id,
    invocation: Id,
    image: Id,
    executable: Id, // Original executable object, even at a reused path.
    main: Id, // Stable kernel process identity, even at a reused PID.
}

#[must_use]
#[derive(Debug, PartialEq, Eq)]
enum StartupComparison {
    SuppliedPropertiesMatch,
    Contradiction,
    Incomparable,
}

// One comparison only. Supply None for absent, dependent or incomparable
// accounts, including a lookup by name, path or PID alone. Preserve all
// originals separately. No authentication, activation or readiness follows.
fn compare_startup(
    history: &record::Record,
    earlier: Option<RecoveryConstraint>,
    original: Option<Startup>,
    effective: Option<(Startup, RecoveryProperties)>,
) -> StartupComparison {
    use StartupComparison::*;

    let Some(start) = original else { return Incomparable };
    let Some(offer) = start.source.effect.offer else { return Incomparable };
    // Restrict comparison to an unambiguous recorded commitment and an
    // independently identified effect and job. A reply supplies neither.
    let e = history.exposure();
    if history.assessment() != Assessment::ExactCommitment
        || e.effect != Some(start.source.effect)
        || e.first_job != Some(start.source.job)
        || !history.bound_recovery(offer)
    {
        return Incomparable;
    }

    // The bound request fixes manager and boot even without activation terms.
    // Attribute each further account before using any of its fields.
    let terms = earlier.filter(|t| t.offer == offer);
    let effective = effective.filter(|(actual, _)| actual.source == start.source);
    if start.manager != offer.request.manager
        || start.boot != offer.request.boot
        || matches!(terms, Some(t) if start.image != t.image)
        || matches!(effective, Some((actual, _)) if actual != start)
    {
        return Contradiction;
    }

    // The fixed minimum applies independently to each attributable account.
    let properties = [terms.map(|t| t.properties), effective.map(|(_, p)| p)];
    let mut missing = false;
    for p in properties.iter().flatten() {
        for principal in [p.user, p.group] {
            match principal {
                Some(Principal::FixedUnprivileged(_)) => {}
                Some(_) => return Contradiction,
                None => missing = true,
            }
        }
        for safeguard in [
            p.dedicated,
            p.exclusive,
            p.ambient_empty,
            p.bounding_empty,
            p.no_new_privileges,
            p.no_workload_delegation,
        ] {
            match safeguard {
                Some(true) => {}
                Some(false) => return Contradiction,
                None => missing = true,
            }
        }
    }

    let [Some(required), Some(observed)] = properties else { return Incomparable };
    for (a, b) in [(required.user, observed.user), (required.group, observed.group)] {
        if a.is_some() && b.is_some() && a != b {
            return Contradiction;
        }
    }
    if missing { Incomparable } else { SuppliedPropertiesMatch }
}

// One synthetic T -> ci-recover class 1 request. Only its reverse class 2
// response is in scope. The role designates the recovery main in this
// fixture, without naming a future process or verified peer association.
#[derive(Clone, Copy, PartialEq, Eq)]
struct RecoveryExchange {
    offer: Offer,
    request: Prior, // Earlier class 1 original, independent of the response.
    coordinator: Id,
    generation: Id, // Initiating connection generation.
    exchange: Id,
}

#[derive(Clone, Copy, PartialEq, Eq)]
struct Endpoint {
    object: Id, // Original recovery end, never a descriptor number.
    creation: Id, // Original creation event, even on reuse.
}

#[derive(Clone, Copy, Default)]
struct Connection {
    endpoint: Option<Endpoint>,
    creator: Option<Id>, // Stable original process at creation.
    credentials: Option<Id>, // Connection credentials in their namespace context.
}

#[derive(Clone, Copy)]
struct RecoveryBinding {
    exchange: RecoveryExchange,
    designated: Connection,
}

// Independently attribute each act to the exchange and startup source.
// Supply the actual startup identities and original endpoint at that act.
#[derive(Clone, Copy)]
struct BootstrapAct {
    exchange: RecoveryExchange,
    startup: Startup,
    endpoint: Option<Endpoint>,
}

#[derive(Clone, Copy)]
enum HandOff {
    HeldBy(Id), // Original recipient process observed in possession.
    NotDelivered, // Positive failure to reach the main. No claim about sends.
    Unknown,
}

#[derive(Clone, Copy)]
struct BootstrapSend {
    act: BootstrapAct,
    response: Id, // Original physical response, independent of its contents.
    sender: Option<Id>, // Stable exercising process, never inferred from possession.
    credentials_match_main: Option<bool>, // Separate comparison in context.
}

#[derive(Clone, Copy)]
struct BootstrapEvidence {
    created: Option<(RecoveryExchange, Connection)>,
    delivery: Option<(BootstrapAct, HandOff)>,
    // Independent target. Exchange alone cannot select a physical send.
    response: Option<(RecoveryExchange, Id)>,
    sent: Option<BootstrapSend>,
    retained: Option<(RecoveryExchange, Endpoint, Id)>,
}

impl BootstrapEvidence {
    // One extra holder, e.g. the launcher. None leaves custody unknown.
    fn retained_for(&self, binding: RecoveryBinding) -> Option<Id> {
        let (exchange, endpoint, holder) = self.retained?;
        (matches!(exchange.request, Prior::Earlier(_))
            && exchange == binding.exchange && Some(endpoint) == binding.designated.endpoint)
            .then_some(holder)
    }
}

#[must_use]
#[derive(Debug, PartialEq, Eq)]
enum BootstrapComparison {
    SuppliedFactsMatch,
    Contradiction,
    Incomparable,
}

impl BootstrapComparison {
    fn check<T: Eq>(&mut self, expected: Option<T>, actual: Option<T>) {
        match (expected, actual) {
            (Some(a), Some(b)) => {
                if a != b {
                    *self = Self::Contradiction;
                }
            }
            _ if *self == Self::SuppliedFactsMatch => *self = Self::Incomparable,
            _ => {}
        }
    }
}

// Supply None for missing, dependent or incomparable evidence, including
// labels, credentials alone and self-reports. Keep originals separately.
// No authentication, exclusive custody, closure or authority follows.
fn compare_bootstrap(
    history: &record::Record,
    earlier: Option<RecoveryConstraint>,
    original: Option<Startup>,
    effective: Option<(Startup, RecoveryProperties)>,
    binding: RecoveryBinding,
    evidence: &BootstrapEvidence,
) -> BootstrapComparison {
    use BootstrapComparison::*;

    let key = binding.exchange;
    if !matches!(key.request, Prior::Earlier(_)) || !history.bound_recovery(key.offer) {
        return Incomparable;
    }
    let mut result = SuppliedFactsMatch;
    let expected = binding.designated;
    let created = evidence.created.filter(|(k, _)| *k == key)
        .map(|(_, c)| c).unwrap_or_default();
    result.check(expected.creator, created.creator);
    result.check(expected.credentials, created.credentials);
    result.check(expected.endpoint, created.endpoint);
    if result == Contradiction {
        return result;
    }

    let Some(start) = original else { return Incomparable };
    let e = history.exposure();
    if history.assessment() != Assessment::ExactCommitment
        || e.effect != Some(start.source.effect)
        || e.first_job != Some(start.source.job)
        || start.source.effect.offer != Some(key.offer)
    {
        return Incomparable;
    }
    match compare_startup(history, earlier, original, effective) {
        StartupComparison::SuppliedPropertiesMatch => {}
        StartupComparison::Contradiction => return Contradiction,
        StartupComparison::Incomparable => result = Incomparable,
    }

    let related = |a: BootstrapAct| a.exchange == key && a.startup.source == start.source;
    let delivery = evidence.delivery.filter(|(a, _)| related(*a));
    let sent = evidence.sent.filter(|s| related(s.act)
        && evidence.response == Some((key, s.response)));
    // Keep comparing observed endpoints even if the designation has a gap.
    let mut endpoint = expected.endpoint.or(created.endpoint);
    for act in [delivery.map(|d| d.0), sent.map(|s| s.act)].iter().flatten() {
        result.check(Some(start), Some(act.startup));
        result.check(endpoint, act.endpoint);
        endpoint = endpoint.or(act.endpoint);
    }
    let holder = match delivery {
        Some((_, HandOff::NotDelivered)) => return Contradiction,
        Some((_, HandOff::HeldBy(process))) => Some(process),
        _ => None,
    };
    result.check(Some(start.main), holder);
    result.check(Some(start.main), sent.and_then(|s| s.sender));
    result.check(Some(true), sent.and_then(|s| s.credentials_match_main));
    result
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
    use super::{Act, Assessment::*, Independent, Rights};
    use Independent::{Actionable, Effect, OwnerLost};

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
            submitter: id(27),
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

    fn transfer() -> Act {
        Act {
            observation: id(28),
            submitter: Some(id(27)),
            offer: Some(offer()),
            when: Some((21, 23)),
            current: Some(id(14)),
            disposition: id(29),
            rights: Rights::Fixed(id(30)),
        }
    }

    fn consequence() -> Act {
        Act {
            observation: id(31),
            when: Some((50, 52)),
            current: None,
            disposition: id(32),
            ..transfer()
        }
    }

    fn submitted(act: Act) -> Record {
        let mut r = replay(BoundRequest, &[SendEntered]);
        r.independent(Actionable(act));
        r
    }

    #[test]
    fn identical_silence_can_hide_a_consumed_opportunity() {
        let mut possible = replay(BoundRequest, &[SendEntered]);
        let actual = submitted(transfer());
        assert_eq!(actual.response(), StopUncertain);
        assert_eq!(possible.response(), actual.response());
        assert_eq!(possible.assessment(), Unresolved);
        assert_eq!(actual.assessment(), ExactCommitment);
        assert_eq!(actual.exposure().submission, Some(transfer()));
        possible.observe(&JobAccepted);
        assert_eq!(possible.response(), ReportJobAcceptance);
        assert_eq!(possible.exposure().submission, None);
        possible.independent(Independent::Unresolved(id(33)));
        possible.independent(Actionable(transfer()));
        assert_eq!(possible.exposure().unresolved, Some(id(33)));
        assert_eq!(possible.assessment(), Unsupported);
    }

    #[test]
    fn bound_the_whole_submission_independently_of_entry() {
        for (expiry, limit) in [(25, 25), (40, 30)] {
            let p = Some(Proposal { expiry, ..proposal() });
            for when in [
                None,
                Some((20, 21)),
                Some((23, 21)),
                Some((21, limit)),
                Some((limit, limit)),
                Some((limit + 1, u64::MAX)),
                Some((21, limit - 1)),
            ] {
                let mut r = Record::bind(BoundRequest, p, p);
                r.observe(&SendEntered);
                let act = Act { when, ..transfer() };
                r.independent(Actionable(act));
                r.observe(&JobAccepted);
                assert_eq!(r.response(), ReportJobAcceptance);
                assert_eq!(r.exposure().submission, Some(act));
                let valid = when == Some((21, limit - 1));
                assert_eq!(r.assessment(), if valid { ExactCommitment } else { Unsupported });
            }
        }
    }

    #[test]
    fn only_the_exact_earlier_commitment_survives_owner_loss() {
        for loss in [None, Some(19), Some(22), Some(23), Some(24)] {
            let mut r = submitted(transfer());
            r.independent(OwnerLost(loss));
            r.independent(OwnerLost(Some(29)));
            r.independent(Effect(consequence(), None));
            assert_eq!(r.exposure().loss_bound, loss);
            assert_eq!(r.exposure().fixed, Some(id(30)));
            assert_eq!(r.exposure().effect, Some(consequence()));
            let valid = loss == Some(24);
            assert_eq!(r.assessment(), if valid { ExactCommitment } else { Unsupported });
        }
        let right = Rights::Discretion(id(34));
        for first in [transfer(), Act { rights: right, ..transfer() }] {
            let mut r = submitted(first);
            r.independent(OwnerLost(Some(24)));
            r.independent(Effect(Act { rights: right, ..consequence() }, None));
            assert_eq!(r.exposure().discretion, Some(id(34)));
            assert_eq!(r.assessment(), Unsupported);
        }
    }

    #[test]
    fn a_delayed_effect_cannot_claim_unspent_authority() {
        for current in [None, Some(id(14)), Some(id(39))] {
            let mut r = submitted(transfer());
            r.independent(OwnerLost(Some(24)));
            let actual = Act { current, ..consequence() };
            r.independent(Effect(actual, None));
            if current.is_none() {
                assert_eq!(r.assessment(), ExactCommitment);
                continue;
            }
            assert_eq!(r.assessment(), Unsupported);
            r.observe(&JobAccepted);
            assert_eq!(r.assessment(), Unsupported);
            r.independent(Effect(consequence(), None));
            assert_eq!(r.exposure().effect, Some(actual));
            assert_eq!(r.assessment(), Unsupported);
        }
    }

    #[test]
    fn an_identical_second_effect_alone_defeats_the_assessment() {
        let mut r = submitted(transfer());
        let effect = Effect(consequence(), None);
        r.independent(effect);
        assert_eq!(r.assessment(), ExactCommitment);
        r.independent(effect);
        assert!(!r.exposure().repeated_submission);
        assert!(r.exposure().repeated_effect);
        assert_eq!(r.exposure().further, Some(effect));
        assert_eq!(r.assessment(), Unsupported);
    }

    #[test]
    fn an_actual_job_can_contradict_prevention_or_rejection_in_either_order() {
        for before in [false, true] {
            for prevent in [false, true] {
                let (mut r, event, response) = if prevent {
                    (Record::new(BoundRequest), WithheldHere, ReportLocalPrevention)
                } else {
                    (submitted(transfer()), RequestRejected, StopOnRejection)
                };
                let job = Effect(consequence(), Some(id(35)));
                if before {
                    r.independent(job);
                }
                r.observe(&event);
                if !before {
                    r.independent(job);
                }
                assert_eq!(r.response(), response);
                if prevent {
                    assert_eq!(r.assessment(), Unresolved);
                    r.independent(Actionable(transfer()));
                }
                assert_eq!(r.assessment(), Unsupported);
                r.observe(&Interrupted);
                assert_eq!(r.exposure().withheld_here, prevent);
                assert_eq!(r.exposure().rejection_seen, !prevent);
                assert_eq!(r.exposure().first_job, Some(id(35)));
                assert_eq!(r.exposure().effect, Some(consequence()));
            }
        }
        let mut partial = submitted(transfer());
        partial.observe(&RequestRejected);
        partial.independent(Effect(consequence(), None));
        assert_eq!(partial.response(), StopOnRejection);
        assert_eq!(partial.assessment(), ExactCommitment);
    }

    #[test]
    fn no_later_entry_or_reply_can_supply_authority() {
        for mut r in [
            replay(MissingPriorEvidence, &[SendEntered]),
            replay(DependsOnThisService, &[SendEntered]),
            Record::new(BoundRequest),
        ] {
            r.independent(Actionable(transfer()));
            if r.sends() == Sends::Zero {
                r.observe(&SendEntered);
            }
            r.observe(&JobAccepted);
            r.independent(Effect(consequence(), Some(id(8))));
            assert_eq!(r.exposure().submission, Some(transfer()));
            assert_eq!(r.exposure().effect, Some(consequence()));
            assert_eq!(r.assessment(), Unsupported);
        }
        let bad = Offer { operation: Operation::Other, ..offer() };
        let p = Some(Proposal { offer: bad, ..proposal() });
        let mut r = Record::bind(BoundRequest, p, p);
        r.ingest(&Event::SendEntered(send_for(bad)));
        r.independent(Actionable(Act { offer: Some(bad), ..transfer() }));
        let effect = Act { offer: Some(bad), ..consequence() };
        r.independent(Effect(effect, None));
        assert_eq!(r.exposure().effect, Some(effect));
        assert_eq!(r.assessment(), Unsupported);

        for current in [None, Some(id(36))] {
            let mut r = submitted(Act { current, ..transfer() });
            r.observe(&JobAccepted);
            assert_eq!(r.assessment(), Unsupported);
        }
    }

    #[test]
    fn changed_actor_request_manager_or_generation_cannot_borrow_authority() {
        let a = transfer();
        let q = request();
        let x = id(37);
        let changed = |request| Act { offer: Some(Offer { request, ..offer() }), ..a };
        for other in [
            Act { submitter: None, ..a },
            Act { offer: None, ..a },
            Act { submitter: Some(x), ..a },
            Act { offer: Some(Offer { deadline: 31, ..offer() }), ..a },
            changed(Request { original: x, ..q }),
            changed(Request { correlation: x, ..q }),
            changed(Request { manager: x, ..q }),
            changed(Request { boot: x, ..q }),
            changed(Request { association: x, ..q }),
            changed(Request { generation: x, ..q }),
        ] {
            let mut r = submitted(other);
            assert!(r.exposure().unbound);
            assert_eq!(r.assessment(), Unsupported);
            r.independent(Actionable(a));
            assert!(r.exposure().matched_submission);
            assert_eq!(r.exposure().submission, Some(other));
            assert_eq!(r.assessment(), Unsupported);
            let mut s = submitted(a);
            let late = Act { offer: other.offer, submitter: other.submitter, ..consequence() };
            s.independent(Effect(late, None));
            assert!(s.exposure().unbound);
            assert_eq!(s.assessment(), Unsupported);
        }
    }

    #[test]
    fn replay_and_further_effects_never_displace_the_originals() {
        let mut r = submitted(transfer());
        r.independent(Actionable(transfer()));
        assert!(r.exposure().repeated_submission);
        assert_eq!(r.assessment(), Unsupported);
        r.independent(Effect(consequence(), None));
        r.independent(Effect(Act { rights: Rights::Unknown, ..consequence() }, None));
        r.independent(Actionable(Act { rights: Rights::Discretion(id(38)), ..transfer() }));
        let e = r.exposure();
        assert!(e.repeated_effect && e.overflow && e.unknown_rights);
        assert_eq!(e.further, Some(Actionable(transfer())));
        assert_eq!(e.discretion, Some(id(38)));
        assert_eq!(e.submission, Some(transfer()));
        assert_eq!(e.effect, Some(consequence()));
        assert_eq!(r.assessment(), Unsupported);
    }

    #[test]
    fn a_gap_never_proves_owner_loss_or_erases_exposure() {
        let failures: [fn(&mut Record); 3] = [
            |r| r.observe(&Interrupted),
            Record::mark_continuity_lost,
            Record::mark_recording_exhausted,
        ];
        for fail in failures {
            for before in [false, true] {
                let mut r = replay(BoundRequest, &[SendEntered]);
                if before {
                    fail(&mut r);
                }
                r.independent(Actionable(transfer()));
                if !before {
                    fail(&mut r);
                }
                assert_eq!(r.assessment(), Unsupported);
                r.observe(&JobAccepted);
                r.independent(Effect(consequence(), Some(id(8))));
                assert_eq!(r.response(), StopUncertain);
                assert_eq!(r.assessment(), Unsupported);
                assert!(!r.exposure().owner_lost);
                assert_eq!(r.exposure().submission, Some(transfer()));
                assert_eq!(r.exposure().effect, Some(consequence()));
                assert_eq!(r.sends(), Sends::One(send()));
                assert_eq!(r.first_reply(), Some(agreeing(accepted())));
            }
        }
    }

    use super::reservation::{Account, Cover, Fresh, Grant, Load, Protection, Settlement};

    fn grant() -> Grant {
        Grant {
            owner: id(40),
            allocation: id(41),
            generation: id(42),
            proposal: proposal(),
            load: Load {
                prior: 1,
                external: 2,
                working: 3,
                partial: 4,
                surviving: 5,
                recovery: 6,
                competing: 7,
                ancestor_extra: 8,
                backing: [28, 36],
            },
        }
    }

    fn account(g: Grant) -> Account {
        account_with(g, Some(constraint()))
    }

    fn account_with(g: Grant, terms: Option<RecoveryConstraint>) -> Account {
        Account::bind(g, terms, BoundRequest, Some(g.proposal), Protection::Earlier(g), None)
    }

    fn committed(g: Grant) -> Account {
        committed_with(g, Some(constraint()))
    }

    fn committed_with(g: Grant, terms: Option<RecoveryConstraint>) -> Account {
        let mut a = account_with(g, terms);
        a.local(Event::SendEntered(send()));
        a.independent(Actionable(transfer()));
        a
    }

    fn proof(g: Grant) -> Settlement {
        Settlement {
            grant: g,
            entry: send(),
            submission: transfer(),
            reply: None,
            effect: None,
            job: None,
            at: 45,
            independent: true,
            irreversible_disposal: true,
            external_copies_gone: true,
            rights_extinct: true,
        }
    }

    #[test]
    fn charge_both_constraints_before_entry() {
        let g = grant();
        let l = g.load;
        let a = account(g);
        assert_eq!(a.cover(), &Cover::Matched);
        assert!(!a.quarantined());
        assert_eq!(a.fresh(), Fresh::Outstanding);
        assert_eq!(a.retained(), Some([28, 36]));
        for load in [
            Load { backing: [27, 36], ..l },
            Load { backing: [28, 35], ..l },
            Load { partial: 5, ..l },
            Load { surviving: 6, ..l },
            Load { external: 3, ..l },
            Load { competing: 8, ..l },
            Load { recovery: 0, ..l },
        ] {
            let a = account(Grant { load, ..g });
            assert_eq!(a.cover(), &Cover::Insufficient);
            assert!(a.quarantined());
        }
        for load in [
            Load { prior: u64::MAX, ..l },
            Load { surviving: u64::MAX, ..l },
            Load { ancestor_extra: u64::MAX, ..l },
        ] {
            let a = account(Grant { load, ..g });
            assert_eq!(a.cover(), &Cover::Overflow);
            assert_eq!(a.retained(), None);
            assert!(a.quarantined());
        }
    }

    #[test]
    fn protection_is_fixed_before_the_history() {
        let g = grant();
        let x = id(43);
        let changed = Proposal { authority: Prior::Earlier(x), ..proposal() };
        let mut stale = g;
        stale.proposal.offer.request.generation = x;
        let check = |protection, proposed, expected| {
            let mut a = Account::bind(g, None, BoundRequest, proposed, protection, None);
            a.local(Event::SendEntered(send()));
            a.independent(Actionable(transfer()));
            a.settlement(proof(g));
            assert_eq!(a.cover(), &expected);
            assert!(a.quarantined());
            assert_eq!(a.retained(), Some([28, 36]));
        };
        check(Protection::Missing, Some(proposal()), Cover::Missing);
        check(Protection::Circular, Some(proposal()), Cover::Circular);
        check(Protection::Late, Some(proposal()), Cover::Late);
        check(Protection::Earlier(g), Some(changed), Cover::Changed);
        for other in [
            stale,
            Grant { owner: x, ..g },
            Grant { allocation: x, ..g },
            Grant { generation: x, ..g },
            Grant { proposal: changed, ..g },
            Grant { load: Load { recovery: 5, ..g.load }, ..g },
        ] {
            check(Protection::Earlier(other), Some(proposal()), Cover::Changed);
        }
    }

    #[test]
    fn spare_backing_cannot_duplicate_the_original_grant() {
        let mut g = grant();
        g.load.backing = [90, 99];
        let a = Account::bind(
            g, None, BoundRequest, Some(proposal()), Protection::Earlier(g), Some(id(15)),
        );
        assert_eq!(a.cover(), &Cover::Duplicate);
        assert!(a.quarantined());
        assert_eq!(a.retained(), Some([28, 36]));
        let mut b = committed(g);
        b.local(Event::SendEntered(send()));
        assert!(b.quarantined());
        assert_eq!(b.retained(), Some([28, 36]));
    }

    fn assert_quarantined_peak(a: &Account) {
        assert!(a.quarantined());
        assert_eq!(a.retained(), Some([28, 36]));
    }

    #[test]
    fn silence_interruption_and_partial_rejection_keep_the_peak() {
        let g = grant();
        let mut a = account(g);
        a.local(Event::SendEntered(send()));
        assert_eq!(a.history().assessment(), Unresolved);
        assert_eq!(a.retained(), Some([28, 36]));
        assert!(!a.quarantined());
        a.local(Event::Interrupted);
        assert_quarantined_peak(&a);
        a.independent(Effect(consequence(), None));
        assert_quarantined_peak(&a);
        let mut b = committed(g);
        b.local(Event::Reply(agreeing(rejected())));
        b.independent(Effect(consequence(), None));
        assert_eq!(b.history().response(), StopOnRejection);
        assert_eq!(b.history().assessment(), ExactCommitment);
        assert_eq!(b.retained(), Some([28, 36]));
        b.settlement(Settlement {
            reply: Some(agreeing(rejected())),
            effect: Some(consequence()),
            at: 53,
            ..proof(g)
        });
        assert_eq!(b.retained(), Some([16, 24]));
        assert_eq!(b.history().response(), StopOnRejection);
    }

    #[test]
    fn spare_capacity_never_lifts_quarantine() {
        let mut g = grant();
        g.load.backing = [90, 99];
        let mut a = committed(g);
        a.independent(OwnerLost(Some(24)));
        a.independent(Effect(consequence(), None));
        assert_eq!(a.history().assessment(), ExactCommitment);
        assert_eq!(a.retained(), Some([28, 36]));
        assert!(a.quarantined());
        a.settlement(Settlement { effect: Some(consequence()), at: 53, ..proof(g) });
        assert_eq!(a.retained(), Some([16, 24]));
        assert_eq!(a.fresh(), Fresh::Quarantined);
        for loss in [Account::restart, Account::recording_lost, Account::dispute] {
            for settled in [false, true] {
                let mut b = committed(g);
                if settled {
                    b.settlement(proof(g));
                    assert_eq!(b.retained(), Some([16, 24]));
                    assert_eq!(b.fresh(), Fresh::NeedsIndependentAssessment);
                }
                assert!(!b.quarantined());
                loss(&mut b);
                assert_quarantined_peak(&b);
                b.settlement(proof(g));
                assert_quarantined_peak(&b);
            }
        }
    }

    #[test]
    fn only_complete_current_original_disposal_and_extinction_count() {
        let g = grant();
        let s = proof(g);
        let x = id(44);
        for bad in [
            Settlement { grant: Grant { owner: x, ..g }, ..s },
            Settlement { grant: Grant { allocation: x, ..g }, ..s },
            Settlement { grant: Grant { generation: x, ..g }, ..s },
            Settlement { submission: Act { observation: x, ..transfer() }, ..s },
            Settlement { entry: missing(), ..s },
            Settlement { at: 23, ..s },
            Settlement { independent: false, ..s },
            Settlement { irreversible_disposal: false, ..s },
            Settlement { external_copies_gone: false, ..s },
            Settlement { rights_extinct: false, ..s },
        ] {
            for late in [false, true] {
                let mut a = committed(g);
                if late {
                    a.settlement(s);
                    assert_eq!(a.retained(), Some([16, 24]));
                }
                a.settlement(bad);
                assert!(a.quarantined());
                assert_eq!(a.retained(), Some([28, 36]));
                a.settlement(s);
                assert_eq!(a.retained(), Some([28, 36]));
                assert_eq!(a.history().assessment(), ExactCommitment);
            }
        }
    }

    #[test]
    fn delayed_creation_defeats_settlement_in_either_order() {
        let g = grant();
        let job = Some(id(8));
        let updated = Settlement { effect: Some(consequence()), job, at: 53, ..proof(g) };

        let mut late = committed(g);
        late.settlement(proof(g));
        assert_eq!(late.retained(), Some([16, 24]));
        late.independent(Effect(consequence(), job));
        assert_quarantined_peak(&late);
        late.settlement(updated);
        assert_quarantined_peak(&late);
        assert_eq!(late.history().assessment(), ExactCommitment);

        let observed = |effect| {
            let mut a = committed(g);
            a.independent(Effect(effect, job));
            assert_eq!(a.history().assessment(), ExactCommitment);
            assert!(!a.quarantined());
            assert_eq!(a.retained(), Some([28, 36]));
            a
        };
        let mut clean = observed(consequence());
        clean.settlement(updated);
        assert_eq!(clean.retained(), Some([16, 24]));
        assert_eq!(clean.fresh(), Fresh::NeedsIndependentAssessment);

        for (effect, evidence) in [
            (consequence(), proof(g)),
            (consequence(), Settlement { at: 52, ..updated }),
            (consequence(), Settlement { job: Some(id(45)), ..updated }),
            (Act { disposition: id(46), ..consequence() }, updated),
        ] {
            let mut a = observed(effect);
            a.settlement(evidence);
            assert_quarantined_peak(&a);
        }
    }

    use super::{Principal, RecoveryConstraint, RecoveryProperties, Startup, StartupSource};
    use super::{StartupComparison::*, compare_startup};

    fn properties() -> RecoveryProperties {
        RecoveryProperties {
            user: Some(Principal::FixedUnprivileged(id(47))),
            group: Some(Principal::FixedUnprivileged(id(48))),
            dedicated: Some(true),
            exclusive: Some(true),
            ambient_empty: Some(true),
            bounding_empty: Some(true),
            no_new_privileges: Some(true),
            no_workload_delegation: Some(true),
        }
    }

    fn constraint() -> RecoveryConstraint {
        RecoveryConstraint { offer: offer(), image: id(49), properties: properties() }
    }

    fn startup() -> Startup {
        Startup {
            source: StartupSource { effect: consequence(), job: id(8), original: id(50) },
            manager: id(3),
            boot: id(4),
            service: id(51),
            invocation: id(52),
            image: id(49),
            executable: id(53),
            main: id(54),
        }
    }

    fn with_effect() -> Record {
        let mut r = submitted(transfer());
        r.independent(Effect(consequence(), Some(id(8))));
        r
    }

    #[test]
    fn supplied_properties_can_match_without_a_reply_or_a_change_of_state() {
        let mut a = committed(grant());
        a.independent(Effect(consequence(), Some(id(8))));
        let before = a.retained();
        let r = a.history();
        let result = compare_startup(
            r, Some(constraint()), Some(startup()), Some((startup(), properties())),
        );
        assert_eq!(result, SuppliedPropertiesMatch);
        assert_eq!(r.response(), StopUncertain);
        assert_eq!(r.assessment(), ExactCommitment);
        assert_eq!(a.fresh(), Fresh::Outstanding);
        assert_eq!(a.retained(), before);
    }

    #[test]
    fn a_reply_cannot_fill_gaps_or_choose_between_effects() {
        let mut r = submitted(transfer());
        r.observe(&JobAccepted);
        let check = |r: &Record| {
            assert_eq!(r.response(), ReportJobAcceptance);
            let seen = Some((startup(), properties()));
            assert_eq!(compare_startup(r, Some(constraint()), Some(startup()), seen), Incomparable);
        };
        check(&r);
        r.independent(Effect(consequence(), None));
        check(&r);
        r.independent(Effect(consequence(), Some(id(8))));
        check(&r);
    }

    #[test]
    fn recycled_references_cannot_rebind_the_constraint_job_or_effect() {
        let r = with_effect();
        let t = constraint();
        let s = startup();
        let x = id(55);
        let q = request();
        let changed = |request| Offer { request, ..offer() };
        for offer in [
            changed(Request { original: x, ..q }),
            changed(Request { correlation: x, ..q }),
            changed(Request { manager: x, ..q }),
            changed(Request { boot: x, ..q }),
            changed(Request { association: x, ..q }),
            changed(Request { generation: x, ..q }),
            Offer { template: Template::CiRecover(x), ..offer() },
            Offer { activation_constraint: x, ..offer() },
        ] {
            let other = Some(RecoveryConstraint { offer, ..t });
            assert_eq!(compare_startup(&r, other, Some(s), Some((s, properties()))), Incomparable);
        }
        let effect = Act { observation: x, ..consequence() };
        for source in [
            StartupSource { job: x, ..s.source },
            StartupSource { effect, ..s.source },
            StartupSource { effect: Act { disposition: x, ..consequence() }, ..s.source },
        ] {
            let other = Startup { source, ..s };
            let seen = Some((other, properties()));
            assert_eq!(compare_startup(&r, Some(t), Some(s), seen), Incomparable);
            assert_eq!(compare_startup(&r, Some(t), Some(other), seen), Incomparable);
        }
    }

    #[test]
    fn a_substitution_at_the_original_startup_is_attributable() {
        let r = with_effect();
        let t = Some(constraint());
        let s = startup();
        let x = id(56);
        for actual in [
            Startup { manager: x, ..s },
            Startup { boot: x, ..s },
            Startup { image: x, ..s },
        ] {
            let seen = Some((actual, properties()));
            assert_eq!(compare_startup(&r, t, Some(s), seen), Contradiction);
            assert_eq!(compare_startup(&r, t, Some(actual), seen), Contradiction);
        }
        // Even if a name, path or PID is reused, the original references
        // must agree. The lookup labels themselves are omitted.
        for actual in [
            Startup { service: x, ..s },
            Startup { invocation: x, ..s },
            Startup { executable: x, ..s },
            Startup { main: x, ..s },
        ] {
            let seen = Some((actual, properties()));
            assert_eq!(compare_startup(&r, t, Some(s), seen), Contradiction);
        }
    }

    #[test]
    fn missing_accounts_and_unrelated_adverse_evidence_are_incomparable() {
        let r = with_effect();
        let t = Some(constraint());
        let s = startup();
        let seen = Some((s, properties()));
        assert_eq!(compare_startup(&r, None, Some(s), seen), Incomparable);
        assert_eq!(compare_startup(&r, t, None, seen), Incomparable);
        assert_eq!(compare_startup(&r, t, Some(s), None), Incomparable);
        let source = StartupSource { original: id(57), ..s.source };
        let other = Startup { source, ..s };
        let collision = RecoveryProperties { exclusive: Some(false), ..properties() };
        assert_eq!(compare_startup(&r, t, Some(s), Some((other, collision))), Incomparable);
    }

    fn safeguards(value: Option<bool>) -> [RecoveryProperties; 6] {
        let p = properties();
        [
            RecoveryProperties { dedicated: value, ..p },
            RecoveryProperties { exclusive: value, ..p },
            RecoveryProperties { ambient_empty: value, ..p },
            RecoveryProperties { bounding_empty: value, ..p },
            RecoveryProperties { no_new_privileges: value, ..p },
            RecoveryProperties { no_workload_delegation: value, ..p },
        ]
    }

    #[test]
    fn require_both_fixed_principals_and_every_safeguard_independently() {
        let r = with_effect();
        let check = |properties, observed| {
            let earlier = RecoveryConstraint { properties, ..constraint() };
            compare_startup(&r, Some(earlier), Some(startup()), Some((startup(), observed)))
        };
        let p = properties();
        let principals = |value| [
            RecoveryProperties { user: value, ..p },
            RecoveryProperties { group: value, ..p },
        ];
        for other in principals(Some(Principal::FixedUnprivileged(id(58)))) {
            assert_eq!(check(p, other), Contradiction);
            assert_eq!(check(other, p), Contradiction);
        }
        for bad in safeguards(Some(false)).iter().copied()
            .chain(principals(Some(Principal::Dynamic)))
            .chain(principals(Some(Principal::Privileged)))
        {
            assert_eq!(check(p, bad), Contradiction, "{bad:?}");
            assert_eq!(check(bad, p), Contradiction, "{bad:?}");
            assert_eq!(check(bad, bad), Contradiction, "{bad:?}");
        }
        for gap in safeguards(None).iter().copied().chain(principals(None)) {
            assert_eq!(check(p, gap), Incomparable, "{gap:?}");
            assert_eq!(check(gap, p), Incomparable, "{gap:?}");
            assert_eq!(check(gap, gap), Incomparable, "{gap:?}");
        }
        let collision = RecoveryProperties { exclusive: Some(false), group: None, ..p };
        assert_eq!(check(p, collision), Contradiction);
    }

    use super::{BootstrapAct, BootstrapComparison as B, BootstrapEvidence, BootstrapSend};
    use super::{Connection, Endpoint, HandOff, RecoveryBinding, RecoveryExchange, compare_bootstrap};

    fn binding() -> RecoveryBinding {
        RecoveryBinding {
            exchange: RecoveryExchange {
                offer: offer(),
                request: Prior::Earlier(id(59)),
                coordinator: id(60),
                generation: id(61),
                exchange: id(62),
            },
            designated: Connection {
                endpoint: Some(Endpoint { object: id(63), creation: id(64) }),
                creator: Some(id(65)),
                credentials: Some(id(66)),
            },
        }
    }

    fn bootstrap() -> BootstrapEvidence {
        let exchange = binding().exchange;
        let endpoint = Endpoint { object: id(63), creation: id(64) };
        let created = Connection {
            endpoint: Some(endpoint),
            creator: Some(id(65)),
            credentials: Some(id(66)),
        };
        let act = BootstrapAct { exchange, startup: startup(), endpoint: Some(endpoint) };
        BootstrapEvidence {
            created: Some((exchange, created)),
            delivery: Some((act, HandOff::HeldBy(id(54)))),
            response: Some((exchange, id(67))),
            sent: Some(BootstrapSend {
                act,
                response: id(67),
                sender: Some(id(54)),
                credentials_match_main: Some(true),
            }),
            retained: None,
        }
    }

    fn compare(b: RecoveryBinding, e: BootstrapEvidence) -> B {
        compare_bootstrap(
            &with_effect(), Some(constraint()), Some(startup()),
            Some((startup(), properties())), b, &e,
        )
    }

    #[test]
    fn a_distinct_creator_and_a_retained_copy_do_not_identify_the_sender() {
        let b = binding();
        let mut e = bootstrap();
        let launcher = b.designated.creator.unwrap();
        assert_ne!(launcher, startup().main);
        assert_eq!(compare(b, e), B::SuppliedFactsMatch);
        e.retained = Some((b.exchange, b.designated.endpoint.unwrap(), launcher));
        assert_eq!(e.retained_for(b), Some(launcher));
        assert_eq!(compare(b, e), B::SuppliedFactsMatch);

        // Same physical response, correct hand-off and matching credentials.
        e.sent.as_mut().unwrap().sender = Some(launcher);
        assert_eq!(compare(b, e), B::Contradiction);
        e.delivery = None;
        assert_eq!(compare(b, e), B::Contradiction);
    }

    #[test]
    fn a_manager_copy_supplies_neither_main_possession_nor_exercise() {
        let b = binding();
        let mut e = bootstrap();
        e.retained = Some((b.exchange, b.designated.endpoint.unwrap(), startup().manager));
        assert_eq!(e.retained_for(b), Some(startup().manager));
        assert_eq!(compare(b, BootstrapEvidence { delivery: None, ..e }), B::Incomparable);
        e.sent = None;
        assert_eq!(compare(b, e), B::Incomparable);
        e.delivery = None;
        assert_eq!(compare(b, e), B::Incomparable);
    }

    #[test]
    fn an_interruption_is_distinct_from_observed_non_delivery() {
        let b = binding();
        let mut e = bootstrap();
        let (act, _) = e.delivery.unwrap();
        for sent in [e.sent, None] {
            e.sent = sent;
            e.delivery = Some((act, HandOff::Unknown));
            assert_eq!(compare(b, e), B::Incomparable);
            e.delivery = Some((act, HandOff::NotDelivered));
            assert_eq!(compare(b, e), B::Contradiction);
        }
        e.delivery = Some((act, HandOff::HeldBy(id(68))));
        assert_eq!(compare(b, e), B::Contradiction);
    }

    #[test]
    fn substitutions_at_each_act_survive_gaps_elsewhere() {
        let b = binding();
        let e = bootstrap();
        let x = id(68);
        let c = b.designated;
        let p = c.endpoint.unwrap();
        for endpoint in [Endpoint { object: x, ..p }, Endpoint { creation: x, ..p }] {
            let mut changed = e;
            changed.created.as_mut().unwrap().1.endpoint = Some(endpoint);
            assert_eq!(compare(b, changed), B::Contradiction);
            let mut changed = BootstrapEvidence { sent: None, ..e };
            changed.delivery.as_mut().unwrap().0.endpoint = Some(endpoint);
            assert_eq!(compare(b, changed), B::Contradiction);
            let mut changed = BootstrapEvidence { created: None, ..e };
            changed.sent.as_mut().unwrap().act.endpoint = Some(endpoint);
            assert_eq!(compare(b, changed), B::Contradiction);
        }
        for created in [
            Connection { creator: Some(x), credentials: None, ..c },
            Connection { credentials: Some(x), endpoint: None, ..c },
        ] {
            let changed = BootstrapEvidence { created: Some((b.exchange, created)), ..e };
            assert_eq!(compare(b, changed), B::Contradiction);
        }
    }

    #[test]
    fn reused_labels_cannot_replace_original_process_evidence() {
        let b = binding();
        let e = bootstrap();
        let s = e.sent.unwrap();
        let a = startup();
        let x = id(68);
        for startup in [
            Startup { service: x, ..a },
            Startup { invocation: x, ..a },
            Startup { executable: x, ..a },
            Startup { main: x, ..a },
        ] {
            let act = BootstrapAct { startup, ..s.act };
            let sent = Some(BootstrapSend { act, ..s });
            assert_eq!(compare(b, BootstrapEvidence { sent, ..e }), B::Contradiction);
            let delivery = Some((act, HandOff::HeldBy(a.main)));
            assert_eq!(compare(b, BootstrapEvidence { delivery, ..e }), B::Contradiction);
        }
        for (sender, credentials_match_main, expected) in [
            (None, Some(true), B::Incomparable),
            (Some(a.main), None, B::Incomparable),
            (Some(x), None, B::Contradiction),
            (None, Some(false), B::Contradiction),
        ] {
            let sent = Some(BootstrapSend { sender, credentials_match_main, ..s });
            assert_eq!(compare(b, BootstrapEvidence { sent, ..e }), expected);
        }
    }

    #[test]
    fn unrelated_adverse_accounts_cannot_contradict_this_exchange() {
        let b = binding();
        let k = b.exchange;
        let e = bootstrap();
        let x = id(68);
        let mut wrong = e.sent.unwrap();
        wrong.sender = Some(x);
        for exchange in [
            RecoveryExchange { request: Prior::Earlier(x), ..k },
            RecoveryExchange { coordinator: x, ..k },
            RecoveryExchange { generation: x, ..k },
            RecoveryExchange { exchange: x, ..k },
        ] {
            let act = BootstrapAct { exchange, ..wrong.act };
            let sent = Some(BootstrapSend { act, ..wrong });
            assert_eq!(compare(b, BootstrapEvidence { sent, ..e }), B::Incomparable);
            let delivery = Some((act, HandOff::NotDelivered));
            assert_eq!(compare(b, BootstrapEvidence { delivery, ..e }), B::Incomparable);
            let created = Some((exchange, Connection { creator: Some(x), ..b.designated }));
            assert_eq!(compare(b, BootstrapEvidence { created, ..e }), B::Incomparable);
        }
        let sent = Some(BootstrapSend { response: x, ..wrong });
        assert_eq!(compare(b, BootstrapEvidence { sent, ..e }), B::Incomparable);
        wrong.act.startup.source.original = x;
        assert_eq!(compare(b, BootstrapEvidence { sent: Some(wrong), ..e }), B::Incomparable);
    }

    #[test]
    fn neither_agreement_nor_the_response_can_supply_an_earlier_original() {
        let b = binding();
        let e = bootstrap();
        let mut stale = b.exchange;
        stale.offer.request.generation = id(68);
        for exchange in [
            stale,
            RecoveryExchange { request: Prior::Missing, ..b.exchange },
            RecoveryExchange { request: Prior::Circular(id(67)), ..b.exchange },
        ] {
            let mut same = e;
            same.created.as_mut().unwrap().0 = exchange;
            same.delivery.as_mut().unwrap().0.exchange = exchange;
            same.response.as_mut().unwrap().0 = exchange;
            same.sent.as_mut().unwrap().act.exchange = exchange;
            assert_eq!(compare(RecoveryBinding { exchange, ..b }, same), B::Incomparable);
            same.created.as_mut().unwrap().1.creator = Some(id(68));
            assert_eq!(compare(RecoveryBinding { exchange, ..b }, same), B::Incomparable);
        }
        for missing in [
            BootstrapEvidence { created: None, ..e },
            BootstrapEvidence { response: None, ..e },
            BootstrapEvidence { sent: None, ..e },
            BootstrapEvidence { delivery: None, ..e },
        ] {
            assert_eq!(compare(b, missing), B::Incomparable);
        }
        let designated = Connection { creator: None, ..b.designated };
        assert_eq!(compare(RecoveryBinding { designated, ..b }, e), B::Incomparable);
    }

    #[test]
    fn a_creator_discrepancy_survives_missing_startup_and_later_disputes() {
        let b = binding();
        let e = bootstrap();
        let mut wrong = e;
        wrong.created.as_mut().unwrap().1.creator = Some(id(68));
        let mut unrelated = wrong;
        unrelated.created.as_mut().unwrap().0.exchange = id(69);
        let mut later = e;
        later.sent.as_mut().unwrap().sender = Some(id(68));
        later.delivery.as_mut().unwrap().1 = HandOff::NotDelivered;
        let check = |r: &Record, evidence: &BootstrapEvidence| {
            let seen = Some((startup(), properties()));
            compare_bootstrap(r, Some(constraint()), None, seen, b, evidence)
        };
        let mut repeated = with_effect();
        repeated.independent(Effect(consequence(), Some(id(8))));
        for r in [submitted(transfer()), with_effect(), repeated] {
            assert_eq!(check(&r, &e), B::Incomparable);
            assert_eq!(check(&r, &wrong), B::Contradiction);
            assert_eq!(check(&r, &unrelated), B::Incomparable);
            assert_eq!(check(&r, &later), B::Incomparable);
        }
        let earlier = Record::new(BoundRequest);
        assert_eq!(compare_bootstrap(&earlier, None, None, None, b, &wrong), B::Contradiction);
        let mut stale = proposal();
        stale.offer.request.generation = id(69);
        for r in [
            Record::new(MissingPriorEvidence),
            Record::new(DependsOnThisService),
            Record::bind(BoundRequest, None, Some(proposal())),
            Record::bind(BoundRequest, Some(stale), Some(proposal())),
        ] {
            assert_eq!(check(&r, &wrong), B::Incomparable);
        }
    }

    #[test]
    fn use_the_exact_record_and_startup_even_with_matching_bootstrap_accounts() {
        let b = binding();
        let mut e = bootstrap();
        let check = |r: &Record, observed, evidence: &BootstrapEvidence| {
            compare_bootstrap(r, Some(constraint()), Some(startup()), observed, b, evidence)
        };
        let seen = Some((startup(), properties()));
        let mut other = submitted(transfer());
        other.independent(Effect(Act { disposition: id(68), ..consequence() }, Some(id(8))));
        assert_eq!(check(&other, seen, &e), B::Incomparable);
        let mut r = submitted(transfer());
        r.observe(&JobAccepted);
        assert_eq!(check(&r, seen, &e), B::Incomparable);
        r.independent(Effect(consequence(), Some(id(8))));
        assert_eq!(check(&r, seen, &e), B::SuppliedFactsMatch);
        assert_eq!(check(&r, None, &e), B::Incomparable);
        let gap = Some((startup(), RecoveryProperties { group: None, ..properties() }));
        assert_eq!(check(&r, gap, &e), B::Incomparable);
        let bad = Some((startup(), RecoveryProperties { dedicated: Some(false), ..properties() }));
        assert_eq!(check(&r, bad, &BootstrapEvidence { sent: None, ..e }), B::Contradiction);
        e.sent.as_mut().unwrap().sender = Some(id(68));
        assert_eq!(check(&r, gap, &e), B::Contradiction);
        r.independent(Effect(consequence(), Some(id(8))));
        assert_eq!(check(&r, gap, &e), B::Incomparable);
    }

    use super::reservation::{Fact, Holding, Origin, Survival};

    fn origin() -> Origin {
        Origin {
            grant: grant(),
            exchange: binding().exchange,
            endpoint: Endpoint { object: id(63), creation: id(64) },
        }
    }

    fn launcher() -> Holding {
        Holding { holder: id(65), copy: id(70), at: 55 }
    }

    fn final_account() -> Settlement {
        Settlement { effect: Some(consequence()), job: Some(id(8)), at: 60, ..proof(grant()) }
    }

    fn startup_target() -> StartupSource {
        StartupSource { effect: consequence(), job: id(8), original: id(50) }
    }

    fn activated() -> Account {
        activated_with(Some(constraint()))
    }

    fn activated_with(terms: Option<RecoveryConstraint>) -> Account {
        let mut a = committed_with(grant(), terms);
        a.independent(Effect(consequence(), Some(id(8))));
        a.select_startup(startup_target());
        a
    }

    fn note(a: &mut Account, fact: Fact<'_>) {
        a.bootstrap(binding(), Some((origin(), fact)));
    }

    fn possession(a: &mut Account, h: Holding) {
        let mut e = bootstrap();
        e.retained = Some((origin().exchange, origin().endpoint, h.holder));
        note(a, Fact::Originals(&e, Some((h.copy, h.at))));
        assert_eq!(compare_bootstrap(
            a.history(), Some(constraint()), Some(startup()),
            Some((startup(), properties())), binding(), &e,
        ), B::SuppliedFactsMatch);
    }

    fn cleared(a: &mut Account) {
        note(a, Fact::Disposed(launcher(), 57));
        note(a, Fact::Extinct(launcher(), 58));
    }

    fn reduced(a: &Account) {
        assert_eq!(a.retained(), Some([16, 24]));
        assert_eq!(a.fresh(), Fresh::NeedsIndependentAssessment);
    }

    fn outstanding(a: &Account) {
        assert_eq!(a.retained(), Some([28, 36]));
        assert_eq!(a.fresh(), Fresh::Outstanding);
    }

    #[test]
    fn empty_observations_support_each_exact_settlement_in_either_order() {
        for [first, second] in [[60, 61], [61, 60]] {
            for at in [60, 61] {
                let mut a = activated();
                note(&mut a, Fact::Originals(&bootstrap(), None));
                note(&mut a, Fact::Empty(first));
                note(&mut a, Fact::Empty(second));
                let s = Settlement { at, ..final_account() };
                a.settlement(s);
                reduced(&a);
                note(&mut a, Fact::Empty(first));
                note(&mut a, Fact::Empty(59));
                a.settlement(s);
                reduced(&a);
            }
        }
    }

    #[test]
    fn only_a_bound_observation_can_support_the_selected_interior_time() {
        let s = final_account();
        for matched in [false, true] {
            let mut a = activated();
            note(&mut a, Fact::Originals(&bootstrap(), None));
            for at in [59, 62, 60, 61, 58, 62] {
                let mut o = origin();
                if !matched && at == s.at {
                    o.endpoint.creation = id(71);
                }
                a.bootstrap_for(binding(), Some((o, Fact::Empty(at))), Some(s.at));
            }
            a.settlement(s);
            if matched {
                reduced(&a);
            } else {
                outstanding(&a);
            }
            a.settlement(Settlement { at: 63, ..s });
            outstanding(&a);
            a.local(Event::Reply(agreeing(accepted())));
            assert_eq!(a.quarantined(), matched);
        }
    }

    #[test]
    fn identical_main_sender_does_not_settle_the_launcher_copy() {
        let h = launcher();
        for usable in [false, true] {
            let mut a = activated();
            possession(&mut a, h);
            if usable {
                note(&mut a, Fact::Survives(h.holder, h.copy, Survival::Usable));
            } else {
                cleared(&mut a);
            }
            outstanding(&a);
            a.settlement(final_account());
            if usable {
                assert_quarantined_peak(&a);
                assert_eq!(a.fresh(), Fresh::Quarantined);
            } else {
                reduced(&a);
            }
            assert_eq!(a.history().assessment(), ExactCommitment);
            assert_eq!(a.history().response(), StopUncertain);
            assert_eq!(a.history().exposure().effect, Some(consequence()));
            possession(&mut a, h); // Repeated reference to the original.
            if usable {
                assert_quarantined_peak(&a);
            } else {
                reduced(&a);
            }
        }
    }

    #[test]
    fn no_shortcut_from_missing_custody_or_a_missing_creation() {
        let mut a = activated();
        a.bootstrap(binding(), None);
        a.settlement(final_account());
        outstanding(&a);
        note(&mut a, Fact::Originals(&bootstrap(), None));
        a.settlement(final_account());
        outstanding(&a);
        note(&mut a, Fact::Empty(60));
        a.settlement(final_account());
        reduced(&a);

        let o = origin();
        let mut e = BootstrapEvidence { created: None, delivery: None, sent: None, ..bootstrap() };
        let reused = Endpoint { creation: id(71), ..o.endpoint };
        e.retained = Some((o.exchange, reused, id(65)));
        note(&mut a, Fact::Originals(&e, None));
        reduced(&a);
        e.retained = Some((o.exchange, o.endpoint, id(65)));
        note(&mut a, Fact::Originals(&e, None));
        assert_quarantined_peak(&a);

        let mut b = activated();
        let gap = BootstrapEvidence { created: None, ..bootstrap() };
        note(&mut b, Fact::Originals(&gap, None));
        note(&mut b, Fact::Empty(60));
        b.settlement(final_account());
        outstanding(&b);

        let mut c = activated();
        let mut e = bootstrap();
        e.retained = Some((origin().exchange, origin().endpoint, launcher().holder));
        note(&mut c, Fact::Originals(&e, None));
        cleared(&mut c);
        c.settlement(final_account());
        outstanding(&c);
    }

    #[test]
    fn both_independent_facts_must_cover_the_exact_acquisition_in_time() {
        let h = launcher();
        let x = id(71);
        for other in [
            Holding { holder: x, ..h },
            Holding { copy: x, ..h },
            Holding { at: 54, ..h },
            h,
        ] {
            for t in [55, 57, 60] {
                for disposal in [false, true] {
                    let mut a = activated();
                    possession(&mut a, h);
                    if disposal {
                        note(&mut a, Fact::Extinct(h, 58));
                        note(&mut a, Fact::Disposed(other, t));
                    } else {
                        note(&mut a, Fact::Disposed(h, 58));
                        note(&mut a, Fact::Extinct(other, t));
                    }
                    a.settlement(final_account());
                    if h == other && t == 57 {
                        reduced(&a);
                    } else {
                        outstanding(&a);
                    }
                }
            }
        }
    }

    #[test]
    fn unrelated_facts_neither_clear_nor_dispute_the_fixed_charge() {
        let o = origin();
        let k = o.exchange;
        let p = o.endpoint;
        let g = grant();
        let h = launcher();
        let x = id(71);
        let mut stale = k;
        stale.offer.request.generation = x;
        for other in [
            Origin { grant: Grant { owner: x, ..g }, ..o },
            Origin { grant: Grant { allocation: x, ..g }, ..o },
            Origin { grant: Grant { generation: x, ..g }, ..o },
            Origin { grant: Grant { load: Load { prior: 0, ..g.load }, ..g }, ..o },
            Origin { exchange: stale, ..o },
            Origin { exchange: RecoveryExchange { request: Prior::Earlier(x), ..k }, ..o },
            Origin { exchange: RecoveryExchange { coordinator: x, ..k }, ..o },
            Origin { exchange: RecoveryExchange { generation: x, ..k }, ..o },
            Origin { exchange: RecoveryExchange { exchange: x, ..k }, ..o },
            Origin { endpoint: Endpoint { object: x, ..p }, ..o },
            Origin { endpoint: Endpoint { creation: x, ..p }, ..o },
        ] {
            let mut a = activated();
            possession(&mut a, h);
            let changed = RecoveryBinding { exchange: other.exchange, ..binding() };
            for f in [Fact::Empty(60), Fact::Disposed(h, 57), Fact::Extinct(h, 58)] {
                a.bootstrap(changed, Some((other, f)));
            }
            a.settlement(final_account());
            outstanding(&a);
            cleared(&mut a);
            a.settlement(final_account());
            reduced(&a);
            let live = Fact::Survives(h.holder, h.copy, Survival::Delayed);
            a.bootstrap(changed, Some((other, live)));
            a.bootstrap(binding(), None);
            reduced(&a);
        }
    }

    #[test]
    fn no_self_binding_by_matching_accounts() {
        let k = binding().exchange;
        let mut stale = k;
        stale.offer.activation_constraint = id(71);
        for exchange in [
            stale,
            RecoveryExchange { request: Prior::Missing, ..k },
            RecoveryExchange { request: Prior::Circular(id(71)), ..k },
        ] {
            let mut a = activated();
            let b = RecoveryBinding { exchange, ..binding() };
            let o = Origin { exchange, ..origin() };
            let mut e = bootstrap();
            e.created.as_mut().unwrap().0 = exchange;
            a.bootstrap(b, Some((o, Fact::Originals(&e, None))));
            a.bootstrap(b, Some((o, Fact::Empty(60))));
            a.settlement(final_account());
            outstanding(&a);
        }
    }

    #[test]
    fn continuing_exposure_survives_either_order_and_a_favourable_suffix() {
        use Survival::*;
        let h = launcher();
        for how in [Usable, Constrained, Queued, Delayed, Restored] {
            for late in [false, true] {
                let mut a = activated();
                let fact = Fact::Survives(h.holder, h.copy, how);
                if late {
                    possession(&mut a, h);
                    cleared(&mut a);
                    a.settlement(final_account());
                    reduced(&a);
                    note(&mut a, fact);
                } else {
                    note(&mut a, fact);
                    possession(&mut a, h);
                    a.settlement(final_account());
                }
                assert_quarantined_peak(&a);
                cleared(&mut a);
                a.settlement(final_account());
                assert_quarantined_peak(&a);
                assert_eq!(a.history().assessment(), ExactCommitment);
            }
        }
    }

    #[test]
    fn a_queue_can_outlive_disposal_and_a_constrained_holder_can_lack_rights() {
        let h = launcher();
        let d = || Fact::Disposed(h, 57);
        let r = || Fact::Extinct(h, 58);
        for (how, compatible, contrary) in [
            (Survival::Queued, d(), r()),
            (Survival::Constrained, r(), d()),
        ] {
            let mut a = activated();
            possession(&mut a, h);
            note(&mut a, Fact::Survives(h.holder, h.copy, how));
            note(&mut a, compatible);
            outstanding(&a);
            note(&mut a, contrary);
            assert_quarantined_peak(&a);
        }
    }

    #[test]
    fn discovery_after_settlement_or_against_an_empty_account_restores_the_peak() {
        for scoped in [false, true] {
            let mut a = activated();
            if scoped {
                note(&mut a, Fact::Originals(&bootstrap(), None));
                note(&mut a, Fact::Empty(60));
            }
            a.settlement(final_account());
            reduced(&a);
            possession(&mut a, launcher());
            assert_quarantined_peak(&a);
            cleared(&mut a);
            a.settlement(final_account());
            assert_quarantined_peak(&a);
        }
        let mut a = activated();
        possession(&mut a, launcher());
        note(&mut a, Fact::Empty(60));
        assert_quarantined_peak(&a);
    }

    #[test]
    fn another_acquisition_exceeds_this_single_copy_account() {
        let h = launcher();
        for extra in [Holding { copy: id(71), ..h }, Holding { holder: id(3), ..h }] {
            for late in [false, true] {
                let mut a = activated();
                possession(&mut a, h);
                if late {
                    cleared(&mut a);
                    a.settlement(final_account());
                    reduced(&a);
                }
                possession(&mut a, extra);
                assert_quarantined_peak(&a);
                cleared(&mut a);
                a.settlement(final_account());
                assert_quarantined_peak(&a);
            }
        }
    }

    #[test]
    fn disposal_cannot_repair_a_broken_history() {
        for lose in [Account::restart, Account::recording_lost] {
            for late in [false, true] {
                let mut a = activated();
                possession(&mut a, launcher());
                if late {
                    cleared(&mut a);
                    a.settlement(final_account());
                    reduced(&a);
                }
                lose(&mut a);
                assert_quarantined_peak(&a);
                cleared(&mut a);
                a.settlement(final_account());
                assert_quarantined_peak(&a);
            }
        }
    }

    fn claimed_without_reduction() -> Account {
        let mut a = committed(grant());
        a.bootstrap(binding(), None);
        a.settlement(proof(grant()));
        outstanding(&a);
        a
    }

    fn settle_empty(a: &mut Account, s: Settlement) {
        note(a, Fact::Originals(&bootstrap(), None));
        note(a, Fact::Empty(s.at));
        a.settlement(s);
    }

    #[test]
    fn a_delayed_effect_disputes_even_an_uncredited_claim() {
        let mut a = claimed_without_reduction();
        a.independent(Effect(consequence(), Some(id(8))));
        assert_quarantined_peak(&a);
        assert_eq!(a.fresh(), Fresh::Quarantined);
        settle_empty(&mut a, final_account());
        assert_quarantined_peak(&a);
        assert_eq!(a.history().assessment(), ExactCommitment);
        assert_eq!(a.history().response(), StopUncertain);
        a.select_startup(startup_target());
        assert_eq!(observe_start(&mut a, startup()), B::SuppliedFactsMatch);
        assert_quarantined_peak(&a);
    }

    #[test]
    fn the_earliest_claim_controls_even_without_an_identified_job() {
        let cases: [((u64, u64), fn(&Account)); 5] = [
            ((44, 45), outstanding),
            ((45, 45), outstanding),
            ((45, 46), outstanding),
            ((44, 46), outstanding),
            ((46, 46), assert_quarantined_peak),
        ];
        for (when, check) in cases {
            for claims in [[45, 55], [55, 45]] {
                let mut a = committed(grant());
                a.bootstrap(binding(), None);
                for at in claims {
                    a.settlement(Settlement { at, ..proof(grant()) });
                    outstanding(&a);
                }
                let effect = Act { when: Some(when), ..consequence() };
                a.independent(Effect(effect, None));
                assert_eq!(a.history().assessment(), ExactCommitment);
                check(&a);
                for at in [60, 61] {
                    let s = Settlement { effect: Some(effect), at, ..proof(grant()) };
                    settle_empty(&mut a, s);
                    check(&a);
                }
                a.local(Event::Reply(agreeing(accepted())));
                assert_eq!(a.history().response(), ReportJobAcceptance);
                check(&a);
                a.independent(Effect(effect, None));
                assert_eq!(a.history().assessment(), Unsupported);
                assert_quarantined_peak(&a);
            }
        }
    }

    #[test]
    fn a_claim_after_the_effect_report_still_requires_strict_order() {
        for when in [(44, 45), (45, 45), (45, 46), (44, 46), (50, 52)] {
            let mut a = committed(grant());
            a.bootstrap(binding(), None);
            let effect = Act { when: Some(when), ..consequence() };
            a.independent(Effect(effect, Some(id(8))));
            outstanding(&a);
            let s = Settlement { effect: Some(effect), ..final_account() };
            a.settlement(Settlement { at: 45, ..s });
            assert_quarantined_peak(&a);
            settle_empty(&mut a, s);
            assert_quarantined_peak(&a);
            assert_eq!(a.history().assessment(), ExactCommitment);
        }
    }

    #[test]
    fn a_late_report_of_an_earlier_effect_still_needs_current_evidence() {
        for when in [(40, 42), (44, 44)] {
            let effect = Act { when: Some(when), ..consequence() };
            let s = Settlement { effect: Some(effect), ..final_account() };
            let mut a = claimed_without_reduction();
            a.independent(Effect(effect, s.job));
            outstanding(&a);
            note(&mut a, Fact::Originals(&bootstrap(), None));
            a.settlement(s);
            outstanding(&a);
            note(&mut a, Fact::Empty(60));
            outstanding(&a);
            a.settlement(s);
            reduced(&a);

            let mut b = committed(grant());
            b.settlement(proof(grant()));
            reduced(&b);
            b.independent(Effect(effect, s.job));
            assert_quarantined_peak(&b);
            b.settlement(s);
            assert_quarantined_peak(&b);
        }
    }

    #[test]
    fn invalid_effect_timing_remains_unsupported() {
        for when in [None, Some((46, 44)), Some((23, 45))] {
            let mut a = claimed_without_reduction();
            let effect = Act { when, ..consequence() };
            a.independent(Effect(effect, Some(id(8))));
            assert_eq!(a.history().assessment(), Unsupported);
            assert_quarantined_peak(&a);
            settle_empty(&mut a, Settlement { effect: Some(effect), ..final_account() });
            assert_quarantined_peak(&a);
        }
    }

    #[test]
    fn a_late_acceptance_alone_does_not_dispute_an_uncredited_claim() {
        let mut a = claimed_without_reduction();
        let reply = agreeing(accepted());
        a.local(Event::Reply(reply));
        assert_eq!(a.history().response(), ReportJobAcceptance);
        assert_eq!(a.history().exposure().effect, None);
        outstanding(&a);
        settle_empty(&mut a, Settlement { reply: Some(reply), at: 60, ..proof(grant()) });
        reduced(&a);
    }

    #[test]
    fn a_custody_gap_cannot_hide_a_reduction_from_a_late_effect() {
        for scoped in [false, true] {
            let mut a = committed(grant());
            let s = proof(grant());
            if scoped {
                note(&mut a, Fact::Originals(&bootstrap(), None));
                note(&mut a, Fact::Empty(60));
                a.settlement(Settlement { at: 60, ..s });
                reduced(&a);
                a.settlement(Settlement { at: 61, ..s });
            } else {
                a.settlement(s);
                reduced(&a);
                a.bootstrap(binding(), None);
            }
            outstanding(&a);
            a.independent(Effect(consequence(), Some(id(8))));
            assert_eq!(a.history().assessment(), ExactCommitment);
            assert_quarantined_peak(&a);
            for _ in 0..2 {
                note(&mut a, Fact::Originals(&bootstrap(), None));
                note(&mut a, Fact::Empty(60));
                a.settlement(final_account());
                assert_quarantined_peak(&a);
            }
        }
    }

    #[test]
    fn a_reply_after_a_gap_depends_on_actual_prior_reduction() {
        for prior in [false, true] {
            let mut a = activated();
            possession(&mut a, launcher());
            cleared(&mut a);
            let s = final_account();
            if prior {
                a.settlement(s);
                reduced(&a);
            }
            // Settlement at 58 lacks a strictly earlier extinction observation.
            a.settlement(Settlement { at: 58, ..s });
            outstanding(&a);
            let reply = agreeing(accepted());
            a.local(Event::Reply(reply));
            assert_eq!(a.history().response(), ReportJobAcceptance);
            assert_eq!(a.history().assessment(), ExactCommitment);
            assert_eq!(a.quarantined(), prior);
            for _ in 0..2 {
                cleared(&mut a);
                a.settlement(Settlement { reply: Some(reply), at: 61, ..s });
                if prior {
                    assert_quarantined_peak(&a);
                } else {
                    reduced(&a);
                }
            }
        }
    }

    fn retained_by(holder: Id) -> BootstrapEvidence {
        let mut e = bootstrap();
        e.retained = Some((origin().exchange, origin().endpoint, holder));
        e
    }

    #[test]
    fn repeated_acquisition_evidence_cannot_fill_a_possession_gap() {
        let h = launcher();
        let e = retained_by(h.holder);
        let known = Some((h.copy, h.at));
        for history in [[None, known, known], [known, None, known], [known; 3]] {
            let mut a = activated();
            for acquisition in history {
                note(&mut a, Fact::Originals(&e, acquisition));
            }
            cleared(&mut a);
            outstanding(&a);
            a.settlement(final_account());
            if history.contains(&None) {
                outstanding(&a);
            } else {
                reduced(&a);
            }
        }
    }

    #[test]
    fn a_gap_cannot_mask_conflicting_acquisitions() {
        let h = launcher();
        let e = retained_by(h.holder);
        let x = Some((h.copy, h.at));
        for y in [Some((id(71), h.at)), Some((h.copy, 54))] {
            for [first, next, last] in [
                [None, x, y], [None, y, x], [x, None, y], [y, None, x],
            ] {
                let mut a = activated();
                note(&mut a, Fact::Originals(&e, first));
                note(&mut a, Fact::Originals(&e, next));
                outstanding(&a);
                note(&mut a, Fact::Originals(&e, last));
                assert_quarantined_peak(&a);
                cleared(&mut a);
                a.settlement(final_account());
                assert_quarantined_peak(&a);
            }
        }
    }

    #[test]
    fn an_unidentified_copy_still_has_a_known_holder() {
        let h = launcher();
        let e = retained_by(h.holder);
        let other = retained_by(startup().manager);
        let gap = || Fact::Originals(&e, None);
        let known = || Fact::Originals(&other, Some((h.copy, h.at)));
        let live = || Fact::Survives(startup().manager, h.copy, Survival::Queued);
        for [first, second] in [
            [gap(), known()], [known(), gap()], [gap(), live()], [live(), gap()],
        ] {
            let mut a = activated();
            note(&mut a, first);
            outstanding(&a);
            note(&mut a, second);
            assert_quarantined_peak(&a);
        }
    }

    #[test]
    fn surviving_rights_and_known_copies_must_agree_in_either_order() {
        let h = launcher();
        let e = retained_by(h.holder);
        let known = || Fact::Originals(&e, Some((h.copy, h.at)));
        for how in [Survival::Constrained, Survival::Queued] {
            for copy in [h.copy, id(71)] {
                let live = || Fact::Survives(h.holder, copy, how);
                for [first, second] in [[live(), known()], [known(), live()]] {
                    let mut a = activated();
                    note(&mut a, Fact::Originals(&e, None));
                    note(&mut a, first);
                    outstanding(&a);
                    note(&mut a, second);
                    if copy == h.copy {
                        outstanding(&a);
                        cleared(&mut a);
                        outstanding(&a);
                    } else {
                        assert_quarantined_peak(&a);
                    }
                    a.settlement(final_account());
                    assert_quarantined_peak(&a);
                }
            }
        }
    }

    #[test]
    fn unrelated_acquisitions_neither_set_nor_contradict_the_known_copy() {
        let h = launcher();
        let e = retained_by(h.holder);
        let o = origin();
        let mut other = o;
        other.grant.generation = id(71);
        let stale = Endpoint { creation: id(71), ..o.endpoint };
        let invalid = RecoveryExchange { request: Prior::Missing, ..o.exchange };
        let mut a = activated();
        note(&mut a, Fact::Originals(&e, None));
        for _ in 0..2 {
            for (source, retained) in [
                (other, e.retained),
                (o, Some((o.exchange, stale, h.holder))),
                (o, Some((invalid, o.endpoint, h.holder))),
                (o, None),
            ] {
                let unrelated = BootstrapEvidence { retained, ..e };
                let fact = Fact::Originals(&unrelated, Some((id(71), h.at)));
                a.bootstrap(binding(), Some((source, fact)));
            }
            possession(&mut a, h);
            outstanding(&a);
        }
        possession(&mut a, Holding { copy: id(71), ..h });
        assert_quarantined_peak(&a);
    }

    use super::reservation::Sighting::{LiveRight, Possession};

    #[test]
    fn sightings_cannot_supply_or_repair_an_acquisition() {
        let h = launcher();
        for gap in [false, true] {
            let mut a = activated();
            note(&mut a, Fact::Originals(&bootstrap(), None));
            if gap {
                note(&mut a, Fact::Originals(&retained_by(h.holder), None));
            }
            note(&mut a, Fact::Sighted(h, Possession, Some(56)));
            note(&mut a, Fact::Sighted(h, LiveRight, Some(56)));
            cleared(&mut a);
            a.settlement(final_account());
            outstanding(&a);
            possession(&mut a, h);
            a.settlement(final_account());
            outstanding(&a); // Neither termination was accepted before acquisition.
            cleared(&mut a);
            a.settlement(final_account());
            if gap {
                outstanding(&a);
            } else {
                reduced(&a);
            }
        }
    }

    #[test]
    fn each_exposure_can_outlast_the_other_termination() {
        let h = launcher();
        for (what, disposal, extinction) in [(Possession, 59, 57), (LiveRight, 57, 59)] {
            let mut a = activated();
            note(&mut a, Fact::Sighted(h, what, Some(58)));
            possession(&mut a, h);
            note(&mut a, Fact::Disposed(h, disposal));
            note(&mut a, Fact::Extinct(h, extinction));
            a.settlement(final_account());
            reduced(&a);
            for at in [h.at, 56, 58, 57, 58] {
                note(&mut a, Fact::Sighted(h, what, Some(at)));
                reduced(&a);
            }
            a.settlement(final_account());
            reduced(&a);
        }
    }

    #[test]
    fn one_irreversible_claim_suffices_in_either_arrival_order() {
        let h = launcher();
        for (what, other) in [(Possession, LiveRight), (LiveRight, Possession)] {
            let claim = |at| match what {
                Possession => Fact::Disposed(h, at),
                LiveRight => Fact::Extinct(h, at),
            };
            let mut a = activated();
            for at in [Some(56), Some(58), None, Some(57), Some(56)] {
                note(&mut a, Fact::Sighted(h, what, at));
                outstanding(&a);
            }
            note(&mut a, Fact::Sighted(h, other, Some(59)));
            possession(&mut a, h);
            outstanding(&a);
            note(&mut a, claim(57));
            assert_quarantined_peak(&a);

            let mut b = activated();
            possession(&mut b, h);
            note(&mut b, claim(57));
            note(&mut b, claim(59));
            outstanding(&b);
            note(&mut b, Fact::Sighted(h, what, Some(58)));
            assert_quarantined_peak(&b);
        }
    }

    #[test]
    fn an_earlier_end_rechecks_provisional_settlement() {
        let h = launcher();
        let outcomes: [(u64, fn(&Account)); 3] = [
            (56, reduced),
            (57, outstanding),
            (58, assert_quarantined_peak),
        ];
        for (seen, check) in outcomes {
            for (what, disposal, extinction, earlier) in [
                (Possession, 59, 57, Fact::Disposed(h, 57)),
                (LiveRight, 57, 59, Fact::Extinct(h, 57)),
            ] {
                let mut a = activated();
                assert_eq!(observe_start(&mut a, startup()), B::SuppliedFactsMatch);
                possession(&mut a, h);
                note(&mut a, Fact::Disposed(h, disposal));
                note(&mut a, Fact::Extinct(h, extinction));
                note(&mut a, Fact::Sighted(h, what, Some(seen)));
                a.settlement(final_account());
                reduced(&a);
                note(&mut a, earlier);
                check(&a);

                note(&mut a, Fact::Sighted(h, what, Some(56)));
                note(&mut a, Fact::Disposed(h, 59));
                note(&mut a, Fact::Extinct(h, 59));
                a.settlement(final_account());
                check(&a);
                assert_eq!(observe_start(&mut a, startup()), B::SuppliedFactsMatch);
                assert_eq!(a.history().assessment(), ExactCommitment);
                assert_eq!(a.history().response(), StopUncertain);
            }
        }
    }

    #[test]
    fn uncertainty_and_repeats_cannot_hide_a_conflict_in_any_arrival_order() {
        let h = launcher();
        for what in [Possession, LiveRight] {
            let end = |at| match what {
                Possession => Fact::Disposed(h, at),
                LiveRight => Fact::Extinct(h, at),
            };
            let seen = || Fact::Sighted(h, what, Some(58));
            for [left, right] in [[59, 57], [57, 59]] {
                for [first, next, last] in [
                    [seen(), end(left), end(right)],
                    [end(left), seen(), end(right)],
                    [end(left), end(right), seen()],
                ] {
                    let mut a = activated();
                    possession(&mut a, h);
                    note(&mut a, first);
                    note(&mut a, Fact::Sighted(h, what, None));
                    outstanding(&a);
                    note(&mut a, next);
                    note(&mut a, Fact::Sighted(h, what, Some(56)));
                    note(&mut a, end(59));
                    note(&mut a, last);
                    assert_quarantined_peak(&a);
                }
            }
        }
    }

    #[test]
    fn a_later_report_cannot_bring_settlement_forward() {
        let h = launcher();
        for (disposal, extinction) in [(61, 58), (57, 61)] {
            let mut a = activated();
            possession(&mut a, h);
            note(&mut a, Fact::Disposed(h, disposal));
            note(&mut a, Fact::Extinct(h, extinction));
            cleared(&mut a);
            for at in [60, 61] {
                a.settlement(Settlement { at, ..final_account() });
                outstanding(&a);
            }
            note(&mut a, Fact::Disposed(h, 63));
            note(&mut a, Fact::Extinct(h, 63));
            a.settlement(Settlement { at: 62, ..final_account() });
            reduced(&a);
        }
    }

    #[test]
    fn only_valid_ends_for_the_known_holding_can_dispute_a_reduction() {
        let h = launcher();
        let o = origin();
        let x = id(75);
        let mut a = activated();
        cleared(&mut a); // No acquisition yet.
        possession(&mut a, h);
        for what in [Possession, LiveRight] {
            note(&mut a, Fact::Sighted(h, what, Some(58)));
        }
        note(&mut a, Fact::Disposed(h, 59));
        note(&mut a, Fact::Extinct(h, 59));
        a.settlement(final_account());
        reduced(&a);
        for (source, copy, at) in [
            (Origin { grant: Grant { generation: x, ..o.grant }, ..o }, h, 57),
            (Origin { exchange: RecoveryExchange { generation: x, ..o.exchange }, ..o }, h, 57),
            (Origin { endpoint: Endpoint { creation: x, ..o.endpoint }, ..o }, h, 57),
            (o, Holding { holder: x, ..h }, 57),
            (o, Holding { copy: x, ..h }, 57),
            (o, Holding { at: 54, ..h }, 57),
            (o, h, 54),
            (o, h, h.at),
        ] {
            for fact in [Fact::Disposed(copy, at), Fact::Extinct(copy, at)] {
                a.bootstrap(binding(), Some((source, fact)));
                reduced(&a);
            }
        }
    }

    #[test]
    fn late_discovery_disputes_disposal_or_extinction_without_changing_startup() {
        let h = launcher();
        let s = startup();
        for what in [Possession, LiveRight] {
            let mut a = activated();
            assert_eq!(observe_start(&mut a, s), B::SuppliedFactsMatch);
            possession(&mut a, h);
            cleared(&mut a);
            a.settlement(final_account());
            note(&mut a, Fact::Sighted(h, what, Some(56)));
            reduced(&a);
            let other = Startup { main: id(75), ..s };
            let fact = Fact::Sighted(h, what, Some(59));
            let result = a.observe_bootstrap(binding(), Some((origin(), fact)), Some(other), None);
            assert_eq!(result, B::Incomparable);
            assert_quarantined_peak(&a);
            a.bootstrap(binding(), None);
            note(&mut a, Fact::Sighted(h, what, Some(56)));
            note(&mut a, Fact::Disposed(h, 61));
            note(&mut a, Fact::Extinct(h, 61));
            a.settlement(Settlement { at: 62, ..final_account() });
            assert_quarantined_peak(&a);
            assert_eq!(observe_start(&mut a, s), B::SuppliedFactsMatch);
            assert_eq!(a.history().assessment(), ExactCommitment);
            assert_eq!(a.history().response(), StopUncertain);
        }
    }

    #[test]
    fn uncertain_order_keeps_the_peak_and_the_history_of_reduction() {
        let h = launcher();
        for (what, end) in [(Possession, 57), (LiveRight, 58)] {
            for at in [None, Some(end)] {
                for prior in [false, true] {
                    let mut a = activated();
                    if prior {
                        possession(&mut a, h);
                        cleared(&mut a);
                        a.settlement(final_account());
                        reduced(&a);
                    }
                    note(&mut a, Fact::Sighted(h, what, at));
                    outstanding(&a);
                    note(&mut a, Fact::Sighted(h, what, Some(56)));
                    possession(&mut a, h);
                    cleared(&mut a);
                    a.settlement(final_account());
                    outstanding(&a);
                    note(&mut a, Fact::Disposed(h, 59));
                    note(&mut a, Fact::Extinct(h, 59));
                    a.settlement(final_account());
                    outstanding(&a);
                    a.local(Event::Reply(agreeing(accepted())));
                    assert_eq!(a.history().response(), ReportJobAcceptance);
                    assert_eq!(a.quarantined(), prior);
                    assert_eq!(a.retained(), Some([28, 36]));
                }
            }
        }
    }

    #[test]
    fn a_sighting_before_its_own_acquisition_is_impossible() {
        let h = launcher();
        for what in [Possession, LiveRight] {
            let mut a = activated();
            note(&mut a, Fact::Sighted(h, what, Some(56)));
            outstanding(&a);
            note(&mut a, Fact::Sighted(h, what, Some(54)));
            assert_quarantined_peak(&a);
            possession(&mut a, h);
            cleared(&mut a);
            a.settlement(final_account());
            assert_quarantined_peak(&a);
        }
    }

    #[test]
    fn sightings_must_agree_with_each_other_and_every_known_acquisition_field() {
        let h = launcher();
        let e = retained_by(h.holder);
        let known = || Fact::Originals(&e, Some((h.copy, h.at)));
        let right = || Fact::Sighted(h, LiveRight, Some(56));
        for other in [
            Holding { holder: id(75), ..h },
            Holding { copy: id(75), ..h },
            Holding { at: 54, ..h },
        ] {
            let seen = || Fact::Sighted(other, Possession, Some(56));
            for [first, last] in [
                [known(), seen()], [seen(), known()], [right(), seen()], [seen(), right()],
            ] {
                let mut a = activated();
                note(&mut a, first);
                outstanding(&a);
                a.bootstrap(binding(), None);
                note(&mut a, last);
                assert_quarantined_peak(&a);
            }
            let mut a = activated();
            note(&mut a, Fact::Originals(&e, None));
            note(&mut a, known());
            outstanding(&a);
            note(&mut a, seen());
            assert_quarantined_peak(&a);
        }
    }

    #[test]
    fn partial_custody_and_survivors_constrain_even_unordered_sightings() {
        let h = launcher();
        let e = retained_by(h.holder);
        let gap = || Fact::Originals(&e, None);
        let queued = || Fact::Survives(h.holder, h.copy, Survival::Queued);
        let seen = |holding| Fact::Sighted(holding, Possession, None);
        let holder = Holding { holder: id(75), ..h };
        let copy = Holding { copy: id(75), ..h };
        for [first, last] in [
            [gap(), seen(holder)], [seen(holder), gap()],
            [queued(), seen(copy)], [seen(copy), queued()],
            [queued(), seen(holder)], [seen(holder), queued()],
        ] {
            let mut a = activated();
            note(&mut a, first);
            outstanding(&a);
            note(&mut a, last);
            assert_quarantined_peak(&a);
        }
        let mut a = activated();
        note(&mut a, seen(h));
        note(&mut a, queued());
        outstanding(&a);
        a.settlement(final_account());
        assert_quarantined_peak(&a);
    }

    #[test]
    fn historical_exposure_disputes_empty_and_previously_unscoped_reductions() {
        for what in [Possession, LiveRight] {
            let seen = || Fact::Sighted(launcher(), what, Some(56));
            let mut a = activated();
            note(&mut a, seen());
            outstanding(&a);
            note(&mut a, Fact::Empty(60));
            assert_quarantined_peak(&a);

            for scoped in [false, true] {
                let mut a = activated();
                if scoped {
                    note(&mut a, Fact::Originals(&bootstrap(), None));
                    note(&mut a, Fact::Empty(60));
                }
                a.settlement(final_account());
                reduced(&a);
                a.bootstrap(binding(), None);
                note(&mut a, seen());
                assert_quarantined_peak(&a);
            }
        }
    }

    #[test]
    fn foreign_sightings_neither_select_a_holding_nor_dispute_a_reduction() {
        let h = launcher();
        let o = origin();
        let x = id(75);
        for other in [
            Origin { grant: Grant { generation: x, ..o.grant }, ..o },
            Origin { exchange: RecoveryExchange { generation: x, ..o.exchange }, ..o },
            Origin { endpoint: Endpoint { creation: x, ..o.endpoint }, ..o },
        ] {
            let mut a = activated();
            let wrong = Holding { copy: x, ..h };
            let fact = Fact::Sighted(wrong, Possession, None);
            a.bootstrap(binding(), Some((other, fact)));
            possession(&mut a, h);
            cleared(&mut a);
            a.settlement(final_account());
            reduced(&a);
            let changed = RecoveryBinding { exchange: other.exchange, ..binding() };
            let late = Fact::Sighted(h, LiveRight, Some(59));
            a.bootstrap_for(changed, Some((other, late)), Some(60));
            reduced(&a);
        }
    }

    #[test]
    fn an_uncredited_settlement_already_covers_both_routes() {
        let h = launcher();
        for (what, other_end, own_end) in [
            (LiveRight, Fact::Disposed(h, 56), Fact::Extinct(h, 59)),
            (Possession, Fact::Extinct(h, 56), Fact::Disposed(h, 59)),
        ] {
            let mut a = activated();
            possession(&mut a, h);
            note(&mut a, other_end);
            a.settlement(Settlement { at: 57, ..final_account() });
            outstanding(&a);
            note(&mut a, Fact::Sighted(h, what, Some(58)));
            assert_quarantined_peak(&a);
            assert_eq!(a.fresh(), Fresh::Quarantined);
            note(&mut a, own_end);
            a.settlement(final_account());
            assert_quarantined_peak(&a);
            assert_eq!(a.history().assessment(), ExactCommitment);
            assert_eq!(a.history().response(), StopUncertain);
            assert_eq!(observe_start(&mut a, startup()), B::SuppliedFactsMatch);
        }
    }

    #[test]
    fn the_first_known_acquisition_challenges_settlement_even_after_a_gap() {
        let h = Holding { at: 58, ..launcher() };
        let claim = Settlement { at: 57, ..final_account() };
        for gap in [false, true] {
            for claim_first in [false, true] {
                let mut a = activated();
                a.bootstrap(binding(), None);
                if claim_first {
                    a.settlement(claim);
                }
                if gap {
                    note(&mut a, Fact::Originals(&retained_by(h.holder), None));
                }
                outstanding(&a);
                possession(&mut a, h);
                if !claim_first {
                    outstanding(&a);
                    a.settlement(claim);
                }
                assert_quarantined_peak(&a);
                note(&mut a, Fact::Disposed(h, 59));
                note(&mut a, Fact::Extinct(h, 59));
                a.settlement(final_account());
                assert_quarantined_peak(&a);
            }
        }
    }

    #[test]
    fn a_late_claim_or_sighting_can_overturn_a_provisional_reduction() {
        let h = launcher();
        let claim = Settlement { at: 57, ..final_account() };
        for what in [Possession, LiveRight] {
            for claim_first in [false, true] {
                let mut a = activated();
                possession(&mut a, h);
                a.settlement(final_account());
                outstanding(&a);
                if claim_first {
                    a.settlement(claim);
                } else {
                    note(&mut a, Fact::Sighted(h, what, Some(58)));
                }
                outstanding(&a);
                note(&mut a, Fact::Disposed(h, 59));
                note(&mut a, Fact::Extinct(h, 59));
                for _ in 0..2 {
                    note(&mut a, Fact::Sighted(h, what, Some(56)));
                    a.settlement(final_account());
                    reduced(&a);
                }
                if claim_first {
                    note(&mut a, Fact::Sighted(h, what, Some(58)));
                } else {
                    a.settlement(claim);
                }
                assert_quarantined_peak(&a);
                a.settlement(final_account());
                assert_quarantined_peak(&a);
            }
        }
    }

    #[test]
    fn uncertain_sightings_at_settlement_cannot_hide_a_later_exposure() {
        let h = launcher();
        let claim = Settlement { at: 57, ..final_account() };
        for (what, other) in [(Possession, LiveRight), (LiveRight, Possession)] {
            for at in [None, Some(57)] {
                let mut a = activated();
                a.bootstrap(binding(), None);
                a.settlement(claim);
                note(&mut a, Fact::Sighted(h, what, at));
                outstanding(&a);
                possession(&mut a, h);
                note(&mut a, Fact::Disposed(h, 59));
                note(&mut a, Fact::Extinct(h, 59));
                a.settlement(final_account());
                outstanding(&a);
                note(&mut a, Fact::Sighted(h, other, Some(58)));
                assert_quarantined_peak(&a);

                let mut b = activated();
                note(&mut b, Fact::Sighted(h, other, Some(58)));
                note(&mut b, Fact::Sighted(h, what, at));
                note(&mut b, Fact::Sighted(h, other, Some(56)));
                outstanding(&b);
                b.settlement(claim);
                assert_quarantined_peak(&b);
            }
        }
    }

    #[test]
    fn an_earlier_claim_rechecks_acquisition_without_a_sighting() {
        let outcomes: [(u64, fn(&Account)); 3] = [
            (56, reduced),
            (57, outstanding),
            (58, assert_quarantined_peak),
        ];
        for (at, check) in outcomes {
            let h = Holding { at, ..launcher() };
            let mut a = activated();
            possession(&mut a, h);
            note(&mut a, Fact::Disposed(h, 59));
            note(&mut a, Fact::Extinct(h, 59));
            a.settlement(final_account());
            reduced(&a);
            a.settlement(Settlement { at: 57, ..final_account() });
            if at == 58 {
                assert_quarantined_peak(&a);
            } else {
                outstanding(&a);
            }
            a.settlement(final_account());
            check(&a);
        }
    }

    #[test]
    fn earlier_exposure_still_needs_both_confirmations_and_a_fresh_account() {
        let h = launcher();
        let mut foreign = origin();
        foreign.endpoint.creation = id(75);
        let mut a = activated();
        a.bootstrap(binding(), None);
        a.settlement(Settlement { at: 57, ..final_account() });
        let e = retained_by(h.holder);
        let late = Some((h.copy, 58));
        a.bootstrap(binding(), Some((foreign, Fact::Originals(&e, late))));
        note(&mut a, Fact::Originals(&bootstrap(), late));
        for what in [Possession, LiveRight] {
            a.bootstrap(binding(), Some((foreign, Fact::Sighted(h, what, Some(58)))));
            note(&mut a, Fact::Sighted(h, what, Some(56)));
        }
        possession(&mut a, h);
        note(&mut a, Fact::Disposed(h, 59));
        a.settlement(final_account());
        outstanding(&a);
        note(&mut a, Fact::Extinct(h, 59));
        outstanding(&a);
        a.settlement(final_account());
        reduced(&a);
        note(&mut a, Fact::Disposed(h, 61));
        note(&mut a, Fact::Extinct(h, 62));
        reduced(&a);
    }

    #[test]
    fn an_untimed_sighting_can_disprove_settlement_before_originals_arrive() {
        let claim = Settlement { at: 57, ..final_account() };
        let outcomes: [(u64, fn(&Account)); 3] = [
            (56, outstanding),
            (57, outstanding),
            (58, assert_quarantined_peak),
        ];
        for (at, check) in outcomes {
            let h = Holding { at, ..launcher() };
            for what in [Possession, LiveRight] {
                let mut a = activated();
                a.bootstrap(binding(), None);
                a.settlement(claim);
                outstanding(&a);
                note(&mut a, Fact::Sighted(h, what, None));

                let mut b = activated();
                note(&mut b, Fact::Sighted(h, what, None));
                outstanding(&b);
                b.settlement(claim);

                for account in [&mut a, &mut b] {
                    check(account);
                    account.settlement(final_account());
                    check(account);
                }
            }
        }
    }

    fn creation(actual: Connection) -> BootstrapEvidence {
        BootstrapEvidence { created: Some((origin().exchange, actual)), ..bootstrap() }
    }

    #[test]
    fn gaps_cannot_hide_conflicting_actuals_without_designated_values() {
        let c = binding().designated;
        let designated = Connection { endpoint: c.endpoint, ..Connection::default() };
        let b = RecoveryBinding { designated, ..binding() };
        let creator = Connection { credentials: None, ..c };
        let credentials = Connection { creator: None, ..c };
        let x = Some(id(72));
        for (gap, left, right) in [
            (credentials, creator, Connection { creator: x, ..creator }),
            (creator, credentials, Connection { credentials: x, ..credentials }),
        ] {
            for [first, last] in [[left, right], [right, left]] {
                let mut a = activated();
                for actual in [gap, first, first, gap] {
                    a.bootstrap(b, Some((origin(), Fact::Originals(&creation(actual), None))));
                    outstanding(&a);
                }
                a.bootstrap(b, Some((origin(), Fact::Originals(&creation(last), None))));
                assert_quarantined_peak(&a);
                note(&mut a, Fact::Originals(&bootstrap(), None));
                note(&mut a, Fact::Empty(60));
                a.settlement(final_account());
                assert_quarantined_peak(&a);
            }
        }
    }

    #[test]
    fn conflicting_actuals_restore_the_peak_after_copy_disposal() {
        let h = launcher();
        let acquisition = Some((h.copy, h.at));
        let retained = retained_by(h.holder).retained;
        let c = binding().designated;
        let creator = |value| Connection { creator: Some(id(value)), ..c };
        let credentials = |value| Connection { credentials: Some(id(value)), ..c };
        for (left, right, expected) in [
            (c, creator(72), B::SuppliedFactsMatch),
            (c, credentials(72), B::SuppliedFactsMatch),
            (creator(72), creator(73), B::Contradiction),
            (credentials(72), credentials(73), B::Contradiction),
        ] {
            let left = BootstrapEvidence { retained, ..creation(left) };
            let right = BootstrapEvidence { retained, ..creation(right) };
            assert_eq!(compare(binding(), left), expected);
            assert_eq!(compare(binding(), right), B::Contradiction);
            for [first, last] in [[left, right], [right, left]] {
                let mut a = activated();
                note(&mut a, Fact::Originals(&first, acquisition));
                cleared(&mut a);
                outstanding(&a);
                a.settlement(final_account());
                reduced(&a);
                note(&mut a, Fact::Originals(&last, acquisition));
                assert_quarantined_peak(&a);
                possession(&mut a, h);
                cleared(&mut a);
                a.settlement(final_account());
                assert_quarantined_peak(&a);
                assert_eq!(a.history().assessment(), ExactCommitment);
                assert_eq!(a.history().response(), StopUncertain);
            }
        }
    }

    #[test]
    fn creation_requires_its_own_exchange_and_exact_endpoint() {
        let o = origin();
        let x = id(72);
        let stale = RecoveryExchange { generation: x, ..o.exchange };
        let reused = Endpoint { creation: x, ..o.endpoint };
        let other = Endpoint { object: x, ..o.endpoint };
        let wrong = Connection { creator: Some(x), credentials: Some(x), ..binding().designated };
        for (source, exchange, actual) in [
            (Origin { grant: Grant { generation: x, ..o.grant }, ..o }, o.exchange, wrong),
            (Origin { exchange: stale, ..o }, o.exchange, wrong),
            (Origin { endpoint: reused, ..o }, o.exchange, wrong),
            (Origin { endpoint: other, ..o }, o.exchange, wrong),
            (o, stale, wrong),
            (o, o.exchange, Connection { endpoint: None, ..wrong }),
        ] {
            let e = BootstrapEvidence { created: Some((exchange, actual)), ..bootstrap() };
            let mut a = activated();
            a.bootstrap(binding(), Some((source, Fact::Originals(&e, None))));
            note(&mut a, Fact::Empty(60));
            a.settlement(final_account());
            outstanding(&a);
            note(&mut a, Fact::Originals(&bootstrap(), None));
            a.settlement(final_account());
            reduced(&a);
            a.bootstrap(binding(), Some((source, Fact::Originals(&e, None))));
            reduced(&a);
        }

        for endpoint in [reused, other] {
            let mut a = activated();
            let e = creation(Connection { endpoint: Some(endpoint), ..binding().designated });
            note(&mut a, Fact::Originals(&e, None));
            assert_quarantined_peak(&a);
        }
    }

    #[test]
    fn a_missing_inner_endpoint_does_not_hide_independent_possession() {
        let mut a = activated();
        let h = launcher();
        let mut e = retained_by(h.holder);
        e.created.as_mut().unwrap().1.endpoint = None;
        note(&mut a, Fact::Originals(&e, Some((h.copy, h.at))));
        cleared(&mut a);
        a.settlement(final_account());
        outstanding(&a);
        let actual = Connection { endpoint: Some(origin().endpoint), ..Connection::default() };
        note(&mut a, Fact::Originals(&creation(actual), None));
        outstanding(&a);
        a.settlement(final_account());
        reduced(&a);
    }

    fn observe_copy(
        a: &mut Account,
        earlier: RecoveryBinding,
        o: Origin,
        e: &BootstrapEvidence,
        original: Option<Startup>,
    ) -> B {
        let h = launcher();
        let fact = Fact::Originals(e, Some((h.copy, h.at)));
        a.observe_bootstrap(
            earlier, Some((o, fact)), original, Some((startup(), properties())),
        )
    }

    #[test]
    fn a_match_neither_disposes_of_the_copy_nor_extinguishes_a_send() {
        let h = launcher();
        let e = retained_by(h.holder);
        let mut pending = committed(grant());
        assert_eq!(
            observe_copy(&mut pending, binding(), origin(), &e, Some(startup())),
            B::Incomparable,
        );
        outstanding(&pending);
        note(&mut pending, Fact::Empty(60));
        assert_quarantined_peak(&pending);

        for (how, compatible, contrary) in [
            (Survival::Constrained, Fact::Extinct(h, 58), Fact::Disposed(h, 57)),
            (Survival::Queued, Fact::Disposed(h, 57), Fact::Extinct(h, 58)),
        ] {
            let mut a = activated();
            assert_eq!(
                observe_copy(&mut a, binding(), origin(), &e, Some(startup())),
                B::SuppliedFactsMatch,
            );
            outstanding(&a);
            assert_eq!(a.history().assessment(), ExactCommitment);
            assert_eq!(a.history().response(), StopUncertain);
            note(&mut a, Fact::Survives(h.holder, h.copy, how));
            note(&mut a, compatible);
            outstanding(&a);
            note(&mut a, contrary);
            assert_quarantined_peak(&a);
        }
    }

    #[test]
    fn the_first_designation_survives_a_gap_and_a_matching_replacement() {
        let b = binding();
        let c = b.designated;
        let matching = retained_by(launcher().holder);
        let start = Some(startup());
        for actual in [
            Connection { creator: Some(id(72)), ..c },
            Connection { credentials: Some(id(72)), ..c },
        ] {
            let replacement = RecoveryBinding { designated: actual, ..b };
            let mut control = activated();
            assert_eq!(control.observe_bootstrap(b, None, None, None), B::Incomparable);
            assert_eq!(
                observe_copy(&mut control, replacement, origin(), &matching, start),
                B::SuppliedFactsMatch,
            );
            outstanding(&control);

            let e = BootstrapEvidence { retained: matching.retained, ..creation(actual) };
            assert_eq!(compare(replacement, e), B::SuppliedFactsMatch);
            let mut a = activated();
            assert_eq!(a.observe_bootstrap(b, None, None, None), B::Incomparable);
            assert_eq!(observe_copy(&mut a, replacement, origin(), &e, start), B::Contradiction);
            outstanding(&a);
            cleared(&mut a);
            outstanding(&a);
            a.settlement(final_account());
            reduced(&a);

            // Agreement with the designation now contradicts the first actual.
            assert_eq!(observe_copy(&mut a, b, origin(), &matching, start), B::SuppliedFactsMatch);
            assert_quarantined_peak(&a);
            a.settlement(final_account());
            assert_quarantined_peak(&a);
            assert_eq!(a.history().assessment(), ExactCommitment);
            assert_eq!(a.history().response(), StopUncertain);
        }
    }

    #[test]
    fn unrelated_origins_cannot_supply_a_match_creation_or_possession() {
        let o = origin();
        let x = id(72);
        let e = retained_by(launcher().holder);
        for other in [
            Origin { grant: Grant { generation: x, ..o.grant }, ..o },
            Origin { exchange: RecoveryExchange { generation: x, ..o.exchange }, ..o },
            Origin { endpoint: Endpoint { creation: x, ..o.endpoint }, ..o },
        ] {
            let mut a = activated();
            note(&mut a, Fact::Empty(60));
            let result = observe_copy(&mut a, binding(), other, &e, Some(startup()));
            assert_eq!(result, B::Incomparable);
            outstanding(&a);
            a.settlement(final_account());
            outstanding(&a);
            note(&mut a, Fact::Originals(&bootstrap(), None));
            a.settlement(final_account());
            reduced(&a);
        }
    }

    #[test]
    fn gaps_and_unrelated_acts_cannot_hide_possession_or_a_creator_conflict() {
        let h = launcher();
        let e = retained_by(h.holder);
        let start = Some(startup());
        let mut unrelated = e;
        let (act, delivery) = unrelated.delivery.as_mut().unwrap();
        act.exchange.generation = id(72);
        *delivery = HandOff::NotDelivered;
        let mut wrong = e;
        wrong.sent.as_mut().unwrap().sender = Some(h.holder);
        let mut other = wrong;
        other.sent.as_mut().unwrap().response = id(72);
        for (original, evidence, expected) in [
            (None, e, B::Incomparable),
            (start, unrelated, B::Incomparable),
            (start, BootstrapEvidence { response: None, ..wrong }, B::Incomparable),
            (start, other, B::Incomparable),
            (start, wrong, B::Contradiction),
        ] {
            let mut a = activated();
            let result = observe_copy(&mut a, binding(), origin(), &evidence, original);
            assert_eq!(result, expected);
            outstanding(&a);
            cleared(&mut a);
            a.settlement(final_account());
            reduced(&a);

            let mut changed = evidence;
            changed.created.as_mut().unwrap().1.creator = Some(id(72));
            let result = observe_copy(&mut a, binding(), origin(), &changed, original);
            assert_eq!(result, B::Contradiction);
            assert_quarantined_peak(&a);
            a.settlement(final_account());
            assert_quarantined_peak(&a);
        }
    }

    #[test]
    fn identical_evidence_cannot_replace_the_required_image_user_or_group() {
        let t = constraint();
        let p = t.properties;
        let other = Some(Principal::FixedUnprivileged(id(72)));
        let e = retained_by(launcher().holder);
        let check = |a: &mut Account| observe_copy(a, binding(), origin(), &e, Some(startup()));
        assert_eq!(startup().image, id(49));
        for required in [
            RecoveryConstraint { image: id(72), ..t },
            RecoveryConstraint { properties: RecoveryProperties { user: other, ..p }, ..t },
            RecoveryConstraint { properties: RecoveryProperties { group: other, ..p }, ..t },
        ] {
            let mut a = activated_with(Some(required));
            assert_eq!(check(&mut a), B::Contradiction);
            // Only a different account can bind the matching terms for the same offer.
            let mut control = activated_with(Some(t));
            assert_eq!(check(&mut control), B::SuppliedFactsMatch);
            assert_eq!(check(&mut a), B::Contradiction);
            outstanding(&a);
            outstanding(&control);
        }
    }

    #[test]
    fn complete_observations_cannot_repair_missing_or_unsafe_safeguards() {
        let e = retained_by(launcher().holder);
        for (value, expected) in [(None, B::Incomparable), (Some(false), B::Contradiction)] {
            for properties in safeguards(value) {
                let terms = RecoveryConstraint { properties, ..constraint() };
                let mut a = activated_with(Some(terms));
                for _ in 0..2 {
                    let result = observe_copy(&mut a, binding(), origin(), &e, Some(startup()));
                    assert_eq!(result, expected, "{properties:?}");
                }
                outstanding(&a);
            }
        }
    }

    #[test]
    fn a_later_observation_can_fill_only_an_observation_gap() {
        let mut stale = constraint();
        stale.offer.request.generation = id(72);
        let mut other = constraint();
        other.offer.activation_constraint = id(72);
        let h = launcher();
        let e = retained_by(h.holder);
        let mut wrong = e;
        wrong.sent.as_mut().unwrap().sender = Some(h.holder);
        let mut foreign = origin();
        foreign.exchange.offer = stale.offer;
        let b = binding();
        let start = Some(startup());
        for (terms, expected) in [
            (None, B::Incomparable),
            (Some(stale), B::Incomparable),
            (Some(other), B::Incomparable),
            (Some(constraint()), B::SuppliedFactsMatch),
        ] {
            let mut a = activated_with(terms);
            let reply = agreeing(accepted());
            a.local(Event::Reply(reply));
            assert_eq!(a.history().response(), ReportJobAcceptance);
            assert_eq!(observe_copy(&mut a, b, foreign, &wrong, start), B::Incomparable);
            let fact = Fact::Originals(&e, Some((h.copy, h.at)));
            let gap = a.observe_bootstrap(b, Some((origin(), fact)), start, None);
            assert_eq!(gap, B::Incomparable);
            for _ in 0..2 {
                assert_eq!(observe_copy(&mut a, b, origin(), &e, start), expected);
            }
            outstanding(&a);

            let s = Settlement { reply: Some(reply), ..final_account() };
            note(&mut a, Fact::Disposed(h, 57));
            a.settlement(s);
            outstanding(&a);
            note(&mut a, Fact::Extinct(h, 58));
            a.settlement(s);
            reduced(&a);

            assert_eq!(observe_copy(&mut a, b, origin(), &wrong, start), B::Contradiction);
            reduced(&a);
            let mut conflict = e;
            conflict.created.as_mut().unwrap().1.creator = Some(id(72));
            assert_eq!(observe_copy(&mut a, b, origin(), &conflict, None), B::Contradiction);
            assert_quarantined_peak(&a);
        }
    }

    fn check_startup_accounts(
        terms: Option<RecoveryConstraint>,
        start: Startup,
        effective: Option<(Startup, RecoveryProperties)>,
        expected: super::StartupComparison,
    ) {
        let mut a = activated_with(terms);
        let direct = compare_startup(a.history(), terms, Some(start), effective);
        assert_eq!(direct, expected, "{start:?} {effective:?}");

        // Keep delivery and send in agreement with the original. Neither
        // should supply the contradiction under test.
        let h = launcher();
        let mut e = retained_by(h.holder);
        e.delivery.as_mut().unwrap().0.startup = start;
        e.sent.as_mut().unwrap().act.startup = start;
        let fact = Fact::Originals(&e, Some((h.copy, h.at)));
        let result = a.observe_bootstrap(binding(), Some((origin(), fact)), Some(start), effective);
        let expected = match expected {
            SuppliedPropertiesMatch => B::SuppliedFactsMatch,
            Contradiction => B::Contradiction,
            Incomparable => B::Incomparable,
        };
        assert_eq!(result, expected, "{start:?} {effective:?}");
        assert_eq!(a.history().response(), StopUncertain);
        assert_eq!(a.history().assessment(), ExactCommitment);
        outstanding(&a);
        a.settlement(final_account());
        outstanding(&a);
        cleared(&mut a);
        a.settlement(final_account());
        reduced(&a);
    }

    #[test]
    fn original_discrepancies_survive_absent_or_unrelated_effective_evidence() {
        let s = startup();
        let t = constraint();
        let x = id(72);
        let image = RecoveryConstraint { image: x, ..t };
        let mut foreign = s;
        foreign.source.original = x;
        let unsafe_terms = RecoveryProperties { dedicated: Some(false), ..properties() };
        assert_eq!(s.image, id(49));
        check_startup_accounts(Some(t), s, Some((s, properties())), SuppliedPropertiesMatch);
        for seen in [None, Some((foreign, unsafe_terms))] {
            check_startup_accounts(Some(t), s, seen, Incomparable);
            check_startup_accounts(Some(image), s, seen, Contradiction);
            for start in [Startup { manager: x, ..s }, Startup { boot: x, ..s }] {
                check_startup_accounts(Some(t), start, seen, Contradiction);
                check_startup_accounts(None, start, seen, Contradiction);
            }
            let unsafe_request = RecoveryConstraint { properties: unsafe_terms, ..t };
            check_startup_accounts(Some(unsafe_request), s, seen, Contradiction);
        }
    }

    #[test]
    fn observed_breaches_survive_missing_or_filtered_activation_terms() {
        let s = startup();
        let p = properties();
        let mut stale = constraint();
        stale.offer.activation_constraint = id(72);
        stale.image = id(72);
        stale.properties.group = Some(Principal::Privileged);
        let mut foreign = s;
        foreign.source.original = id(72);
        let principals = |value| [
            RecoveryProperties { user: value, ..p },
            RecoveryProperties { group: value, ..p },
        ];
        let mixed = RecoveryProperties {
            user: None,
            group: Some(Principal::FixedUnprivileged(id(72))),
            ..p
        };
        check_startup_accounts(Some(constraint()), s, Some((s, mixed)), Contradiction);
        for terms in [None, Some(stale)] {
            let check = |observed, expected| {
                check_startup_accounts(terms, s, Some((s, observed)), expected);
            };
            check(p, Incomparable);
            check(mixed, Incomparable);
            for other in principals(Some(Principal::FixedUnprivileged(id(72)))) {
                check(other, Incomparable);
            }
            for bad in safeguards(Some(false)).iter().copied()
                .chain(principals(Some(Principal::Dynamic)))
                .chain(principals(Some(Principal::Privileged)))
            {
                check(bad, Contradiction);
                check_startup_accounts(terms, s, Some((foreign, bad)), Incomparable);
            }
            check(RecoveryProperties { user: None, ..p }, Incomparable);
            check(RecoveryProperties { user: None, exclusive: Some(false), ..p }, Contradiction);
            let changed = Startup { main: id(72), ..s };
            check_startup_accounts(terms, s, Some((changed, p)), Contradiction);
        }
    }

    #[test]
    fn startup_breaches_require_the_original_effect_and_independent_job() {
        let s = startup();
        let e = bootstrap();
        let bad = RecoveryProperties { exclusive: Some(false), ..properties() };
        for terms in [None, Some(RecoveryConstraint { image: id(72), ..constraint() })] {
            let check = |a: &mut Account, start: Option<Startup>| {
                let seen = Some((start.unwrap_or(s), bad));
                assert_eq!(compare_startup(a.history(), terms, start, seen), Incomparable);
                let fact = Fact::Originals(&e, None);
                let result = a.observe_bootstrap(binding(), Some((origin(), fact)), start, seen);
                assert_eq!(result, B::Incomparable);
            };
            let mut a = activated_with(terms);
            check(&mut a, None);
            let effect = Act { disposition: id(72), ..consequence() };
            for source in [
                StartupSource { job: id(72), ..s.source },
                StartupSource { effect, ..s.source },
            ] {
                check(&mut a, Some(Startup { source, ..s }));
            }

            let mut a = committed_with(grant(), terms);
            a.local(Event::Reply(agreeing(accepted())));
            check(&mut a, Some(s));
            a.independent(Effect(consequence(), None));
            check(&mut a, Some(s));
            a.independent(Effect(consequence(), Some(id(8))));
            check(&mut a, Some(s));
            assert_eq!(a.history().response(), ReportJobAcceptance);
        }
    }

    fn bootstrap_at(start: Startup) -> BootstrapEvidence {
        let mut e = bootstrap();
        let (act, holder) = e.delivery.as_mut().unwrap();
        act.startup = start;
        *holder = HandOff::HeldBy(start.main);
        let sent = e.sent.as_mut().unwrap();
        sent.act.startup = start;
        sent.sender = Some(start.main);
        e
    }

    fn observe_start(a: &mut Account, start: Startup) -> B {
        let e = bootstrap_at(start);
        let fact = Fact::Originals(&e, None);
        let seen = Some((start, properties()));
        a.observe_bootstrap(binding(), Some((origin(), fact)), Some(start), seen)
    }

    #[test]
    fn coherent_bundles_cannot_change_the_same_original_startup() {
        let s = startup();
        let x = id(73);
        for other in [
            Startup { main: x, ..s },
            Startup { executable: x, ..s },
            Startup { service: x, ..s },
            Startup { invocation: x, ..s },
        ] {
            for [first, next] in [[s, other], [other, s]] {
                let mut a = activated();
                assert_eq!(observe_start(&mut a, first), B::SuppliedFactsMatch);
                assert_eq!(observe_start(&mut a, next), B::Contradiction);
                let source = StartupSource { original: x, ..s.source };
                let foreign = Startup { source, ..s };
                assert_eq!(observe_start(&mut a, foreign), B::Incomparable);
                a.select_startup(startup_target());
                assert_eq!(observe_start(&mut a, first), B::Contradiction);
                assert_eq!(observe_start(&mut a, next), B::Contradiction);
                outstanding(&a);
            }
        }
    }

    #[test]
    fn startup_identity_survives_gaps_and_adverse_first_observations() {
        let s = startup();
        let x = id(73);
        let e = BootstrapEvidence { delivery: None, sent: None, response: None, ..bootstrap() };
        let gap = |a: &mut Account, start| {
            let fact = Fact::Originals(&e, None);
            a.observe_bootstrap(binding(), Some((origin(), fact)), start, None)
        };
        for (other, initial) in [
            (Startup { manager: x, ..s }, B::Contradiction),
            (Startup { boot: x, ..s }, B::Contradiction),
            (Startup { image: x, ..s }, B::Contradiction),
            (Startup { main: x, ..s }, B::Incomparable),
        ] {
            for (first, next, expected) in [(s, other, B::Incomparable), (other, s, initial)] {
                let mut a = activated();
                assert_eq!(gap(&mut a, Some(first)), expected);
                assert_eq!(gap(&mut a, None), B::Incomparable);
                assert_eq!(gap(&mut a, Some(next)), B::Contradiction);
                assert_eq!(gap(&mut a, None), B::Incomparable);
                assert_eq!(observe_start(&mut a, s), B::Contradiction);
            }
        }
        let mut a = activated_with(None);
        assert_eq!(gap(&mut a, Some(s)), B::Incomparable);
        let changed = Startup { executable: x, ..s };
        assert_eq!(gap(&mut a, Some(changed)), B::Contradiction);
        assert_eq!(gap(&mut a, Some(s)), B::Contradiction);
    }

    #[test]
    fn selection_requires_the_recorded_effect_and_job_before_comparison() {
        let target = startup_target();
        let s = startup();
        let x = id(73);
        let other = Startup { main: x, ..s };
        let mut a = committed(grant());
        a.local(Event::Reply(agreeing(accepted())));
        a.select_startup(target);
        a.independent(Effect(consequence(), Some(id(8))));
        assert_eq!(observe_start(&mut a, other), B::Incomparable);
        let effect = Act { disposition: x, ..consequence() };
        for source in [StartupSource { job: x, ..target }, StartupSource { effect, ..target }] {
            a.select_startup(source);
            assert_eq!(observe_start(&mut a, s), B::Incomparable);
        }
        a.select_startup(target);
        assert_eq!(observe_start(&mut a, s), B::SuppliedFactsMatch);
        a.independent(Effect(consequence(), Some(id(8))));
        assert_eq!(a.history().assessment(), Unsupported);
        assert_eq!(observe_start(&mut a, other), B::Incomparable);
        assert_eq!(a.history().response(), ReportJobAcceptance);

        let mut missing = committed(grant());
        missing.local(Event::Reply(agreeing(accepted())));
        missing.independent(Effect(consequence(), None));
        missing.select_startup(target);
        assert_eq!(observe_start(&mut missing, s), B::Incomparable);
        let wrong = creation(Connection { creator: Some(x), ..binding().designated });
        assert_eq!(observe_copy(&mut missing, binding(), origin(), &wrong, None), B::Contradiction);
    }

    #[test]
    fn foreign_sources_and_unrelated_origins_cannot_choose_or_dispute_the_startup() {
        let s = startup();
        let x = id(73);
        let other = Startup { executable: x, ..s };
        let target = startup_target();
        let source = StartupSource { original: x, ..target };
        let effect = Act { disposition: x, ..consequence() };
        let foreign = Startup { source, ..other };
        let o = origin();
        let mut a = activated();
        for _ in 0..2 {
            for key in [
                source,
                StartupSource { job: x, ..target },
                StartupSource { effect, ..target },
            ] {
                let start = Startup { source: key, ..other };
                assert_eq!(observe_start(&mut a, start), B::Incomparable);
            }
            a.select_startup(source);
            assert_eq!(observe_start(&mut a, foreign), B::Incomparable);
            for unrelated in [
                Origin { grant: Grant { generation: x, ..o.grant }, ..o },
                Origin { exchange: RecoveryExchange { generation: x, ..o.exchange }, ..o },
                Origin { endpoint: Endpoint { creation: x, ..o.endpoint }, ..o },
            ] {
                let result = observe_copy(&mut a, binding(), unrelated, &bootstrap(), Some(other));
                assert_eq!(result, B::Incomparable);
            }
            assert_eq!(observe_start(&mut a, s), B::SuppliedFactsMatch);
        }
        let wrong = creation(Connection { creator: Some(x), ..binding().designated });
        assert_eq!(observe_copy(&mut a, binding(), o, &wrong, Some(foreign)), B::Contradiction);
        assert_eq!(observe_start(&mut a, s), B::SuppliedFactsMatch);
    }

    #[test]
    fn only_original_identity_conflicts_persist_across_comparisons() {
        let mut a = activated();
        let s = startup();
        let other = Startup { main: id(73), ..s };
        let e = bootstrap_at(other);
        let seen = Some((other, properties()));
        let check = |a: &mut Account, start| {
            let fact = Fact::Originals(&e, None);
            a.observe_bootstrap(binding(), Some((origin(), fact)), start, seen)
        };
        for _ in 0..2 {
            let absent = a.observe_bootstrap(binding(), None, Some(other), seen);
            assert_eq!(absent, B::Incomparable);
            assert_eq!(check(&mut a, None), B::Incomparable);
            assert_eq!(check(&mut a, Some(s)), B::Contradiction);
            assert_eq!(observe_start(&mut a, s), B::SuppliedFactsMatch);
        }
    }

    #[test]
    fn startup_conflict_is_independent_of_copy_settlement() {
        let s = startup();
        let changed = Startup { main: id(73), ..s };
        let e = retained_by(launcher().holder);
        for late in [false, true] {
            let mut a = activated();
            let first = observe_copy(&mut a, binding(), origin(), &e, Some(s));
            assert_eq!(first, B::SuppliedFactsMatch);
            if late {
                cleared(&mut a);
                a.settlement(final_account());
                reduced(&a);
            }
            assert_eq!(observe_start(&mut a, changed), B::Contradiction);
            if late {
                reduced(&a);
            } else {
                a.settlement(final_account());
                outstanding(&a);
                cleared(&mut a);
            }
            a.settlement(final_account());
            reduced(&a);
            assert_eq!(observe_start(&mut a, s), B::Contradiction);
            reduced(&a);
            assert_eq!(a.history().assessment(), ExactCommitment);
            assert_eq!(a.history().response(), StopUncertain);
            let extra = retained_by(id(74));
            let result = observe_copy(&mut a, binding(), origin(), &extra, Some(s));
            assert_eq!(result, B::Contradiction);
            assert_quarantined_peak(&a);
        }
    }

    fn other_response() -> BootstrapEvidence {
        let mut e = bootstrap();
        e.response = Some((binding().exchange, id(68)));
        e.sent.as_mut().unwrap().response = id(68);
        e
    }

    fn observe_response(a: &mut Account, e: &BootstrapEvidence) -> B {
        observe_copy(a, binding(), origin(), e, Some(startup()))
    }

    #[test]
    fn one_bootstrap_cannot_have_two_physical_responses() {
        let e = bootstrap();
        let other = other_response();
        for [first, next] in [[e, other], [other, e]] {
            assert_eq!(compare(binding(), first), B::SuppliedFactsMatch);
            assert_eq!(compare(binding(), next), B::SuppliedFactsMatch);
            for gap in [false, true] {
                let mut a = activated();
                assert_eq!(observe_response(&mut a, &first), B::SuppliedFactsMatch);
                if gap {
                    assert_eq!(observe_response(&mut a, &first), B::SuppliedFactsMatch);
                    let absent = a.observe_bootstrap(binding(), None, None, None);
                    assert_eq!(absent, B::Incomparable);
                }
                assert_eq!(observe_response(&mut a, &next), B::Contradiction);
                assert_eq!(observe_response(&mut a, &next), B::Contradiction);
                assert_eq!(a.observe_bootstrap(binding(), None, None, None), B::Incomparable);
                assert_eq!(observe_response(&mut a, &first), B::Contradiction);
                outstanding(&a);
            }
        }
    }

    #[test]
    fn only_an_attributed_pair_can_select_or_dispute_the_response() {
        let o = origin();
        let x = id(74);
        let stale = RecoveryExchange { generation: x, ..o.exchange };
        let start = Some(startup());
        let mut foreign = startup();
        foreign.source.original = x;
        let e = other_response();
        let mut wrong_exchange = e;
        wrong_exchange.sent.as_mut().unwrap().act.exchange = stale;
        let mut wrong_source = e;
        wrong_source.sent.as_mut().unwrap().act.startup.source.job = x;
        let response = Some((stale, id(68)));
        let mut unrelated = e;
        unrelated.sent.as_mut().unwrap().act.startup = foreign;
        for (source, original, gap) in [
            (o, start, BootstrapEvidence { sent: None, ..e }),
            (o, start, BootstrapEvidence { response: None, ..e }),
            (o, start, BootstrapEvidence { response: Some((o.exchange, x)), ..e }),
            (o, start, BootstrapEvidence { response, ..e }),
            (o, start, wrong_exchange),
            (o, start, BootstrapEvidence { response, ..wrong_exchange }),
            (o, start, wrong_source),
            (o, start, unrelated),
            (o, None, e),
            (o, Some(foreign), unrelated),
            (Origin { grant: Grant { generation: x, ..o.grant }, ..o }, start, e),
            (Origin { exchange: stale, ..o }, start, e),
            (Origin { endpoint: Endpoint { creation: x, ..o.endpoint }, ..o }, start, e),
        ] {
            let check = |a: &mut Account| observe_copy(a, binding(), source, &gap, original);
            let mut a = activated();
            assert_eq!(check(&mut a), B::Incomparable);
            assert_eq!(observe_response(&mut a, &bootstrap()), B::SuppliedFactsMatch);
            assert_eq!(check(&mut a), B::Incomparable);
            assert_eq!(observe_response(&mut a, &bootstrap()), B::SuppliedFactsMatch);
            assert_eq!(check(&mut a), B::Incomparable);
            assert_eq!(observe_response(&mut a, &e), B::Contradiction);
            assert_eq!(check(&mut a), B::Incomparable);
            assert_eq!(observe_response(&mut a, &bootstrap()), B::Contradiction);
        }
    }

    #[test]
    fn attribution_does_not_require_a_favourable_comparison() {
        let e = other_response();
        let mut partial = BootstrapEvidence { delivery: None, created: None, ..e };
        let sent = partial.sent.as_mut().unwrap();
        sent.act.endpoint = None;
        sent.sender = None;
        sent.credentials_match_main = None;
        let mut wrong = e;
        wrong.sent.as_mut().unwrap().sender = Some(launcher().holder);
        let mut adverse = e;
        adverse.delivery.as_mut().unwrap().1 = HandOff::NotDelivered;
        for (evidence, expected) in [
            (partial, B::Incomparable),
            (wrong, B::Contradiction),
            (adverse, B::Contradiction),
        ] {
            let mut a = activated();
            assert_eq!(observe_response(&mut a, &evidence), expected);
            assert_eq!(observe_response(&mut a, &bootstrap()), B::Contradiction);
            assert_eq!(observe_response(&mut a, &e), B::Contradiction);

            let mut b = activated();
            assert_eq!(observe_response(&mut b, &bootstrap()), B::SuppliedFactsMatch);
            assert_eq!(observe_response(&mut b, &evidence), B::Contradiction);
            assert_eq!(observe_response(&mut b, &bootstrap()), B::Contradiction);

            let mut same = activated();
            assert_eq!(observe_response(&mut same, &evidence), expected);
            assert_eq!(observe_response(&mut same, &e), B::SuppliedFactsMatch);
        }
    }

    #[test]
    fn missing_activation_terms_do_not_hide_distinct_sends_or_independent_breaches() {
        let mut a = activated_with(None);
        let e = bootstrap();
        assert_eq!(observe_response(&mut a, &e), B::Incomparable);
        assert_eq!(observe_response(&mut a, &other_response()), B::Contradiction);
        let gap = BootstrapEvidence { response: None, ..e };
        assert_eq!(observe_response(&mut a, &gap), B::Incomparable);
        let mut failed = gap;
        failed.delivery.as_mut().unwrap().1 = HandOff::NotDelivered;
        assert_eq!(observe_response(&mut a, &failed), B::Contradiction);
        assert_eq!(observe_response(&mut a, &e), B::Contradiction);

        // A separate startup conflict still applies without a response pair.
        let changed = Startup { main: id(74), ..startup() };
        assert_eq!(observe_start(&mut a, changed), B::Contradiction);
        assert_eq!(observe_response(&mut a, &gap), B::Contradiction);

        a.independent(Effect(consequence(), Some(id(8))));
        assert_eq!(a.history().assessment(), Unsupported);
        assert_eq!(observe_response(&mut a, &e), B::Incomparable);
        let wrong = creation(Connection { creator: Some(id(74)), ..binding().designated });
        assert_eq!(observe_response(&mut a, &wrong), B::Contradiction);
        assert_quarantined_peak(&a);
    }

    #[test]
    fn response_conflict_keeps_copy_accounting_independent() {
        let mut a = activated();
        let history = a.history().accounting_history();
        let h = launcher();
        let mut other = other_response();
        other.retained = retained_by(h.holder).retained;
        assert_eq!(observe_response(&mut a, &bootstrap()), B::SuppliedFactsMatch);
        // Only the conflicting observation supplies the acquisition.
        assert_eq!(observe_response(&mut a, &other), B::Contradiction);
        note(&mut a, Fact::Disposed(h, 57));
        a.settlement(final_account());
        outstanding(&a);
        note(&mut a, Fact::Extinct(h, 58));
        a.settlement(final_account());
        reduced(&a);
        assert_eq!(observe_response(&mut a, &bootstrap()), B::Contradiction);
        reduced(&a);
        assert_eq!(a.history().accounting_history(), history);
        assert_eq!(a.history().exposure().effect, Some(consequence()));
        assert_eq!(a.history().assessment(), ExactCommitment);
        assert_eq!(a.history().response(), StopUncertain);
        assert_eq!(observe_response(&mut a, &retained_by(id(74))), B::Contradiction);
        assert_quarantined_peak(&a);
    }

    use super::reservation::{Association, Closure, ClosureComparison as C, ReportedRight};

    fn closure() -> Closure {
        Closure { origin: origin(), launcher: launcher(), event: id(80), claim: id(81) }
    }

    fn association() -> Association {
        Association { closure: closure(), sighting: id(82), original: id(83) }
    }

    fn challenged() -> Account {
        let mut a = activated();
        a.bootstrap(binding(), None);
        a.select_closure(closure());
        a
    }

    fn right(a: &mut Account, original: Id) -> ReportedRight {
        a.report_sighting(binding(), origin(), launcher(), LiveRight, Some(58), Some(original))
            .unwrap()
    }

    #[test]
    fn the_denial_and_the_link_survive_gaps_and_repeats_in_either_order() {
        let link = association();
        let h = launcher();
        for denial_first in [false, true] {
            let mut a = challenged();
            let history = a.history().accounting_history();
            if denial_first {
                a.observe_denial(Some(closure()));
            }
            let seen = right(&mut a, link.sighting);
            seen.associate(None);
            a.observe_denial(None);
            assert_eq!(a.closure_comparison(), C::Incomparable);
            seen.associate(Some(link));
            if !denial_first {
                seen.associate(None);
                seen.associate(Some(link));
                assert_eq!(a.closure_comparison(), C::Incomparable);
                a.observe_denial(Some(closure()));
            }
            assert_eq!(a.closure_comparison(), C::Contradiction);
            possession(&mut a, h);
            note(&mut a, Fact::Disposed(h, 57));
            a.settlement(final_account());
            outstanding(&a);
            note(&mut a, Fact::Extinct(h, 59));
            a.settlement(final_account());
            reduced(&a);

            seen.associate(None);
            a.observe_denial(None);
            assert_eq!(observe_response(&mut a, &bootstrap()), B::SuppliedFactsMatch);
            assert_eq!(a.closure_comparison(), C::Contradiction);
            a.observe_denial(Some(closure()));
            seen.associate(Some(link));
            a.settlement(final_account());
            reduced(&a);
            assert_eq!(a.closure_comparison(), C::Contradiction);
            assert_eq!(a.history().accounting_history(), history);
            assert_eq!(a.history().assessment(), ExactCommitment);
            assert_eq!(a.history().response(), StopUncertain);
        }
    }

    #[test]
    fn a_late_link_identifies_one_report_without_reentering_custody() {
        let mut a = challenged();
        let h = launcher();
        let link = association();
        possession(&mut a, h);
        note(&mut a, Fact::Disposed(h, 57));
        a.observe_denial(Some(closure()));
        let other = right(&mut a, id(84));
        let seen = right(&mut a, link.sighting);
        note(&mut a, Fact::Extinct(h, 59));
        a.settlement(final_account());

        // Hold a shared borrow across association. No mutable account is
        // available to repeat a sighting. Equal times cannot choose a report.
        let settled = &a;
        reduced(settled);
        other.associate(Some(link));
        seen.associate(None);
        seen.associate(Some(Association { sighting: id(84), ..link }));
        seen.associate(Some(Association { original: closure().claim, ..link }));
        seen.associate(Some(Association { original: link.sighting, ..link }));
        assert_eq!(settled.closure_comparison(), C::Incomparable);
        seen.associate(Some(link));
        assert_eq!(settled.closure_comparison(), C::Contradiction);
        reduced(settled);
        assert_eq!(settled.history().assessment(), ExactCommitment);
        assert_eq!(settled.history().response(), StopUncertain);

        // A genuinely new sighting still challenges the earlier extinction.
        let fresh = a.report_sighting(binding(), origin(), h, LiveRight, Some(60), Some(id(85)));
        assert!(fresh.is_some());
        assert_quarantined_peak(&a);
        assert_eq!(a.closure_comparison(), C::Contradiction);
    }

    #[test]
    fn a_report_cannot_be_transferred_to_an_identical_account() {
        let unstarted = || {
            let mut a = account(grant());
            a.bootstrap(binding(), None);
            a.select_closure(closure());
            a
        };
        let mut a = unstarted();
        let b = unstarted();
        b.observe_denial(Some(closure()));
        let link = association();
        let seen = right(&mut a, link.sighting);
        seen.associate(Some(link));
        assert_eq!(b.closure_comparison(), C::Incomparable);
        assert_eq!(a.closure_comparison(), C::Incomparable);
        a.observe_denial(Some(closure()));
        assert_eq!(a.closure_comparison(), C::Contradiction);
        assert_eq!(a.history().assessment(), Unresolved);
        assert_eq!(a.history().response(), StopUncertain);
        outstanding(&a);
        assert_eq!(b.closure_comparison(), C::Incomparable);
    }

    #[test]
    fn possession_and_unidentified_or_dependent_rights_still_enter_custody() {
        for (what, original) in [
            (Possession, Some(id(82))),
            (LiveRight, None),
            (LiveRight, Some(closure().claim)),
        ] {
            let mut a = challenged();
            let h = launcher();
            possession(&mut a, h);
            cleared(&mut a);
            a.settlement(final_account());
            reduced(&a);
            a.observe_denial(Some(closure()));
            let seen = a.report_sighting(binding(), origin(), h, what, Some(59), original);
            assert!(seen.is_none());
            assert_quarantined_peak(&a);
            assert_eq!(a.closure_comparison(), C::Incomparable);
        }
    }

    #[test]
    fn an_independent_link_needs_no_clock_and_cannot_repair_a_custody_gap() {
        let mut a = challenged();
        let h = launcher();
        let link = association();
        let seen = a.report_sighting(binding(), origin(), h, LiveRight, None, Some(link.sighting));
        a.observe_denial(Some(closure()));
        seen.unwrap().associate(Some(link));
        assert_eq!(a.closure_comparison(), C::Contradiction);
        possession(&mut a, h);
        cleared(&mut a);
        a.settlement(final_account());
        outstanding(&a);
    }

    #[test]
    fn neither_the_claim_nor_the_link_can_replace_the_designated_subject() {
        let c = closure();
        let o = c.origin;
        let k = o.exchange;
        let p = o.endpoint;
        let h = c.launcher;
        let x = id(84);
        let mut stale = k;
        stale.offer.request.generation = x;
        let link = association();
        for (origin, launcher, key) in [
            (Origin { grant: Grant { generation: x, ..o.grant }, ..o }, h, c),
            (Origin { grant: Grant { allocation: x, ..o.grant }, ..o }, h, c),
            (Origin { exchange: stale, ..o }, h, c),
            (Origin { exchange: RecoveryExchange { request: Prior::Earlier(x), ..k }, ..o }, h, c),
            (Origin { exchange: RecoveryExchange { coordinator: x, ..k }, ..o }, h, c),
            (Origin { exchange: RecoveryExchange { generation: x, ..k }, ..o }, h, c),
            (Origin { exchange: RecoveryExchange { exchange: x, ..k }, ..o }, h, c),
            (Origin { endpoint: Endpoint { object: x, ..p }, ..o }, h, c),
            (Origin { endpoint: Endpoint { creation: x, ..p }, ..o }, h, c),
            (o, Holding { holder: x, ..h }, c),
            (o, Holding { copy: x, ..h }, c),
            (o, Holding { at: 54, ..h }, c),
            (o, h, Closure { event: x, ..c }),
            (o, h, Closure { claim: x, ..c }),
        ] {
            let other = Closure { origin, launcher, ..key };
            let mut a = challenged();
            a.select_closure(other);
            if key.event == c.event && key.claim == c.claim {
                let wrong = a.report_sighting(
                    binding(), origin, launcher, LiveRight, Some(58), Some(x),
                );
                assert!(wrong.is_none());
            }
            let seen = right(&mut a, link.sighting);
            a.observe_denial(Some(other));
            seen.associate(Some(link));
            assert_eq!(a.closure_comparison(), C::Incomparable);
            a.observe_denial(Some(c));
            assert_eq!(a.closure_comparison(), C::Contradiction);

            let mut b = challenged();
            b.observe_denial(Some(c));
            let seen = right(&mut b, link.sighting);
            seen.associate(Some(Association { closure: other, ..link }));
            assert_eq!(b.closure_comparison(), C::Incomparable);
            seen.associate(Some(link));
            assert_eq!(b.closure_comparison(), C::Contradiction);
        }
    }

    #[test]
    fn agreement_cannot_supply_a_missing_designation_or_earlier_binding() {
        let b = binding();
        let k = b.exchange;
        let gap = Connection { endpoint: None, ..b.designated };
        let mut stale = k;
        stale.offer.activation_constraint = id(84);
        for (exchange, designated, select) in [
            (k, b.designated, false),
            (k, gap, true),
            (stale, b.designated, true),
            (RecoveryExchange { request: Prior::Missing, ..k }, b.designated, true),
            (RecoveryExchange { request: Prior::Circular(id(84)), ..k }, b.designated, true),
        ] {
            let mut a = activated();
            let o = Origin { exchange, ..origin() };
            let c = Closure { origin: o, ..closure() };
            a.bootstrap(RecoveryBinding { exchange, designated }, None);
            if select {
                a.select_closure(c);
            }
            a.observe_denial(Some(c));
            let seen = a.report_sighting(b, o, launcher(), LiveRight, Some(58), Some(id(82)));
            assert!(seen.is_none());
            assert_eq!(a.closure_comparison(), C::Incomparable);
        }
    }

    use super::reservation::{QueueFact, QueuedRight};

    fn queued_right() -> QueuedRight {
        QueuedRight { grant: grant(), submission: transfer(), fixed: id(30) }
    }

    fn sight(a: &mut Account, when: Option<(u64, u64)>) {
        a.observe_queue(Some((queued_right(), QueueFact::Sighted(when))));
    }

    fn hand_off_only(a: &Account) {
        let r = a.history();
        let e = r.exposure();
        assert_eq!(r.accounting_history(), (false, Sends::One(send()), None));
        assert_eq!(r.assessment(), ExactCommitment);
        assert_eq!(r.response(), StopUncertain);
        assert_eq!(e.submission, Some(transfer()));
        assert_eq!(e.fixed, Some(id(30)));
        assert_eq!((e.effect, e.first_job, e.discretion), (None, None, None));
        assert!(!e.repeated_submission && !e.repeated_effect && !e.unknown_rights);
    }

    fn queue_conflict(a: &Account) {
        assert_quarantined_peak(a);
        assert_eq!(a.fresh(), Fresh::Quarantined);
        hand_off_only(a);
    }

    #[test]
    fn the_queued_right_alone_disproves_extinction_in_either_order() {
        let s = proof(grant());
        for scoped in [false, true] {
            for claim_first in [false, true] {
                let mut a = committed(grant());
                if scoped {
                    a.bootstrap(binding(), None); // No custody proof for credit.
                }
                if claim_first {
                    a.settlement(s);
                    if scoped { outstanding(&a) } else { reduced(&a) }
                }
                sight(&mut a, Some((46, 46)));
                if !claim_first {
                    outstanding(&a);
                    a.settlement(s);
                }
                queue_conflict(&a);

                if scoped {
                    note(&mut a, Fact::Originals(&creation(binding().designated), None));
                    note(&mut a, Fact::Empty(60));
                }
                for _ in 0..2 {
                    a.observe_queue(None);
                    sight(&mut a, Some((44, 44)));
                    a.settlement(Settlement { at: 60, ..s });
                    queue_conflict(&a);
                }
            }
        }
    }

    #[test]
    fn discovery_order_cannot_move_the_first_extinction_claim() {
        for [first, second] in [[45, 60], [60, 45]] {
            for seen_first in [false, true] {
                let mut a = committed(grant());
                a.bootstrap(binding(), None);
                if seen_first {
                    sight(&mut a, Some((46, 46)));
                }
                for at in [first, second, 60] {
                    sight(&mut a, Some((42, 44)));
                    a.settlement(Settlement { at, ..proof(grant()) });
                    a.observe_queue(None);
                }
                if !seen_first {
                    outstanding(&a);
                    sight(&mut a, Some((46, 46)));
                }
                queue_conflict(&a);
            }
        }
    }

    #[test]
    fn a_historical_sighting_can_precede_complete_disposal_but_cannot_supply_it() {
        let s = Settlement { at: 60, ..proof(grant()) };
        for late in [false, true] {
            let mut a = committed(grant());
            if late {
                a.settlement(s);
                reduced(&a);
            }
            for _ in 0..2 {
                sight(&mut a, Some((46, 46)));
                hand_off_only(&a);
                if late { reduced(&a) } else { outstanding(&a) }
            }
            a.settlement(s);
            reduced(&a);
            a.settlement(proof(grant()));
            queue_conflict(&a);
            a.settlement(s);
            queue_conflict(&a);
        }

        for bad in [
            Settlement { independent: false, ..s },
            Settlement { irreversible_disposal: false, ..s },
            Settlement { external_copies_gone: false, ..s },
            Settlement { rights_extinct: false, ..s },
        ] {
            let mut a = committed(grant());
            sight(&mut a, Some((46, 46)));
            a.settlement(bad);
            queue_conflict(&a);
        }
    }

    #[test]
    fn continuing_survival_is_stronger_than_an_untimed_sighting() {
        let s = Settlement { at: 60, ..proof(grant()) };
        for late in [false, true] {
            let mut a = committed(grant());
            if late {
                a.settlement(s);
                reduced(&a);
            }
            sight(&mut a, None);
            outstanding(&a);
            a.observe_queue(Some((queued_right(), QueueFact::Survives)));
            if !late {
                outstanding(&a);
                a.settlement(s);
            }
            queue_conflict(&a);
            sight(&mut a, Some((46, 46)));
            a.settlement(s);
            queue_conflict(&a);
        }
    }

    #[test]
    fn uncertain_order_blocks_credit_but_cannot_mask_a_later_sighting() {
        let s = proof(grant());
        for when in [
            None, Some((23, 24)), Some((46, 44)), Some((45, 45)),
            Some((44, 45)), Some((45, 46)), Some((40, u64::MAX)),
        ] {
            for prior in [false, true] {
                let mut a = committed(grant());
                if prior {
                    a.settlement(s);
                    reduced(&a);
                }
                sight(&mut a, when);
                sight(&mut a, Some((44, 44)));
                for at in [45, 60] {
                    a.settlement(Settlement { at, ..s });
                    outstanding(&a);
                    hand_off_only(&a);
                }
                sight(&mut a, Some((46, 47)));
                queue_conflict(&a);
            }

            let mut a = committed(grant());
            sight(&mut a, Some((46, 47)));
            sight(&mut a, when);
            sight(&mut a, Some((44, 44)));
            outstanding(&a);
            a.settlement(s);
            queue_conflict(&a);
        }
    }

    #[test]
    fn a_gap_preserves_actual_reduction_history_and_separate_eligibility() {
        for prior in [false, true] {
            let mut a = committed(grant());
            if prior {
                a.settlement(proof(grant()));
                reduced(&a);
            }
            sight(&mut a, None);
            a.settlement(proof(grant()));
            outstanding(&a);
            a.local(Event::Reply(agreeing(accepted())));
            assert_eq!(a.quarantined(), prior);
            assert_eq!(a.retained(), Some([28, 36]));
        }

        let mut a = committed(grant());
        a.independent(OwnerLost(Some(24)));
        sight(&mut a, Some((46, 46)));
        a.settlement(Settlement { at: 60, ..proof(grant()) });
        assert_eq!(a.retained(), Some([16, 24]));
        assert_eq!(a.fresh(), Fresh::Quarantined);
        hand_off_only(&a);
    }

    #[test]
    fn only_the_independently_attributed_fixed_right_can_challenge_this_charge() {
        let q = queued_right();
        let g = q.grant;
        let t = q.submission;
        let r = request();
        let x = id(86);
        let check = |other| {
            let mut a = committed(g);
            for late in [false, true] {
                a.observe_queue(None);
                a.observe_queue(Some((other, QueueFact::Sighted(None))));
                a.observe_queue(Some((other, QueueFact::Sighted(Some((46, 46))))));
                a.observe_queue(Some((other, QueueFact::Survives)));
                if !late {
                    outstanding(&a);
                    a.settlement(proof(g));
                }
                reduced(&a);
                hand_off_only(&a);
            }
            sight(&mut a, Some((46, 46)));
            queue_conflict(&a);
        };
        check(QueuedRight { fixed: x, ..q });
        for grant in [
            Grant { owner: x, ..g },
            Grant { allocation: x, ..g },
            Grant { generation: x, ..g },
            Grant { load: Load { surviving: 0, ..g.load }, ..g },
        ] {
            check(QueuedRight { grant, ..q });
        }
        for submission in [
            Act { observation: x, ..t },
            Act { disposition: x, ..t },
            Act { submitter: Some(x), ..t },
            Act { current: None, ..t },
            Act { when: Some((21, 22)), ..t },
            Act { rights: Rights::Fixed(x), ..t },
            Act { rights: Rights::Discretion(q.fixed), ..t },
        ] {
            check(QueuedRight { submission, ..q });
        }
        for request in [
            Request { original: x, ..r },
            Request { correlation: x, ..r },
            Request { manager: x, ..r },
            Request { boot: x, ..r },
            Request { association: x, ..r },
            Request { generation: x, ..r },
        ] {
            let offer = Offer { request, ..offer() };
            let submission = Act { offer: Some(offer), ..t };
            let grant = Grant { proposal: Proposal { offer, ..proposal() }, ..g };
            check(QueuedRight { submission, ..q });
            check(QueuedRight { grant, ..q });
            check(QueuedRight { grant, submission, ..q });
        }
    }

    use super::reservation::{LimitLink, Measure, Reading, RecoveryScope};

    fn recovery_scope(grant: Grant) -> RecoveryScope {
        RecoveryScope {
            grant,
            backing: [id(87), id(88)],
            resource: id(89),
            unit: id(90),
            constraint: id(91),
            routes: id(92),
        }
    }

    fn hard_total(g: Grant, units: u64) -> Reading {
        Reading { original: id(93), scope: recovery_scope(g), measure: Measure::HardTotal, units }
    }

    fn limit_link(g: Grant) -> LimitLink {
        LimitLink {
            original: id(94),
            reading: id(93),
            scope: recovery_scope(g),
            submission: transfer(),
        }
    }

    fn designated(g: Grant, earlier: RecoveryScope, protection: Protection) -> Account {
        Account::bind_with_recovery_scope(
            g, Some(constraint()), BoundRequest, Some(g.proposal), protection, None, earlier,
        )
    }

    fn designated_commitment(g: Grant) -> Account {
        let mut a = designated(g, recovery_scope(g), Protection::Earlier(g));
        a.local(Event::SendEntered(send()));
        a.independent(Actionable(transfer()));
        a
    }

    #[test]
    fn five_disproves_six_at_the_hand_off_even_after_reduction_or_with_spare_backing() {
        let mut spare = grant();
        spare.load.backing = [90, 99];
        assert_eq!(grant().load.backing, [28, 36]);
        for g in [grant(), spare] {
            assert_eq!((g.load.recovery, g.load.competing), (6, 7));
            let link = limit_link(g);
            let five = hard_total(g, 5);
            let check = |a: &Account| {
                assert_eq!(a.headroom_conflict(), Some((id(93), 5)));
                assert_eq!(a.cover(), &Cover::Matched);
                assert_quarantined_peak(a);
                assert_eq!(a.fresh(), Fresh::Quarantined);
                hand_off_only(a);
            };
            for late in [false, true] {
                let mut a = designated_commitment(g);
                outstanding(&a);
                if late {
                    a.settlement(proof(g));
                    reduced(&a);
                }
                a.observe_headroom(Some(link), Some(five));
                check(&a);
                for at in [45, 60] {
                    a.settlement(Settlement { at, ..proof(g) });
                    a.observe_headroom(None, None);
                    check(&a);
                    a.observe_headroom(Some(link), Some(five));
                    for units in [6, 7, 4] {
                        let reading = id(100 + units);
                        a.observe_headroom(
                            Some(LimitLink { original: id(110 + units), reading, ..link }),
                            Some(Reading { original: reading, units, ..five }),
                        );
                        check(&a);
                    }
                }
            }
        }
    }

    #[test]
    fn only_a_strict_shortfall_against_the_actual_demand_counts() {
        for recovery in [1, 5, 6, 7] {
            let mut g = grant();
            g.load.recovery = recovery;
            g.load.backing = [90, 99];
            let peak = Some([22 + recovery, 30 + recovery]);
            for units in [recovery - 1, recovery, u64::MAX] {
                let mut a = designated_commitment(g);
                a.observe_headroom(Some(limit_link(g)), Some(hard_total(g, units)));
                assert_eq!(a.retained(), peak);
                hand_off_only(&a);
                if units < recovery {
                    assert_eq!(a.headroom_conflict(), Some((id(93), units)));
                    assert_eq!(a.fresh(), Fresh::Quarantined);
                } else {
                    assert_eq!(a.headroom_conflict(), None);
                    assert_eq!(a.fresh(), Fresh::Outstanding);
                    a.settlement(proof(g));
                    a.observe_headroom(Some(limit_link(g)), Some(hard_total(g, units)));
                    assert_eq!(a.retained(), Some([10 + recovery, 18 + recovery]));
                    assert_eq!(a.fresh(), Fresh::NeedsIndependentAssessment);
                }
            }
        }
    }

    fn no_shortfall(link: Option<LimitLink>, reading: Option<Reading>) {
        let g = grant();
        let mut a = designated_commitment(g);
        a.observe_headroom(link, reading);
        assert_eq!(a.headroom_conflict(), None);
        outstanding(&a);
        a.settlement(proof(g));
        a.observe_headroom(link, reading);
        assert_eq!(a.headroom_conflict(), None);
        reduced(&a);
        hand_off_only(&a);
        a.observe_headroom(
            Some(LimitLink { original: id(96), reading: id(97), ..limit_link(g) }),
            Some(Reading { original: id(97), ..hard_total(g, 5) }),
        );
        assert_quarantined_peak(&a);
        a.observe_headroom(link, reading);
        assert_eq!(a.headroom_conflict(), Some((id(97), 5)));
        assert_quarantined_peak(&a);
    }

    #[test]
    fn only_an_independently_linked_effective_total_at_the_actual_act_counts() {
        let g = grant();
        let l = limit_link(g);
        let r = hard_total(g, 5);
        let t = transfer();
        let x = id(95);
        no_shortfall(Some(l), Some(hard_total(g, 6)));
        no_shortfall(None, Some(r));
        no_shortfall(Some(l), None);
        for measure in [
            Measure::Configured, Measure::SingleRoute, Measure::Free, Measure::Occupied,
        ] {
            no_shortfall(Some(l), Some(Reading { measure, ..r }));
        }
        no_shortfall(Some(l), Some(Reading { original: x, ..r }));
        for original in [id(15), t.observation, r.original] {
            no_shortfall(Some(LimitLink { original, ..l }), Some(r));
        }
        for original in [id(15), t.observation] {
            no_shortfall(
                Some(LimitLink { reading: original, ..l }), Some(Reading { original, ..r }),
            );
        }
        for submission in [
            consequence(),
            Act { observation: x, ..t },
            Act { when: Some((24, 25)), ..t },
            Act { when: None, ..t },
            Act { disposition: x, ..t },
            Act { current: None, ..t },
            Act { rights: Rights::Fixed(x), ..t },
            Act { offer: None, ..t },
        ] {
            no_shortfall(Some(LimitLink { submission, ..l }), Some(r));
        }
    }

    #[test]
    fn neither_account_can_choose_or_change_the_earlier_scope() {
        let g = grant();
        let s = recovery_scope(g);
        let l = limit_link(g);
        let r = hard_total(g, 5);
        let x = id(95);
        let check = |scope| {
            let other_link = LimitLink { scope, ..l };
            let other_reading = Reading { scope, ..r };
            no_shortfall(Some(other_link), Some(r));
            no_shortfall(Some(l), Some(other_reading));
            no_shortfall(Some(other_link), Some(other_reading));
            let mut a = designated(g, scope, Protection::Earlier(g));
            a.local(Event::SendEntered(send()));
            a.independent(Actionable(transfer()));
            a.observe_headroom(Some(l), Some(r));
            if scope.grant != g {
                a.observe_headroom(Some(other_link), Some(other_reading));
            }
            assert_eq!(a.headroom_conflict(), None);
            outstanding(&a);
        };
        for scope in [
            RecoveryScope { resource: x, ..s },
            RecoveryScope { unit: x, ..s },
            RecoveryScope { backing: [x, id(88)], ..s },
            RecoveryScope { backing: [id(87), x], ..s },
            RecoveryScope { constraint: x, ..s },
            RecoveryScope { routes: x, ..s },
        ] {
            check(scope);
        }
        let other = Proposal { protection: Prior::Earlier(x), ..proposal() };
        for grant in [
            Grant { owner: x, ..g },
            Grant { allocation: x, ..g },
            Grant { generation: x, ..g },
            Grant { proposal: other, ..g },
            Grant { load: Load { backing: [90, 99], ..g.load }, ..g },
            Grant { load: Load { recovery: 7, ..g.load }, ..g },
        ] {
            check(RecoveryScope { grant, ..s });
        }
    }

    #[test]
    fn the_limit_cannot_supply_missing_prior_protection_designation_or_hand_off() {
        let g = grant();
        let s = recovery_scope(g);
        let report = |a: &mut Account| {
            a.observe_headroom(Some(limit_link(g)), Some(hard_total(g, 5)));
            assert_eq!(a.headroom_conflict(), None);
        };
        for protection in [Protection::Missing, Protection::Circular, Protection::Late] {
            let mut a = designated(g, s, protection);
            a.local(Event::SendEntered(send()));
            a.independent(Actionable(transfer()));
            report(&mut a);
            assert_quarantined_peak(&a);
        }
        let mut a = committed(g);
        report(&mut a);
        outstanding(&a);
        let mut b = designated(g, s, Protection::Earlier(g));
        b.local(Event::SendEntered(send()));
        report(&mut b);
        outstanding(&b);
        b.independent(Actionable(transfer()));
        b.independent(Actionable(transfer()));
        report(&mut b);
        assert_quarantined_peak(&b);
    }

    #[test]
    fn later_loss_does_not_backdate_a_limit_or_prevent_a_late_challenge() {
        let g = grant();
        let mut a = designated_commitment(g);
        a.independent(OwnerLost(Some(24)));
        a.settlement(proof(g));
        // A later limit has no independent link to the hand-off.
        a.observe_headroom(None, Some(Reading { original: id(98), ..hard_total(g, 5) }));
        assert_eq!(a.headroom_conflict(), None);
        assert_eq!(a.retained(), Some([16, 24]));
        assert_eq!(a.fresh(), Fresh::Quarantined);
        a.observe_headroom(Some(limit_link(g)), Some(hard_total(g, 5)));
        assert_eq!(a.headroom_conflict(), Some((id(93), 5)));
        assert_quarantined_peak(&a);
        hand_off_only(&a);
    }

    #[test]
    fn the_protection_original_cannot_also_identify_the_hand_off_for_headroom() {
        let g = grant();
        let submission = Act { observation: id(15), ..transfer() };
        assert_eq!(g.proposal.protection, Prior::Earlier(submission.observation));
        let link = LimitLink { submission, ..limit_link(g) };
        let mut a = designated(g, recovery_scope(g), Protection::Earlier(g));
        a.local(Event::SendEntered(send()));
        a.independent(Actionable(submission));
        let check = |a: &mut Account| {
            a.observe_headroom(Some(link), Some(hard_total(g, 5)));
            assert_eq!(a.history().assessment(), ExactCommitment);
            assert_eq!(a.headroom_conflict(), None);
        };
        check(&mut a);
        outstanding(&a);
        a.settlement(Settlement { submission, ..proof(g) });
        reduced(&a);
        check(&mut a);
        reduced(&a);
    }

    use super::reservation::{AncestorComparison, AncestorPair, Demand};
    use super::reservation::{Position, SeparateIncrements};
    use Demand::{Exceeds, Overflow, Within};

    fn positions(surviving: u64, limit: u64) -> [Position; 2] {
        let mut g = grant();
        g.load = Load {
            prior: 0, external: 0, competing: 0, ancestor_extra: 0,
            backing: [18, limit], ..g.load
        };
        let a = Position { scope: recovery_scope(g), ancestor_generation: id(101) };
        let mut b = a;
        b.scope.backing[0] = id(102);
        b.scope.constraint = id(103);
        b.scope.routes = id(104);
        let h = &mut b.scope.grant;
        h.allocation = id(105);
        h.proposal.offer.request.original = id(106);
        h.proposal.offer.request.correlation = id(107);
        h.proposal.authority = Prior::Earlier(id(108));
        h.proposal.protection = Prior::Earlier(id(109));
        h.proposal.custody = Prior::Earlier(id(110));
        h.load.surviving = surviving;
        [a, b]
    }

    fn paired(earlier: Option<SeparateIncrements>, p: [Position; 2]) -> Option<AncestorPair> {
        let protection = p.map(|p| Protection::Earlier(p.scope.grant));
        AncestorPair::bind(earlier, p, protection)
    }

    fn first_committed(earlier: SeparateIncrements, observed: [Position; 2]) -> AncestorPair {
        let mut pair = paired(Some(earlier), observed).unwrap();
        pair.local(Event::SendEntered(send()));
        pair.independent(Actionable(transfer()));
        hand_off_only(pair.evidence().0);
        pair
    }

    fn check_pair(
        pair: &AncestorPair,
        originals: [Position; 2],
        retained: u64,
        demand: Demand,
        quarantined: bool,
    ) {
        let expected = AncestorComparison { demand, quarantined };
        for _ in 0..2 {
            assert_eq!(pair.compare(), expected);
        }
        let (a, positions) = pair.evidence();
        assert!(positions == originals);
        assert_eq!(a.cover(), &Cover::Matched);
        assert_eq!(a.retained(), Some([retained; 2]));
        assert_eq!(a.history().sends(), Sends::One(send()));
        assert_eq!(a.history().exposure().submission, Some(transfer()));
        assert_eq!(a.quarantined(), quarantined);
    }

    #[test]
    fn the_unsent_peak_stays_fixed_as_the_first_charge_changes() {
        for (surviving, limit, peak, reduced) in [
            (5, 35, Exceeds(36), 24),
            (4, 35, Within(35), 23),
            (5, 99, Within(36), 24),
        ] {
            let earlier = SeparateIncrements(positions(surviving, limit));
            let p = positions(surviving, limit);
            let g = p[0].scope.grant;
            let mut pair = first_committed(earlier, p);
            check_pair(&pair, p, 18, peak, false);
            assert_eq!(pair.evidence().0.fresh(), Fresh::Outstanding);
            for _ in 0..2 {
                pair.settlement(proof(g));
                check_pair(&pair, p, 6, Within(reduced), false);
                assert_eq!(pair.evidence().0.fresh(), Fresh::NeedsIndependentAssessment);
            }
            for _ in 0..2 {
                pair.observe_headroom(Some(limit_link(g)), Some(hard_total(g, 5)));
                check_pair(&pair, p, 18, peak, true);
                pair.settlement(proof(g));
                pair.observe_headroom(
                    Some(LimitLink { original: id(111), reading: id(112), ..limit_link(g) }),
                    Some(Reading { original: id(112), ..hard_total(g, 7) }),
                );
                check_pair(&pair, p, 18, peak, true);
                let a = pair.evidence().0;
                assert_eq!(a.headroom_conflict(), Some((id(93), 5)));
                assert_eq!(a.fresh(), Fresh::Quarantined);
                hand_off_only(a);
            }
        }
    }

    #[test]
    fn settlement_after_owner_loss_reduces_demand_without_lifting_quarantine() {
        let earlier = SeparateIncrements(positions(5, 35));
        let p = positions(5, 35);
        let g = p[0].scope.grant;
        let mut pair = first_committed(earlier, p);
        pair.independent(OwnerLost(Some(24)));
        check_pair(&pair, p, 18, Exceeds(36), true);
        pair.settlement(proof(g));
        check_pair(&pair, p, 6, Within(24), true);
        assert_eq!(pair.evidence().0.fresh(), Fresh::Quarantined);
        hand_off_only(pair.evidence().0);
        pair.observe_headroom(Some(limit_link(g)), Some(hard_total(g, 5)));
        check_pair(&pair, p, 18, Exceeds(36), true);
    }

    #[test]
    fn restart_or_late_disproof_restores_the_peak_even_with_spare_backing() {
        for restart in [false, true] {
            let earlier = SeparateIncrements(positions(5, 99));
            let p = positions(5, 99);
            let g = p[0].scope.grant;
            let mut pair = first_committed(earlier, p);
            pair.settlement(proof(g));
            check_pair(&pair, p, 6, Within(24), false);
            if restart {
                pair.restart();
            } else {
                pair.independent(Effect(consequence(), None));
            }
            check_pair(&pair, p, 18, Within(36), true);
            pair.settlement(proof(g));
            check_pair(&pair, p, 18, Within(36), true);
            let r = pair.evidence().0.history();
            if restart {
                assert_eq!(r.assessment(), Unsupported);
            } else {
                assert_eq!(r.exposure().effect, Some(consequence()));
            }
        }
    }

    #[test]
    fn agreement_cannot_supply_or_replace_either_designated_position() {
        let p = positions(5, 35);
        let [a, b] = p;
        // No independent designation, including uncertain separation of recovery.
        assert!(paired(None, p).is_none());
        let reject = |observed| {
            assert!(paired(Some(SeparateIncrements(p)), observed).is_none());
            assert!(paired(Some(SeparateIncrements(observed)), p).is_none());
        };
        reject([b, a]);
        reject([a, a]);
        reject([b, b]);
        reject(positions(4, 35));
        reject(positions(5, 99));
        for i in 0..2 {
            let mut other = p;
            other[i].scope.routes = id(120);
            reject(other);
            let mut other = p;
            other[i].scope.grant.proposal.offer.request.manager = id(120);
            reject(other);
            let mut other = p;
            other[i].scope.grant.load.working -= 1;
            other[i].scope.grant.load.partial += 1;
            reject(other);
            for bad in [
                Protection::Missing, Protection::Circular, Protection::Late,
                Protection::Earlier(p[1 - i].scope.grant),
            ] {
                let mut protection = p.map(|x| Protection::Earlier(x.scope.grant));
                protection[i] = bad;
                assert!(AncestorPair::bind(Some(SeparateIncrements(p)), p, protection).is_none());
            }
        }
    }

    fn incompatible(p: [Position; 2]) {
        assert!(paired(Some(SeparateIncrements(p)), p).is_none());
    }

    #[test]
    fn even_designated_positions_need_distinct_originals_and_one_common_limit() {
        let [a, b] = positions(5, 99);
        let x = id(120);
        let s = b.scope;
        incompatible([a, a]);
        incompatible([a, Position { ancestor_generation: x, ..b }]);
        for scope in [
            RecoveryScope { resource: x, ..s },
            RecoveryScope { unit: x, ..s },
            RecoveryScope { backing: [s.backing[0], x], ..s },
            RecoveryScope { backing: a.scope.backing, ..s },
            RecoveryScope { backing: [s.backing[1]; 2], ..s },
        ] {
            incompatible([a, Position { scope, ..b }]);
        }
        let g = a.scope.grant;
        let h = s.grant;
        let mut duplicate = h;
        duplicate.proposal.offer.request.original = g.proposal.offer.request.original;
        let protection = g.proposal.protection;
        for grant in [
            duplicate,
            Grant { allocation: g.allocation, ..h },
            Grant { proposal: Proposal { protection, ..h.proposal }, ..h },
            Grant { owner: x, ..h },
            Grant { generation: x, ..h },
            Grant { load: Load { backing: [18, 98], ..h.load }, ..h },
        ] {
            incompatible([a, Position { scope: RecoveryScope { grant, ..s }, ..b }]);
        }
    }

    #[test]
    fn reject_ambiguous_liabilities_or_an_unsupported_peak_on_either_side() {
        let mut p = positions(5, 99);
        for pos in &mut p {
            pos.scope.grant.load.backing[0] = 90;
        }
        let mut overlapping = p;
        for pos in &mut overlapping {
            pos.scope.grant.load.ancestor_extra = 1;
        }
        incompatible(overlapping);
        for i in 0..2 {
            let l = p[i].scope.grant.load;
            for load in [
                Load { prior: 1, ..l },
                Load { external: 1, ..l },
                Load { competing: 1, ..l },
                Load { ancestor_extra: 1, ..l },
                Load { recovery: 0, ..l },
                Load { backing: [17, 99], ..l },
                Load { surviving: u64::MAX, ..l },
            ] {
                let mut other = p;
                other[i].scope.grant.load = load;
                incompatible(other);
            }
        }
    }

    #[test]
    fn a_joint_overflow_can_recur_after_an_exact_reduction() {
        let large = || {
            let mut p = positions(u64::MAX - 19, u64::MAX);
            p[1].scope.grant.load.backing[0] = u64::MAX;
            p
        };
        let earlier = SeparateIncrements(large());
        let p = large();
        let mut pair = first_committed(earlier, p);
        check_pair(&pair, p, 18, Overflow, false);
        pair.settlement(proof(p[0].scope.grant));
        check_pair(&pair, p, 6, Within(u64::MAX), false);
        pair.settlement(proof(p[1].scope.grant));
        check_pair(&pair, p, 18, Overflow, true);
        hand_off_only(pair.evidence().0);
    }

    #[test]
    fn the_first_queued_right_challenges_paired_settlement_in_either_order() {
        let p = positions(5, 35);
        let q = QueuedRight { grant: p[0].scope.grant, ..queued_right() };
        let s = proof(q.grant);
        let sighting = |when| Some((q, QueueFact::Sighted(when)));
        let pending = (18, Exceeds(36), &Fresh::Outstanding);
        let reduced = (6, Within(24), &Fresh::NeedsIndependentAssessment);
        let disputed = (18, Exceeds(36), &Fresh::Quarantined);
        let check = |pair: &AncestorPair, (retained, demand, fresh): (u64, Demand, &Fresh)| {
            check_pair(pair, p, retained, demand, fresh == &Fresh::Quarantined);
            let a = pair.evidence().0;
            assert_eq!(&a.fresh(), fresh);
            hand_off_only(a);
        };

        for claim_first in [false, true] {
            for (original, expected) in [
                (None, reduced),
                (sighting(Some((44, 44))), reduced),
                (sighting(Some((44, 45))), pending),
                (sighting(Some((45, 45))), pending),
                (sighting(Some((44, 46))), pending),
                (sighting(None), pending),
                (sighting(Some((46, 46))), disputed),
                (Some((q, QueueFact::Survives)), disputed),
            ] {
                let mut pair = first_committed(SeparateIncrements(positions(5, 35)), p);
                check(&pair, pending);
                if claim_first {
                    pair.settlement(s);
                    check(&pair, reduced);
                }
                pair.observe_queue(original);
                if !claim_first {
                    check(&pair, pending);
                    pair.settlement(s);
                }
                check(&pair, expected);
                pair.observe_queue(sighting(Some((44, 44))));
                check(&pair, expected);
                pair.settlement(Settlement { at: 60, ..s });
                check(&pair, expected);
            }
        }
    }

    #[test]
    fn only_the_exact_paired_right_disputes_the_charge_even_with_spare_backing() {
        let p = positions(5, 99);
        let q = QueuedRight { grant: p[0].scope.grant, ..queued_right() };
        let s = proof(q.grant);
        let mut pair = first_committed(SeparateIncrements(positions(5, 99)), p);
        pair.settlement(s);
        let later = || QueueFact::Sighted(Some((46, 46)));
        let submission = Act { observation: id(120), ..q.submission };
        for other in [
            QueuedRight { grant: p[1].scope.grant, ..q },
            queued_right(),
            QueuedRight { fixed: id(120), ..q },
            QueuedRight { submission, ..q },
        ] {
            pair.observe_queue(Some((other, later())));
            check_pair(&pair, p, 6, Within(24), false);
            hand_off_only(pair.evidence().0);
        }
        for _ in 0..2 {
            pair.observe_queue(Some((q, later())));
            check_pair(&pair, p, 18, Within(36), true);
            pair.settlement(Settlement { at: 60, ..s });
            check_pair(&pair, p, 18, Within(36), true);
            hand_off_only(pair.evidence().0);
        }
    }

    use super::reservation::{JointComparison as J, JointPair, JointReading, JointScope};

    fn joint_scope(positions: [Position; 2]) -> JointScope {
        JointScope { original: id(121), positions, constraint: id(122), interval: (10, 60) }
    }

    fn ceiling(scope: JointScope, units: u64) -> JointReading {
        JointReading { original: id(123), scope, measure: Measure::HardTotal, units }
    }

    fn joint(p: [Position; 2], earlier: Option<JointScope>) -> JointPair {
        let protection = p.map(|x| Protection::Earlier(x.scope.grant));
        AncestorPair::bind_joint(Some(SeparateIncrements(p)), p, protection, earlier).unwrap()
    }

    #[test]
    fn proposed_recovery_stays_separate_from_ordinary_demand() {
        for (five, units, expected) in [
            (false, 11, J::Shortfall(12)),
            (false, 12, J::NoShortfall(12)),
            (true, 11, J::NoShortfall(11)),
        ] {
            let make = || {
                let mut p = positions(5, 99);
                if five {
                    let b = &mut p[1].scope.grant.load;
                    b.recovery = 5;
                    b.working = 4;
                }
                p
            };
            let p = make();
            let mut j = joint(p, Some(joint_scope(make())));
            let r = ceiling(joint_scope(make()), units);
            let check = |j: &mut JointPair| {
                assert_eq!(j.observe_recovery(Some(r)), expected);
                assert_eq!(j.first_shortfall(), (!five && units == 11).then_some((r.original, 11)));
                assert_eq!(j.pair().evidence().0.headroom_conflict(), None);
            };
            check(&mut j);
            assert_eq!(j.pair().evidence().0.history().sends(), Sends::Zero);
            j.local(Event::SendEntered(send()));
            j.independent(Actionable(transfer()));
            check(&mut j);
            check_pair(j.pair(), p, 18, Within(36), false);
            assert_eq!(j.pair().evidence().0.fresh(), Fresh::Outstanding);
            j.settlement(proof(p[0].scope.grant));
            check(&mut j);
            check_pair(j.pair(), p, 6, Within(24), false);
            assert_eq!(j.pair().evidence().0.fresh(), Fresh::NeedsIndependentAssessment);
            hand_off_only(j.pair().evidence().0);
            let q = QueuedRight { grant: p[0].scope.grant, ..queued_right() };
            j.observe_queue(Some((q, QueueFact::Survives)));
            check(&mut j);
            check_pair(j.pair(), p, 18, Within(36), true);
            j.restart();
            check(&mut j);
            assert_eq!(j.pair().evidence().0.history().assessment(), Unsupported);
        }
    }

    #[test]
    fn the_joint_total_needs_its_own_independent_originals() {
        let p = positions(5, 99);
        let s = joint_scope(p);
        let r = ceiling(s, 11);
        let reject = |earlier, reading| {
            let mut j = joint(p, earlier);
            j.local(Event::SendEntered(send()));
            j.independent(Actionable(transfer()));
            j.settlement(proof(p[0].scope.grant));
            assert_eq!(j.observe_recovery(reading), J::Incomparable);
            assert_eq!(j.first_shortfall(), None);
            check_pair(j.pair(), p, 6, Within(24), false);
        };
        // None includes dependence, missing prior designation or partial coverage.
        reject(None, Some(r));
        reject(Some(s), None);
        for measure in [
            Measure::Configured, Measure::SingleRoute, Measure::Free, Measure::Occupied,
        ] {
            reject(Some(s), Some(JointReading { measure, ..r }));
        }
        for original in [
            s.original, s.constraint, id(15), id(109), transfer().observation,
            p[0].scope.constraint, p[1].scope.constraint, p[0].scope.backing[1],
        ] {
            reject(Some(s), Some(JointReading { original, ..r }));
        }
        for constraint in [id(91), id(103), id(88), id(13), s.original, r.original] {
            let other = JointScope { constraint, ..s };
            reject(Some(other), Some(ceiling(other, 11)));
        }
        for interval in [(10, 10), (60, 10)] {
            let other = JointScope { interval, ..s };
            reject(Some(other), Some(ceiling(other, 11)));
        }
        for other in [
            JointScope { original: id(124), ..s },
            JointScope { constraint: id(124), ..s },
            JointScope { interval: (11, 60), ..s },
            JointScope { interval: (10, 59), ..s },
        ] {
            reject(Some(s), Some(ceiling(other, 11)));
            reject(Some(other), Some(r));
        }
    }

    #[test]
    fn retained_exposure_originals_cannot_supply_joint_evidence() {
        let p = positions(5, 99);
        let s = joint_scope(p);
        let r = ceiling(s, 11);
        let x = r.original;
        let request = Request { original: x, ..request() };
        let bad = Some(Offer { request, ..offer() });
        let alt = Some(Offer { activation_constraint: x, ..offer() });
        let act = Act { offer: bad, ..transfer() };
        let changed = Effect(Act { offer: alt, ..consequence() }, None);
        let check = |j: &mut JointPair| {
            assert_eq!(j.observe_recovery(Some(r)), J::Incomparable);
            assert_eq!(j.first_shortfall(), None);
        };
        let distinct = |j: &mut JointPair| {
            let other = JointReading { original: id(124), ..r };
            assert_eq!(j.observe_recovery(Some(other)), J::Shortfall(12));
            assert_eq!(j.first_shortfall(), Some((other.original, 11)));
        };
        let mut j = joint(p, Some(s));
        j.local(Event::SendEntered(send()));
        j.independent(Actionable(act));
        let before = j.pair().compare();
        assert!(before.quarantined && before.demand == Within(36));
        check(&mut j);
        distinct(&mut j);
        assert_eq!(j.pair().compare(), before);
        assert_eq!(j.pair().evidence().0.history().exposure().submission, Some(act));

        let a = accepted();
        let b = Reply { request, ..a };
        let reply = |x, y| Event::Reply(Evidence { original: Some(x), observed: Some(y) });
        for event in [
            Event::SendEntered(SendEvidence { offered: bad, ..send() }),
            Event::SendEntered(SendEvidence { observed: alt, ..send() }),
            reply(a, b), reply(b, a),
            reply(a, Reply { response: x, ..a }),
            reply(Reply { obligations: Some(x), ..a }, a),
        ] {
            let mut j = joint(p, Some(s));
            j.local(event);
            check(&mut j);
            j.local(Event::SendEntered(send()));
            check(&mut j);
        }

        let repeated = |observation| Actionable(Act { observation, ..transfer() });
        let effect = Effect(Act { observation: r.original, ..consequence() }, None);
        for (prior, event, quarantined) in [
            (None, repeated(s.original), true),
            (None, repeated(s.constraint), true),
            (None, repeated(r.original), true),
            (None, effect, false),
            (None, changed, true),
            (Some(Effect(consequence(), None)), changed, true),
            (None, Actionable(act), true),
            (Some(Effect(consequence(), None)), effect, true),
            (None, Independent::Unresolved(r.original), true),
        ] {
            let mut j = joint(p, Some(s));
            j.local(Event::SendEntered(send()));
            j.independent(Actionable(transfer()));
            if let Some(first) = prior {
                j.independent(first);
            }
            j.independent(event);
            check_pair(j.pair(), p, 18, Within(36), quarantined);
            check(&mut j);
            check_pair(j.pair(), p, 18, Within(36), quarantined);
            if event == repeated(r.original) {
                assert_eq!(j.pair().evidence().0.history().exposure().further, Some(event));
                distinct(&mut j);
                check_pair(j.pair(), p, 18, Within(36), true);
            }
        }
    }

    #[test]
    fn both_ordered_positions_and_complete_routes_are_indispensable() {
        let p = positions(5, 99);
        let s = joint_scope(p);
        let reject = |other| {
            let t = joint_scope(other);
            for (scope, reading) in [(s, t), (t, s), (t, t)] {
                let mut j = joint(p, Some(scope));
                assert_eq!(j.observe_recovery(Some(ceiling(reading, 11))), J::Incomparable);
            }
        };
        reject([p[1], p[0]]);
        reject([p[0]; 2]);
        let mut revised = p;
        revised[1].scope.grant.load.recovery = 5;
        revised[1].scope.grant.load.working = 4;
        reject(revised);
        let x = id(124);
        for i in 0..2 {
            let a = p[i].scope;
            let g = a.grant;
            let mut other = p;
            other[i].ancestor_generation = x;
            reject(other);
            for scope in [
                RecoveryScope { grant: Grant { generation: x, ..g }, ..a },
                RecoveryScope { grant: Grant { allocation: x, ..g }, ..a },
                RecoveryScope { backing: [a.backing[0], x], ..a },
                RecoveryScope { resource: x, ..a },
                RecoveryScope { unit: x, ..a },
                RecoveryScope { constraint: x, ..a },
                RecoveryScope { routes: x, ..a },
            ] {
                let mut other = p;
                other[i].scope = scope;
                reject(other);
            }
        }
        for routes in [false, true] {
            let mut other = p;
            if routes {
                other[1].scope.routes = p[0].scope.routes;
            } else {
                other[1].scope.constraint = p[0].scope.constraint;
            }
            let t = joint_scope(other);
            let mut j = joint(other, Some(t));
            assert_eq!(j.observe_recovery(Some(ceiling(t, 11))), J::Incomparable);
            assert_eq!(j.pair().compare().demand, Within(36));
        }
    }

    #[test]
    fn joint_overflow_is_checked_independently_of_general_overflow() {
        let m = u64::MAX;
        for (recovery, surviving, expected, reduced) in [
            (6, m - 15, J::Shortfall(12), Within(m)),
            (m - 6, 0, J::Shortfall(m), Overflow),
            (m - 5, 0, J::Overflow, Overflow),
        ] {
            let mut p = positions(surviving, m);
            let b = &mut p[1].scope.grant.load;
            b.backing[0] = m;
            b.partial = 0;
            b.recovery = recovery;
            let mut j = joint(p, Some(joint_scope(p)));
            let r = ceiling(joint_scope(p), 11);
            j.local(Event::SendEntered(send()));
            j.independent(Actionable(transfer()));
            assert_eq!(j.observe_recovery(Some(r)), expected);
            check_pair(j.pair(), p, 18, Overflow, false);
            j.settlement(proof(p[0].scope.grant));
            assert_eq!(j.observe_recovery(Some(r)), expected);
            check_pair(j.pair(), p, 6, reduced, false);
        }
    }

    #[test]
    fn later_readings_preserve_the_first_shortfall_and_individual_quarantine() {
        let p = positions(5, 99);
        let g = p[0].scope.grant;
        let s = joint_scope(p);
        let mut j = joint(p, Some(s));
        j.local(Event::SendEntered(send()));
        j.independent(Actionable(transfer()));
        j.independent(OwnerLost(Some(24)));
        j.settlement(proof(g));
        assert_eq!(j.observe_recovery(Some(ceiling(s, 11))), J::Shortfall(12));
        assert_eq!(j.observe_recovery(None), J::Incomparable);
        check_pair(j.pair(), p, 6, Within(24), true);
        j.observe_headroom(Some(limit_link(g)), Some(hard_total(g, 5)));
        for original in [id(93), id(123)] {
            let other = JointReading { original, ..ceiling(s, 12) };
            assert_eq!(j.observe_recovery(Some(other)), J::Incomparable);
        }
        for (units, expected) in [
            (12, J::NoShortfall(12)), (13, J::NoShortfall(12)), (0, J::Shortfall(12)),
        ] {
            let r = JointReading { original: id(130 + units), ..ceiling(s, units) };
            assert_eq!(j.observe_recovery(Some(r)), expected);
            assert_eq!(j.first_shortfall(), Some((id(123), 11)));
            check_pair(j.pair(), p, 18, Within(36), true);
            let a = j.pair().evidence().0;
            assert_eq!(a.headroom_conflict(), Some((id(93), 5)));
            assert_eq!(a.fresh(), Fresh::Quarantined);
            hand_off_only(a);
        }
    }

    use super::reservation::{CheckFact, MainResponse};
    use CheckFact::{Attempted, Exited, Sent};

    fn main_response() -> MainResponse {
        let o = origin();
        MainResponse {
            grant: o.grant,
            submission: transfer(),
            startup: startup(),
            exchange: o.exchange,
            endpoint: o.endpoint,
            physical: id(67),
        }
    }

    fn checking(attempt: Id) -> Account {
        let mut a = activated();
        a.select_check(Some((main_response(), attempt)));
        a
    }

    fn times() -> [(MainResponse, CheckFact, (u64, u64)); 3] {
        let r = main_response();
        [(r, Sent, (54, 54)), (r, Exited(id(150)), (56, 57)), (r, Attempted(id(152)), (58, 59))]
    }

    #[test]
    fn only_the_selected_attempt_counts() {
        let [sent, exit, late] = times();
        let early = (main_response(), Attempted(id(151)), (55, 55));
        for (target, other, exact, foreign, adverse) in [
            (151, 152, early, late, None),
            (152, 151, late, early, Some(id(150))),
        ] {
            for first in [true, false] {
                let mut a = checking(id(target));
                assert_eq!(observe_response(&mut a, &bootstrap()), B::SuppliedFactsMatch);
                a.select_check(Some((main_response(), id(other))));
                a.observe_check(Some(sent));
                a.observe_check(Some(exit));
                if first {
                    a.observe_check(Some(foreign));
                }
                assert_eq!(a.exit_before_check(), None);
                a.observe_check(Some(exact));
                assert_eq!(a.exit_before_check(), adverse);
                a.observe_check(None);
                a.observe_check(Some(foreign));
                assert_eq!(a.exit_before_check(), adverse);
            }
        }
    }

    #[test]
    fn late_send_evidence_in_every_report_order() {
        let [s, e, t] = times();
        for [x, y, z] in [[s, e, t], [s, t, e], [e, s, t], [e, t, s], [t, s, e], [t, e, s]] {
            let mut a = checking(id(152));
            for fact in [Some(x), None, Some(y), Some(x), Some(z)] {
                a.observe_check(fact);
            }
            assert_eq!(a.exit_before_check(), None);
            let partial = BootstrapEvidence { delivery: None, ..bootstrap() };
            assert_eq!(observe_response(&mut a, &partial), B::Incomparable);
            assert_eq!(a.exit_before_check(), Some(id(150)));
            assert_eq!(observe_response(&mut a, &bootstrap()), B::SuppliedFactsMatch);
            assert_eq!(a.exit_before_check(), Some(id(150)));
        }
    }

    #[test]
    fn require_strict_effective_order() {
        for (i, bounds) in [
            (0, (52, 54)), (0, (54, 53)), (0, (53, 56)), (0, (53, 57)),
            (1, (53, 53)), (1, (54, 55)), (1, (57, 56)), (1, (57, 58)),
            (1, (60, 61)), (2, (56, 59)), (2, (57, 58)), (2, (59, 58)),
        ] {
            let mut a = checking(id(152));
            assert_eq!(observe_response(&mut a, &bootstrap()), B::SuppliedFactsMatch);
            let mut reports = times().map(Some);
            reports[i] = None;
            for report in reports {
                a.observe_check(report);
            }
            assert_eq!(a.exit_before_check(), None);
            let (r, event, _) = times()[i];
            a.observe_check(Some((r, event, bounds)));
            assert_eq!(a.exit_before_check(), None);
        }
    }

    #[test]
    fn never_splice_partial_sends() {
        let e = retained_by(launcher().holder);
        let s = e.sent.unwrap();
        let act = s.act;
        let wrong = Startup { main: id(154), ..startup() };
        let mut a = checking(id(152));
        for report in times() {
            a.observe_check(Some(report));
        }
        for sent in [
            None,
            Some(BootstrapSend { sender: None, ..s }),
            Some(BootstrapSend { act: BootstrapAct { endpoint: None, ..act }, ..s }),
            other_response().sent,
        ] {
            let _ = observe_response(&mut a, &BootstrapEvidence { sent, ..e });
            assert_eq!(a.exit_before_check(), None);
        }
        assert_eq!(observe_response(&mut a, &e), B::SuppliedFactsMatch);
        assert_eq!(a.exit_before_check(), Some(id(150)));

        for send in [
            BootstrapSend { sender: Some(launcher().holder), ..s },
            BootstrapSend { act: BootstrapAct { startup: wrong, ..act }, ..s },
        ] {
            let mut a = checking(id(152));
            let changed = BootstrapEvidence { sent: Some(send), ..e };
            assert_eq!(observe_response(&mut a, &changed), B::Contradiction);
            assert_eq!(observe_response(&mut a, &e), B::SuppliedFactsMatch);
            for report in times() {
                a.observe_check(Some(report));
            }
            assert_eq!(a.exit_before_check(), None);
        }
    }

    #[test]
    fn reject_substituted_response_evidence() {
        let r = main_response();
        let x = id(153);
        let s = r.startup;
        let source = StartupSource { original: x, ..s.source };
        for other in [
            MainResponse { grant: Grant { generation: x, ..r.grant }, ..r },
            MainResponse { submission: Act { observation: x, ..r.submission }, ..r },
            MainResponse { startup: Startup { source, ..s }, ..r },
            MainResponse { startup: Startup { invocation: x, ..s }, ..r },
            MainResponse { startup: Startup { main: x, ..s }, ..r },
            MainResponse { endpoint: Endpoint { creation: x, ..r.endpoint }, ..r },
            MainResponse { exchange: RecoveryExchange { generation: x, ..r.exchange }, ..r },
            MainResponse { exchange: RecoveryExchange { exchange: x, ..r.exchange }, ..r },
            MainResponse { physical: id(68), ..r },
        ] {
            for i in 0..=3 {
                let mut a = activated();
                let target = if i == 3 { other } else { r };
                a.select_check(Some((target, id(152))));
                assert_eq!(observe_response(&mut a, &bootstrap()), B::SuppliedFactsMatch);
                for (j, (_, event, when)) in times().iter().copied().enumerate() {
                    a.observe_check(Some((if i == j { other } else { target }, event, when)));
                }
                assert_eq!(a.exit_before_check(), None);
            }
        }
    }

    #[test]
    fn reject_gaps_aliases_and_changed_histories() {
        let r = main_response();
        for i in 0..7 {
            let mut a = activated();
            match i {
                0 => a.select_check(None),
                1 => a.observe_check(Some(times()[2])),
                2 => a.select_check(Some((r, r.physical))),
                _ => {}
            }
            a.select_check(Some((r, id(152))));
            assert_eq!(observe_response(&mut a, &bootstrap()), B::SuppliedFactsMatch);
            let mut reports = times();
            match i {
                2 => reports[2].1 = Attempted(r.physical),
                3 => reports[1].1 = Exited(id(152)),
                4 => a.independent(Effect(consequence(), Some(id(8)))),
                5 => assert_eq!(observe_response(&mut a, &other_response()), B::Contradiction),
                6 => a.restart(),
                _ => {}
            }
            for report in reports {
                a.observe_check(Some(report));
            }
            assert_eq!(a.exit_before_check(), None);
        }
    }

    #[test]
    fn no_required_original_can_double_as_the_manager_response() {
        let [sent, exit, attempt] = times();
        for n in [1, 28, 31, 50, 64, 59, 67, 150, 152] {
            let reply = agreeing(Reply { response: id(n), ..accepted() });
            for late in [false, true] {
                let mut a = checking(id(152));
                if !late {
                    a.local(Event::Reply(reply));
                }
                assert_eq!(observe_response(&mut a, &bootstrap()), B::SuppliedFactsMatch);
                a.observe_check(Some(sent));
                a.observe_check(Some(exit));
                if late {
                    a.local(Event::Reply(reply));
                }
                a.observe_check(Some(attempt));
                assert_eq!(a.history().assessment(), ExactCommitment);
                assert_eq!(a.exit_before_check(), None);
                if !late && n == 150 {
                    // The known alias must not occupy the exit slot.
                    a.observe_check(Some((main_response(), Exited(id(156)), (56, 57))));
                    assert_eq!(a.exit_before_check(), Some(id(156)));
                }
            }
        }
    }

    #[test]
    fn recheck_originals_when_a_reply_arrives_after_the_exit_report() {
        for (physical, exit, attempt, expected) in [
            (67, 7, 152, None), (67, 9, 152, None), (7, 150, 152, None),
            (67, 150, 7, None), (67, 150, 9, None), (67, 13, 152, None),
            (67, 150, 15, None),
            (67, 150, 152, Some(id(150))), (67, 8, 152, Some(id(8))), // Job number.
        ] {
            let r = MainResponse { physical: id(physical), ..main_response() };
            let mut e = bootstrap();
            e.response = Some((r.exchange, r.physical));
            e.sent.as_mut().unwrap().response = r.physical;
            for late in [false, true] {
                let mut a = activated();
                a.select_check(Some((r, id(attempt))));
                let reply = agreeing(accepted());
                if !late {
                    a.local(Event::Reply(reply));
                }
                assert_eq!(observe_response(&mut a, &e), B::SuppliedFactsMatch);
                a.observe_check(Some((r, Sent, (54, 54))));
                a.observe_check(Some((r, Exited(id(exit)), (56, 57))));
                if late {
                    a.local(Event::Reply(reply));
                }
                a.observe_check(Some((r, Attempted(id(attempt)), (58, 59))));
                assert_eq!(a.exit_before_check(), expected);
                assert_eq!(a.history().response(), ReportJobAcceptance);
                assert_eq!(a.history().assessment(), ExactCommitment);
            }
        }
    }

    #[test]
    fn a_retained_reading_blocks_a_new_finding_without_erasing_an_old_one() {
        let g = grant();
        for late in [false, true] {
            let mut a = designated_commitment(g);
            a.independent(Effect(consequence(), Some(id(8))));
            a.select_startup(startup_target());
            a.select_check(Some((main_response(), id(152))));
            assert_eq!(observe_response(&mut a, &bootstrap()), B::SuppliedFactsMatch);
            let [sent, _, attempt] = times();
            a.observe_check(Some(sent));
            a.observe_check(Some((main_response(), Exited(id(93)), (56, 57))));
            if late {
                a.observe_check(Some(attempt));
            }
            a.observe_headroom(Some(limit_link(g)), Some(hard_total(g, 5)));
            assert_eq!(a.headroom_conflict(), Some((id(93), 5)));
            a.observe_check(Some(attempt));
            assert_eq!(a.exit_before_check(), late.then_some(id(93)));
        }
    }

    #[test]
    fn same_source_identity_conflicts_survive_a_missing_send() {
        let s = startup();
        let changed = Startup { main: id(154), ..s };
        let source = StartupSource { original: id(155), ..s.source };
        let foreign = Startup { source, ..changed };
        let held = HandOff::HeldBy(s.main);
        let found = Some(id(150));
        for (actual, delivery, handoff, expected, finding) in [
            (changed, s, held, B::Contradiction, None),
            (s, changed, held, B::Contradiction, None),
            (foreign, s, held, B::Incomparable, found),
            (s, foreign, held, B::Incomparable, found),
            (s, s, HandOff::NotDelivered, B::Contradiction, found),
        ] {
            for sent in [None, bootstrap().sent] {
                let mut e = BootstrapEvidence { sent, ..bootstrap() };
                let (act, result) = e.delivery.as_mut().unwrap();
                act.startup = delivery;
                *result = handoff;
                let observe = |a: &mut Account, effective| {
                    let fact = Fact::Originals(&e, None);
                    a.observe_bootstrap(
                        binding(), Some((origin(), fact)), Some(s), Some((effective, properties())),
                    )
                };
                for first in [false, true] {
                    let mut a = checking(id(152));
                    let matching = |a: &mut Account| {
                        assert_eq!(observe_response(a, &bootstrap()), B::SuppliedFactsMatch);
                    };
                    if !first {
                        matching(&mut a);
                    }
                    assert_eq!(observe(&mut a, actual), expected);
                    if first {
                        matching(&mut a);
                    }
                    for report in times() {
                        a.observe_check(Some(report));
                    }
                    assert_eq!(a.exit_before_check(), finding);
                    assert_eq!(observe(&mut a, changed), B::Contradiction);
                    assert_eq!(a.exit_before_check(), finding);
                }
            }
        }
    }

    #[test]
    fn late_exit_preserves_settlement_and_owner_history() {
        for loss in [None, Some(59)] {
            let mut a = checking(id(152));
            let original = retained_by(launcher().holder);
            assert_eq!(observe_response(&mut a, &original), B::SuppliedFactsMatch);
            let [sent, exit, attempt] = times();
            a.observe_check(Some(attempt));
            a.observe_check(Some(sent));
            a.observe_check(None);
            outstanding(&a);
            if loss.is_some() {
                a.independent(OwnerLost(loss));
            }
            cleared(&mut a);
            a.settlement(final_account());
            let history = a.history().accounting_history();
            for report in [Some(exit), None, Some(attempt), Some(exit)] {
                a.observe_check(report);
                assert_eq!(a.exit_before_check(), Some(id(150)));
                assert_eq!(observe_response(&mut a, &original), B::SuppliedFactsMatch);
                assert_eq!(a.history().accounting_history(), history);
                assert_eq!(a.history().assessment(), ExactCommitment);
                assert_eq!(a.history().response(), StopUncertain);
                assert_eq!(a.history().exposure().loss_bound, loss);
                assert_eq!(a.history().exposure().owner_lost, loss.is_some());
                assert_eq!(a.quarantined(), loss.is_some());
                assert_eq!(a.retained(), Some([16, 24]));
            }
        }
    }
}
