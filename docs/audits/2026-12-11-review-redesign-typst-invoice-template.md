# Review: redesign-typst-invoice-template

branch: t3/redesign-typst-invoice-template ← origin/main (merge-base 5985b6f), 7 tracked files, +357 −114, 4 commits, plus the untracked run folder `docs/features/invoice-template-redesign/` (spec, plan, flow, prior art, mockup).

Intent: `docs/features/invoice-template-redesign/spec.md` and `plan.md`, and the `Picked:` lines in its flow.md (Direction: Classic; tax-mode labels computed in Rust; reprints in the new look).

Checks (HEAD fa98a64, tree: only the run folder untracked): `nix develop -c cargo fmt --all --check` exit 0; `nix develop -c cargo test -p invoice-core` exit 0 (40 passed); `bash docs/features/invoice-template-redesign/check.sh` exit 0 (29 ok, 0 FAIL); `nix develop -c cargo check -p dead-invoices` exit 0. The Windows build runs only in CI.

Lenses: correctness (neutral brief: the run folder is untracked, so the built-in review doesn't apply), lean, tests, docs, risk, security, and naming (domain, pattern and meaning as one agent, the user's pick); one fresh verifier. Correctness, risk and security found nothing. Risk measured old rows read by the new code, new rows read by the old code, and preview render time (3 lines: 7.4 → 8.9 ms; 14 lines: 16.4 → 17.0 ms). Security rendered hostile markup in every field, and it printed literally.

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1 | med | `invoice-core/tests/render.rs:127` | The name `empty_draft_renders_with_and_without_logo` hides the case Review Focus 1 cares about most: a garbage logo must be rejected (`:138`). A failure there would read as a logo-render regression. | confirmed: `render.rs:138` `assert!(r.svg_pages(&c, Some(b"not an image")).is_err())`; naming.md Meaning, too narrow. The plan named the test before S2 added the assert. | Rename to `empty_draft_renders_and_a_bad_logo_is_rejected`. | fix before merge |
| 2 | low | `docs/features/invoice-template-redesign/check.sh:30-46` | R10 is unguarded: deleting the payment-request paragraph or the thanks line (`invoice.typ:192-193`) leaves every test and check green, so the due date could vanish from his invoices unnoticed. | confirmed: `grep -nE 'Vielen\|überweis' check.sh render.rs` finds nothing; the tests lens deleted each paragraph in a copy and everything passed. | Add `has` checks for "Bitte überweisen Sie" and "Vielen Dank für Ihren Auftrag!" on `small-business`. | worth doing |
| 3 | low | `docs/features/invoice-template-redesign/check.sh:42-43` | R11's running head is unguarded: emptying it (`invoice.typ:34-37`) leaves everything green, since the page-2 checks match the repeated table header and the footer. "Rechnung 2026-003" alone won't do, because page 2's payment text holds it too. | confirmed: the tests lens emptied the head in a copy; the verifier found "Verwendungszweck: Rechnung 2026-003" on page 2. | Assert a word box on page 2 of `long` reading "Rechnung" with yMin above the 20 mm top margin (56.7 pt). | worth doing |
| 4 | low | `CLAUDE.md` | No line says how to check the invoice layout, so a future session changing the template won't find `check.sh` (CI doesn't run it). | confirmed: `grep -n 'check.sh\|render-samples\|invoice-template' CLAUDE.md` finds nothing. | One line under "Commands": run `bash docs/features/invoice-template-redesign/check.sh` from the root after a template change; samples and PNGs land in `target/render-samples/check/`; CI doesn't run it. | worth doing |
| 5 | low | `invoice-core/templates/invoice.typ:71`, `:102` | The logo test `inv.has_logo and logo != none` is written twice; editing one copy puts the letterhead at the wrong height. | confirmed: both lines read; both come from `mockup/classic.typ:74,108`. | One top-level `#let with-logo`, used in both places. | worth doing |
| 6 | low | `invoice-core/templates/invoice.typ:190` | `leading: 0.6em` repeats the page default (`:22`) and does nothing. | confirmed: `:22` `#set par(leading: 0.6em, spacing: 0.9em)`. | `set par(spacing: 1.3em)`. | worth doing |
| 7 | low | `invoice-core/templates/invoice.typ:14` | `join-set` filters `none`, which no caller passes. | confirmed: every call passes strings, content or `""`. | Filter `""` only. | worth doing |
| 8 | low | `invoice-core/tests/render.rs:81-88` | `logo_is_drawn_when_given` (pre-existing) now duplicates the `logo-square` sample. | plausible: same input, same `pdf()` path with `.unwrap()` in `writes_check_samples:119`. | Delete it. | worth doing |

Dropped: 10 (6 settled by a recorded decision, 4 with no case: `rule`, `join-set`, `window`, `text`/`words` names), plus the optional second CLAUDE.md line in #4 (no case: every sample goes through `compute`).

Settled: two long-invoice tests overlap (`render.rs:62`, `:146`) — `docs/features/invoice-template-redesign/plan.md:179`, `:232`
Settled: `nix shell nixpkgs#poppler-utils` unpinned in check.sh — `docs/features/invoice-template-redesign/plan.md:189`; already parked, `flow.md` Parking lot (final review Minor 5)
Settled: sample case name `no-email` — `docs/features/invoice-template-redesign/flow.md:85` (consider 2), `plan.md:184`
Settled: sample case name `long` vs `target/render-samples/long.pdf` — `docs/features/invoice-template-redesign/flow.md:81` (S1), `plan.md:177`
Settled: test name `long_invoice_fills_exactly_two_pages` — `docs/features/invoice-template-redesign/flow.md:85` (consider 5)
Settled: `writes_check_samples` and `target/render-samples/check/` — `docs/features/invoice-template-redesign/flow.md:85` (consider 5), `:81` (S1)

Picks: 1, 2, 3, 4, 5, 6
- Gate 3, review-code: report: 2026-12-11 (recorded in the run's flow.md)
Fixed 2026-12-11: 1
Fixed 2026-12-11: 2
Fixed 2026-12-11: 3
Fixed 2026-12-11: 4
Fixed 2026-12-11: 5
Fixed 2026-12-11: 6

## Tasks

Fix 1–6: base fa98a64 (HEAD; `git stash create` printed nothing), untracked at start: the run folder `docs/features/invoice-template-redesign/` and this file. Files clean (CLAUDE.md, check.sh, invoice.typ, render.rs: each named by its finding). Fixes 2 and 3 went red on a mutated template and green on the real one; fixes 5 and 6 render pixel-identical PNGs (measured). Fix check (fresh sonnet agent): 6/6 PASS, with its own mutation probes for 2 and 3.

## Rulings

## Parking lot

## Deviations

## Skipped

- pstack `interrogate` (offered because execution ran natively): skipped by the user, 2026-12-11.
- The three naming lenses ran as one agent (the user's pick), so they weren't independent of each other.
- Both accepted by the user at Decide, 2026-12-11.

## Run verdict

Worked as a whole: yes; clean: yes (see the run's flow.md, Run verdict). By Decide's rules, 2026-12-11.
