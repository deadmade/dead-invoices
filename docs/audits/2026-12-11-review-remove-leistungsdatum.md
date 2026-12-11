# Review: remove-leistungsdatum

branch: remove-leistungsdatum ← origin/main (4e8248b), 11 files, +38 −98, uncommitted; intent: remove the Leistungsdatum end to end (`docs/features/remove-leistungsdatum/flow.md`, Findings and `Picked:` A).

Checks (author's latest run, on 4e8248b plus the uncommitted fix): `nix develop -c cargo fmt --all`;
`nix develop -c cargo test -p invoice-core`: 14 + 11 + 7 + 9 passed; `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'`: 78 of 78 passed.

Lenses: correctness (sonnet, neutral brief: tree uncommitted, so no built-in review), lean + risk (opus, one agent),
tests (`flows:pr-test-analyzer`, sonnet), docs + naming (sonnet, one agent). Security skipped: the diff touches no input
parsing, auth, network, process or secret code; it only deletes fields. Verify: one prover (sonnet) and one skeptic
(opus) per candidate, in a workflow (ultracode on).

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1 | low | `docs/features/invoice-template-redesign/check.sh:36`, `:48`, `:53-56` | The template layout check that CLAUDE.md:15 tells the next template change to run still expects "Leistungszeitraum", "Leistungsdatum" and the service-period dates, so it fails 3 of 32 checks on the correct new PDFs. | confirmed (prover and skeptic): `bash docs/features/invoice-template-redesign/check.sh` → 3 FAIL, 29 ok, exit 1; `pdftotext` of the check samples shows no "Leistungs". | Drop `Leistungszeitraum` from :36 and `Leistungsdatum` from :48, delete the service-period check :53-56. | worth doing |
| 2 | low | `invoice-core/tests/invoice.rs:270-277` | The old-data test loads a bare `Draft`, but old data lives only inside printed invoices, whose `computed` part also lost `service_label`/`service_date`; a later `deny_unknown_fields` on `ComputedInvoice` would break his Verlauf with every test green. Nothing is broken today. | confirmed (both): store reads only `PrintedInvoice` (`invoice-core/src/store.rs:102-126`); the risk lens loaded an old-shaped `PrintedInvoice` in a scratch binary (measured, then deleted). | Deserialize an old-shaped `PrintedInvoice` JSON (with `draft.service_from` and `computed.service_label`) in that test instead of a bare `Draft`. | worth doing |
| 3 | low | `invoice-core/templates/invoice.typ:91-96` | A hard-coded `rows.push(("Leistungsdatum", inv.invoice_date))` would bring the row back on the PDF with every test green: no test reads the template or PDF text. | confirmed (both): render tests assert only `%PDF`, font, page count, `is_ok()` (`invoice-core/tests/render.rs`); `invoices_have_no_service_date` reads only the computed JSON. | Add `assert!(!include_str!("../templates/invoice.typ").contains("Leistungs"))` to `invoices_have_no_service_date`. | worth doing |
| 4 | low | `invoice-core/src/invoice.rs:331-333` | Deleting the `invoice_date` "Ungültiges Datum" check would leave every test green; an empty Rechnungsdatum would then print with an empty due date. Pre-existing: no test covered it at 4e8248b either, the diff didn't open the gap. | plausible (prover confirmed the gap; skeptic refuted the claim that this diff caused it, `git show 4e8248b:invoice-core/tests/invoice.rs`). | In `errors_name_the_field_and_empty_lines_are_ignored`, clear `d.invoice_date` and expect `"invoice_date"` after `customer.address`. | worth doing |

Dropped: 0. Settled by a recorded decision: none.

- Gate 2, review-code: report: 2026-12-11

Picks: 1, 2, 3, 4

Fix check (workflow: a run-based sonnet checker that re-ran the three mutations and check.sh, and a reading opus
checker): PASS on all four, no regressions in code.

Fixed 2026-12-11: 1
Fixed 2026-12-11: 2
Fixed 2026-12-11: 3
Fixed 2026-12-11: 4

## Tasks

Fix 1: base b0aa9a01158eb2e3db2d75ab69d9b512320b9550, untracked at start: docs/audits/2026-12-11-review-remove-leistungsdatum.md, docs/features/remove-leistungsdatum/flow.md; files clean (`docs/features/invoice-template-redesign/check.sh`).
Fix 2: base b0aa9a0 (same snapshot); files clean (`invoice-core/tests/invoice.rs`).
Fix 3: base b0aa9a0 (same snapshot); files clean (`invoice-core/tests/invoice.rs`).
Fix 4: base b0aa9a0 (same snapshot); files clean (`invoice-core/tests/invoice.rs`).

Author's mutation runs (measured, each reverted): a hard-coded `rows.push(("Leistungsdatum", inv.invoice_date))` in the
template fails `invoices_have_no_service_date` (tests/invoice.rs:271); deleting the `invoice_date` error push fails
`errors_name_the_field_and_empty_lines_are_ignored` (:209); `deny_unknown_fields` on `ComputedInvoice` fails
`a_printed_invoice_with_a_service_date_still_loads` (:279). `bash docs/features/invoice-template-redesign/check.sh`:
29 ok, 0 FAIL, exit 0.

## Rulings

- 2026-12-11, Fix 2: renamed the test to `a_printed_invoice_with_a_service_date_still_loads`, replacing the bare-`Draft` one — the printed invoice contains a `Draft`, so one test covers both — if wrong, nothing is lost, the draft keys are still in the JSON.
- 2026-12-11, Fix 1: dropped the three stale checks without adding "lacks Leistungs" checks to `check.sh` — Fix 3's Rust assert already guards the template, and CI runs that one — if wrong, `check.sh` alone wouldn't flag a returning row.

## Parking lot

## Deviations

## Skipped

- security lens: the diff only deletes fields and inputs; no input parsing, auth, network, process or secret code.
- interrogate: offered, the user said skip (2026-12-11).

## Run verdict

See `docs/features/remove-leistungsdatum/flow.md` (Run verdict).
