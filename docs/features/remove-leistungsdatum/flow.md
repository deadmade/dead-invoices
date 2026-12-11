---
flow: fix
phase: done
now: Done: PR handed over for remove-leistungsdatum.
---

# Remove Leistungsdatum: flow

## Request

Pls remove Leistungsdatum!

Scope asked 2026-12-11 before Phase 1, because a 19 % VAT invoice legally needs the date: the user picked
"Remove completely" (form and PDF, both tax modes) over "Kleinunternehmer only" (recommended) and "Optional
everywhere".

## Artifacts

- Worktree `.claude/worktrees/remove-leistungsdatum`, branch `remove-leistungsdatum`, cut from `origin/main` 4e8248b
  (the main checkout sat on the old `upgrade-rust-2024-edition` branch, far behind `origin/main`).
- Law: § 34a UStDV, https://www.gesetze-im-internet.de/ustdv_1980/__34a.html (Kleinunternehmer invoice: issue date
  only, no Leistungsdatum; verified, read by a fetch agent). § 14 Abs. 4 Nr. 6 UStG requires the Leistungsdatum on a
  normal (19 % VAT) invoice, even when it equals the invoice date (IHK summary,
  https://www.ihk.de/rheinhessen/recht-steuern/steuern-finanzen/steuern/umsatzsteuer/pflichtangaben-fuer-rechnungen-1453032).

## Gates

- Gate 1, cause approved: 2026-12-11
- Gate 2, review-code: report: 2026-12-11 (picks 1, 2, 3, 4)

## Skipped

All accepted by the user at Decide, 2026-12-11.

- interrogate (4 adversary agents): offered at the review, the user said skip, 2026-12-11.
- Security lens: the diff only deletes fields and inputs (no input parsing, auth, network, process or secret code).
- Real app window not driven (tauri-driver); the form is covered by the headless window tests, the PDF by `check.sh` and an eye check of `vat19-1.png`.

## Grounding

- The service date is design decision D8 (`docs/features/invoice-tool/plan.md:175`): a service date plus an optional
  end date; with an end date the invoice shows a period.
- Path: the window's two date inputs (`desktop/ui/index.html:57-64`, `data-field="service_from"` / `"service_to"`,
  bound generically by `desktop/ui/main.js:124-125` and `:194`) → `Draft.service_from` / `service_to`
  (`invoice-core/src/invoice.rs:183-184`) → `compute` validates them and builds `service_label` / `service_date`
  (`invoice.rs:338-360`, fields at `:243-244`) → the template's info block row
  (`invoice-core/templates/invoice.typ:95`). `new_draft` fills `service_from` with today (`invoice.rs:485`).
- Blast radius:
  - Stored data: drafts and printed invoices are stored as JSON (`invoice-core/src/store.rs:148`, insert-only for
    printed invoices). `Draft` is `#[serde(default)]` and nothing uses `deny_unknown_fields`, so old rows that still
    hold `service_from` / `service_to` load fine with the fields gone (inferred from serde's default; the change
    adds a test for it). Already printed PDFs on disk are untouched.
  - Tests that set or assert the fields: `invoice-core/tests/{invoice,render,print,store}.rs`,
    `desktop/ui-tests/window.mjs:155-156`, `desktop/ui-tests/history.test.mjs:14-15`.
  - Docs: `GLOSSARY.md:27` (Service date entry). Older run docs (invoice-tool, invoice-template-redesign spec and plan)
    describe history and stay as they are. `docs/features/invoice-template-redesign/check.sh` is not history: CLAUDE.md
    tells template changes to run it; it was missed here and fixed after review (finding 1).
- `git log` on the path: last change a0421a4 (template redesign, split `service_text` into label and date); no bug.
- No dependency involved, so no upstream search.

## Findings

Final checks (measured 2026-12-11, on 4e8248b plus the uncommitted change, after /learn): `nix develop -c cargo fmt --all --check` ok; `nix develop -c cargo test -p invoice-core` 14 + 11 + 7 + 9 passed; `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'` 78/78; `bash docs/features/invoice-template-redesign/check.sh` 29 ok, 0 FAIL, exit 0; `nix develop -c cargo build -p dead-invoices` finished. No `shortcut:` lines added.


Regression tests before the fix (measured, 2026-12-11, author's run):
- `nix develop -c cargo test -p invoice-core --test invoice`: `invoices_have_no_service_date` FAILED at
  `invoice-core/tests/invoice.rs:299`, the `!contains("Leistungs")` assert; 14 others passed.
- `nix develop .#ui -c node --test --test-name-pattern='Leistungsdatum' 'desktop/ui-tests/*.test.mjs'`:
  `the invoice has no Leistungsdatum field` failed, `3 !== 1` date inputs.
- `a_stored_draft_with_a_service_date_still_loads` passes before and after: it pins that old stored rows still load,
  not the bug.

After the fix (measured, same day): `nix develop -c cargo fmt --all`, then `nix develop -c cargo test -p invoice-core`:
all suites ok (14 + 11 + 7 + 9); window tests `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'`: 78 of 78
pass. `pdftotext` of `target/render-samples/Vat19.pdf`: info block reads Rechnungsnummer, Kundennummer,
Rechnungsdatum, no Leistungsdatum row.


Reproduction (measured, 2026-12-11, on 4e8248b): `nix develop -c cargo test -p invoice-core --test invoice` →
13 passed, including `small_business_has_one_total_and_the_note`, which asserts
`c.service_label == "Leistungsdatum"` and `c.service_date == "20.10.2026"` (`invoice-core/tests/invoice.rs:137-138`).
The window shows the "Leistungsdatum" and "bis (optional)" inputs (`desktop/ui/index.html:57-64`).

Cause: not a defect but design decision D8. `compute` always turns `service_from` into a "Leistungsdatum" (or
"Leistungszeitraum") row on the PDF, and reports "Ungültiges Datum" when it is empty, so it can't be left out.

Note for the user: with the Leistungsdatum gone, a 19 % VAT invoice misses a detail § 14 Abs. 4 Nr. 6 UStG requires.
The user chose this knowingly.

## Options

### Fix

Picked: A, remove it end to end (the user's answer at Gate 1, 2026-12-11).

- **A. Remove it end to end (recommended).** Drop `service_from` / `service_to` from `Draft`, `service_label` /
  `service_date` from `ComputedInvoice`, their check in `compute` and the line in `new_draft`; drop the template row
  and the two inputs; update the tests and fixtures that set them; remove the GLOSSARY entry (D8 in `docs/features/invoice-tool/plan.md` stays as history; see Parking lot).
  Files: `invoice-core/src/invoice.rs`, `invoice-core/templates/invoice.typ`, `desktop/ui/index.html`,
  `invoice-core/tests/{invoice,render,print,store}.rs`, `desktop/ui-tests/{window.mjs,history.test.mjs,window.test.mjs}`,
  `GLOSSARY.md`. Regression tests: in `invoice-core/tests/invoice.rs`, a fresh draft computes with no errors and
  nothing "Leistungs…" in the result, and an old stored draft that still has the fields loads; in
  `desktop/ui-tests/window.test.mjs`, the Rechnung section has no Leistungsdatum or "bis" input.
- **B. Hide it only.** Remove the inputs and the template row, keep the stored fields and `compute`'s logic. Smaller
  Rust diff, but leaves dead fields and a check for a date nobody can enter. Not recommended.

Proof (fresh sonnet agent, scratch worktree of fix snapshot e27c9d0, 2026-12-11; measured by it, scratch removal
checked by the author): with the fix, `invoices_have_no_service_date` ok and `the invoice has no Leistungsdatum field`
pass. Before the fix (base 4e8248b plus only the two tests, `git diff --stat` shows just those two files):
`invoice-core/tests/invoice.rs:300:5: assertion failed: !serde_json::to_string(&c).unwrap().contains("Leistungs")`
and `3 !== 1` at `start.test.mjs:13:10`. Both fail on the stated assert, not on a compile error.

## Plan review

## Tasks

Task 1: base 4e8248b9b8b27028d63b63ed7abec3924649127f (HEAD; `git stash create` printed nothing), untracked at start: docs/features/remove-leistungsdatum/flow.md, files clean (11 changed files, all on the Files list as amended under Deviations; `window.test.mjs` not needed). Fix snapshot: e27c9d0d40c4484115b9e9b398b8dafab96f4d5a.

## Rulings

- 2026-12-11, Fix 2 (review-code): renamed the old-data test to `a_printed_invoice_with_a_service_date_still_loads`, replacing the bare-`Draft` one — the printed invoice contains a `Draft`, so one test covers both — if wrong, nothing is lost, the draft keys are still in the JSON. — confirmed 2026-12-11
- 2026-12-11, Fix 1 (review-code): dropped the three stale checks without adding "lacks Leistungs" checks to `check.sh` — Fix 3's Rust assert already guards the template, and CI runs that one — if wrong, `check.sh` alone wouldn't flag a returning row. — confirmed 2026-12-11
- 2026-12-11, Task 1: left decision D8 in `docs/features/invoice-tool/plan.md:175` and the redesign run's spec/plan untouched — CLAUDE.md treats those docs as history that predates later changes — if wrong, a reader of D8 thinks the app still has a service date. — confirmed 2026-12-11

## Parking lot

- `docs/adr/`: ADR "Invoices carry no service date", superseding D8; trade-off: a 19 % VAT invoice then lacks the Leistungsdatum § 14 Abs. 4 Nr. 6 UStG requires (Kleinunternehmer invoices don't need it, § 34a UStDV). Hard to see from the code why it's missing. — follow-up (Decide, 2026-12-11)
- `docs/features/invoice-template-redesign/check.sh`: move the live layout check out of a run folder to a stable path (e.g. `scripts/check-invoice-layout.sh`) and point CLAUDE.md there, so run folders stay history; this run nearly treated it as history. — follow-up (Decide, 2026-12-11)

## Deviations

### The window test goes in `desktop/ui-tests/start.test.mjs`, not `window.test.mjs`

Status: decided 2026-12-11: `start.test.mjs` replaces `window.test.mjs` on the Files list. Confirmed at Decide, 2026-12-11.

Gate 1's Files list named `window.test.mjs`, which holds only the harness's self-tests; the window's start-up checks
live in `start.test.mjs`. Options: `start.test.mjs` (recommended, where the start-up form is tested) or
`window.test.mjs` as listed.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| No Leistungsdatum input in the form | Task 1 | `desktop/ui/index.html:49-58` (Rechnung fieldset, two inputs left) | `desktop/ui-tests/start.test.mjs` `the invoice has no Leistungsdatum field` |
| No Leistungsdatum row on the PDF, no service date stored or checked | Task 1 | `invoice-core/src/invoice.rs:178-185` (`Draft`), `:236-251` (`ComputedInvoice`), `invoice-core/templates/invoice.typ:91-96` | `invoice-core/tests/invoice.rs` `invoices_have_no_service_date` |
| Old stored drafts and printed invoices still load | Task 1 | `invoice-core/src/invoice.rs:178` (`#[serde(default)]`, no `deny_unknown_fields`) | `invoice-core/tests/invoice.rs` `a_stored_draft_with_a_service_date_still_loads` |

## Review

Audit: `docs/audits/2026-12-11-review-remove-leistungsdatum.md`. Verdict: ready (0 to fix before merge, 4 worth doing, all low).
The user picked all four; fixed 2026-12-11 in one round (check.sh's stale checks; old printed invoice load test; template
guard; invalid Rechnungsdatum error test), each mutation-checked by the author and PASS by two independent fix checkers.

## Learned

- CLAUDE.md (Commands): a scratch worktree building an older commit into this tree's `CARGO_TARGET_DIR` leaves stale
  `invoice-core` artifacts (E0063 on removed fields); `cargo clean -p invoice-core` clears it.
- Memory `new-runs-from-origin-main.md`: fetch and cut a run's worktree from `origin/main`; the main checkout sits on
  old branches.
- Parked: the ADR and the check.sh move (Parking lot).

## Run verdict

Worked as a whole: yes; clean: yes (checks green, review ready, one round of review fixes, no decision reopened). By Decide's rules, 2026-12-11.
