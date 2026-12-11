# Review: frontend-tests

branch: t3/frontend-tests ← origin/main (cc6557b), 17 files, +1200 −135, 10 commits + untracked run docs

Run inline from `/implement frontend-tests` (Finish), after per-task reviews and a final whole-branch review. Intent:
[spec](../features/frontend-tests/spec.md), [plan](../features/frontend-tests/plan.md), flow.md's Picked option B.
Checks (HEAD 6d0b9d7): `cargo fmt --all --check` clean; `cargo test -p invoice-core` 36 passed; window tests 55/55 in
8.6 s. Lenses (workflow `wf_ec911561-68b`): correctness (neutral brief: untracked run docs), lean, tests, docs,
security, risk, naming-domain, naming-pattern, naming-meaning; one opus verifier. 20 candidates: 16 verified, 2 dropped
without a case, 2 settled.

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1 | med | `desktop/ui-tests/units.test.mjs:93` | The local `unit` holds a CSS selector (`:93`, `:119`) while the same file's `unitSent(win, unit)` and `option(unit)` take `unit` as a unit value: one name, two meanings (naming-meaning). | confirmed: `:93 const unit = '[data-field="lines.13.unit"]'` vs `:10 const unitSent = (win, unit) => … a.draft.lines[0]?.unit === unit` | rename the locals to `unitField` | fix before merge |
| 2 | med | `desktop/ui-tests/print.test.mjs:13` | The helper `print(win)` also types `Beratung` into line item 0 and waits for its preview, which the name hides though the Printed test's expected Draft depends on it (naming-meaning). | confirmed: `:12-18` comment "Fills line item 0 and waits for its preview, then clicks Drucken." | rename to `fillAndPrint` | fix before merge |
| 3 | med | `desktop/ui/main.js:362` | Printing an invoice opened from the Verlauf (`editing` set) is untested: sending `editing: null` or dropping the banner after the re-print passes every test. | confirmed: mutations `setEditing(null)` and `editing: null` in the `print_invoice` call → `pass 55 fail 0` | a print test that opens RE-2026-002, prints, asserts `editing: 'RE-2026-002'`, no second `new_draft`, banner kept | worth doing |
| 4 | med | `desktop/ui-tests/settings.test.mjs:103` | The next-number test reads only `#invoice-number`, so a Draft that keeps (and prints) the old number after the save goes unnoticed. | confirmed: deleting `main.js:646` `draft.invoice_number = settings.next_invoice_number;` → `pass 55 fail 0` | also `waitForCall('preview', (a) => a.draft.invoice_number === 'RE-2026-010')` | worth doing |
| 5 | med | `desktop/ui-tests/history.test.mjs:110` | Verlauf search is pinned only on the number and sort only on Nummer: a search ignoring customer/date/total, `parseAmount` without the comma fix, a date sort without the dd.mm.yyyy rewrite, and a reopen keeping the old search all pass. | confirmed: four mutations (search fields `[e.invoice_number]`, `parseAmount` `.replace(',', '.')` dropped, `sortableDate` identity, `main.js:439` deleted) → each `pass 55 fail 0` | search `müller` and `1.234`; a Betrag sort; a Datum sort with dates whose text order differs; reopen clears the search | worth doing |
| 6 | med | `desktop/ui-tests/window.mjs:294` | `windowTest`'s fail-on-problems decision (R2) and its console report (R8) are never exercised: weakening it leaves the suite green while no window test fails on a page error. | confirmed: `if (!failure && !problems.length) return;` → `if (!failure) return;` gives `pass 55 fail 0`; already a Parking-lot line | a `window.test.mjs` test running `node --test` on a fixture outside the glob; assert non-zero exit, the command named, `page console:` | worth doing |
| 7 | med | `desktop/ui/main.js:140` | No test answers `preview` with pages, so the rendered invoice preview (the window's main output) is unpinned. | confirmed: `$('#preview').innerHTML = ''` mutation → `pass 55 fail 0`; every fixture has `pages: []` | answer two SVG pages in the totals test; assert two `#preview .page` | worth doing |
| 8 | med | `desktop/ui/main.js:145` | Line totals map onto non-empty line items only (`k++`); with a cleared middle line item the later rows would show the wrong total — untested. | confirmed: `computed.lines[i]?.total` mutation → `pass 55 fail 0` | a lines test A, '' (cleared), C with two computed lines | worth doing |
| 9 | low | `desktop/ui/main.js:135` | The stale-error guard (an older preview rejecting after a newer one is shown) is unpinned. | confirmed: `showError(error)` unguarded → `pass 55 fail 0` | in the newer-preview test, release the older call with `{error: 'Bitte X'}`; assert `#note` empty | worth doing |
| 10 | low | `desktop/ui/main.js:431` | The `history()` rejection path is untested: stale rows beside the error after a failed reopen pass. | confirmed: deleting the hide loop → `pass 55 fail 0` | `history: [{value: ENTRIES}, {error: 'Fehler in der Datenbank X'}]`, reopen, assert list hidden | worth doing |
| 11 | low | `desktop/ui/main.js:359` | Reloading the customer list after Printed is unpinned. | confirmed: deleting `loadCustomers();` → `pass 55 fail 0` | in the Printed test, `calls('customers')` has 2 | worth doing |
| 12 | low | `desktop/ui/main.js:171` | A preview error for a field with no element (shown as a note), messages joined with ` · `, and the customer list's 8-entry cap are untested. | confirmed: deleting the `showNote` call and `.slice(0, 8)` → each `pass 55 fail 0` | one preview-errors case with an unknown field and two messages on one field; optionally nine customer matches | worth doing |
| 13 | low | `desktop/ui-tests/lines.test.mjs:4` | `EMPTY_PREVIEW` is a hand copy of `answersWithSettings().preview`: a second place to update if the reply shape changes. | confirmed: equals `window.mjs:152` | `const EMPTY_PREVIEW = answersWithSettings().preview;` | worth doing |
| 14 | low | `desktop/ui-tests/print.test.mjs:8` | Parameter `print_invoice` is snake_case where every other JS local is camelCase (naming-pattern). | confirmed: `function withPrint(print_invoice)` vs `withHistory(more)` | `withPrint(answer)` with `print_invoice: answer` | worth doing |
| 15 | low | `desktop/ui-tests/settings.test.mjs:4` | `WITHOUT_SETTINGS` vs `smallBusinessAnswers`/`printedAnswers`/`answers` for the same kind of object (naming-pattern). | confirmed: `:4`, `:37`, `customers.test.mjs:9` | `withoutSettingsAnswers` | worth doing |
| 16 | low | `desktop/ui-tests/window.test.mjs:46` | Test name "click does what a real click does" doesn't say what it checks (blocked by an open modal; moves focus) (naming-meaning). | confirmed: the body asserts no `new_draft` under the modal and `activeElement` `s-name` | "click focuses its target and cannot reach past an open modal" | worth doing |

Dropped without a concrete case: 2 (the documented command needs no non-glob form; a `flake.nix`-only PR skipping CI
can't miss anything the `ui` job checks, and `flake.nix` was in `paths-ignore` before this branch).

Settled: CI `ui` job uses the runner's preinstalled Node and Chromium with no setup action — plan.md:127 (D5)
Settled: `win.close()` also returns the problem list; rename suggested — plan.md:187 (Test seams, `openWindow` and `Win.close()`)

Gate 3, review-code: report: 2026-12-11

Picks: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16

Fixed 2026-12-11: 1
Fixed 2026-12-11: 2
Fixed 2026-12-11: 3
Fixed 2026-12-11: 4
Fixed 2026-12-11: 5
Fixed 2026-12-11: 6
Fixed 2026-12-11: 7
Fixed 2026-12-11: 8
Fixed 2026-12-11: 9
Fixed 2026-12-11: 10
Fixed 2026-12-11: 11
Fixed 2026-12-11: 12
Fixed 2026-12-11: 13
Fixed 2026-12-11: 14
Fixed 2026-12-11: 15
Fixed 2026-12-11: 16

Fix check (opus, fresh): 16/16 PASS; 17 mutations re-run in a scratch worktree, each now fails a test; no regressions; suite 61/61 in ~5.6 s.

## Tasks

- Fix 1–16: base 6d0b9d7; untracked at start: this audit file and the run docs (one fix wave) — files clean (7 test
  files, all named by the findings); commit 02bb1d4

## Rulings

## Parking lot

- `desktop/ui-tests/window.mjs`: every Chromium start leaves an empty `org.chromium.Chromium.chromium_chrome_url_fetcher_*`
  dir in `TMPDIR` (pre-existing since Task 1; inside `nix develop` it's the shell's temp dir).
- `desktop/ui-tests/window.test.mjs`: the nested `node --test` run (#6) has no `spawnSync` timeout; the child is bounded
  by its own 15 s test timeout and 5 s DevTools timeouts.

## Deviations

## Skipped

None: all nine lenses and the verifier ran. Not run: the CI `ui` job on a GitHub runner (the branch isn't pushed).

## Run verdict

Recorded in the run's flow.md (`docs/features/frontend-tests/flow.md`, Run verdict): worked as a whole: yes; clean: yes.
