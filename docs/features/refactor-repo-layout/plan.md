# Repo layout, English, flake and conventional commits Implementation Plan

<!-- glance -->
```
Plan: Repo layout, English, flake and conventional commits · 8 tasks · ~480 lines · 44 files
 1  [1 Reword main's history t…]
 2  [2 Pin the stored tax mode… ←1]
 3  [3 Move the folders ←2]
 4  [4 Name the small-business… ←3]
 5  [5 Replace shell.nix with … ←4]
 6  [6 Release with release-pl… ←5]
 7  [7 Rewrite the README and … ←6]
 8  [8 Write the hand-off ←7]

#  does                                                          files  adds                            size
1  Rewrites the messages of every commit on `main` into Conven…  1      branch `refactor-repo-layout`…  ~35
2  Adds a test that the two tax modes serialize to the names h…  1      test `tax_modes_keep_their_st…  ~6
3  Moves `core/` to `invoice-core/`, `src-tauri/` to `desktop/…  23     `desktop/.taurignore`           ~14
4  Renames the German identifiers in the code while the stored…  7      nothing new                     ~30
5  Provides the same dev shell as a flake (`nix develop`) with…  3      `flake.nix` (`devShells.<x86_…  ~45
6  Lets release-please turn Conventional Commits on `main` int…  6      `release-please-config.json`,…  ~170
7  Translates the README to English and updates both documents…  2      nothing new                     ~150
8  Writes, in order, the commands and settings the user runs t…  1      `docs/features/refactor-repo-…  ~30
```
<!-- /glance -->

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the repository meaningful folders, English code and README, a Nix flake, Conventional Commits across
all of history and release-please releases, without changing what the app does.

**Architecture:** Message-only rewrite of `main`, then on a branch: pin the stored tax mode names, `git mv` the three
folders and fix their paths, rename the German identifiers behind the same serde names, swap `shell.nix` for a flake,
replace the tag-driven release workflow with release-please plus the existing build-and-publish jobs, rewrite the
README and CLAUDE.md, and write the ordered hand-off the user runs (force-push, settings, PR).

**Tech Stack:** Rust workspace (invoice-core, Tauri v2 shell), plain HTML/JS window, Nix flakes, GitHub Actions,
release-please-action v5 (release-please 17.12), tauri-action v1.

**Spec:** [flow.md](flow.md), `### Shape` under **Options** and **Plan review** round 1 (no spec.md for a refactor).

## Global Constraints

- Behaviour doesn't change: tests that passed before still pass (34 in `cargo test -p invoice-core`).
- stored tax mode name: resolved in `TaxMode`'s serde attributes (`invoice-core/src/invoice.rs`); never seen by the
  store, the desktop shell or the window, which keep `"kleinunternehmer"`/`"vat19"`.
- app version: resolved in release-please's release PR (`desktop/Cargo.toml`, `desktop/tauri.conf.json`, `Cargo.lock`);
  never edited by hand or by another workflow.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Never change `identifier` or `productName` in `desktop/tauri.conf.json` (D24). The package name `dead-invoices`, the
  lib name `dead_invoices_lib` and the database file name stay; the folder `desktop/` holds the crate `dead-invoices`.
- Everything he sees stays German: window texts, error texts (and so `APP_MESSAGES`), the PDF, the window title, the
  NSIS language. The radio values `kleinunternehmer`/`vat19` stay.
- Commit messages: Conventional Commits, `type(scope): one sentence`, lower-case after the colon, no co-author lines.
  Scopes: `invoice-core`, `desktop` (the Tauri crate), `ui` (`desktop/ui/`), `nix`, `release`, `deps`; no scope for
  repo-wide docs.
- PRs into `main` are squash-merged; the PR title is the Conventional Commit release-please reads, checked by
  `.github/workflows/pr-title.yml`. Dependabot titles are `fix(deps): …` for every cargo bump (Dependabot treats all cargo crates as production, so a
  test-only bump is a patch-release candidate too; he decides by merging the release PR) and `ci(deps): …` for actions.
- The repo stays public: tauri-action v1 writes `api.github.com/…/releases/assets/<id>` URLs into latest.json, which his
  app downloads without a token.
- Commits stage their own paths only (`git add -- <paths>`, `git mv`); never `git add -A`.
- `docs/features/invoice-tool/` and `docs/audits/` are the record of the earlier run and keep the old paths and SHAs;
  `history-map.md` in this run folder maps the SHAs.
- Flakes see only files git tracks: `git add` a new `flake.nix`/`flake.lock` before any `nix develop`.
- Nothing is pushed and no GitHub setting is changed by the build: Task 8 writes the commands, the user runs them.
- `main` is `b39489e` (30 commits) when the build starts; nothing may be merged into it until the hand-off, or Task 1
  is redone for the new commits (Task 1 Step 1 and Task 8 Step 1 stop on a mismatch).
- sccache trap on this machine: if cargo fails with "sccache: Failed to create temp dir", run `sccache --stop-server`
  and repeat the step (its server keeps a deleted nix-shell `TMPDIR`).
- Workflow actions keep the versions on `main`: `actions/checkout@v7`, `actions/upload-artifact@v7`,
  `tauri-apps/tauri-action@v1`.
- Stack skill: rust-skills `rust-best-practices`.

## Review Focus

1. His existing database holds `"tax_mode":"kleinunternehmer"`: after the rename his Settings must still load. Task 2
   pins the serde names before Task 4 renames.
2. The first release must be `0.1.0`, never `1.0.0`: once 1.0.0 is installed no 0.x counts as an update. Task 6 sets
   `initial-version` and runs release-please's strategy on the real history.
3. A release PR must leave `Cargo.lock` in step with `desktop/Cargo.toml`. Task 6 runs release-please's own updaters on
   the real files and expects one changed line each.
4. CI and tauri-action run `cargo tauri build` from the repo root: the CLI must find `desktop/tauri.conf.json` and embed
   `desktop/ui/`. Task 3 builds from the root; Task 7 opens the window headless on the final tree.
5. The rewritten `main` and the branch must reach GitHub in the right order, or the PR has no common base, and a
   failed first release must be rebuildable without a new version. Task 8; Task 6's `workflow_dispatch`.

## Test seams

- `TaxMode`'s JSON form through `serde_json::to_string` / `serde_json::from_str` (`invoice_core::invoice::TaxMode`):
  catches a rename that changes the stored name; misses how the store and window use it.
- The existing `invoice-core` integration tests (`cargo test -p invoice-core`): catch a behaviour change in the core;
  miss the shell, the window and the workflows (those get the build, the headless window check, the release-please
  updater run and actionlint).

## Pictures

Before and after: the folders move, the crates and the window keep what they hold.

```mermaid
flowchart LR
  core["core/ (invoice-core)"] -->|git mv| ic["invoice-core/"]
  tauri["src-tauri/ (dead-invoices)"] -->|git mv| desk["desktop/"]
  ui0["src/ (window)"] -->|git mv| ui["desktop/ui/"]
  shell["shell.nix"] -->|replaced| flake["flake.nix + flake.lock"]
```

Release, after: one workflow on pushes to `main`; the build and publish jobs are today's, gated on a created release.

```mermaid
flowchart LR
  push["push to main"] --> rp["release-please job"]
  rp -->|no release| pr["opens or updates the release PR"]
  rp -->|release PR squash-merged| draft["tag v0.x.y + draft release"]
  manual["Run workflow by hand: tag of a draft"] --> draft
  draft --> build["build: ARM64 then x64 installers + latest.json"]
  build --> publish["publish: check latest.json, un-draft"]
```

Untouched: every Rust and JS source file's content (except the tax mode rename in `invoice-core/src/invoice.rs`, its
tests and one radio `id` in `desktop/ui/index.html`), `ci.yml`, the icons, the capabilities, `identifier`/`productName`,
the docs of the earlier run.

---

### Task 1: Reword main's history to Conventional Commits

**Does:** Rewrites the messages of every commit on `main` into Conventional Commits form, keeping every tree, date and
author, records the old-to-new SHA map and starts the refactor branch on top. Only subjects change; every body stays.
**Depends on:** none
**Adds:** branch `refactor-repo-layout`, `docs/features/refactor-repo-layout/history-map.md`
**Size:** ~35

**Files:**
- Create: `docs/features/refactor-repo-layout/history-map.md`

- [ ] **Step 1:** `git fetch --prune origin`; check `git rev-parse origin/main` is `b39489e0c7ee…` and
      `gh pr list --state open` is empty (else stop and report). The run folder is tracked (PR #2's `61b28dc`, the
      local `invoice-tool` head) with newer local edits: copy `docs/features/refactor-repo-layout/` to the scratchpad,
      `git restore docs/features/refactor-repo-layout`, then `git switch main && git merge --ff-only origin/main`
      (the tree is clean, as filter-branch needs). Record `OLD` = `b39489e0c7eea575e1bcd39203a40e83cfbbd753`.
- [ ] **Step 2:** Write the mapping (original short SHA → new subject) to the scratchpad, exactly:

| SHA | new message |
| --- | --- |
| 75ce756 | `docs: add the README, icon, glossary and design documents` |
| 31a78cd | `feat(invoice-core): add amount parsing, euro formatting and invoice number counting` |
| 66a101c | `feat(invoice-core): add the invoice model with totals for both tax modes, service dates and payment text` |
| 213af0f | `feat(invoice-core): add the invoice template after sample one and the Typst renderer for preview and PDF` |
| 7116161 | `feat(invoice-core): print the bank account holder in the invoice footer` |
| 895781f | `feat(invoice-core): add the SQLite store for settings, printed invoices, customers and logos` |
| 9a054b1 | `feat(invoice-core): add the print steps with number, file and folder checks and the recorded snapshot` |
| a0dab0e | `fix(invoice-core): report a missing output folder with its own message` |
| d732e2c | `feat(desktop): add the Tauri shell with commands over the core, a Nix dev shell and Windows CI builds` |
| d3331df | `feat(ui): add the invoice window with settings, line editing, live preview and printing` |
| 068fcfc | `fix(ui): show every app message as written and only foreign errors as Interner Fehler` |
| 53e91cb | `feat(ui): add the history list with reopen, copy and delete, and customer suggestions` |
| 15c3a2c | `fix(ui): keep the window still while a Print runs` |
| d8e648f | `feat(desktop): add the GitHub updater, the Windows ARM64 and x64 release workflow and the README` |
| c780f2d | `fix(desktop): tell him when an update fails to install` |
| 3bd6375 | `feat(ui): pick customers from a list while typing, check logos and keep a typed number when Settings are saved` |
| 00191e2 | `fix(ui): keep Settings closed from the sender banner during Print, check the logo size before reading it and clear old picker errors` |
| 3476a2c | `test(invoice-core): pin the untested amount, logo, date and sort cases, tidy names and dead code, and add Draft and Settings snapshot to the glossary` |
| b9c59cf | `docs: add CLAUDE.md with the commands, the headless app recipe and the traps` |
| a5cb976 | `docs: record the invoice-tool run, its final review and the branch review` |
| 7d80de4 | `docs: mark the invoice-tool run done with its PR handed over` |
| db79f66 | `chore: merge pull request #1 from deadmade/invoice-tool` |
| 61b28dc | `ci: add Dependabot updates and the repo layout refactor plan` |
| 919c3ad | `chore: merge pull request #2 from deadmade/invoice-tool` |
| 3156a49 | `ci(deps): bump actions/upload-artifact from 4 to 7` |
| 6a11e13 | `ci(deps): bump actions/checkout from 4 to 7` |
| 80f34c3 | `chore: merge pull request #5 from deadmade/dependabot/github_actions/actions/upload-artifact-7` |
| 7649c9a | `chore: merge pull request #4 from deadmade/dependabot/github_actions/actions/checkout-7` |
| 115fb02 | `ci(deps): bump tauri-apps/tauri-action from 0 to 1` |
| b39489e | `chore: merge pull request #3 from deadmade/dependabot/github_actions/tauri-apps/tauri-action-1` |

- [ ] **Step 3:** In a clean tree, `FILTER_BRANCH_SQUELCH_WARNING=1 git filter-branch --msg-filter '<script>' -- main`,
      the script: `key=$(git rev-parse --short=7 "$GIT_COMMIT")`; look `key` up in the mapping file (exit 1 on a
      miss); print the new subject, then stdin without its first line (the original body, blank line included).
      Merges, trees, authors, dates and bodies are kept; GitHub's signatures on the merges are dropped (they can't
      survive a reword).
- [ ] **Step 4: Verify.** `git rev-list --count OLD` = `git rev-list --count main` = 30; for each pair of
      `git rev-list --topo-order OLD` / `main`, `^{tree}`, the author line, the parent count and the body (message
      minus its first line) are equal; every new subject matches
      `^(feat|fix|docs|test|ci|chore)(\((invoice-core|desktop|ui|deps)\))?: `. Then
      `git update-ref -d refs/original/refs/heads/main`.
- [ ] **Step 5:** Write `history-map.md`: one line on why the SHAs changed, then a table old SHA → new SHA → new subject
      for all 30, so the earlier run's docs stay traceable.
- [ ] **Step 6:** `git switch -c refactor-repo-layout main`, copy the run folder back from the scratchpad over the
      tracked files (flow.md and plan.md show as modified), then `git branch -D invoice-tool` (it holds the old
      history; its remote is already gone). `history-map.md` and the
      run docs are committed at Decide.

### Task 2: Pin the stored tax mode names

**Does:** Adds a test that the two tax modes serialize to the names his database and the window already use.
**Depends on:** Task 1
**Adds:** test `tax_modes_keep_their_stored_names`
**Size:** ~6

**Files:**
- Modify: `core/tests/invoice.rs`

```files
~ core/tests/invoice.rs  a characterization test, green on the base
    + tax_modes_keep_their_stored_names  pins "kleinunternehmer" and "vat19"
```

- [ ] **Step 1: Write the test** in `core/tests/invoice.rs`:

```rust
#[test] fn tax_modes_keep_their_stored_names() {
    assert_eq!(serde_json::to_string(&TaxMode::Kleinunternehmer).unwrap(), "\"kleinunternehmer\"");
    assert_eq!(serde_json::to_string(&TaxMode::Vat19).unwrap(), "\"vat19\"");
    assert_eq!(serde_json::from_str::<TaxMode>("\"kleinunternehmer\"").unwrap(), TaxMode::Kleinunternehmer);
    assert_eq!(serde_json::from_str::<TaxMode>("\"vat19\"").unwrap(), TaxMode::Vat19);
}
```

- [ ] **Step 2:** `nix-shell --run 'cargo test -p invoice-core --test invoice tax_modes_keep_their_stored_names'`:
      PASS on the base (a characterization test).
- [ ] **Step 3: Commit** `git add -- core/tests/invoice.rs`,
      `test(invoice-core): pin the stored names of both tax modes`.

### Task 3: Move the folders

**Does:** Moves `core/` to `invoice-core/`, `src-tauri/` to `desktop/` and `src/` to `desktop/ui/`, and fixes every
path that pointed at them.
**Depends on:** Task 2
**Adds:** `desktop/.taurignore`
**Size:** ~14

Each Delete/Create pair below is one of the moves, named because this or a later task edits it.

**Files:**
- Move: `core/` → `invoice-core/` (every tracked file under it)
- Move: `src-tauri/` → `desktop/` (every tracked file under it)
- Move: `src/` → `desktop/ui/` (every tracked file under it)
- Delete: `src-tauri/Cargo.toml`
- Create: `desktop/Cargo.toml`
- Delete: `src-tauri/tauri.conf.json`
- Create: `desktop/tauri.conf.json`
- Delete: `src/index.html`
- Create: `desktop/ui/index.html`
- Delete: `core/src/invoice.rs`
- Create: `invoice-core/src/invoice.rs`
- Delete: `core/tests/invoice.rs`
- Create: `invoice-core/tests/invoice.rs`
- Delete: `core/tests/render.rs`
- Create: `invoice-core/tests/render.rs`
- Delete: `core/tests/print.rs`
- Create: `invoice-core/tests/print.rs`
- Delete: `core/tests/store.rs`
- Create: `invoice-core/tests/store.rs`
- Create: `desktop/.taurignore`
- Modify: `Cargo.toml`
- Modify: `.gitignore`
- Modify: `.github/workflows/release.yml`

- [ ] **Step 1:** `git mv core invoice-core && git mv src-tauri desktop && git mv src desktop/ui`.
- [ ] **Step 2:** Paths: `Cargo.toml` `members = ["invoice-core", "desktop"]`; `desktop/Cargo.toml`
      `invoice-core = { path = "../invoice-core" }`; `desktop/tauri.conf.json` `"frontendDist": "ui"` (relative to the
      config file); `.gitignore` `desktop/gen/`; `release.yml` lines 19 and 21 `desktop/tauri.conf.json` (Task 6
      replaces this job; the commit must still be correct on its own). `desktop/.taurignore` with one line `ui/`, so
      `cargo tauri dev` reloads the window instead of rebuilding Rust on a `ui/` edit. `desktop/capabilities/default.json`'s
      `../gen/...` and the tests' `../../assets/icon.svg` and `../target/...` keep working unchanged (same depth).
- [ ] **Step 3:** `nix-shell --run 'cargo test -p invoice-core'`: 35 passed. `git diff --stat -- Cargo.lock` is empty
      (path dependencies store no path in it).
- [ ] **Step 4:** From the repo root, with a scratch `CARGO_TARGET_DIR`:
      `nix-shell --run 'cargo tauri build --debug --no-bundle'` succeeds (it fails when `frontendDist` doesn't exist).
- [ ] **Step 5: Commit** `git add -- Cargo.toml .gitignore .github/workflows/release.yml desktop invoice-core`
      (the moves are already staged), `refactor: move core to invoice-core, src-tauri to desktop and src to desktop/ui`.

### Task 4: Name the small-business tax mode in English

**Does:** Renames the German identifiers in the code while the stored and sent value stays `"kleinunternehmer"`.
**Depends on:** Task 3
**Adds:** nothing new
**Size:** ~30

**Files:**
- Modify: `invoice-core/src/invoice.rs`
- Modify: `invoice-core/tests/invoice.rs`
- Modify: `invoice-core/tests/render.rs`
- Modify: `invoice-core/tests/print.rs`
- Modify: `invoice-core/tests/store.rs`
- Modify: `desktop/ui/index.html`
- Modify: `GLOSSARY.md`

```files
~ invoice-core/src/invoice.rs  English names behind the same serde name
    ~ TaxMode  the variant Kleinunternehmer becomes SmallBusiness, serialized as before
    ~ KLEIN_NOTE  renamed SMALL_BUSINESS_NOTE, text unchanged
~ invoice-core/tests/invoice.rs  the moved names only
    ~ kleinunternehmer_has_one_total_and_the_note  renamed small_business_has_one_total_and_the_note
```

- [ ] **Step 1:** In `invoice-core/src/invoice.rs`: variant `SmallBusiness` with `#[serde(rename = "kleinunternehmer")]`
      and `#[default]`; const `SMALL_BUSINESS_NOTE` (text unchanged). Every `TaxMode::Kleinunternehmer` in
      `tests/invoice.rs`, `tests/render.rs`, `tests/print.rs` and `tests/store.rs` becomes `TaxMode::SmallBusiness`; the
      test is renamed; Task 2's test keeps its string literals. (`render.rs` writes its sample PDF as
      `SmallBusiness.pdf` now, under `target/`.)
- [ ] **Step 2:** `desktop/ui/index.html:141` `id="s-tax-klein"` → `id="s-tax-small-business"` (no CSS or JS uses it;
      `value` and label stay).
- [ ] **Step 3:** `GLOSSARY.md` **Tax mode**: "small business (Kleinunternehmer, § 19 UStG, no VAT, with the
      exemption note) or 19 % VAT (net, VAT, gross)".
- [ ] **Step 4:** `nix-shell --run 'cargo test -p invoice-core'`: 35 passed, including `tax_modes_keep_their_stored_names`
      unchanged. `rg -in 'klein' invoice-core desktop` shows only German user-facing strings, the serde rename, Task 2's
      literals, the radio `value`, `desktop/ui/main.js`'s `'kleinunternehmer'` default.
- [ ] **Step 5: Commit** `refactor(invoice-core): name the small-business tax mode in English`.

### Task 5: Replace shell.nix with a flake

**Does:** Provides the same dev shell as a flake (`nix develop`) with a committed lock, and removes `shell.nix`.
**Depends on:** Task 4
**Adds:** `flake.nix` (`devShells.<x86_64-linux|aarch64-linux>.default`), `flake.lock`
**Size:** ~45

**Files:**
- Create: `flake.nix`
- Create: `flake.lock`
- Delete: `shell.nix`

- [ ] **Step 1:** `flake.nix`: input `nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable"`; for `x86_64-linux` and
      `aarch64-linux` (`nixpkgs.lib.genAttrs`, no flake-utils), `devShells.default = pkgs.mkShell` with exactly
      `shell.nix`'s packages, `FONTCONFIG_FILE`, `WEBKIT_DISABLE_DMABUF_RENDERER` and `shellHook`. `git rm shell.nix`.
- [ ] **Step 2:** `git add -- flake.nix && nix flake lock && git add -- flake.lock`.
- [ ] **Step 3:** `nix develop -c cargo test -p invoice-core` (35 passed), `nix develop -c cargo build -p dead-invoices`
      (succeeds), `nix flake check` (passes).
- [ ] **Step 4: Commit** `build(nix): replace shell.nix with a flake dev shell`.

### Task 6: Release with release-please

**Does:** Lets release-please turn Conventional Commits on `main` into a release PR with the next version and a
changelog, and builds and publishes the installers when that PR is merged.
**Depends on:** Task 5
**Adds:** `release-please-config.json`, `.release-please-manifest.json`, `.github/workflows/pr-title.yml`,
`workflow_dispatch` input `tag` on `release.yml`
**Size:** ~170

**Files:**
- Create: `release-please-config.json`
- Create: `.release-please-manifest.json`
- Create: `.github/workflows/pr-title.yml`
- Modify: `.github/workflows/release.yml`
- Modify: `.github/dependabot.yml`
- Modify: `desktop/tauri.conf.json`

- [ ] **Step 1:** `release-please-config.json`: one package `"."`, `release-type: simple`, `package-name: dead-invoices`,
      `initial-version: 0.1.0`, `bump-minor-pre-major: true` (a breaking change before 1.0 bumps the minor, never to
      1.0.0), `include-component-in-tag: false` (tags stay `v<version>`), `draft: true`,
      `force-tag-creation: true`, `extra-files`:
      `{type: toml, path: desktop/Cargo.toml, jsonpath: $.package.version}`,
      `{type: json, path: desktop/tauri.conf.json, jsonpath: $.version}`,
      `{type: toml, path: Cargo.lock, jsonpath: "$.package[?(@.name.value=='dead-invoices')].version"}`
      (release-please's TOML parser wraps scalars, hence `.value`). `.release-please-manifest.json`:
      `{ ".": "0.0.0" }` (nothing released yet; with `initial-version` the first release is 0.1.0).
- [ ] **Step 2:** Rewrite `desktop/tauri.conf.json` once in the layout release-please's JSON updater writes
      (`JSON.stringify(…, null, 2)` plus a trailing newline), values unchanged, so release PRs show only the version line.
      `jq -S . old new` outputs are identical.
- [ ] **Step 3:** Replace `.github/workflows/release.yml` with exactly this (comments included; the build matrix and
      its comment are today's):

```yaml
name: Release
on:
  push:
    branches: [main]
  workflow_dispatch:
    inputs:
      tag:
        description: Tag of an existing draft release to build again, e.g. v0.1.0
        required: true
permissions: {}
# One release run at a time; a newer push run takes over a queued one, and builds from the tag either way.
concurrency:
  group: release
  cancel-in-progress: false
env:
  GH_TOKEN: ${{ github.token }}
  GH_REPO: ${{ github.repository }}
jobs:
  release-please:
    runs-on: ubuntu-latest
    permissions:
      contents: write
      pull-requests: write
      issues: write
    outputs:
      created: ${{ steps.resolve.outputs.created }}
      tag: ${{ steps.resolve.outputs.tag }}
      id: ${{ steps.resolve.outputs.id }}
    steps:
      - id: release
        if: github.event_name == 'push'
        uses: googleapis/release-please-action@v5
      - id: resolve
        name: Pick the release to build
        env:
          CREATED: ${{ steps.release.outputs.release_created }}
          TAG: ${{ github.event_name == 'push' && steps.release.outputs.tag_name || inputs.tag }}
          ID: ${{ steps.release.outputs.id }}
        run: |
          if [ "$GITHUB_EVENT_NAME" = push ]; then
            # No release this time: no outputs, so build and publish are skipped.
            [ "$CREATED" = true ] || exit 0
          else
            # A rebuild only ever targets a draft, never a release installed apps already read.
            [[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "::error::$TAG is not a vX.Y.Z tag"; exit 1; }
            [ "$(gh release view "$TAG" --json isDraft -q .isDraft)" = true ] || { echo "::error::$TAG is not a draft release"; exit 1; }
            ID=$(gh release view "$TAG" --json databaseId -q .databaseId)
          fi
          version=$(gh api "repos/$GH_REPO/contents/desktop/tauri.conf.json?ref=$TAG" -q .content | base64 -d | jq -r .version)
          [ "v$version" = "$TAG" ] || { echo "::error::$TAG holds version $version"; exit 1; }
          { echo created=true; echo "tag=$TAG"; echo "id=$ID"; } >> "$GITHUB_OUTPUT"
  build:
    needs: release-please
    if: needs.release-please.outputs.created == 'true'
    permissions:
      contents: write
    strategy:
      # One at a time, so the two jobs never race on the release or on latest.json.
      max-parallel: 1
      fail-fast: false
      matrix:
        include:
          - os: windows-11-arm
            target: aarch64-pc-windows-msvc
          - os: windows-latest
            target: x86_64-pc-windows-msvc
    runs-on: ${{ matrix.os }}
    steps:
      # The tagged source, also when a fixed workflow rebuilds a draft.
      - uses: actions/checkout@v7
        with:
          ref: refs/tags/${{ needs.release-please.outputs.tag }}
      - uses: dtolnay/rust-toolchain@stable
        with:
          targets: ${{ matrix.target }}
      - run: cargo install tauri-cli --version ^2.13 --locked
      - uses: tauri-apps/tauri-action@v1
        env:
          GITHUB_TOKEN: ${{ github.token }}
          TAURI_SIGNING_PRIVATE_KEY: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY }}
          TAURI_SIGNING_PRIVATE_KEY_PASSWORD: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY_PASSWORD }}
        with:
          tauriScript: cargo tauri
          # With releaseId the action uploads to that release and never looks it up by tag.
          releaseId: ${{ needs.release-please.outputs.id }}
          tagName: ${{ needs.release-please.outputs.tag }}
          args: --target ${{ matrix.target }}
          uploadUpdaterJson: true
          updaterJsonPreferNsis: true
  publish:
    needs: [release-please, build]
    runs-on: ubuntu-latest
    permissions:
      contents: write
    env:
      TAG: ${{ needs.release-please.outputs.tag }}
    steps:
      - name: Check latest.json covers both Windows targets
        run: |
          gh release download "$TAG" -p latest.json
          jq -e --arg v "${TAG#v}" '.version == $v and .platforms["windows-aarch64"] and .platforms["windows-x86_64"]' latest.json
      - name: Check every update download resolves
        run: |
          for url in $(jq -r '.platforms[].url' latest.json); do
            curl -fsSL -o /dev/null -H "Authorization: Bearer $GH_TOKEN" -H 'Accept: application/octet-stream' "$url"
          done
      - name: Check no newer release is published
        run: |
          latest=$(gh release view --json tagName -q .tagName 2>/dev/null || true)
          if [ -n "$latest" ] && [ "$(printf '%s\n%s\n' "$latest" "$TAG" | sort -V | tail -n 1)" != "$TAG" ]; then
            echo "::error::$latest is already published; delete the $TAG draft and its tag instead"
            exit 1
          fi
      # A failed check leaves only a draft, which no installed app sees.
      - run: gh release edit "$TAG" --draft=false --latest
```

- [ ] **Step 3b:** `.github/dependabot.yml`: cargo gets `commit-message: {prefix: fix, include: scope}`, github-actions `commit-message: {prefix: ci, include: scope}`. New
      `.github/workflows/pr-title.yml`, exactly:

```yaml
name: PR title
on:
  pull_request:
    types: [opened, edited, synchronize, reopened]
permissions: {}
jobs:
  conventional:
    runs-on: ubuntu-latest
    steps:
      - env:
          TITLE: ${{ github.event.pull_request.title }}
        run: |
          # Squash merges make this title the commit release-please reads.
          if ! grep -Eq '^(feat|fix|docs|test|refactor|perf|build|ci|chore|revert)(\([a-z-]+\))?!?: .+' <<<"$TITLE"; then
            echo "::error::The PR title must be a Conventional Commit, e.g. 'fix(ui): keep the total visible'."
            exit 1
          fi
```

- [ ] **Step 4: Verify release-please** in the scratchpad with the release-please version `release-please-action@v5`
      bundles (read from its `package.json`/lock at the v5 tag):
      - its `GenericToml` and `GenericJson` updaters set `0.1.1` on copies of `Cargo.lock`, `desktop/Cargo.toml` and
        `desktop/tauri.conf.json`: `diff` shows exactly one changed line per file, the `dead-invoices` version;
      - the `Simple` strategy with the config's options (`initialVersion: 0.1.0`, no latest release) and the
        branch's real commit subjects proposes `0.1.0`.
- [ ] **Step 5:** `nix shell nixpkgs#actionlint -c actionlint` on all three workflows: no errors. Both JSON files parse
      (`jq . <file>`). The title regex accepts `refactor: restructure the repo`, `fix(deps): bump time from 0.3.1 to
      0.3.2`, `ci(deps): bump actions/checkout from 7 to 8` and `chore(main): release 0.1.0`, and rejects `Add the
      invoice tool`. The `resolve` step's script, run locally with stub `gh` functions, writes no output on a push
      without a release, and fails a dispatch for `0.1.0`, for a published release and for a version mismatch. The "no newer
      release" script passes for `v0.1.1` over `v0.1.0` for `v0.10.0` over `v0.9.0` and with no release at all, and fails for `v0.1.0` under `v0.1.1`.
- [ ] **Step 6: Commit** `ci(release): cut releases with release-please from conventional commits`.

### Task 7: Rewrite the README and CLAUDE.md for the new layout

**Does:** Translates the README to English and updates both documents to the new folders, the flake commands, the
commit and merge rules and the release flow, then checks the finished app headless.
**Depends on:** Task 6
**Adds:** nothing new
**Size:** ~150

**Files:**
- Modify: `README.md`
- Modify: `CLAUDE.md`

- [ ] **Step 1:** `README.md` in English, same sections and facts. Development via `nix develop`. Layout:
      `invoice-core/` (crate `invoice-core`), `desktop/` (Tauri crate `dead-invoices`), `desktop/ui/` (the window).
      Releasing: Conventional Commits; PRs are squash-merged with a Conventional title; release-please keeps a
      release PR, merging it builds and publishes; check the first release PR proposes `0.1.0`; a transient build failure gets "Re-run failed jobs",
      except when the failed job is `release-please` itself (a re-run finds no new release and builds nothing); in that
      case, and after a merged workflow fix, run the Release workflow by hand with the tag (it builds the tagged source;
      a source fix needs a new release, and the abandoned draft and its tag are deleted); a manual run cancelled by a
      newer push is started again; release PRs get no CI
      run (they are opened with `GITHUB_TOKEN`); never "Re-run all jobs" (release-please would find no new release and
      skip the build); the repo setting "Allow GitHub Actions to
      create and approve pull requests" must be on. The signing-key paragraph points at `desktop/tauri.conf.json`.
- [ ] **Step 2:** `CLAUDE.md`: the three parts as `invoice-core/`, `desktop/` (crate `dead-invoices`), `desktop/ui/`;
      commands `nix develop -c cargo test -p invoice-core` and `nix develop -c cargo build -p dead-invoices`
      (`webkit2gtk-4.1` from `flake.nix`); the app recipe inside `nix develop`, WebKitWebDriver from
      `nix shell --inputs-from . nixpkgs#webkitgtk_4_1`; `APP_MESSAGES` in `desktop/ui/main.js`, D24 in
      `desktop/tauri.conf.json`, the Print order in `invoice-core/src/print.rs`; releases come from release-please's
      PR and the version is never bumped by hand; commit rule: Conventional Commits with the scopes above, one
      sentence, no co-author lines; PRs squash-merged with a Conventional title.
- [ ] **Step 3:** `rg -n 'src-tauri|shell\.nix|nix-shell|(^|[^-\w])core/|(^|[^/\w])src/(main|index|style)' README.md CLAUDE.md` finds nothing.
- [ ] **Step 4: Headless window check** on the final tree (CLAUDE.md recipe, scratch `HOME`/`XDG_*` with `Desktop/`
      and `user-dirs.dirs`, `cargo tauri build --debug --no-bundle` in `nix develop`): through tauri-driver the window
      title is `Rechnungen` and `#invoice` and `#preview` exist. Native pickers not run.
- [ ] **Step 5: Commit** `docs: translate the README to English and describe the new layout, flake and releases`.

### Task 8: Write the hand-off

**Does:** Writes, in order, the commands and settings the user runs to put the rewritten history and the branch on
GitHub.
**Depends on:** Task 7
**Adds:** `docs/features/refactor-repo-layout/handoff.md`
**Size:** ~30

**Files:**
- Create: `docs/features/refactor-repo-layout/handoff.md`

- [ ] **Step 1:** `git fetch --prune origin` and check `origin/main` is still `OLD` (Task 1) and no PR is open; if
      not, stop and report.
- [ ] **Step 2:** `handoff.md`, numbered, each with what it does and why the order matters:
      0. Merge nothing else into `main` until the refactor PR (step 3) is merged; another merge before step 1 means
         redoing Task 1.
      1. `git push --force-with-lease=main:<OLD> origin main` (the rewritten history; the lease refuses if anyone
         pushed meanwhile).
      2. Repo settings: Actions → General → "Allow GitHub Actions to create and approve pull requests" on; Pull
         Requests → allow squash merging only, default commit message "Pull request title".
      3. `git push -u origin refactor-repo-layout`, then the PR (title `refactor: restructure the repo, add a Nix flake
         and release with release-please`), squash-merged.
      4. After the merge: release-please opens the first release PR (`chore(main): release 0.1.0`). Check it changes
         only `CHANGELOG.md` and `.release-please-manifest.json` (`0.0.0` → `0.1.0`): the version files already say
         0.1.0. Check `CHANGELOG.md` lists each feat and fix once (the rewritten commits no longer link to PRs #1–#5).
         From the second release on, its diff changes one version line each in `desktop/Cargo.toml`,
         `desktop/tauri.conf.json` and `Cargo.lock`.
      5. If the release build fails: "Re-run failed jobs" for a flaky failure in `build` or `publish`; if
         `release-please` itself failed, or after merging a workflow fix, run the Release workflow by hand with the tag
         (`v0.1.0`). Don't mark CI or the title check as required: release
         PRs are opened with `GITHUB_TOKEN` and get no checks (close and reopen one to run them).
- [ ] **Step 3:** No commit of its own: it goes with the run's docs at Decide.
