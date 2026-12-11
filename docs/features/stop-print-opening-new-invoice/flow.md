---
flow: fix
phase: done
now: Done: PR opened for t3/stop-print-opening-new-invoice.
---

# Stop Print opening a new invoice: flow

## Request

Hey, pls dont open a new invoice when I press drucken. Let the user do that!

## Artifacts

- Reproduction: `desktop/ui-tests/print.test.mjs`, test "Printed: shows the note, loads a new Draft and frees the buttons"
- Design source of the behaviour: `docs/features/invoice-tool/plan.md:877`

## Gates

- Gate 1, cause approved: 2026-12-11 Reopened 2026-12-11: review finding 1 (A can rename the just-printed invoice) and Gate 1 misstated B's downside; A confirmed by the user 2026-12-11
- Gate 2, review-code: report: 2026-12-11

## Skipped

- Todo list per phase: the session has no task tool.
- interrogate (review-code): offered, declined by the user, 2026-12-11. Accepted 2026-12-11.
- Real app (tauri-driver) not driven; the window tests cover the behaviour. Accepted by the user 2026-12-11.
- security, risk, naming lenses: not applicable to the diff (audit file).

## Grounding

Done inline (a handful of reads; no Explore agents needed).

- How: `#print` click handler, `desktop/ui/main.js:334-370`. On `Printed` it shows the note, reloads customers, then
  `if (editing === null) await newInvoice(); else setEditing(sent.invoice_number.trim());` (`main.js:361-362`).
  `newInvoice()` (`main.js:319`) calls `new_draft` and replaces the form.
- Why: deliberate since the first window commit `226a477`, from `docs/features/invoice-tool/plan.md:877`
  ("For a new invoice, then start a fresh `new_draft`. When editing, stay on the invoice.").
- Rust side, `invoice-core/src/print.rs:105-116`: Print of a new invoice records it under its trimmed number and counts
  up the next number; Print with `editing = <n>` replaces record `<n>`, keeps its stored Settings snapshot
  (`settings_snapshot_for`, `print.rs:31`) and does not count up.
- Blast radius of `editing` in the window: preview (`main.js:130`), Print (`main.js:342/345`), banner (`setEditing`,
  `main.js:305`), Settings save renumbers an untouched new form only when `editing === null` (`main.js:645`).
  No Rust change needed. No dependency involved, so no upstream search.

## Findings

Reproduction (measured): `nix develop .#ui -c node --test --test-name-pattern='Printed' desktop/ui-tests/print.test.mjs`
→ "✔ Printed: shows the note, loads a new Draft and frees the buttons" passes: after `Printed` the window calls
`new_draft` a second time and the form shows the next number `RE-2026-002`. That passing test pins the unwanted
behaviour.

Cause (verified, `main.js:361`): the window starts a fresh `new_draft` after every Print of a new invoice, by design
(plan.md:877). Nothing else triggers it.

Consequence to handle: once printed, the form's number is taken. If the form stayed with `editing === null`, a second
Drucken would hit `NumberTaken` (inferred from `print.rs:116` and `store.rs:130`).

## Options

### Fix

Picked: A, stay on the printed invoice and switch to editing it under its trimmed number.

- **A (recommended):** after `Printed`, always stay on the invoice and switch to editing it:
  `setEditing(sent.invoice_number.trim())` for both cases. The banner shows "Bearbeitung von Rechnung <n>", a second
  Drucken corrects the same record (asks before replacing the PDF), and "Neue Rechnung" starts the next one. Touches
  only the Print handler; Settings-save renumbering correctly stops applying to the printed form.
  (Correction 2026-12-11, from review: B's Settings-renumber downside below was wrong, `main.js:644` can't match a printed form. The user confirmed A anyway.)
  Files: `desktop/ui/main.js`, `desktop/ui-tests/print.test.mjs`, `docs/features/invoice-tool/plan.md` (line 877).
- **B:** stay on the form but leave it as a new invoice (`editing === null`). Smaller in words, but a second Drucken
  fails with "Die Nummer … ist schon vergeben", and Settings save could renumber the printed form. Not recommended.

## Plan review

## Tasks

Task 1: base dabc566a2455375688008ad0e0a1eb024d946e68, untracked at start: docs/features/stop-print-opening-new-invoice/flow.md; files clean (main.js, print.test.mjs, plan.md: the three Option A names).

Phase 4 runs (author's, measured):
- Regression test before the fix: `nix develop .#ui -c node --test --test-name-pattern='Printed: shows' desktop/ui-tests/print.test.mjs` → ✖, "timed out after 2 s waiting for the editing banner shown".
- After the fix, full window suite: `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'` → 73 tests, 73 pass.
- Core: `nix develop -c cargo test -p invoice-core` → all ok (no Rust changed).

Phase 5 proof (fresh sonnet agent, scratch worktree of snapshot 450c0e1): with the fix ✔ (1/1); with `main.js` and `plan.md` restored to dabc566 ✖ "timed out after 2 s waiting for the editing banner shown", console empty, a behavioural failure. Scratch worktree removed (checked: `git worktree list`).

## Rulings

- 2026-12-11, Fix 4: updated the finished frontend-tests plan's line to the new test (key assertions only) instead of rewriting it in full. Why: it is a historical plan. Cost if wrong: that one line stays incomplete. confirmed

## Parking lot

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| Drucken no longer opens a new invoice; the printed one stays, now being edited | Task 1 | desktop/ui/main.js:361 | desktop/ui-tests/print.test.mjs:24 |

## Review

Audit: [docs/audits/2026-12-11-review-stop-print-opening-new-invoice.md](../../audits/2026-12-11-review-stop-print-opening-new-invoice.md)
Verdict line (report): `Verdict: 2 to fix before merge` (findings 1 and 3). Finding 1 resolved by the user keeping A; fixed 2 (test with a padded renumber, kills two surviving mutations), 3 (invoice-tool plan hand-check list), 4 (frontend-tests plan line). Fresh fix check: PASS on all three.
Latest run after the fixes: `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'` → 73/73 pass, on HEAD dabc566 with the uncommitted changes.

## Learned

- Memory (feedback): `plain-short-gate-questions.md`, ask gate questions about what he sees in the app, keep code-path evidence in the run files. Written by /learn.
- Nothing for CLAUDE.md, GLOSSARY.md or docs/solutions/: the cause was a deliberate design line, and plan.md:877 now records the new behaviour.

## Run verdict

Worked as a whole: yes; clean: yes (window tests 73/73 and core tests green; review done, its finding 1 resolved by the user keeping A, findings 2–4 fixed in one round and checked; Gate 1's reopening is a Gates line). By Decide's rules, 2026-12-11.
