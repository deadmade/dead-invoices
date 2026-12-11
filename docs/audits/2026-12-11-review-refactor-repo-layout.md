# Review: refactor-repo-layout

branch: refactor-repo-layout ← main (bd9dfd8, the rewritten history), 41 files, +730 −211, 7 commits + uncommitted run
docs (flow.md, plan.md, handoff.md, history-map.md). Called inline by the `/refactor` run
[refactor-repo-layout](../features/refactor-repo-layout/flow.md); execution was native.

Checks (latest run, 10168a0, only the run docs uncommitted): `nix develop -c cargo test -p invoice-core` 35 passed,
0 failed; `nix develop -c cargo build -p dead-invoices` ok; `nix flake check` ok; `actionlint` (with shellcheck) on all
three workflows clean. Not run: CI's Windows jobs (`windows-core`, `windows-build`), which need Windows runners.

Lenses: correctness (neutral brief: the tree has uncommitted and untracked files), lean, tests
(`flows:pr-test-analyzer`), docs, security, risk, naming (domain, pattern and meaning in one agent); one fresh verifier.

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1 | low | `README.md:98` | The README says other commit types "appear in no release", but a `perf:` or `revert:` title does raise a patch release. | confirmed: in release-please 17.12.0 `util/filter-commits.js:18-30`, `DEFAULT_CHANGELOG_SECTIONS` shows feat, fix, perf and revert, and hides chore, docs, style, refactor, test, build and ci; `pr-title.yml` accepts `perf` and `revert`. | Name the hidden types instead: "`docs`, `ci`, `refactor`, `test`, `build`, `chore` and `style` appear in no release; `perf` and `revert` raise the patch version like `fix`." | worth doing |
| 2 | low | `CLAUDE.md:9` | CLAUDE.md points to `docs/features/invoice-tool/` for D1–D31, but those docs still use the old paths and nothing says so. | plausible: 138 lines there match `core/`, `src-tauri/`, `shell.nix` or `nix-shell` (grep). plan.md:64 decided they stay as a record, but not that the pointer warns about it. | Add to that sentence: "its paths predate the move (`core/` is `invoice-core/`, `src-tauri/` is `desktop/`, `src/` is `desktop/ui/`, `shell.nix` is `flake.nix`)". | worth doing |
| 3 | low | `.github/workflows/release.yml:32` | `googleapis/release-please-action@v5` is a movable tag, and it runs on every push to `main` with contents, pull-requests and issues write. | plausible: release.yml:22-25,32. The old `create-release` job ran no third-party action, but the old workflow's contents write already reached `tauri-action@v1` and `rust-toolchain@stable`. Exploiting it needs an upstream compromise of the tag, and the signing key isn't in this job. | Pin it to a commit SHA with a `# v5.x.y` comment (Dependabot keeps SHA pins updated); belongs with the parked SHA-pinning item. | worth doing |

Dropped: 1 (no case). The hand-off step 3/4 wording ("raises no version by itself", then a 0.1.0 release PR opens)
already says the release PR opens and lists the earlier feat and fix commits, so no wrong action follows.

Settled: the `fix(deps-dev)` half of finding 1 — Dependabot titles every cargo bump `fix(deps)`;
`docs/features/refactor-repo-layout/plan.md:59` and `flow.md:255-257`.

Picks: 1, 2, 3 (Gate 2, 2026-12-11; `interrogate` declined)

Fixed 2026-12-11: 1
Fixed 2026-12-11: 2
Fixed 2026-12-11: 3

## Tasks

- Fix 1: base 10168a0 (stash 00b4ecf: the run docs), untracked at start: handoff.md, history-map.md, this file. Commit
  c93d55a; files clean (`README.md`), size 5. Fix check PASS: README matches `DEFAULT_CHANGELOG_SECTIONS` at
  release-please v17.12.0.
- Fix 2: same base. Commit c93d55a; files clean (`CLAUDE.md`), size 2. Fix check PASS: the mapping matches `git ls-files`.
- Fix 3: same base. Commit 05ef425; files clean (`.github/workflows/release.yml`), size 2. Fix check PASS: `v5` and
  `v5.0.2` dereference to 668c1de; actionlint clean.

## Rulings

## Parking lot

## Deviations

## Skipped

- CI's Windows jobs: need Windows runners; they run on the PR.
- The built-in `code-review` for the correctness lens: the tree has uncommitted and untracked run docs, so the neutral
  brief ran.

## Run verdict
