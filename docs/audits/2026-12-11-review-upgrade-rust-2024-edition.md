# Review: upgrade-rust-2024-edition

branch: upgrade-rust-2024-edition ← origin/main (d9a9139), 15 files, +910 −219, 4 commits + the untracked run folder

Intent: [plan.md](../features/upgrade-rust-2024-edition/plan.md) and [flow.md](../features/upgrade-rust-2024-edition/flow.md)
(Request, Options `Picked:`, Findings). Execution ran natively (no per-task reviews); the executor's final whole-branch
review (opus) said Ready to merge: Yes, with three minors, recorded in flow.md Rulings.

Checks (latest run, HEAD 3dfc3c3, `git status --short`: `?? docs/features/upgrade-rust-2024-edition/`):
`nix develop -c bash -c "cargo fmt --all --check && cargo build -p dead-invoices && cargo test --workspace"` green,
35/35 tests (measured, Task 4's completion run; only the untracked run docs changed since).

Lenses: combined (one fresh opus agent ran correctness, lean, tests, docs, security, risk in turn; the user picked
combined over seven separate agents). Verifier: one fresh sonnet agent.

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1   | low | `README.md:67-75` | The "Developing" block doesn't say to run `cargo fmt --all`, while the branch makes CI's `core` job fail on unformatted code (`.github/workflows/ci.yml:10-11`); a developer following the README gets a red CI run. | confirmed: README.md:64-75 read, ci.yml:10-11 read; `git diff d9a9139 --stat -- README.md` empty | Add `cargo fmt --all   # CI rejects unformatted code` to that block. | worth doing |

Dropped: 0 without a case.

Settled: tests lens — the taken-number check at `invoice-core/src/print.rs:78-83` can be switched off (M1: condition
never true; M2: `&& req.editing.is_none()`) with all 35 tests passing (measured by the lens in a throwaway worktree);
under M1 a new invoice typed with an already printed number overwrites that invoice's PDF after the "file exists"
consent, since `a_taken_number_is_refused` (`tests/print.rs:132-135`) only sees the `NumberTaken` that
`record_print`'s primary-key fallback returns afterwards. Pre-existing at d9a9139. — `docs/features/upgrade-rust-2024-edition/plan.md:71-73`
("No new tests … whose three paths the existing Print tests pin"). That decision's premise is only half true: the
recorded mutation check (dropping the `!`) is killed, but M1 and M2 survive. Reopened by the user as plan Task 5.

Picks: 1 (and the settled candidate reopened as plan Task 5, commit 537acd7)

Fixed 2026-12-11: 1 (fresh fix check: PASS)
Fixed 2026-12-11: the reopened candidate, by Task 5 (fresh fix check: PASS; M1 fails 2 tests, M2 fails 1, HEAD green on 5 reruns)

## Tasks

- Fix 1: base 537acd7, untracked at start: the run folder and this file; files clean (`README.md`, 1 line). Commit a55f485.

## Rulings

## Parking lot

## Deviations

## Skipped

- naming-domain, naming-pattern, naming-meaning lenses: the diff adds or renames no names (manifest lines, a let chain,
  formatting).
- pstack `interrogate` (offered because execution ran natively): the user picked the combined review without it.
- Windows CI (`windows-core`, `windows-build`), `release.yml`'s build, Dependabot's cargo, the real app under
  tauri-driver: not runnable here.

## Run verdict

In the run's flow.md (`docs/features/upgrade-rust-2024-edition/flow.md`, Run verdict).
