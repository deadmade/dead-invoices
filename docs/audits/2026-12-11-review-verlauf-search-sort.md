# Review: verlauf-search-sort

branch: t3/verlauf-popup-search-sort ← main (merge-base ed51244), 5 files + flow.md, +73 −7 in the UI plus 218 new lines of check tooling, all uncommitted.

Intent: the ticket in `docs/features/verlauf-search-sort/flow.md` and its `Picked:` lines.

Checks (HEAD ed51244, tree: UI files modified, `docs/features/verlauf-search-sort/` untracked):
`nix develop -c cargo fmt --all --check` exit 0; `nix develop -c cargo test -p invoice-core` exit 0 (36 passed);
`cargo tauri build --debug --no-bundle` green; `docs/features/verlauf-search-sort/run-check.sh <binary>` 26 PASS.

Lenses: correctness (neutral brief: the tree is uncommitted, so the built-in review doesn't apply), lean, tests, docs,
security, naming-domain, naming-pattern, naming-meaning, as workflow wf_6ee794c8-55e; one fresh verifier.

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1 | med | `desktop/ui/main.js:309` | The new parser `amount` takes the name the same file already uses for the formatted totals text (`row.amount`, `main.js:149`), so `amount(a.total)` reads like a value, not a parse. | `main.js:309`, `:314`, `:149` read; confirmed (naming-domain, naming-pattern, naming-meaning) | Rename it to `parseAmount`. | fix before merge |
| 2 | low | `docs/features/verlauf-search-sort/check.py:126` | The no-invoices step doesn't assert that `Keine Treffer.` stays hidden; dropping `!historyEntries.length \|\|` at `main.js:326` passes every step. | `check.py:126` never reads `noMatch`; confirmed (tests) | Add `st["noMatch"] == False` to that step. | worth doing |
| 3 | low | `docs/features/verlauf-search-sort/check.py:85` | Only the `aria-sort` header's text is read, so a stale ▲/▼ left on another header (or after reopening) passes. | `check.py:78,85,182`; confirmed (tests) | Return every header's text in STATE and assert that only the sorted one has an arrow. | worth doing |
| 4 | low | `docs/features/verlauf-search-sort/run-check.sh:26` | The runner is a copy of `small-business-tax-id-required/run-check.sh` (only the comment differs), so a future fix to it must be made twice. | `diff` prints only line 2; confirmed (lean) | Let the existing runner take the check as an argument and drop the copy. | worth doing |
| 5 | low | `desktop/ui/main.js:310` | `HISTORY_ORDER` is a map of comparators but reads like a list of columns. | `main.js:310-315,323`; confirmed (naming-meaning) | Rename it to `COMPARE_BY_COLUMN`. | worth doing |
| 6 | low | `desktop/ui/main.js:318` | `text` is the search query in `renderHistory`, but a cell value in the neighbouring `historyRow` and `sortableDate`. | `main.js:318,308,289`; confirmed (naming-meaning) | Rename it to `query`. | worth doing |
| 7 | low | `README.md:9` | The README's Verlauf sentence doesn't mention search or sort. | `README.md:8-9`; confirmed (docs) | Add "search it, or sort it by number, date, customer or amount". | worth doing |
| 8 | low | `docs/features/verlauf-search-sort/flow.md:120` | Walkthrough row 2 skips the sort call at `main.js:323`. | flow.md row 2 vs `main.js:323`; confirmed (docs) | Fix the line ranges. | worth doing |

Dropped: 2 without a concrete case; 2 refuted: GLOSSARY's "newest first" still holds (every opening resets to the
printed order, `main.js:351-352`); `historyEntries` names the existing `HistoryEntry` type, not a Line item.

- Gate 2, review-code: report picks: 2026-12-11

Picks: 1, 2, 3, 4, 5, 6, 7, 8

Fixed 2026-12-11: 1
Fixed 2026-12-11: 2
Fixed 2026-12-11: 3
Fixed 2026-12-11: 4
Fixed 2026-12-11: 5
Fixed 2026-12-11: 6
Fixed 2026-12-11: 7
Fixed 2026-12-11: 8

Fix check (fresh agent): 8/8 PASS. After the fixes: Verlauf check and tax-id check ALL PASS through `docs/features/small-business-tax-id-required/run-check.sh <binary> [check.py]`; the mutants for findings 2 and 3 each fail the new asserts (measured).

## Tasks

Fix 1-8: base 45ad81cc77f99b8fa95d3171e3d340967fc92950 (see the run's flow.md); files clean.

## Rulings

## Parking lot

## Deviations

## Skipped

- risk lens: its triggers don't apply (no migration, public interface, wire format, config or hot path).
- pstack interrogate: offered, skipped by the user (each adversary builds the app; disk risk).

## Run verdict
