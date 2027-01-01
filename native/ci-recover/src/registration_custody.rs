//! Synthetic receiver custody for one rejected E -> R class 4 registration.
//! Supply independent originals in order. Keep them and any recording
//! failures separately. This summary cannot authenticate or detect omissions.
//! No protocol acceptance, authority, actual disposal or release follows.

// Opaque synthetic originals only. No descriptor numbers or wire encoding.
type Id = core::num::NonZeroU64;

// Physical receipt in the original holder's table, fresh on every delivery.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Receipt {
    attempt: Id,
    holder: Id,
    generation: Id,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Installation {
    receipt: Receipt,
    acquisition: Id, // Fresh for each installation, including aliases.
    object: Option<Id>, // A known acquisition can lack object evidence.
}

// Independent originals for this receipt. Supply None if any is unproved.
struct Originals {
    receipt: Receipt,
    main: Id,
    attempt_directory: Id,
    parent: Id,
    kill: Id,
    events: Id,
    monitor_directory: Id,
    membership: Id,
}

#[must_use]
#[derive(Debug, PartialEq, Eq)]
enum Identity {
    OrderedMatch,
    Mismatch,
    Unproven,
}

// Separate outstanding accounts. Receiver evidence cannot reduce any of them.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct OtherCharges {
    sender: Id,
    manager: Id,
    queued: Id,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct BadCredentials {
    declared: u16,
    mismatch: Id,
}

// Stop the receiving authority and independently reconcile its table on
// unsafe enumeration, even with zero recorded liabilities outstanding.
#[must_use]
#[derive(Debug, PartialEq, Eq)]
enum Receiver {
    Outstanding(usize),
    StopAndReconcile { recorded_due: usize, overflow: bool },
}

mod custody {
    use super::{
        BadCredentials, Id, Identity, Installation, Originals, OtherCharges, Receipt, Receiver,
    };

    #[derive(Clone, Copy, PartialEq, Eq)]
    enum State {
        Held,
        Disposed,
        Disputed,
    }

    #[derive(Clone, Copy)]
    struct Charge {
        original: Installation,
        state: State,
    }

    // The 120-byte reference permits 26 installations without credentials.
    // Neither the semantic ceiling of 16 nor the declared count sizes custody.
    const CAPACITY: usize = 26;

    #[must_use]
    pub(super) struct Collection {
        receipt: Receipt,
        other: OtherCharges,
        originals: Option<Originals>,
        slots: [Option<Charge>; CAPACITY],
        uncertain: bool,
        overflow: bool,
    }

    #[must_use]
    pub(super) struct Rejected {
        table: Collection,
        reason: BadCredentials,
        ended: bool,
    }

    impl Collection {
        pub(super) fn new(
            receipt: Receipt,
            other: OtherCharges,
            originals: Option<Originals>,
        ) -> Self {
            Self {
                receipt,
                other,
                originals,
                slots: [None; CAPACITY],
                uncertain: false,
                overflow: false,
            }
        }

        fn find(&mut self, acquisition: Id) -> Option<&mut Charge> {
            self.slots.iter_mut().flatten().find(|c| c.original.acquisition == acquisition)
        }

        // Supply None for a gap, malformed fragment or unbound acquisition.
        // Continue with every safely attributable installation on either side.
        // Err returns a still charged excess original for independent teardown.
        pub(super) fn record(&mut self, actual: Option<Installation>) -> Result<(), Installation> {
            let Some(i) = actual.filter(|i| i.receipt == self.receipt) else {
                self.uncertain = true;
                return Ok(());
            };
            if let Some(c) = self.find(i.acquisition) {
                if c.original != i || c.state == State::Disposed {
                    c.state = State::Disputed;
                }
                self.uncertain = true;
                return Ok(());
            }
            self.uncertain |= i.object.is_none();
            let Some(slot) = self.slots.iter_mut().find(|s| s.is_none()) else {
                self.uncertain = true;
                self.overflow = true;
                return Err(i);
            };
            *slot = Some(Charge { original: i, state: State::Held });
            Ok(())
        }

        // Independent end of this exact traversal and its installed population.
        // None includes interrupted preparation. Only now record semantic refusal.
        pub(super) fn reject(
            mut self,
            end: Option<(Receipt, usize)>,
            reason: BadCredentials,
        ) -> Rejected {
            let recorded = self.slots.iter().flatten().count();
            self.uncertain |= end != Some((self.receipt, recorded));
            Rejected { table: self, reason, ended: false }
        }
    }

    impl Rejected {
        pub(super) fn reason(&self) -> BadCredentials {
            self.reason
        }

        pub(super) fn other_charges(&self) -> OtherCharges {
            self.table.other
        }

        // Historical comparison only. No class 53 or 5 acknowledgement,
        // migration, readiness or qualification. Disposal uses acquisitions.
        pub(super) fn identity(&self) -> Identity {
            let Some(o) = &self.table.originals else {
                return Identity::Unproven;
            };
            if self.ended || self.table.uncertain || o.receipt != self.table.receipt {
                return Identity::Unproven;
            }
            let expected = [
                o.main,
                o.attempt_directory,
                o.parent,
                o.kill,
                o.events,
                o.monitor_directory,
                o.membership,
            ];
            // This synthetic comparison requires seven distinct originals.
            for (index, object) in expected.iter().enumerate() {
                if expected[..index].contains(object) {
                    return Identity::Unproven;
                }
            }
            // Slots retain delivery order through disposal. Compare length too.
            let delivered = self.table.slots.iter().flatten().map(|c| c.original.object);
            if delivered.eq(expected.map(Some)) {
                Identity::OrderedMatch
            } else {
                Identity::Mismatch
            }
        }

        // Independent irreversible disposal of this actual acquisition only.
        // Missing or incomparable proof earns nothing. Never bank a disposal.
        pub(super) fn disposal(&mut self, actual: Option<Installation>) {
            let Some(i) = actual.filter(|i| i.receipt == self.table.receipt) else {
                return;
            };
            let Some(c) = self.table.find(i.acquisition) else {
                self.table.uncertain = true;
                return;
            };
            if i.object.is_none() {
                return;
            }
            if i != c.original {
                c.state = State::Disputed;
                self.table.uncertain = true;
            } else if !self.ended && c.state == State::Held {
                c.state = State::Disposed;
            }
        }

        // Interruption or loss of continuity ends all local reductions.
        pub(super) fn interrupt(&mut self) {
            self.ended = true;
        }

        // Late discovery of a surviving acquisition, or a gap in enumeration.
        // Adverse evidence remains effective even after interruption.
        pub(super) fn survivor(
            &mut self,
            actual: Option<Installation>,
        ) -> Result<(), Installation> {
            self.interrupt();
            self.table.uncertain = true;
            self.table.record(actual)
        }

        pub(super) fn receiver(&self) -> Receiver {
            let due = self.table.slots.iter().flatten()
                .filter(|c| c.state != State::Disposed).count();
            if self.table.uncertain {
                Receiver::StopAndReconcile { recorded_due: due, overflow: self.table.overflow }
            } else {
                Receiver::Outstanding(due)
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::custody::{Collection, Rejected};
    use super::Identity::{Mismatch, OrderedMatch, Unproven};
    use super::{BadCredentials, Id, Installation, Originals, OtherCharges, Receipt, Receiver};
    use super::Receiver::{Outstanding, StopAndReconcile};

    fn id(n: u64) -> Id {
        Id::new(n).unwrap()
    }

    fn receipt() -> Receipt {
        Receipt { attempt: id(31), holder: id(32), generation: id(33) }
    }

    fn others() -> OtherCharges {
        OtherCharges { sender: id(41), manager: id(42), queued: id(43) }
    }

    fn reason() -> BadCredentials {
        BadCredentials { declared: 7, mismatch: id(61) }
    }

    fn installed(n: u64) -> Installation {
        Installation { receipt: receipt(), acquisition: id(n), object: Some(id(100 + n)) }
    }

    fn alias() -> Installation {
        Installation { acquisition: id(8), ..installed(1) }
    }

    fn originals() -> Originals {
        Originals {
            receipt: receipt(),
            main: id(101),
            attempt_directory: id(102),
            parent: id(103),
            kill: id(104),
            events: id(105),
            monitor_directory: id(106),
            membership: id(107),
        }
    }

    fn first(n: u64) -> Collection {
        let mut c = Collection::new(receipt(), others(), Some(originals()));
        for i in 1..=n {
            c.record(Some(installed(i))).unwrap();
        }
        c
    }

    fn reject(c: Collection, n: usize) -> Rejected {
        c.reject(Some((receipt(), n)), reason())
    }

    fn stop(recorded_due: usize) -> Receiver {
        StopAndReconcile { recorded_due, overflow: false }
    }

    fn foreign() -> [Receipt; 3] {
        [
            Receipt { attempt: id(51), ..receipt() },
            Receipt { holder: id(52), ..receipt() },
            Receipt { generation: id(53), ..receipt() },
        ]
    }

    #[test]
    fn seven_disposals_leave_the_extra_alias_charged() {
        assert_eq!(alias().object, installed(1).object);
        let mut seven = reject(first(7), 7);
        let mut eight = first(7);
        eight.record(Some(alias())).unwrap();
        let mut eight = reject(eight, 8);
        assert_eq!(eight.reason(), seven.reason());
        assert_eq!(seven.reason().declared, 7);
        assert_eq!(seven.receiver(), Outstanding(7));
        assert_eq!(eight.receiver(), Outstanding(8));

        for n in 1..=7 {
            seven.disposal(Some(installed(n)));
            eight.disposal(Some(installed(n)));
        }
        assert_eq!(seven.receiver(), Outstanding(0));
        assert_eq!(eight.receiver(), Outstanding(1));
        eight.disposal(Some(installed(1)));
        assert_eq!(eight.receiver(), Outstanding(1));
        for receipt in foreign() {
            eight.disposal(Some(Installation { receipt, ..alias() }));
        }
        assert_eq!(eight.receiver(), Outstanding(1));
        eight.disposal(Some(alias()));
        assert_eq!(eight.receiver(), Outstanding(0));
        assert_eq!(seven.other_charges(), others());
        assert_eq!(eight.other_charges(), others());
    }

    #[test]
    fn repeating_an_acquisition_does_not_create_an_alias() {
        let mut c = first(7);
        c.record(Some(installed(1))).unwrap();
        let mut r = reject(c, 7);
        assert_eq!(r.receiver(), stop(7));
        for n in 1..=7 {
            r.disposal(Some(installed(n)));
        }
        assert_eq!(r.receiver(), stop(0));
    }

    #[test]
    fn gaps_do_not_hide_known_installations_on_either_side() {
        for gap in [None, Some(Installation { receipt: foreign()[1], ..installed(2) })] {
            let mut c = first(1);
            c.record(gap).unwrap();
            c.record(Some(installed(3))).unwrap();
            let mut r = reject(c, 2);
            assert_eq!(r.receiver(), stop(2));
            r.disposal(Some(installed(2)));
            r.disposal(Some(installed(3)));
            assert_eq!(r.receiver(), stop(1));
            r.disposal(Some(installed(1)));
            assert_eq!(r.receiver(), stop(0));
        }
    }

    #[test]
    fn independent_completion_must_cover_this_receipt() {
        assert_eq!(reject(first(0), 0).receiver(), Outstanding(0));
        assert_eq!(first(0).reject(None, reason()).receiver(), stop(0));
        for end in [None, Some((foreign()[2], 1)), Some((receipt(), 0)), Some((receipt(), 2))] {
            let mut r = first(1).reject(end, reason());
            assert_eq!(r.receiver(), stop(1));
            r.disposal(Some(installed(1)));
            assert_eq!(r.receiver(), stop(0));
        }
    }

    #[test]
    fn missing_object_evidence_cannot_match_itself_or_be_repaired() {
        let partial = Installation { object: None, ..installed(1) };
        let mut c = first(0);
        c.record(Some(partial)).unwrap();
        let mut r = reject(c, 1);
        for proof in [None, Some(partial), Some(installed(1))] {
            r.disposal(proof);
            assert_eq!(r.receiver(), stop(1));
        }
    }

    #[test]
    fn conflicting_originals_block_credit_in_either_order() {
        for (a, b) in [(alias(), installed(8)), (installed(8), alias())] {
            let mut c = first(0);
            c.record(Some(a)).unwrap();
            c.record(Some(b)).unwrap();
            let mut r = reject(c, 1);
            r.disposal(Some(a));
            assert_eq!(r.receiver(), stop(1));
            r.disposal(Some(b));
            assert_eq!(r.receiver(), stop(1));

            let mut c = first(0);
            c.record(Some(a)).unwrap();
            let mut r = reject(c, 1);
            r.disposal(Some(a));
            assert_eq!(r.receiver(), Outstanding(0));
            r.interrupt();
            r.disposal(Some(b));
            assert_eq!(r.receiver(), stop(1));
        }
    }

    #[test]
    fn interruption_blocks_credit_but_preserves_late_exposure() {
        let mut r = reject(first(2), 2);
        r.disposal(None);
        r.disposal(Some(Installation { object: None, ..installed(2) }));
        assert_eq!(r.receiver(), Outstanding(2));
        r.disposal(Some(installed(1)));
        r.interrupt();
        r.disposal(Some(installed(2)));
        assert_eq!(r.receiver(), Outstanding(1));
        r.survivor(Some(installed(1))).unwrap();
        r.survivor(Some(alias())).unwrap();
        r.disposal(Some(alias()));
        assert_eq!(r.receiver(), stop(3));
    }

    #[test]
    fn a_disposal_cannot_clear_a_later_discovery() {
        let mut r = reject(first(0), 0);
        r.disposal(Some(alias()));
        assert_eq!(r.receiver(), stop(0));
        r.survivor(Some(alias())).unwrap();
        r.disposal(Some(alias()));
        assert_eq!(r.receiver(), stop(1));
    }

    #[test]
    fn a_late_survivor_after_empty_enumeration_stays_charged() {
        let mut r = reject(first(0), 0);
        assert_eq!(r.receiver(), Outstanding(0));
        r.survivor(Some(alias())).unwrap();
        assert_eq!(r.receiver(), stop(1));
        r.disposal(Some(alias()));
        assert_eq!(r.receiver(), stop(1));
    }

    #[test]
    fn custody_crosses_the_protocol_ceiling() {
        for n in [16, 17, 18, 26] {
            let count = usize::try_from(n).unwrap();
            let mut r = reject(first(n), count);
            assert_eq!(r.receiver(), Outstanding(count));
            for i in 1..=n {
                r.disposal(Some(installed(i)));
            }
            assert_eq!(r.receiver(), Outstanding(0));
        }
    }

    #[test]
    fn use_all_26_slots_and_return_every_excess_charge() {
        let mut c = first(26);
        assert_eq!(c.record(Some(installed(27))), Err(installed(27)));
        let mut r = reject(c, 26);
        assert_eq!(r.receiver(), StopAndReconcile { recorded_due: 26, overflow: true });
        for n in 1..=26 {
            r.disposal(Some(installed(n)));
        }
        assert_eq!(r.survivor(Some(installed(28))), Err(installed(28)));
        assert_eq!(r.receiver(), StopAndReconcile { recorded_due: 0, overflow: true });
        r.survivor(Some(installed(26))).unwrap();
        assert_eq!(r.receiver(), StopAndReconcile { recorded_due: 1, overflow: true });
        assert_eq!(r.other_charges(), others());
    }

    fn controls() -> [Installation; 7] {
        [1, 2, 3, 4, 5, 6, 7].map(installed)
    }

    fn delivery(expected: Option<Originals>, actual: [Installation; 7]) -> Rejected {
        let mut c = Collection::new(receipt(), others(), expected);
        for i in actual {
            c.record(Some(i)).unwrap();
        }
        reject(c, 7)
    }

    #[test]
    fn swapping_attempt_and_monitor_keeps_every_charge() {
        let mut actual = controls();
        actual[0].acquisition = id(90);
        let mut ordered = delivery(Some(originals()), actual);
        actual.swap(1, 5);
        let mut swapped = delivery(Some(originals()), actual);
        assert_eq!(ordered.identity(), OrderedMatch);
        assert_eq!(swapped.identity(), Mismatch);
        for r in [&mut ordered, &mut swapped] {
            assert_eq!(r.reason(), reason());
            assert_eq!(r.receiver(), Outstanding(7));
            for (n, i) in actual.into_iter().rev().enumerate() {
                r.disposal(Some(i));
                r.disposal(Some(i));
                assert_eq!(r.receiver(), Outstanding(6 - n));
            }
            assert_eq!(r.other_charges(), others());
        }
    }

    #[test]
    fn substitutions_and_aliases_still_require_individual_disposal() {
        for index in 0usize..7 {
            let mut actual = controls();
            for object in [Some(id(900)), actual[(index + 1) % 7].object] {
                actual[index].object = object;
                let mut r = delivery(Some(originals()), actual);
                assert_eq!(r.identity(), Mismatch);
                assert_eq!(r.receiver(), Outstanding(7));
                for (n, i) in actual.into_iter().enumerate() {
                    r.disposal(Some(i));
                    assert_eq!(r.receiver(), Outstanding(6 - n));
                }
                assert_eq!(r.other_charges(), others());
            }
        }
    }

    #[test]
    fn declared_seven_cannot_mask_short_or_surplus_delivery() {
        for n in [6, 8] {
            let count = usize::try_from(n).unwrap();
            let r = reject(first(n), count);
            assert_eq!(r.identity(), Mismatch);
            assert_eq!(r.receiver(), Outstanding(count));
        }
    }

    #[test]
    fn varying_only_the_originals_leaves_custody_intact() {
        let changed = Originals { parent: id(800), ..originals() };
        let r = delivery(Some(changed), controls());
        assert_eq!(r.identity(), Mismatch);
        assert_eq!(r.receiver(), Outstanding(7));

        let mut repeated = originals();
        repeated.monitor_directory = repeated.attempt_directory;
        let wrong = foreign().map(|receipt| Some(Originals { receipt, ..originals() }));
        for expected in [None, Some(repeated)].into_iter().chain(wrong) {
            let r = delivery(expected, controls());
            assert_eq!(r.identity(), Unproven);
            assert_eq!(r.receiver(), Outstanding(7));
        }
    }

    #[test]
    fn unsafe_enumeration_precludes_comparison() {
        let mut gap = first(1);
        gap.record(None).unwrap();
        for n in 2..=7 {
            gap.record(Some(installed(n))).unwrap();
        }
        let mut unknown = controls();
        unknown[1].object = None;
        for r in [
            reject(gap, 7),
            first(7).reject(None, reason()),
            delivery(Some(originals()), unknown),
        ] {
            assert_eq!(r.identity(), Unproven);
            assert_eq!(r.receiver(), stop(7));
        }
        let mut full = first(26);
        assert_eq!(full.record(Some(installed(27))), Err(installed(27)));
        let r = reject(full, 26);
        assert_eq!(r.identity(), Unproven);
        assert_eq!(r.receiver(), StopAndReconcile { recorded_due: 26, overflow: true });
    }

    #[test]
    fn interruption_and_late_evidence_preclude_a_stale_match() {
        let mut r = reject(first(7), 7);
        r.disposal(Some(installed(1)));
        assert_eq!(r.identity(), OrderedMatch);
        r.interrupt();
        assert_eq!(r.identity(), Unproven);
        r.survivor(Some(installed(1))).unwrap();
        assert_eq!(r.identity(), Unproven);
        assert_eq!(r.receiver(), stop(7));
        assert_eq!(r.other_charges(), others());
    }
}
