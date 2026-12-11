---
flow: feature
phase: done
now: Done: PR handed over for t3/redesign-typst-invoice-template.
---

# Invoice template redesign: flow

## Request

> Hey, would it be possible to build a better loocking typest template? Currently it looks like shit

## Artifacts

- Prior art: [prior-art.md](prior-art.md) (source-checked)

- Spec: [spec.md](spec.md)
- Mockup (kept from the spike): [mockup/classic.typ](mockup/classic.typ), [compare-ku.png](mockup/compare-ku.png), [classic-all.png](mockup/classic-all.png)
- Plan: [plan.md](plan.md)
- ADRs: none (D5)
- Glossary: no new term (D5)

## Gates

- Gate 1, spec and Design section approved: 2026-12-11. Reopened 2026-12-11: plan review S4 and considers 3 and 6 reworded spec.md ("recipient" → customer, the stored-data non-goal, look/heading → layout/title/header) and the Design section (wiring row, D1, D4, D6, D7, and the Files block gains check.sh); no behaviour changed. Approved again: 2026-12-11.
- Gate 2, plan approved: 2026-12-11, execution: native
- Gate 3, review-code: report: 2026-12-11, picks 1–6
- Gate 4, decide: decisions confirmed (all), Skipped rows accepted: 2026-12-11

## Skipped

- pstack `interrogate` in /review-code: skipped by the user (2026-12-11).
- /review-code's three naming lenses ran as one agent (user's pick, 2026-12-11).
- Both rows above accepted by the user at Decide (2026-12-11).

## Spikes

- Throwaway mockups (2026-12-11): workflow `wf_a08a25fe-829`. Four designers each write one direction as a Typst template in the scratchpad (`mockups/{lite,classic,accent,modern}`) and render it with the four sample cases. Two judges then compare the directions. Not building: no repo file changes, and keeping any of it goes through the plan.

## Grounding

- The whole layout is one file, `invoice-core/templates/invoice.typ` (151 lines), embedded by `invoice-core/src/render.rs:8` with only Liberation Sans Regular and Bold (`render.rs:9-10`, `:24-27`); no packages, no system fonts (ADR 0001). Typst 0.15.1 (Cargo.lock), and the nixpkgs CLI is 0.15.1 too, so the template can be rendered on the dev machine with `typst compile --ignore-system-fonts --font-path invoice-core/fonts` (measured).
- Data arrives pre-formatted as JSON (`sys.inputs.data`, `ComputedInvoice`, `invoice-core/src/invoice.rs:238-252`): German amounts with `€`, dates, `service_text`, `totals` rows with a `strong` flag, `tax_note`, `payment_text`. The template never formats numbers itself.
- One renderer, three callers: the live preview (`desktop/src/lib.rs:135`, SVG per page), the logo check (`desktop/src/lib.rs:101`) and Print (`invoice-core/src/print.rs:95`, PDF).
- Tests (`invoice-core/tests/render.rs`) check only that both tax modes compile to one page, a long invoice breaks to two, markup prints literally, a logo compiles, and the PDF embeds `LiberationSans` (`render.rs:55`). Nothing checks the look.
- The current look is a decision: spec R14 and plan D7 of the invoice-tool run fixed "the first sample's structure and look (black and grey, bold headers, thin rules, bold first item line and gross total), DIN 5008 window, Liberation Sans". A redesign replaces R14's look half; the DIN 5008 window and the three-column footer content are legal/practical, not taste.
- Rendered the current template with sample data (measured, scratchpad `render/current.png`): no visible "Rechnung" title, meta block floats right with no labels column, left-aligned price column, "Pauschale" runs into the price, the totals span the full width, large empty gaps, everything at one size.
- Kleinunternehmer without a logo (the user's case, rendered, measured): the top ~45 mm are empty and the only sign of who sends it is the 7 pt return line and the footer; the single `Rechnungsbetrag` row sits alone between two full-width rules; the amount column is headed `Netto` although no VAT applies.
- Reprinting a past invoice re-renders it with the current template (`print.rs:95` uses the embedded template), so old invoices reprint in the new look (inferred from the code).
- Glossary: Invoice, Sender, Customer, Line item, Tax mode, Print, Printed invoice. ADR 0001: Typst in process, template written against the pinned Typst version.

## Prior art

- Report landed: three approaches. A, the DIN 5008 form with refined typography (classy-german-invoice, satz, letter-pro). B, an accent colour with a banner and an info block (invoice-maker). C, minimal Swiss style (mrzool LaTeX). The agent recommends A plus one restrained accent [inferred]. Liberation Sans digits are already tabular. Context7 quota was hit and no web search browser was available, so the agent opened known URLs only.
- Source check (workflow `wf_39cd80ed-a88`, three opus checkers): 45 confirmed, 1 not supported (Inter's variable font as a drawback), 0 couldn't open, 10 cite nothing (approach shapes, relabelled [inferred]), 1 inference doesn't follow (approach B's black-and-white bad fit, dropped). The report is corrected in place.
- Gap fill: today's DIN 5008 Form B geometry matches letter-pro (45 mm, 85 × 45 mm, fold marks 105/210 mm, hole mark 148.5 mm). Wikipedia says 50 mm and the norm couldn't be opened. Today's body starts at 20 mm, against a 25 mm Fluchtlinie. Liberation Sans has no SemiBold. Extra OFL weights can be embedded through `fonts([...])`, at 0.2 to 0.6 MB each.

## Findings

- Fixed 2026-12-11: review findings 1–6 (see Review).

## Options

- His goal (2026-12-11): "it just shouldn't hurt his eyes. The invoice is more a formality but it shouldn't look like a 3 year old played around in Word." The Kleinunternehmer page without a logo looks the weirdest to him.

### Direction

Picked: Classic, a calm black-and-grey DIN 5008 letter, with the judges' fixes (user, 2026-12-11).

- Offered: lite (smallest: today's layout with the defects fixed), classic, accent (classic plus a muted slate blue), modern (tints, zebra rows, shaded total). All four were rendered in four sample cases.
- Two independent opus judges, one on looks and one on correctness and print, both ranked classic > accent > lite > modern. Classic is the only one with the address text at DIN's 25 mm and a page count on every page of a long invoice (measured by the judge from the PNGs).
- Recommended: classic, because it fits "a formality that doesn't hurt the eyes" with no colour to clash with a logo or print badly.
- Seam with this approach: the tax mode and the service-date wording stay in `compute` (D6).

### Tax-mode labels

Picked: Rust computes the amount header and the split service date (D6). Rejected: the template derives them from `tax_note` and by splitting `service_text`.

### Reprints

Picked: the new look for reprints. The app isn't in production yet (D7).

## Plan review

### Plan review round 1 (2026-12-11)

Workflow `wf_bdf736c7-a02`: correctness (fable), fit (opus), simpler (sonnet), naming (sonnet). 20 findings became 4 should-fix and 11 consider after merging; 0 blocking, 0 dropped.

- S1, should-fix (correctness and fit): two tests write `target/render-samples/long.pdf`, so the check reads a racy file. Merged with the consider that check.sh ignores test failures. → Own folder `target/render-samples/check/`; check.sh deletes it and exits 1 if the tests fail (user).
- S2, should-fix (correctness and fit): the empty-draft test never reaches the logo branch (measured: a garbage logo compiles when `has_logo` is false). → Mirror `lib.rs:96-101` (`logo_name: Some("")`) and assert garbage bytes fail (user).
- S3, should-fix (correctness and fit): 8.5/9.5 pt info-block text wraps the service period (measured with pdftotext). → Keep the mockup's 8/9 pt, plus a check that the period stays on one line (user).
- S4, should-fix (naming): "recipient" is a glossary avoid-word for Customer. → "customer's address" in the spec, the Design section and the plan; this reopens Gate 1 for wording (user).
- Considers done (user, as recommended): (1) the colour grep covers named colours, oklab/oklch and gradient, ignoring comments; (2) `edge` split into `long-values` (name over 60 characters, a right-edge check) and `no-email` (phone kept, so a stray "·" can show); (3) the spec non-goal is reworded for the stored display fields; (4) docs commits use `docs:`; (5) names are `writes_check_samples`, `long_invoice_fills_exactly_two_pages`, `small-business` and `vat19`; (6) "amount column header", "title" and "layout"; (10) the old-docs notes are kept, worded "layout".
- Fix check (fresh opus agent): S1–S4 all PASS. It raised two new gaps, now fixed. The period check compared an 8 pt label with 9 pt dates within ±1 pt; it now compares the two dates. `writes_check_samples` must create its folder, since check.sh deletes it. The colour grep finds nothing in the mockup once comments are removed (run by the checker). No fresh-eyes round: no decision changed the plan's shape.
- Considers declined (user, as recommended): (7) skip Task 1, since the user picked D6; (8) split Task 3, since the mockup already holds all of it; (9) word checks in Rust, since no PDF-text crate is available; (11) a store compatibility test, since `#[serde(default)]` covers it and the reviewer measured it.

## Tasks

Ledger: `.superpowers/sdd/plan/progress.md` (git-ignored; deleted after the final review, its rulings copied below). Final review (fable, fresh): ready to merge, 0 Critical, 0 Important, 6 Minor (5 parked, 1 is the untracked run folder, committed at Decide).

- Task 1: base 5985b6f (untracked then: the run folder `docs/features/invoice-template-redesign/` only) — files clean (3 of 3 listed, size 45 of ~45, adds as listed)
- Task 2: base 6c9bbf4 (untracked then: the run folder) — files clean (2 of 2 listed, size 155 of ~140, adds as listed). check.sh on the old template: exit 1, FAIL on Rechnungsnummer, Betrag, lacks Netto, Seite 1/2 von 2, both windows (x < 25 mm; long-values also below 90 mm) and both logo letterheads.
- Task 3: base 23244a9 (untracked then: the run folder). Render tests 7/7 pass; `long_invoice_fills_exactly_two_pages` passes on the old template too (a pin, as the plan says, not a failing-first test). check.sh: exit 0, 29 ok, after the fix under **Deviations**; the fixed script still fails 9 checks on the old template (measured). Eye check (60 and 90 dpi PNGs against `mockup/classic-all.png`): letterhead, info block with the bold number, "Rechnung 2026-003" title, sentence-case 8.5 pt headers, hairline rows, compact ruled total, three-paragraph closing and bold footer name as Step 1 says; nothing overlaps or clips; in `long-values` the customer name and the 90-character title wrap in their areas and "Pauschale" stands clear of "1.120,00 €"; in `logo-square` the logo sits above the name, well above the return line; `no-email` shows "Tel. 0761 123456" alone with no stray "·"; `long` repeats the headers on page 2 with a running head and "Seite n von 2". Files: the 4 listed plus check.sh (deviation, decided (a): own commit 5094974); size 272 of ~330; adds nothing new.
- Fix 1–6 (review picks): base fa98a64, untracked at start: the run folder and `docs/audits/2026-12-11-review-redesign-typst-invoice-template.md` — files clean; fix check 6/6 PASS

## Rulings

- 2026-12-11, Final: a sender name over ~165 mm wrapping the letterhead stands — no real name is that long; the letterhead wraps rather than clipping — an odd-looking letterhead for an extreme name. — confirmed
- 2026-12-11, Final: small logos scaled up to the 14 mm cap stand — same as the old template; a tiny logo shown readable is what he'd expect — a blurry upscaled bitmap logo. — confirmed
- 2026-12-11, Final: an address of 8+ lines leaving the window stands — DIN's address zone holds about 6 lines, and 7 fit (measured by the reviewer) — an over-long address shows partly outside the window. — confirmed
- 2026-12-11, Final: the 1.2 mm gap between an item's title and its details stands — taken unchanged from the approved mockup — a taste nit. — confirmed
- 2026-12-11, Final: an end-before-start service period still printing in the preview stands — unchanged by this branch; Print is blocked by the field error — none at Print. — confirmed
- 2026-12-11, Final: check.sh stays out of CI — the plan says so (docs paths are ignored there) — a later layout regression goes unnoticed until someone runs it. — confirmed
- 2026-12-11, Final: the real app's preview and Print were not driven — the renderer's callers are unchanged; the core tests and `cargo check -p dead-invoices` pass (measured) — a preview-only glitch would show in the window. — confirmed

## Parking lot

- flows `executing-plans` `scripts/task-done`: it records the last `test result` line of a cargo workspace run, which is the doc-test summary (`0 passed`), so every ledger line here reads "0 passed" although 40 tests ran; record the summed counts or the first failing line instead (skill fix, via superpowers `writing-skills`). (/learn) — follow-up (confirmed 2026-12-11)
- flows `implement` Start/Resume: "has the base moved" runs `git merge-base --is-ancestor <that branch> HEAD` against the local branch; in a worktree whose local `main` is stale it passed while `origin/main` had moved (this run). Compare against the fetched remote branch (skill fix). (/learn) — follow-up (confirmed 2026-12-11)
- `invoice-core/templates/invoice.typ:59`, `:106-111`: an empty IBAN prints a bare "IBAN" and an empty return line still draws its rule (only in the preview before Settings are filled); use `labeled("IBAN", …)` and skip the empty box. (final review, Minor 1) — follow-up (confirmed 2026-12-11)
- `docs/features/invoice-template-redesign/check.sh`: the logo check measures only the sender name; also assert the contact line below it stays above 45 mm. (final review, Minor 2) — follow-up (confirmed 2026-12-11)
- `invoice-core/templates/invoice.typ:22`: one unbreakable word over ~45 characters in a line title overflows into the number columns (`hyphenate: false`, as before); hyphenate the title cell only. (final review, Minor 3) — follow-up (confirmed 2026-12-11)
- `invoice-core/templates/invoice.typ:189`: with 7–8 three-line items the unbreakable closing can sit alone on page 2. (final review, Minor 4) — drop (confirmed 2026-12-11)
- `docs/features/invoice-template-redesign/check.sh:7`: `nix shell nixpkgs#poppler-utils` isn't pinned with `--inputs-from .`. (final review, Minor 5) — follow-up (confirmed 2026-12-11)

## Deviations

### Task 3 fixes check.sh, a Task 2 file

Status: decided 2026-12-11: (a), the fix lands in its own `test(invoice-core)` commit before Task 3's commit (user). Confirmed at Decide.

- What: check.sh reported two false FAILs on the new template (`long has 'Seite 1 von 2'` and both logo letterhead checks). Cause (measured): under `set -o pipefail`, `grep -q` and awk's early `exit` close the pipe while `pdftotext` still writes, so it dies of SIGPIPE and the pipeline fails although the text is there. The same bug can turn a `lacks` check into a false ok. The fix (5 lines) makes grep and awk read all input. With it: 29 ok, exit 0 on the new template; 9 FAIL, exit 1 on the old one.
- Why the plan doesn't hold: check.sh belongs to Task 2; Task 3's Files list doesn't name it.
- Options: (a) keep the fix and commit it on its own as `test(invoice-core): ...` before Task 3's commit (recommended: Task 3's commit stays the layout, and the check is only trustworthy with the fix); (b) keep it inside Task 3's commit; (c) drop it, and Task 3 can't pass its check step.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| R1 letterhead names the sender, empty items left out | 3 | `invoice-core/templates/invoice.typ:70` | check.sh `logo-* letterhead name above 45 mm`, `no-email … '·'`; eye check |
| R2 info block with label/value rows; Kundennummer optional; Leistungsdatum for one date | 1, 3 | `invoice-core/src/invoice.rs:353`, `invoice-core/templates/invoice.typ:91` | `invoice.rs` tests `missing_service_date_leaves_both_parts_empty`, `service_period_and_payment_text`; check.sh `Rechnungsnummer`, `no-email lacks 'Kundennummer'`, `service period on one line` |
| R3 title "Rechnung <number>" | 3 | `invoice-core/templates/invoice.typ:125` | check.sh `small-business has 'Rechnung 2026-003'` |
| R4 readable table: hairlines, sentence-case ≥ 8.5 pt headers, right-aligned numbers, bold first line | 3 | `invoice-core/templates/invoice.typ:131-163` | eye check (`long-values`: "Pauschale" clear of "1.120,00 €") |
| R5 amount header by tax mode | 1, 3 | `invoice-core/src/invoice.rs:413`, `invoice-core/templates/invoice.typ:143` | `invoice.rs` small-business and VAT tests; check.sh `Betrag`, `lacks 'Netto'`, `vat19 has 'Netto'` |
| R6 compact ruled total under the amount column | 3 | `invoice-core/templates/invoice.typ:169` | check.sh `vat19 has 'Gesamt (brutto)'`; eye check |
| R7 window fit, fold and hole marks, 25 mm body | 3 | `invoice-core/templates/invoice.typ:25`, `invoice-core/templates/invoice.typ:29`, `invoice-core/templates/invoice.typ:104` | check.sh `address in the window` (small-business, long-values) |
| R8 every legal detail stays; § 19 note black at body size | 3 | `invoice-core/templates/invoice.typ:39`, `invoice-core/templates/invoice.typ:191` | check.sh `Gemäß § 19 UStG`, `Steuernummer`, `IBAN`, `vat19 lacks '§ 19'` |
| R9 black and grey only | 3 | `invoice-core/templates/invoice.typ:7-9` | check.sh `template uses no colour` |
| R10 closing as three paragraphs | 3 | `invoice-core/templates/invoice.typ:189-194` | check.sh `Bitte überweisen Sie`, `Vielen Dank für Ihren Auftrag!` (review pick 2); eye check |
| R11 long invoice: 2 pages, repeated headers, "Seite n von 2", running head, no number on one page | 3 | `invoice-core/templates/invoice.typ:34`, `invoice-core/templates/invoice.typ:42`, `invoice-core/templates/invoice.typ:141` | `render.rs` `long_invoice_fills_exactly_two_pages`; check.sh `Seite 1/2 von 2`, `long page 2 has 'Beschreibung'`, `long page 2 has the running head` (review pick 3), `small-business lacks 'Seite'` |
| R12 logo scaled into the letterhead | 3 | `invoice-core/templates/invoice.typ:76` | `render.rs` `empty_draft_renders_and_a_bad_logo_is_rejected` (renamed by review pick 1), `logo_is_drawn_when_given`; check.sh `logo-square`/`logo-wide` |
| R13 three-column grey footer on every page | 3 | `invoice-core/templates/invoice.typ:39-66` | check.sh `long page 2 has 'IBAN'`; eye check |
| R14 long values wrap | 3 | `invoice-core/templates/invoice.typ:104`, `invoice-core/templates/invoice.typ:133` | check.sh `long-values address in the window, name on two lines`; eye check |
| (prep) sample PDFs and the check | 2 | `invoice-core/tests/render.rs:90`, `docs/features/invoice-template-redesign/check.sh` | `writes_check_samples`; check.sh fails 9 on the old template (measured) |

No goal without code, no code without a goal (the old-docs notes are D4).

## Review

- /review-code branch: [docs/audits/2026-12-11-review-redesign-typst-invoice-template.md](../../audits/2026-12-11-review-redesign-typst-invoice-template.md). Verdict: 1 to fix before merge (a test name), 7 worth doing; correctness, risk and security found nothing. Picks 1–6, all fixed in one round (rename; R10 and R11 checks in check.sh; CLAUDE.md line; one `with-logo`; no repeated leading), fix check 6/6 PASS. Left: 7 (join-set's `none` filter) and 8 (duplicate logo test), not picked. Latest run after the fixes (HEAD fa98a64 plus the uncommitted fixes): fmt clean, 40 tests pass, check.sh 32 ok.

## Learned

- `docs/solutions/check-script-fails-although-the-text-is-there.md`: `pipefail` plus `grep -q` or an early awk `exit` fails a check on SIGPIPE (cost a false FAIL and a deviation in Task 3).
- `CLAUDE.md` (Commands): local `main` lags `origin/main` here; fetch and use `origin/main` (cost a 55-commit review package and a missed "base moved" check at resume).
- Parked for Decide: two skill fixes (executing-plans' `task-done` ledger count; implement's base-moved check), under **Parking lot**.
- Also found: `origin/main` moved during the run (2b5c5b5, window tests #16, no overlap with invoice-core; trial merge clean, measured with `git merge-tree`). Offered before Decide.

## Run verdict

Worked as a whole: yes; clean: yes (checks green on the final tree; one round of review fixes, all passing their fix check; no task redone or split; no decision reopened; no pre-existing red check). By Decide's rules, 2026-12-11.
