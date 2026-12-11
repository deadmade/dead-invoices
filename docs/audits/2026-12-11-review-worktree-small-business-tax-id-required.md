# Review: worktree-small-business-tax-id-required

branch: worktree-small-business-tax-id-required ← origin/main (8aaf98f), 3 files +18 −4 uncommitted, 3 untracked
(check.py, run-check.sh, flow.md in `docs/features/small-business-tax-id-required/`), 0 commits. Called inline by /fix;
execution native (no per-task reviews); interrogate offered and declined.

Intent: the cause and the `Picked:` line in
[flow.md](../features/small-business-tax-id-required/flow.md) (Settings marked both numbers, read as both required;
fix: both under Umsatzsteuer, Kleinunternehmer sees and needs only the Steuernummer, 19 % takes either).

Checks (the caller's latest run, commit 8aaf98f + the uncommitted fix, tree unchanged since):
`nix develop -c cargo test -p invoice-core` 35/35 pass; `cargo tauri build --debug --no-bundle` exit 0;
`run-check.sh <binary>` 8/8 PASS (and exit 1 on the base, by a fresh agent).

Lenses: correctness (neutral ponytail brief: the tree has uncommitted and untracked files, so the built-in review
can't run), lean, tests (`flows:pr-test-analyzer`), security, naming-domain, naming-pattern, naming-meaning; one fresh
verifier (opus). Workflow wf_a6a893e4-ca7.

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1   | med | `docs/features/invoice-tool/spec.md:42` | Spec R1 (and its criterion at :48) and plan.md D26 still say either number is enough; Settings now requires the Steuernummer for a Kleinunternehmer. | confirmed: spec.md:42-43 "Steuernummer or USt-IdNr (at least one)", :48 "Given neither … then he is asked for one", plan.md:192 D26; main.js:480-481 `if (empty('s-tax-number') && (!vat19 \|\| empty('s-vat-id')))`; the diff touches neither doc | Rewrite R1 and its criterion per mode; one sentence in D26 that Settings is stricter than `compute` for a Kleinunternehmer | fix before merge |
| 2   | med | `desktop/ui/main.js:481` | No check covers a Kleinunternehmer with a USt-IdNr and no Steuernummer: reverting the condition to the old `empty(tax) && empty(vat)` keeps check.py 8/8 green. | confirmed (traced, not run): check.py's first save has both numbers empty; `s-vat-id` is filled only in 19 % mode | In check.py, fill `s-vat-id` before the first save with the Steuernummer empty; assert Save is refused and only `s-tax-number` is marked; clear it before the 19 % steps | worth doing |
| 3   | low | `docs/features/small-business-tax-id-required/run-check.sh:9` | The EXIT trap runs `kill -- -0` when the script exits before `driver` is set, signalling its own process group, the caller included. | confirmed (run in an isolated group by the verifier: parent got "Terminated", rc 143) | Guard the kill: `${driver:+kill -- "-$driver"}` | worth doing |
| 4   | low | `docs/features/small-business-tax-id-required/run-check.sh:15` | The readiness loop accepts any listener on :4444; with another tauri-driver already there, check.py drives that one and saves test Settings into its data folder. | confirmed (read): no port-busy check before :13, no `kill -0 "$driver"` after the loop | Refuse to start when :4444 already answers; require `kill -0 "$driver"` after the wait | worth doing |

Dropped: 2 (naming-meaning: `showVatId` also hides; the repo's `show*` functions already show-or-hide, main.js:368.
naming-domain: no new concept, `vat_id`/`vat19` predate the diff).

Settled: Kleinunternehmer settings with only a USt-IdNr can no longer be saved without a Steuernummer —
docs/features/small-business-tax-id-required/flow.md:50 (Picked).
Settled: a third per-selector `[hidden]` rule instead of one global rule —
docs/features/small-business-tax-id-required/flow.md:114 (Deviation, decided).

Picks: 1, 2, 3, 4

Fixed 2026-12-11: 2 (fix check PASS: traced; author's run with the old condition put back FAILs the new case, 9/9 PASS without it)
Fixed 2026-12-11: 3 (fix check PASS: old trap killed its own group in an isolated `setsid` run, new trap leaves it alive)
Fixed 2026-12-11: 4 (fix check PASS: with a dummy server on :4444, `run-check.sh` refuses with exit 1)
Fixed 2026-12-11: 1 (first fix check FAIL: plan.md:866 still stated the old rule; fixed; second fix check PASS on
every Steuernummer/USt-IdNr hit in spec.md and plan.md)

Checks after the fixes (commit 8aaf98f + uncommitted tree): `nix develop -c cargo test -p invoice-core` 35/35;
`cargo tauri build --debug --no-bundle` exit 0; `run-check.sh` 9/9 PASS. `cargo fmt --all --check` exits 1 with 113
diffs, all in `.rs` files this branch doesn't touch. It isn't a check on this base: main has no `rustfmt.toml`, no
fmt step in ci.yml and no fmt rule in CLAUDE.md. Pre-existing; the unmerged upgrade-rust-2024-edition branch brings it.

## Tasks

## Rulings

## Parking lot

## Deviations

## Skipped

- docs lens: no doc in its scope changed or names the moved fields (README.md and GLOSSARY.md grepped; GLOSSARY's
  "tax numbers" under Sender stays true).
- risk lens: no migration, public interface, wire format, config or hot path in the diff.
- interrogate: offered, declined by the user (disk: one debug build per adversary).

## Run verdict
