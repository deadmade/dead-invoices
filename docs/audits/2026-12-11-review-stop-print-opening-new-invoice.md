# Review: stop-print-opening-new-invoice

branch: t3/stop-print-opening-new-invoice ← origin/main (dabc566), 3 files, +12 −12, 0 commits + uncommitted (plus the run's flow.md)

Called inline by /fix (`docs/features/stop-print-opening-new-invoice/flow.md`); execution native, no per-task reviews.
Checks (the caller's latest run, on dabc566 with the uncommitted fix, tree unchanged since):
`nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'` → 73/73 pass; `nix develop -c cargo test -p invoice-core` → all ok.
Lenses: combined (small diff), one opus agent: correctness (neutral brief: the built-in review needs a committed tree),
lean, tests, docs. Skipped: security (no input parsing, files, network or secrets touched), risk (no migration, public
interface, wire format or hot path), naming (no names added or renamed). Interrogate offered, declined by the user.
Verify: one fresh sonnet agent.

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1   | high | `desktop/ui/main.js:361` | After Print the form edits the printed number; typing the next invoice over it and changing the number deletes the just-printed record from the Verlauf without a question (PDF stays), doesn't count up the next number (next Neue Rechnung hits NumberTaken), and Settings changes made after Print no longer show in its preview. | confirmed: `print.rs:105` `let next = req.editing.is_none().then(…)`; `store.rs:140-146` `DELETE … WHERE invoice_number = ?1` for `editing`; `print.rs:36-41` stored snapshot when editing. Gate 1's option B text (`flow.md:66-67`) wrongly said B lets Settings save renumber the printed form: `main.js:644` needs `draft.invoice_number === dialogNextNumber`, which a printed form (004 vs next 005) can't meet. | Reopen Gate 1: switch to option B (stay on the form, `editing` stays `null`), or keep A and accept the risk | fix before merge |
| 2   | med | `desktop/ui/main.js:361`, `desktop/ui-tests/print.test.mjs:24` | Nothing pins the trim or which number `setEditing` gets: `setEditing(sent.invoice_number)` or `setEditing(editing ?? …)` keep all 73 tests green; an untrimmed `"RE-2026-001 "` would make the second Drucken send a number Rust doesn't know → NumberTaken. | confirmed: reviewer ran both mutations, 73/73 pass; `invoice.rs:329` stores the trimmed number | Under A: print a padded, changed number (`" RE-2026-009 "`) in a test and assert banner + second call's `editing`. Under B: moot for new invoices (the edit branch is old code). | worth doing |
| 3   | low | `docs/features/invoice-tool/plan.md:888-892` | The hand-check list (Task 7 Step 4) still expects the new form to show `2026-005` after Drucken (items 5, 6), and items 8–9 assume a fresh form. | confirmed: quoted lines 888, 889, 891, 892 | Item 5: add "then Neue Rechnung →" so the later items run on a new form | fix before merge |
| 4   | low | `docs/features/frontend-tests/plan.md:474` | A finished plan still describes the replaced test (`loads a new Draft`, `new_draft` called twice). | confirmed: quoted line 474 | Leave it (historical plan) or update the one line | worth doing |

Dropped: 0. Settled: none.

- Gate 2, review-code: report: 2026-12-11
Picks: 2, 3, 4. Finding 1: the user kept option A as built ("it just should be saved … the Rechnungsnummer is already set at that point", then confirmed A), accepting that renumbering a just-printed invoice renames it, as editing any Verlauf invoice already does.
Fixed 2026-12-11: 2 (both mutations now fail "Printed while editing keeps the invoice open for editing under its trimmed new number"; fresh fix check PASS)
Fixed 2026-12-11: 3 (fresh fix check PASS, by reading)
Fixed 2026-12-11: 4 (fresh fix check PASS; the line names the key assertions, not all)

## Tasks

Fix 2: base 8f46b7ba566708d6023b2ed7f766d679d1a0212f, untracked at start: the audit file, docs/features/stop-print-opening-new-invoice/flow.md; files clean (print.test.mjs).
Fix 3, Fix 4: same base; files clean (invoice-tool/plan.md, frontend-tests/plan.md).

## Rulings

## Parking lot

## Deviations

## Skipped

- security, risk, naming lenses: not applicable to the diff (see scope).
- interrogate: offered, declined by the user, 2026-12-11.
- Real app (tauri-driver) not driven: finding 1 is from reading the code.

## Run verdict
