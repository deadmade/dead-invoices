---
flow: refactor
phase: done
now: Done: PR handed over for refactor-repo-layout.
---

# Repo layout, English, flake and conventional commits: flow

## Request

> Hey, lets refactor here a bit pls. First of all the programming language is english!! second name the shell.nix to
> flake.nix and pls also use conventional commits ( you can rewrite history) in combination with release! second pls
> dont have src, src-tauri and core pls use something more meaningfull structure t the code base!

## Artifacts

- Plan: [plan.md](plan.md)
- Written by the build: [history-map.md](history-map.md) (Task 1), [handoff.md](handoff.md) (Task 8)

## Gates

- Gate 1, plan (shape, size, plan, execution method): 2026-12-11, execution: native
- Gate 2, review-code: report: 2026-12-11 (picks 1, 2, 3; interrogate declined)

## Skipped

- pstack `how`: the code that moves is 2.7k lines in 20 files; the main session read the layout, the build configs, both
  workflows and every path reference itself (below). Accepted 2026-12-11.
- CI's Windows jobs (`windows-core`, `windows-build` in `ci.yml`): need Windows runners; they run on the PR. Accepted 2026-12-11.
- Native file pickers and the startup error dialog in the headless window check (Task 7): can't be driven. Accepted 2026-12-11.
- pstack `interrogate`: offered at the review's report gate; the user declined it (2026-12-11). Accepted 2026-12-11.

## Grounding

**Suite on the base:** `nix-shell --run 'cargo test -p invoice-core'` at `7d80de4` (tree identical to `origin/main`,
`db79f66`): 34 passed, 0 failed (invoice 11, print 10, render 4, store 9). _Measured._ The shell crate and `src/` have no
tests.

**Layout today** (_verified_):

- `Cargo.toml`: workspace, `members = ["core", "src-tauri"]`.
- `core/`: crate `invoice-core`. `core/src/render.rs:8-10` `include_str!`/`include_bytes!` its template and fonts by
  relative path (they move with it). `core/tests/print.rs:145` and `core/tests/render.rs:73` include
  `../../assets/icon.svg`; `core/tests/render.rs:54-63` write to `../target/render-samples`.
- `src-tauri/`: crate `dead-invoices` (lib `dead_invoices_lib`), `invoice-core = { path = "../core" }`
  (`src-tauri/Cargo.toml:18`), `frontendDist: "../src"` (`src-tauri/tauri.conf.json:7`), capability schema
  `../gen/schemas/desktop-schema.json`, `.gitignore:2` `src-tauri/gen/`.
- `src/`: `index.html`, `main.js`, `style.css`, no build step.
- `shell.nix`: `mkShell` with rustup, webkitgtk_4_1, gtk3, libsoup_3, cargo-tauri, fonts, `FONTCONFIG_FILE`,
  `WEBKIT_DISABLE_DMABUF_RENDERER`, a `shellHook` for GTK schemas. Nix 2.35 here, flakes enabled.
- `.github/workflows/ci.yml`: `cargo test -p invoice-core` (Linux, both Windows), `cargo tauri build` for both Windows
  targets, artifact `target/<target>/release/bundle/nsis/*-setup.exe`.
- `.github/workflows/release.yml`: on a `v*` tag; checks the tag against `src-tauri/tauri.conf.json` `version`
  (lines 19, 21), draft release, `tauri-action` per target one at a time, then un-drafts when `latest.json` has both.
- Version `0.1.0` lives in three places: `core/Cargo.toml`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`.
- Path references in prose: `CLAUDE.md:5-7,13-14,19,26-27,29`; `README.md:70-79,83,98`. `docs/features/invoice-tool/`
  and `docs/audits/` mention the old paths ~225 times as the record of that run.
- No releases and no tags exist (`gh release list` empty). `gh secret list` is refused for this token.

**Language** (_verified_): code, comments, docs and the glossary are English. German is in: `README.md` (whole file),
user-facing strings (Rust error texts, `src/index.html`, `src/main.js`, the Typst template, the window title
`Rechnungen`), and three identifiers: `TaxMode::Kleinunternehmer` (`core/src/invoice.rs`, serialized
`"kleinunternehmer"`, stored in his database and sent by `src/main.js:436`, `src/index.html:141`), `KLEIN_NOTE`
(`core/src/invoice.rs`) and the test `kleinunternehmer_has_one_total_and_the_note` (`core/tests/invoice.rs:74`).

**History** (_verified_): `origin/main` is `75ce756` plus the merge `db79f66` of PR #1 (20 commits). No message is in
Conventional Commits form.

**Thin coverage** for what moves:

- The serialized tax mode `"kleinunternehmer"`/`"vat19"`: no test pins the string, so renaming the variant could
  silently break loading his stored Settings and the window's radio values (`core/src/invoice.rs`, `TaxMode`).
- The shell's paths (`frontendDist`, the `invoice-core` path dependency, the capability schema): no test; only a build
  shows them.
- The workflows: only a CI run shows them.

## Findings

## Options

### Shape

Picked (2026-12-11, all four recommended options):

- **English:** code + README. Rename `TaxMode::Kleinunternehmer` → `SmallBusiness` (serde name stays
  `"kleinunternehmer"`), `KLEIN_NOTE` → `SMALL_BUSINESS_NOTE`, the test name; translate `README.md`. Window, error texts
  and the PDF stay German.
- **Layout:** `core/` → `invoice-core/`, `src-tauri/` → `desktop/`, `src/` → `desktop/ui/`.
- **Release:** release-please on pushes to `main`: a release PR bumps `desktop/Cargo.toml`, `desktop/tauri.conf.json`
  and `Cargo.lock` and writes `CHANGELOG.md`; merging it tags and opens a draft release, and the same workflow builds
  both installers and publishes, as `release.yml` does today.
- **History:** reword every commit on `main` (21 + the merge) to Conventional Commits, trees unchanged; the refactor
  goes on a branch on top; the user force-pushes `main`.
- **Nix:** `shell.nix` becomes `flake.nix` (`devShells.default`, same packages and env) with `flake.lock`.

Seams:

- stored tax mode name: resolved in `TaxMode`'s serde attributes (`invoice-core/src/invoice.rs`); never seen by the
  store, the desktop shell or the window, which keep `"kleinunternehmer"`/`"vat19"`.
- app version: resolved in release-please's release PR (`desktop/Cargo.toml`, `desktop/tauri.conf.json`, `Cargo.lock`);
  never edited by hand or by another workflow.

Options offered (2026-12-11): English: code + README (rec.) / also the window / identifiers only. Layout:
`invoice-core/` + `desktop/` + `desktop/ui/` (rec.) / `crates/` + `ui/` / `app/` + `app/ui/` + `crates/`. Release:
release-please (rec.) / tag by hand + git-cliff / lint only. History: all of main (rec.) / linear main / only new
commits.

### Size

Picked: restructuring (Gate 1, 2026-12-11). Three top-level folders move, the Nix entry point and the release workflow
are replaced, and history is rewritten.

## Plan review

### Round 1 (2026-12-11)

Reviewers: correctness (fable), fit (opus), simpler (sonnet), naming (sonnet), each fresh, given plan.md, flow.md, the
ADR and the repo. One claim dropped: naming said `core/tests/render.rs` has no `TaxMode::Kleinunternehmer`; it has three
(`core/tests/render.rs:48,66,72`, measured).

**Blocking**

- **B1 The first release would be 1.0.0** (correctness, fit). A `0.0.0` manifest skips the backfill and
  `initialReleaseVersion()` returns `1.0.0` without `initial-version` (correctness ran `Simple.buildNewVersion` on
  release-please 17.12.0: 1.0.0; with `initialVersion: '0.1.0'`: 0.1.0; fit read `manifest.ts:712-720`,
  `base.ts:566-573,756-762`). Once installed, no 0.x would count as an update. Rec.: `"initial-version": "0.1.0"`, and
  Task 6 runs the strategy on the real history and asserts 0.1.0.

**Should-fix**

- **S1 The Cargo.lock jsonpath matches nothing** (correctness, measured): the TOML parser wraps scalars, so
  `@.name.value` is needed; `$.package[?(@.name.value=='dead-invoices')].version` changes exactly one line. Rec.: that
  form, and keep the updater check, run with the release-please version the action bundles.
- **S2 Permissions lack `issues: write`** (correctness, action README "Workflow Permissions"). Rec.: add it.
- **S3 The hand-off is not planned** (correctness, fit): force-push order, `git fetch` before the rewrite, lease on
  the push, the old `invoice-tool` branches, the Actions PR setting (token gets 403), the merge method (squash would
  collapse the commits release-please reads). Rec.: a final Task 8 that writes the hand-off commands in order; the
  user runs them.
- **S4 Task 4 fails if Task 5 lands first** (both; `nix-shell` without `shell.nix` fails, measured). Rec.: Task 5
  depends on Task 4.
- **S5 Task 7's leftover check can never pass**: `\bcore/` matches `invoice-core/` (fit, measured). Rec.:
  `(^|[^-\w])core/`.

**Consider** (rec. in brackets)

- C1 Pin `release-please-action@v5` (v4 is node20; v5 node24, bundles ^17.12.0) [apply].
- C2 The JSON updater re-indents `desktop/tauri.conf.json` (4 hunks, measured) [reformat it once in Task 6 so release
  PRs show only the version].
- C3 A failed release build: "re-run all jobs" skips build [README: re-run failed jobs only].
- C4 Release PRs get no CI run (GITHUB_TOKEN) [document in README].
- C5 The merge commit loses its body and signature [keep the body in the mapping; the signature can't survive].
- C6 `cargo tauri dev` watches `desktop/`, so `ui/` edits rebuild Rust [`desktop/.taurignore` with `ui/`].
- C7 `id="s-tax-klein"` stays German and Task 4's search misses it [rename to `s-tax-small-business`; search
  `rg -in klein` over `invoice-core desktop`].
- C8 WebKitWebDriver from the channel, not the flake [`nix shell --inputs-from . nixpkgs#webkitgtk_4_1`].
- C9 The earlier run's docs cite 17 rewritten SHAs [write the old→new map to `history-map.md` in this run folder].
- C10 `desktop/` vs the crate `dead-invoices` vs scope `ui` [state the mapping in README and CLAUDE.md].
- C11 Slug names only the layout [keep it].
- C12 Drop the headless window check [keep one run on the final tree, no base comparison].
- C13 Drop the updater check [keep: it found S1].
- C14 Flake for x86_64 only [keep both systems: one `genAttrs` line].
- C15 Fold Task 2 into Task 4 [keep separate for bisecting].

**The user's decisions (2026-12-11):** B1 and S1–S5: apply all recommendations. Merge method (S3): **squash merge**
(not the recommended rebase): PR titles are the Conventional Commit release-please reads. Considers: as recommended
(C1–C10 applied, C11–C15 kept as planned).

**What changed in plan.md:** `initial-version: 0.1.0` and a strategy run asserting 0.1.0 (B1); `.name.value` jsonpath
and the updater check on the release-please version v5 bundles (S1, C1); `issues: write` (S2); Task 1 fetches first and
writes `history-map.md` (S3, C9); new Task 8 writes `handoff.md` (S3); Tasks run in a chain, Task 5 after Task 4 (S4);
Task 7's regex (S5); Task 6 reformats `tauri.conf.json` (C2); README notes (C3, C4, C10, squash); the merge keeps its
body (C5); `desktop/.taurignore` (C6); `s-tax-small-business` and `rg -in klein` (C7); WebKitWebDriver
`--inputs-from .` (C8); the headless check moved to Task 7 on the final tree (C12).

**Fix check** (opus, fresh; ran release-please 17.12.0, the version `release-please-action@v5.0.2` pins): B1 PASS
(0.1.0 with `initialVersion`, 1.0.0 without), S1 PASS (`.name.value` changes Cargo.lock line 953 only), S2 PASS, S4
PASS, S5 PASS (regex probed both ways). **S3 FAIL**: `git push origin --delete invoice-tool` fails, the remote branch is
already gone (confirmed: `git fetch --prune` deleted `origin/invoice-tool`). Neighbours otherwise intact.

### Round 2: fresh eyes (2026-12-11)

Two fresh reviewers (fable, sonnet), plan + Request/Grounding/Options + ADR only. One claim dropped: "`simple` always
writes `version.txt`" (sonnet) contradicts `createIfMissing: false`, measured by three other agents.

**Grounding changed during planning** (_measured_, `git fetch --prune`, `gh pr list`): `origin/main` is now `7649c9a`,
not `db79f66`. On top of it: `61b28dc` "Add Dependabot updates and the repo layout refactor plan" (adds
`.github/dependabot.yml` and this run's flow.md and plan.md, identical to the local copies at that time), merge
`919c3ad` (PR #2), `3156a49`/`6a11e13` (Dependabot: upload-artifact 4→7, checkout 4→7 in both workflows), merges
`80f34c3` (PR #5) and `7649c9a` (PR #4). Open: Dependabot PR #3, tauri-action v0→v1. `origin/invoice-tool` is deleted.

**Should-fix**

- **R2-1 Task 1's mapping covers 22 of now 28 commits, and the run folder is tracked on main** (fable, re-measured).
  Rec.: extend the mapping by the six commits; Task 1 moves the untracked run folder aside before the fast-forward and
  puts the newer copies back; `OLD` = `7649c9a`.
- **R2-2 Open PR #3 (tauri-action v1)** would carry the old history after the force-push. Rec.: close it before the
  force-push and keep tauri-action v0 here; Dependabot reopens it on the new main with a Conventional title (R2-3),
  reviewed on its own.
- **R2-3 Dependabot titles aren't Conventional** (sonnet): with squash merge they become main's commits and
  release-please skips them. Rec.: `commit-message` in `.github/dependabot.yml`: cargo `prefix: fix`, actions
  `prefix: ci`, both `include: scope` (→ `fix(deps): bump …`, `ci(deps): bump …`); a crate bump ships in the app, so it
  is a patch release.
- **R2-4 The hand-off's first-release check can't be true** (fable, measured): 0.1.0 equals the files' version, so the
  first release PR changes only `CHANGELOG.md` and the manifest. Rec.: reword; the one-line-each check starts with the
  second release.
- **R2-5 No rebuild path for a created release** (fable): if the new wiring fails, a fix on main gets no
  `release_created` again. Rec.: `workflow_dispatch` with a `tag` input; `build` runs on a created release or a
  dispatch, the draft's id from `gh release view <tag> --json databaseId`.
- **R2-6 S3's remote delete** (fix check): drop it; `git branch -D invoice-tool` locally after switching away.

**Consider** (rec. in brackets)

- R2-7 A later `feat!`/`BREAKING CHANGE` makes 0.x jump to 1.0.0 (sonnet) [`bump-minor-pre-major: true`].
- R2-8 The filter-branch script is underspecified (short SHA keys, merge bodies from stdin) [spell out:
  `git rev-parse --short=7 "$GIT_COMMIT"` as key; for merges print the new subject, a blank line, then the old body
  (stdin minus its first line)].
- R2-9 Rewritten SHAs no longer link to PRs #1, #2, #4, #5 in release-please's changelog [hand-off: check the first
  release PR lists each feat/fix once].
- R2-10 Nothing checks PR titles (fable) [a `pr-title` job in `ci.yml` on `pull_request`: a shell regex on the title].
- R2-11 sccache's server keeps a dead nix-shell `TMPDIR` and the next cargo run fails (fable, measured) [Global
  Constraint: on "sccache: Failed to create temp dir" run `sccache --stop-server` and repeat].

**The user's decisions (2026-12-11):** apply all of R2-1 to R2-11. PR #3: the user had already merged it
(`115fb02` + merge `b39489e`, tauri-action v0→v1); `origin/main` is now `b39489e`, 30 commits.

**What changed in plan.md:** mapping +8 commits, subjects only, every body kept, exact filter-branch script, run folder
moved aside around the fast-forward, `OLD` = `b39489e` (R2-1, R2-8); local `invoice-tool` deleted in Task 1, no remote
delete (R2-6); Dependabot `commit-message` prefixes and `pr-title.yml` (R2-3, R2-10); hand-off step 4 reworded with
the changelog check (R2-4, R2-9); `workflow_dispatch` rebuild (R2-5); `bump-minor-pre-major` (R2-7); sccache note,
"merge nothing until the hand-off" and the action versions on main as Global Constraints (R2-11). tauri-action v1
(_verified_, its README via Context7): v0's `includeUpdaterJson` is `uploadUpdaterJson` in v1 and the old name is
ignored (the default `true` keeps latest.json today); Task 6 uses `uploadUpdaterJson: true` and `releaseDraft: true`.

**Fix check** (opus): R2-2, R2-3, R2-4, R2-6 and the S3 remainder PASS (it ran Task 1's filter-branch script on a
scratch clone: 30 = 30 commits; trees, authors, committers, parents and bodies equal; deterministic). **R2-1 FAIL**:
copying the run docs back before filter-branch leaves a dirty tree ("Cannot rewrite branches: You have unstaged
changes", measured); the folder is tracked in `61b28dc`, not untracked. **R2-5 FAIL**: "release-please job skipped on a
dispatch" yet its outputs feed build: a skipped job outputs nothing and its dependants skip. Neighbours: Tech Stack
still said v0; hand-off item 0 contradicted item 3; cargo dev-dependency bumps would read `fix(deps-dev)`.

**Adversarial release check** (fable, read release-please-action v5 / release-please 17.12.0 / tauri-action v1 / gh
sources): should-fix: A1 dead dispatch path (= R2-5); A2 string truthiness of `created`, publish lacks
`needs: release-please`, `GH_TOKEN`/`GH_REPO` must stay; A3 a dispatch could overwrite a published release's assets and
latest.json (with `releaseId`, tauri-action never checks draft state; tag inlined in a script); A4 build checks out the
run's sha, not the tag; A5 no concurrency between runs. Consider: A6 v1's latest.json uses api.github.com asset URLs,
nothing checks the download, the kept tagName comment describes v0; A7 release PRs get no checks; A8 the build job
holds PR/issue write next to the signing key.

**Plan edits (the main session's recommendations, put to the user at Gate 1):** Task 1 restores the run folder before
the fast-forward and copies it back at Step 6 (R2-1). Task 6 Step 3 now gives `release.yml` verbatim: the job always
runs and only the action step is push-only, a `resolve` step writes `created=true` only for a created release or a
valid draft dispatch, `== 'true'` comparisons, the tag via `env` and checked against `^vX.Y.Z$` and `isDraft`, the
tagged version checked before any upload, checkout of the tag, workflow-level `concurrency`, `permissions: {}` with
per-job grants, `publish` needs both jobs and checks every latest.json URL before un-drafting, `releaseDraft` dropped
(R2-5, A1–A6, A8). `pr-title.yml` verbatim; Dependabot `prefix-development: chore`; Tech Stack v1; hand-off items 0
and 5 (A7). actionlint with shellcheck on both YAML blocks: no findings (_measured_).

**Recheck** (fix check opus, ran Task 1 Steps 1–6 end to end on a scratch copy and the `resolve` script with stub
`gh` in 11 cases incl. injection attempts): R2-1, R2-5, A1–A8 and the neighbours PASS. **FAIL:** Dependabot's
`prefix-development` is not supported for cargo (GitHub's options reference; dependabot-core treats every cargo crate
as production), so the `chore(deps-dev)` claim was false.

**Second adversarial review** (fable, release-please-action v5 / release-please 17.12.0 / tauri-action v1 / gh /
checkout v7 sources): should-fix: B2-1 a failure inside the release-please job after the draft exists makes "Re-run
failed jobs" a green no-op; B2-2 a rebuild or late re-run of an old draft is published `--latest` over a newer release;
B2-3 = the Dependabot FAIL. Consider: B2-4 a queued manual run is dropped by a newer push; B2-5 the download check
uses a token, his app doesn't; B2-6 `publish` finds the release by tag, `build` by id; B2-7 bare tag ref; B2-8 claims
only a real GitHub run can settle (tagCommit on a force-created draft tag, label creation, gh version on the runner,
`windows-11-arm`).

**Edits (recommendations, put to the user at Gate 1):** cargo `prefix: fix` only, the constraint says every cargo bump
is a patch-release candidate (B2-3); README and hand-off: a failed `release-please` job means the manual run (B2-1);
`publish` refuses when a newer release is published (`sort -V`, tested on 5 cases incl. v0.9.0 → v0.10.0) (B2-2);
README: restart a cancelled manual run (B2-4); Global Constraint "the repo stays public" (B2-5); `refs/tags/<tag>`
(B2-7); the picture shows the manual path. Left as is: B2-6 (a duplicate draft only turns `publish` red); B2-8 (my
token can't create a throwaway repo for a dry run; the draft gate means a failed first run publishes nothing).
actionlint + shellcheck: clean (_measured_). Final fix check (sonnet): all five PASS, guard run in 4 cases; two
wording nits fixed. Plan review ends here: no open blocking or should-fix finding.

## Tasks

- Task 1: base 61b28dc (stash fe3e7c9: the run docs' newer edits), untracked at start: none. `main` rewritten
  `b39489e` → `bd9dfd8`, 30 = 30 commits, trees/authors/committers/parents/bodies equal, subjects as mapped; branch
  `refactor-repo-layout`; `invoice-tool` deleted. Files clean (only `history-map.md`). Suite 34 passed.
- Task 2: base bd9dfd8, untracked at start: history-map.md. Files clean, size 6 of ~6, the test passes on the base. 35
  passed.
- Task 3: base 7234abc, untracked at start: history-map.md. Files clean (23 pure renames, two renames with edits,
  4 modified/added), size 13 of ~14. `cargo tauri build --debug --no-bundle` from the root: built (after the sccache
  trap, handled as the Global Constraint says). Cargo.lock unchanged. 35 passed.
- Task 4: base c5b7f85. Renamed first without the serde attribute: `tax_modes_keep_their_stored_names` failed
  (`"small_business"` vs `"kleinunternehmer"`, measured), then passed with it. Test edits are renames only (every changed
  line has an identical old line once names are normalized). `rg -in klein` shows only German strings, the serde name and
  the stored value. Files clean, size 43 of ~30 (within 2×). 35 passed.
- Task 5: base 240b856. `nix flake check` passed (x86_64 checked; aarch64 omitted as incompatible here); `nix develop`:
  35 passed, `cargo build -p dead-invoices` built. nixpkgs locked at `f13cc22` (2026-12-06). Files clean, size 84 of ~45
  (flake.lock is 27 of them; within 2×).
- Task 6: base 970ec6f. release-please 17.12.0 (what v5 bundles): the three updaters change exactly one line each at
  0.1.1 (Cargo.lock line 953 = `dead-invoices`); the Simple strategy on the branch's 34 real commits gives 0.1.0 with
  `initial-version` (1.0.0 without); after 0.1.0, `feat` → 0.2.0, `feat!` → 0.2.0, `fix(deps)` → 0.1.1. actionlint +
  shellcheck on all three workflows clean; `resolve` run with stub `gh` in 8 cases and the guard in 4, all as planned.
  `tauri.conf.json` reformatted, values identical (`jq -S`). Files clean, size 157 of ~170. 35 passed.
- Task 7: base 4e9d33f. README and CLAUDE.md in English with the new layout, flake and release flow; the stale-path `rg`
  finds nothing. Headless window on the final tree (`cargo tauri build --debug --no-bundle` in `nix develop`, xvfb-run +
  tauri-driver): title `Rechnungen`, `#invoice`, `#preview` and `#s-tax-small-business` found, data folder
  `io.github.deadmade.dead-invoices`; native pickers not run. Files clean, size 196 of ~150 (under twice). 35 passed.
- Task 8: base dc8feb3 (stash 49069d4: the run docs' edits), untracked at start: history-map.md. `origin/main` still
  b39489e, no open PR. `handoff.md` written, not committed (goes with the run docs at Decide). Files clean, size 55 of
  ~30 (under twice). 35 passed.
- The ledger's task-done lines show only the last `0 passed` block of `cargo test` (the doc tests); the real totals,
  35 passed and 0 failed for every task, are in `.superpowers/sdd/plan/task-<N>-tests.log`.

## Rulings

- 2026-12-11, build: the branch is made in place by Task 1 (`git switch -c refactor-repo-layout main`), no worktree —
  the approved plan's Task 1 needs the main checkout's `main` and the run folder there — costs nothing to undo (a
  branch). — confirmed

- 2026-12-11, plan: `tagName` stays on tauri-action although v1's source ignores it with `releaseId` — its v1 README
  says latest.json URLs depend on it, and source and docs disagree — costs one dead input if the source is right. — confirmed
- 2026-12-11, plan: workflow-wide `concurrency` group kept over per-event groups — a push and a rebuild of the same
  draft must never overlap — costs a manual restart when a push replaces a queued rebuild. — confirmed
- 2026-12-11, final review: items the reviewer declined to judge (branch protection on `main`, the `cargo tauri dev`
  reload with `desktop/.taurignore`, `gh` finding a draft by tag, `tagName` with `releaseId`) stay as the plan and
  hand-off state them — each needs the live repo or the dev loop to check — costs a failed step the owner sees at once
  (a refused force-push, a manual run that can't find the draft). — confirmed
- 2026-12-11, review: pstack `interrogate` (offered because execution was native) is offered at the report gate
  instead of before the lenses — the lenses don't depend on it and the user wasn't present — costs the lenses not seeing
  its answers if the user takes it. — confirmed

## Parking lot

- flows `executing-plans/scripts/task-done`: its ledger line quotes only the last `test result:` line, which for `cargo test` is the doc tests' `0 passed`; it should sum every `test result:` line (or quote the first failing one). Shown on every task of this run (logs: 35 passed, ledger: 0 passed). From /learn; a skill fix, through superpowers `writing-skills`. — follow-up

- `docs/features/refactor-repo-layout/handoff.md`: step 3's `gh pr create` has no `--body` (prompts in a terminal, fails without one); final review, Minor. — do now: done (`--body` added)
- `.github/workflows/release.yml`: `GH_TOKEN` is set workflow-wide, so `tauri-action` and `rust-toolchain` (movable tags) see a contents-write token; set it per `gh` step and pin those actions to SHAs. Pre-existing; final review, Minor. — follow-up

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| English code: `TaxMode::SmallBusiness`, stored name kept | 2, 4 | `invoice-core/src/invoice.rs:117` | `tax_modes_keep_their_stored_names` (`invoice-core/tests/invoice.rs:85`), failed without the attribute |
| English code: `SMALL_BUSINESS_NOTE`, test renamed | 4 | `invoice-core/src/invoice.rs:111` | `small_business_has_one_total_and_the_note` (`invoice-core/tests/invoice.rs:74`) |
| English README (and CLAUDE.md) | 7 | `README.md:65` | stale-path `rg` empty; prose, no test |
| Layout `invoice-core/`, `desktop/`, `desktop/ui/` | 3 | `Cargo.toml:2`, `desktop/tauri.conf.json:7` | suite; `cargo tauri build` from the root; headless window (Task 7) |
| `shell.nix` → `flake.nix` | 5 | `flake.nix:7` | `nix flake check`; suite and `cargo build -p dead-invoices` under `nix develop` |
| Conventional Commits: history rewritten | 1 | [history-map.md](history-map.md) | trees, authors, bodies equal for 30/30; subjects match the regex |
| Conventional Commits: PR titles and Dependabot | 6 | `.github/workflows/pr-title.yml:14`, `.github/dependabot.yml:8` | title regex run on 5 samples |
| Release with release-please, first version 0.1.0 | 6 | `release-please-config.json:7`, `.github/workflows/release.yml:32` | release-please 17.12.0 strategy on the real history (0.1.0) and its updaters (one line each); actionlint, shellcheck; `resolve` and guard stub cases |
| Hand-off of the rewritten history | 8 | [handoff.md](handoff.md) | `origin/main` still b39489e, no open PR |
| Behaviour unchanged | all | — | `nix develop -c cargo test -p invoice-core`: 34 passed on the base, 35 (one new pin) at 10168a0 |

## Review

- /review-code branch (inline): [audit](../../audits/2026-12-11-review-refactor-repo-layout.md). Verdict: ready (0 to fix before merge, 3 worth doing, 1 dropped). Picks: 1, 2, 3, all fixed in one round (c93d55a, 05ef425), fix check PASS for each.

## Learned

- `CLAUDE.md`, Driving the real app: `xvfb-run` comes from `nix shell --inputs-from . nixpkgs#xvfb-run`, and tauri-driver
  needs its absolute path once `HOME` is the scratch dir (both cost a failed run in Task 7).
- `CLAUDE.md`, Driving the real app: scratch `CARGO_TARGET_DIR`s are several GB each; reuse one and delete it (reviewer
  builds filled the disk to 97% in this run).
- `CLAUDE.md` (written in Task 7): the sccache exit-254 trap, and the rule that a renamed stored enum variant keeps its old
  name with `#[serde(rename)]`.
- Parking lot: the flows `task-done` ledger-line bug.

## Run verdict

Worked as a whole: not checked: CI's Windows jobs (`windows-core`, `windows-build`) apply to the changed files and weren't run; clean: not checked: CI's Windows jobs weren't run (no rework: each review's fixes took one round, every fix check passed). By Decide's rules, 2026-12-11.
