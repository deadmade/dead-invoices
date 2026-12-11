---
flow: refactor
phase: shape
now: Plan revised after review round 1; the fix check and fresh-eyes reviewers run, then Gate 1 (plan and execution method).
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

## Skipped

- pstack `how`: the code that moves is 2.7k lines in 20 files; the main session read the layout, the build configs, both
  workflows and every path reference itself (below).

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

Restructuring: three top-level folders move, the Nix entry point and the release workflow are replaced, and history is
rewritten. Picked at Gate 1.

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

**Fix check and fresh eyes:** running (one workflow: fix check on opus, fresh eyes on fable and sonnet).

## Tasks

## Rulings

## Parking lot

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |

## Review

## Learned

## Run verdict
