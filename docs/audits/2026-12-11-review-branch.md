# Review: branch invoice-tool

branch: invoice-tool ← main (merge-base 75ce756), 34 files, +10823 −4 (about 3040 lines without Cargo.lock, fonts, icons and docs), 18 commits + uncommitted flow.md. Called inline by `/implement invoice-tool`. Execution was subagent-driven, with per-task reviews and a final whole-branch review.

Intent: [spec.md](../features/invoice-tool/spec.md), [plan.md](../features/invoice-tool/plan.md), and flow.md's `Picked:` lines.

Checks (the caller's latest run, at 00191e2 with only flow.md uncommitted):
- `nix-shell --run 'cargo build -p dead-invoices && cargo test -p invoice-core'`: build clean, 33 passed, 0 failed (measured).
- CI: run 48675762000 (d8e648f) is green on every job, including both signed Windows builds. Run 48679846230 (00191e2) was still running when this report was written.

Lenses: correctness (sonnet, neutral brief, because the built-in code review needs a tree with nothing uncommitted), lean (opus), tests (sonnet, pr-test-analyzer brief), docs (sonnet), security (opus), risk (opus), and naming (sonnet; naming-domain, naming-pattern and naming-meaning combined in one agent). One opus verifier then went over all 29 candidates.

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1 | med | `core/tests/print.rs:52` | Test helper `printed_at(out)` shares its name with the `PrintedInvoice.printed_at` timestamp. It returns the expected `Printed { path }` for a hard-coded 2026-004. | confirmed: `fn printed_at(out: &Path) -> PrintOutcome { PrintOutcome::Printed { path: out.join("Rechnung 2026-004.pdf") … } }`, used at :58 next to `row.printed_at` | Rename it to `printed_2026_004(out)` | fix before merge |
| 2 | low | `core/tests/invoice.rs:10` | The `first.len() <= 3` check that refuses "1234.567" has no test. If that check is loosened, the amount becomes 1.234.567,00 € without any error. | confirmed: mutation `<= 4` at `core/src/invoice.rs:35`, all tests pass | Add "1234.567" to the bad list | worth doing |
| 3 | low | `core/tests/print.rs:16` | No print test uses a logo. If Print dropped the logo, every test would still pass. | confirmed: passing `None` at `core/src/print.rs:65` leaves all tests green | One print test with `save_logo` + `logo_name`; assert the PDF differs from one printed without the logo | worth doing |
| 4 | low | `core/tests/invoice.rs:74` | The default single-date text "Leistungsdatum: …" is never asserted. | confirmed: changing the label leaves all tests green | Assert `service_text` in the Kleinunternehmer test | worth doing |
| 5 | low | `core/tests/invoice.rs:125` | History entry date formatting and customer name are not pinned. | confirmed: the test asserts only `.total` | Assert the whole `HistoryEntry` | worth doing |
| 6 | low | `core/tests/store.rs:96` | The sort of the customer suggestions by name is not pinned, because the newest customer is also first alphabetically. | confirmed: the data order equals the sorted order; `store.rs:144` | Make "Jugend Huisheim" the newest; expect the same order | worth doing |
| 7 | low | `src/main.js:18` | 8 of the 14 `APP_MESSAGES` prefixes can never reach a rejected invoke: FieldError texts, setup-only texts, and NumberTaken. The comment invites more dead entries. | confirmed: the sources at `invoice.rs:6-7,13,317-328,381`, `lib.rs:205`, `store.rs:37,48,112`, `print.rs:84` | Keep the 6 reachable prefixes and reword the comment | worth doing |
| 8 | low | `core/src/invoice.rs:59` | `format_eur`/`format_quantity` handle negative values, but no caller can pass one. | confirmed: the parsers refuse signs and the totals are non-negative | Remove the sign handling (about 4 lines) | worth doing |
| 9 | low | `GLOSSARY.md:39` | There is no glossary entry for Draft or for the settings snapshot. | confirmed: `GLOSSARY.md:39-41` | Add the two entries | worth doing |
| 10 | low | `core/tests/print.rs:41` | The test helpers `next`, `rows` and `entries` are vague; `entries` reads like History entries. | plausible: `print.rs:41-51` | Rename to `next_number`, `printed_count`, `pdf_names` | worth doing |
| 11 | low | `src-tauri/src/lib.rs:45` | Shell helper `printed(store, n)` looks an invoice up or fails, while test helpers named `printed` build one. | plausible: `lib.rs:45-47` vs `core/tests/invoice.rs` | Rename to `require_printed` | worth doing |
| 12 | low | `src/index.html:12` | The History button id `#history` reads like the list, next to `#open-settings` and `#history-list`. | plausible: `index.html:11-13,106`, `main.js:320` | Rename to `open-history` | worth doing |

Dropped without a case: 0.

Picks: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12

Fixed 2026-12-11: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 (one fix wave by an opus agent; a fresh opus fix check found all 12 PASS. 2–6: the new tests fail on the named mutation and pass on the real source. The check's nit on 9, that the snapshot also holds the logo, was fixed by the controller. Re-run: `cargo test -p invoice-core` 34 passed, `cargo build -p dead-invoices` clean.)

- Settled: pdf_file_name maps '2026/001' and '2026-001' to one file — docs/features/invoice-tool/flow.md:145
- Settled: payment text '1 Tagen' / '0 Tagen' — docs/features/invoice-tool/flow.md:155
- Settled: edits typed while Print runs are dropped — docs/features/invoice-tool/flow.md:141
- Settled: render test logo_is_drawn_when_given asserts only is_ok — docs/features/invoice-tool/flow.md:128
- Settled: quantities_parse_to_hundredths duplicates the amounts test — docs/features/invoice-tool/plan.md:282
- Settled: render tests write sample PDFs to ../target/render-samples — docs/features/invoice-tool/plan.md:486-495, :537
- Settled: CI windows-build has the signing key in its env — docs/features/invoice-tool/plan.md:806, :1017, D20 :186
- Settled: release.yml uses tauri-action@v0 and rust-toolchain@stable, GH_TOKEN at workflow level — docs/features/invoice-tool/plan.md:184, :979, :321
- Settled: stored JSON shapes unversioned, one bad row breaks the history — docs/features/invoice-tool/plan.md:347; flow.md:146
- Settled: 5 MB logo cap too large for the preview payload — docs/features/invoice-tool/flow.md:193
- Settled: printed_invoices columns written but never read — docs/features/invoice-tool/plan.md:579, :626
- Settled: nothing enforces that identifier/productName never change — docs/features/invoice-tool/plan.md:210, D24 :190
- Settled: Tauri commands reuse the core names — docs/features/invoice-tool/plan.md:728, D23 :189
- Settled: load_printed_invoice returns only the Draft — docs/features/invoice-tool/plan.md:189, :728
- Settled: ComputedLine.pos uses the avoided word 'position' — docs/features/invoice-tool/plan.md:359
- Settled: format_eur does not pair with parse_amount — docs/features/invoice-tool/plan.md:259
- Settled: invoice_date is ISO on Draft, German on HistoryEntry — docs/features/invoice-tool/plan.md:353, :356, :360

Claims the docs lens could not check, all of them Windows- or release-side: the NSIS uninstaller checkbox wording (README.md:51-52), the installer file names (README.md:20-21), the SmartScreen and Smart App Control wording (README.md:26-34), the progress bar during the update install (README.md:58-59), and the tauri-action release behaviour (README.md:90-93).

Risk lens, unmeasured: the cost of a 6.4 MB SVG per preview on WebView2 ARM when the logo is large.

## Tasks

- Fix 1–12: base 00191e2, untracked at start: docs/audits/2026-12-11-review-branch.md (this file).

## Rulings

## Parking lot

## Deviations

## Skipped

- The built-in `code-review` skill was not run as the correctness lens, because the tree had an uncommitted flow.md. The neutral ponytail brief ran instead.
- The naming lenses ran combined in one agent instead of three, to keep the run under 10 agents.
- Nothing in this review ran on Windows. The lenses read code, and the tests lens ran mutations in a scratch copy.

## Run verdict
