---
flow: upgrade
phase: done
now: Done: PR handed over for upgrade-rust-2024-edition.
---

# Rust 2024 edition: flow

## Request

> rust 2024 edition

Confirmed bump list (2026-12-11):

| package | area | from → to |
| --- | --- | --- |
| Rust edition | `invoice-core/Cargo.toml` | 2021 → 2024 (major) |
| Rust edition | `desktop/Cargo.toml` | 2021 → 2024 (major) |
| Cargo resolver | `Cargo.toml` (workspace) | `"2"` → `"3"` (the 2024 default; a virtual workspace must set it) |

## Artifacts

- Plan: [plan.md](plan.md) (rendered gate page: scratchpad `upgrade-rust-2024-plan.html`, not kept)
- Edition guide, Rust 2024 chapter list: https://raw.githubusercontent.com/rust-lang/edition-guide/master/src/SUMMARY.md
- Cargo resolver 3: https://doc.rust-lang.org/edition-guide/rust-2024/cargo-resolver.html
- Rustfmt style edition: https://doc.rust-lang.org/edition-guide/rust-2024/rustfmt-style-edition.html

## Gates

- Gate 1, upgrade plan approved: 2026-12-11, execution: native (plan widened by Tasks 3 and 4 at the user's pick before approval, see Options)
- Gate 2, review-code: report: 2026-12-11 (Picks: 1; decision a reopened as Task 5)
- Gate 3, decide: decisions confirmed: 2026-12-11 (all confirmed, g and h follow-ups, all Skipped rows accepted)

## Skipped

- pstack `blast-radius` and `how`: not run. No finding hits any code (the lint run and the trial build below are the
  blast radius, measured); the work touches only three manifest lines.
- Windows CI (tests on ARM64/x64, the NSIS installer build) and `cargo tauri build`: not runnable here (no
  `cargo-tauri` installed locally, no Windows); they run in CI after the owner pushes.
- The real app under tauri-driver: not driven (edition + behaviour-preserving formatting only; compiles; ~900 MB build).
- /review-code naming lenses (no names added) and pstack `interrogate` (the user picked the combined review).

Accepted by the user at Decide, 2026-12-11: every row above.

## Grounding

- Base: `origin/main` at d9a9139 (release 0.1.0, the repo refactor merged). Local `main` is stale.
- Toolchain: rustup `stable`, no `rust-toolchain.toml` (`flake.nix:11` ships rustup). Local rustc 1.100.1 (measured);
  CI uses `dtolnay/rust-toolchain@stable` in every job (`.github/workflows/ci.yml`, `release.yml:73`).
- No `rustfmt.toml`, no `clippy.toml`; CI runs no `cargo fmt --check` and no clippy (verified, `ci.yml`).

## Findings

Sources: the Rust 2024 chapters of the edition guide (Artifacts). Each change with what it hits here:

| change (edition guide chapter) | hits here |
| --- | --- |
| RPIT lifetime capture, `if let` temporary scope, tail-expression temporary scope, match ergonomics reservations, never-type fallback, `unsafe extern`, unsafe attributes, `unsafe_op_in_unsafe_fn`, `static mut` refs, macro fragment specifiers, `gen` keyword, reserved syntax, prelude changes, `Box<[T]>` IntoIterator, newly unsafe `set_var`/`remove_var` | not used here: `-W rust-2024-compatibility` on every target of both crates (invoice-core lib, its unit tests, `tests/{invoice,print,render,store}.rs`; desktop lib and bin) gave 0 warnings (measured). A grep for `unsafe`, `extern "`, `no_mangle`, `static mut`, `set_var`, `macro_rules`, `gen`, `-> impl` finds nothing (measured). |
| `if let` / tail-expression drop order near mutex guards | `invoice-core/src/store.rs:54-55` (`Store::conn` returns a `MutexGuard`), `invoice-core/src/print.rs:30,53` (`if let` on `store.printed_invoice(..)`, whose result is owned), `desktop/src/lib.rs:156,172,189` (`UpdateStatus` lock). Neither lint fired (measured); the guards drop inside the callee or at the statement's end, so 2024 drops nothing later than 2021 (inferred). |
| Cargo resolver 3 (Rust-version aware) | `Cargo.toml:3`. No `rust-version` is set, so resolution falls back to the current rustc (verified, cargo-resolver chapter). The trial left `Cargo.lock` unchanged (measured). |
| Cargo table/key names, inherited default-features | not used here: the manifests use only the dashed key forms (`crate-type`, `dev-dependencies`, `build-dependencies`), none of the underscore forms 2024 rejects, and no `workspace = true` dependencies (verified, the three Cargo.toml files). |
| Rustdoc combined doctests, nested `include!` | not used here: 0 doctests (measured, `cargo test` output). |
| Rustfmt style edition 2024 | only if someone runs `cargo fmt`. The tree isn't rustfmt-clean even on 2021 (110 hunks; 113 under 2024, measured), and CI runs no fmt check. Parked. |

**Trial build** (throwaway worktree of `origin/main`, the three lines changed, measured): `cargo check --workspace
--all-targets` passed with no warnings; `cargo test -p invoice-core` passed 35 of 35 (12 + 10 + 4 + 9); `Cargo.lock`
unchanged. tauri-build's build script parsed the 2024 manifest (it ran during `cargo check`).

**New requirements:** rustc ≥ 1.85 for the edition, ≥ 1.88 once Task 3's let chain is in (corrected after the final review; local 1.100.1, CI `stable`: fine). No licence or peer changes (nothing new is
added).

## Options

### Which Rust 2024 features this run adopts beyond the edition switch

Picked: the let chain in `invoice-core/src/print.rs:53-58` and a one-time 2024-style format with `rustfmt.toml` and a
CI fmt check (2026-12-11, after the user asked "we cant utilize the new features?" at Gate 1).

Offered: the let chain (recommended: the only spot clippy's collapse lints and a read of all 8 `if let` sites found,
measured), and 2024 formatting (offered as a follow-up, since it's a ~1100-line whitespace diff). Not offered, because
nothing here needs them: `use<..>` bounds, `unsafe extern`, async closures (not edition-gated either).

## Plan review

## Tasks

Baseline before Task 1 (d9a9139): `nix develop -c cargo test --workspace` green, 35 of 35 (measured).

- Task 1: base d9a9139, untracked at start: docs/features/upgrade-rust-2024-edition/{flow,plan}.md; files clean (1 file, size 2 of ~2, adds none). Commit 39fb4b8.
- Task 2: base 39fb4b8, untracked at start: the run folder; files clean (2 files, size 4 of ~4, adds none, `Cargo.lock` unchanged). Commit 19279dd.
- Task 3: base 19279dd, untracked at start: the run folder; files clean (1 file, size 9 of ~8, adds none). Mutation check: dropping the `!` fails `reprinting_keeps_the_snapshot_and_the_counter` (measured). Commit 756ea1f.
- Task 4: base 756ea1f, untracked at start: the run folder; files clean (12 files exactly as listed, size 1116 of ~1120, adds `rustfmt.toml` and the CI fmt step as named). Commit 3dfc3c3.
- Task 5: base 3dfc3c3, untracked at start: the run folder, docs/audits/2026-12-11-review-upgrade-rust-2024-edition.md; files clean (1 file, size 31 of ~35, adds the named test). M1 (check never fires) fails `a_taken_number_is_refused` and the new test; M2 (`&& req.editing.is_none()`) fails the new test; correct code 36/36 (measured). Commit 537acd7.

## Rulings

- 2026-12-11, Task 4: kept rustfmt's import sorting and the 18 closure/match-arm bodies it wrapped in braces, though Step 5 expected only whitespace, breaks and trailing commas — each is semantics-preserving (char-level token diff, inferred), and fmt check, shell build and 35/35 tests pass (measured) — if wrong, a behaviour change hides in a 1111-line style diff. — confirmed 2026-12-11

- 2026-12-11, Final: Windows CI and the NSIS build not run here — only CI can; checked after the owner's push — if wrong, a Windows-only break surfaces in CI, not in the release. — confirmed 2026-12-11
- 2026-12-11, Final: the real app not driven with tauri-driver — the shell changed only by edition and behaviour-preserving formatting, compile checks cover Tauri's macros, a debug build costs ~900 MB on a tight disk — if wrong, a runtime-only break in the window goes unseen until he runs it. — confirmed 2026-12-11
- 2026-12-11, Final: `rustfmt.toml` kept although `cargo fmt` may take the style from the crate edition — editors and standalone rustfmt default to the 2015 style without it — costs one file if redundant. — confirmed 2026-12-11
- 2026-12-11, Final: three minors deferred — the rustc floor is 1.88 (run docs corrected, no code change); the ledger quoted the empty doctest line (real totals 35/35); rustfmt on `stable` could drift (no change) — if wrong, nothing ships differently. — confirmed 2026-12-11

## Parking lot

- flows `diagrams` (render.mjs): the rendered gate page sizes itself with `70vh`, so T3's `html_preview` refuses to show it inline and the gate fell back to a file path; a skill fix, through superpowers `writing-skills`. — pick: follow-up (2026-12-11)
- flows `upgrade` / superpowers `writing-plans`: this plan claimed "the existing tests pin the three paths" after one mutation (dropping the `!`), and the review then showed the guard could be switched off entirely with all tests green; a skill fix: a plan that relies on existing tests to pin a rewrite names one mutation per path, including "the guard never fires", and records each as killed. — pick: follow-up (2026-12-11)


## Deviations

### Print's taken-number check isn't pinned by a test

Status: decided 2026-12-11: add Task 5 (tests through `print_invoice`), the user's pick at the review gate.

The plan (plan.md:71-73) said the existing Print tests pin the three paths of Task 3's let chain. The review's tests
lens showed the check can be switched off (M1: never true; M2: `&& req.editing.is_none()`) with all 35 tests green
(measured), because `a_taken_number_is_refused` only sees the `NumberTaken` that `record_print`'s primary-key fallback
returns after the PDF was already overwritten. Pre-existing at d9a9139. Options were: add the tests now (recommended),
or a follow-up.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| invoice-core compiles as edition 2024 (all 2024 changes: none hit, Findings) | Task 1 | `invoice-core/Cargo.toml:4` | `cargo test -p invoice-core`, 35/35 |
| desktop compiles as edition 2024, Tauri macros included | Task 2 | `desktop/Cargo.toml:4` | `cargo build -p dead-invoices`, 0 warnings |
| workspace on resolver 3 (the 2024 default) | Task 2 | `Cargo.toml:3` | `Cargo.lock` unchanged (`git diff --stat`) |
| use let chains where they fit (Options) | Task 3 | `invoice-core/src/print.rs:78` | `tests/print.rs`: `reprinting_keeps_the_snapshot_and_the_counter` (kills the `!` mutant), `a_taken_number_is_refused` |
| 2024 style edition, pinned and checked (Options) | Task 4 | `rustfmt.toml:1`, `.github/workflows/ci.yml:10-11`, `CLAUDE.md:14` | `cargo fmt --all --check` exits 0 |

Every goal has code and every changed file has a goal (diff 15 files, all in the Tasks' Files lists).

## Review

- /review-code (inline, combined lenses + verifier): `Verdict: ready`; audit file
  [2026-12-11-review-upgrade-rust-2024-edition.md](../../audits/2026-12-11-review-upgrade-rust-2024-edition.md).
  Finding 1 (README fmt line) picked; the settled candidate (taken-number check untested) reopened as Task 5.

## Learned

- Memory (user feedback): `~/.claude/projects/-home-t3--t3-projects-dead-invoices/memory/upgrades-adopt-new-features.md`, on an upgrade, offer adopting the new features at Gate 1 (the user had to ask).
- Parking lot: two skill fixes (the diagrams page's `vh` sizing; mutation-per-path before claiming tests pin a rewrite).
- Not kept: the Print taken-number trap (now a test, Task 5, so a CLAUDE.md line would only repeat it); the `cargo rustc` one-target trap for the 2024 lints (an edition bump is rare); the fmt gate (CLAUDE.md:14 and README already say it).

## Run verdict

Worked as a whole: not checked: the Windows CI jobs and the NSIS installer build, which apply to the changed `ci.yml` and manifests, were not run; clean: not checked: follows worked as a whole (checks green on a55f485: fmt, desktop build, 36/36; review findings fixed in one round). By Decide's rules, 2026-12-11.
