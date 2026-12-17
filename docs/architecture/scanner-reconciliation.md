# Phase B.3.1 — Synthetic scanner coverage reconciliation

The [experiment](../../src/core/experimental/scanner-coverage.ts) tests whether two observation streams account for every member of a protected, ordered manifest. It addresses part of [issue #31](https://github.com/lloydsmart/ci-workflows/issues/31). [ADR-0015](../adr/0015-scanner-coverage.md) and the [qualification plan](redevelopment-qualification.md#scanner-equivalence) still govern scanner selection.

## What the test establishes

The [fixture](../../tests/fixtures/scanner-coverage.ts) declares the expected lengths, digests and origins independently of a script of observed inputs. The script hashes the bytes it receives. Both sides use the same canonical digest primitive. Neither reader obtains an expected outcome from the other channel.

- The coordinator binds the repository, candidate, attempt, mode, policy, tool, runtime, inventory, ordered operands and release. History inventory includes ref and tag identities, the tested commit, outgoing updates including deletions, and root and parent edges.
- Each position binds its ordinal, role, path, mode, length, content digest, eligibility and any edge and line origin. A directory occupies one position for an empty snapshot or an edge with no additions. A zero-length file has its own file identity.
- The host reports presentation and consumption separately, including the appropriate witness for regular bytes, a verified empty file or directory enumeration. Its terminal reports the unit count, synthetic exit, interruption and retirement.
- The worker reports processing state and finding count per position. Its terminal repeats the total count of units and findings. A trusted exclusion, unsupported content, a skip or incomplete processing grants no coverage. The [B.1 synthetic exit convention](../../src/core/experimental/validator.ts) applies.
- The reader records the first gap per channel. A null ordinal identifies a channel or terminal failure. Counts from individually matched, processed rows remain diagnostic if another unit fails. Missing coverage always blocks success. No paths or content leave the reader in its result.

The [tests](../../tests/scanner-coverage.test.ts) bound the fixture to 64 positions and 256 findings. These limits carry no performance or production claim. Run the tests from the repository root with the pinned Node.js environment and installed dependencies.

```sh
node --test tests/scanner-coverage.test.ts
```

## Control results

The following synthetic results matched their independently specified expectations against baseline `211bd9f` with Node.js 24.24.0. Positions start at zero.

| Control | Expected result | Observed |
| --- | --- | --- |
| Two distinct two-byte files | Both required | Passed |
| Both channels substitute the first file's bytes at the second path | Reject position 1 despite correct paths, counts and total length | Worker processing and host presentation gaps at 1 |
| Same bytes at an ordinary path and a path with a finding | One attributable finding | Failed with one at 1 |
| Join two hunks, change line origin or drop an empty edge | Reject at the first changed contribution | Gap at 1 for either hunk change, 3 for the empty edge |
| Same merge resolution against two parents | Preserve both findings | Failed with one each at 4 and 5 |
| Change a parent, drop the last contribution or omit a deletion from the inventory | Refuse credit | Gap at 5 for the parent or missing row, binding mismatch for the deletion |
| Verified empty file and empty inventory | Each passes only with its own witness | Both passed, substituted witnesses errored |
| Finding followed by an upstream skip | Retain the finding and block | One observed finding and a processing gap at 1 |
| Missing terminal, lost retirement or exit inconsistent with findings | Refuse a verdict of success | Error in each case |

A test-only projection exercises the unchanged [aggregate evaluator](../../src/core/results/index.ts) on a root and an equal-tree child. A missing contribution withholds the affected channel. With a selected plan only complete clean evidence passed. One finding failed the scanner and blocked the aggregate. Omitting either channel resulted in a missing scanner outcome and blocked the aggregate. Losing the planner blocked all four cases while preserving each scanner outcome.

## Remaining evidence

The projection, eligibility, source identities, fresh release and observations are synthetic premises. A worker that simply echoes expected identities could still misrepresent processing. This test cannot establish trustworthy live signals, detect an omission in the trusted inventory itself or show that an upstream batch preserves detector semantics. It makes no Git or scanner calls. [Independent observation](gitleaks-snapshot.md#input-and-consumption-evidence), [history acquisition](gitleaks-history.md#authority-and-closure) and [session retirement](synthetic-sessions.md) remain separate obligations.

The [B.3.2 experiments and B.3.3 assessment](scanner-feasibility.md) examine which caller observations need checking before reduction to this model. The [B.3.4 receiver review](scanner-feasibility.md#independent-engineering-review) records which inconsistencies those checks caught and which coherent errors still passed reconciliation.

[B.3.5](scanner-feasibility.md#b35--protected-preparation-reuse) applied this model to each single-operand release and to the ordered scan as a whole. The combined checks caught failures that the whole-scan result alone missed.
