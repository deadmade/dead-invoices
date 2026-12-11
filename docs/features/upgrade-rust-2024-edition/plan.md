# Rust 2024 edition Implementation Plan

<!-- glance -->
```
Plan: Rust 2024 edition · 5 tasks · ~1169 lines · 17 files
 1  [1 invoice-core on edition…]
 2  [2 desktop on edition 2024… ←1]  [3 let chain in Print's ta… ←1]
 3  [4 2024 formatting, checke… ←2,3]
 4  [5 pin Print's taken-numbe… ←4]

#  does                                                          files  adds                            size
1  Switches the core crate's language edition from 2021 to 202…  1      nothing new                     ~2
2  Switches the desktop crate to edition 2024 and the workspac…  2      nothing new                     ~4
3  Folds Print's nested "is this number already printed by ano…  1      nothing new                     ~8
4  Formats all Rust code once in the 2024 style, pins that sty…  12     `rustfmt.toml` (`style_editio…  ~1120
5  Adds tests proving Print refuses a number another printed i…  1      test `editing_onto_another_pr…  ~35
```
<!-- /glance -->

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Both crates compile as Rust edition 2024 with resolver 3, use the one let chain the code has room for, and
are formatted in the 2024 style, with CI checking it.

**Architecture:** Only manifest lines change. Edition is per crate, so each crate moves in its own task with its own
check. The workspace resolver moves with the desktop crate, the last one. Then one let chain in Print, and last one
formatting pass with a `rustfmt.toml` and a CI check, so the whitespace-only diff sits in a commit of its own.

**Tech Stack:** Cargo workspace (`invoice-core`, `dead-invoices`), rustup stable (1.100.1 locally, `stable` in CI),
Tauri 2.

**Spec:** the confirmed bump list and the break map in [flow.md](flow.md) (Request, Findings).

No pictures were needed: three one-line manifest edits, one folded `if`, and a whitespace-only formatting pass; no new
boundary.

## Global Constraints

- Edition 2024 needs rustc 1.85 or newer; the let chain (Task 3) needs 1.88 (corrected after the final review). Don't add a `rust-toolchain.toml` or a `rust-version`.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- A failed install or restore stops the task: report `NEEDS_CONTEXT` with the package manager's error.
- Only Task 4 formats. Tasks 1–3 don't run `cargo fmt` and don't reformat lines they don't change.
- `rustfmt.toml` holds `style_edition = "2024"` only: default `max_width` (100), no other option. Measured churn:
  1111 changed lines at 100, 811 at 120, 626 at 140, so no width keeps the diff small.
- `Cargo.lock` must not change. The trial build left it untouched (measured). If it changes, that's a deviation.
- Never touch `identifier` or `productName` in `desktop/tauri.conf.json` (D24).
- The desktop crate only builds inside `nix develop`. If a build fails with exit 254 in a deleted temp dir, run
  `sccache --stop-server` and build again.
- Stack skill: rust-skills `rust-best-practices`.
- Commits follow Conventional Commits, one sentence, with no co-author lines.

## Review Focus

- Drop-order changes (`if let` temporary scope, tail-expression temporaries) around the `Store` mutex guard
  (`invoice-core/src/store.rs:54-55`) and the desktop's `UpdateStatus` mutex (`desktop/src/lib.rs:156,172,189`).
  Expected: no change. Neither lint fired (measured), and the existing store and print tests cover the store path.
- Tauri's macros (`generate_handler!`, `generate_context!`, `#[tauri::command]`) expand in the 2024 edition of the
  desktop crate. Expected: it compiles. `cargo check` passed in the trial (measured).
- The Windows installer build (`cargo tauri build` in CI, which parses `desktop/Cargo.toml`). Expected: it passes.
  It isn't measurable here and only runs in CI.

## Test seams

- `nix develop -c cargo test -p invoice-core` (the crate's public API through `invoice-core/tests/*.rs`). It catches
  behaviour changes the edition makes in core: drop order and temporaries in the store, Print and totals. It misses
  the desktop shell, the window and the Windows targets.
- `nix develop -c cargo build -p dead-invoices`. It catches compile breaks in the shell and in Tauri's macro output
  under 2024. It misses runtime behaviour (the shell has no tests).
- `nix develop -c cargo fmt --all --check`. It catches code not in the 2024 style. It misses behaviour.
- CI (`.github/workflows/ci.yml`, on push). It catches the Windows ARM64 and x64 tests and the NSIS installer build. It
  only runs after a push, which is the owner's to make.

No new tests. Tasks 1, 2 and 4 are config and formatting, and Task 3 is a behaviour-neutral rewrite whose three paths
the existing Print tests pin (`a_taken_number_is_refused`, `reprinting_keeps_the_snapshot_and_the_counter`,
`printing_a_new_invoice` in `invoice-core/tests/print.rs`).

---

### Task 1: invoice-core on edition 2024

**Does:** Switches the core crate's language edition from 2021 to 2024.
**Depends on:** none
**Adds:** nothing new
**Size:** ~2

**Files:**
- Modify: `invoice-core/Cargo.toml`

- [ ] **Step 1: Run the baseline.** `nix develop -c cargo test -p invoice-core`. Expected: 35 tests pass (12 + 10 +
  4 + 9 across `tests/*.rs`), 0 failed.
- [ ] **Step 2: Change line 4** of `invoice-core/Cargo.toml` to `edition = "2024"`.
- [ ] **Step 3: Run the check.** `nix develop -c cargo test -p invoice-core`. Expected: the same 35 pass with no new
  warnings, and `git diff --name-only` shows only `invoice-core/Cargo.toml`.
- [ ] **Step 4: Commit.** `git add -- invoice-core/Cargo.toml`, message
  `build(invoice-core): move invoice-core to the Rust 2024 edition`.

### Task 2: desktop on edition 2024, workspace on resolver 3

**Does:** Switches the desktop crate to edition 2024 and the workspace to the 2024 edition's dependency resolver.
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~4

**Files:**
- Modify: `desktop/Cargo.toml`
- Modify: `Cargo.toml`

- [ ] **Step 1: Change line 4** of `desktop/Cargo.toml` to `edition = "2024"`.
- [ ] **Step 2: Change `resolver = "2"`** in the root `Cargo.toml` to `resolver = "3"`.
- [ ] **Step 3: Build the shell.** `nix develop -c cargo build -p dead-invoices`. Expected: it finishes with no new
  warnings.
- [ ] **Step 4: Run the full suite.** `nix develop -c cargo test --workspace`. Expected: the 35 core tests pass, and the
  desktop crate compiles its test target. Then `git status --short` shows no `Cargo.lock` change.
- [ ] **Step 5: Commit.** `git add -- desktop/Cargo.toml Cargo.toml`, message
  `build(desktop): move the desktop crate to the Rust 2024 edition and the workspace to resolver 3`.

### Task 3: let chain in Print's taken-number check

**Does:** Folds Print's nested "is this number already printed by another invoice?" check into one `if let … &&`.
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~8

**Files:**
- Modify: `invoice-core/src/print.rs`

```files
~ invoice-core/src/print.rs  the taken-number check becomes one let chain
    ~ print_invoice  lines 53-58 fold into one if let … &&
```

- [ ] **Step 1: Rewrite lines 53-58** of `print_invoice` as one condition: `if let Some(held) =
  store.printed_invoice(&number)?` `&& !req.editing.is_some_and(|e| held.computed.invoice_number.eq_ignore_ascii_case(e))`
  returns `Ok(taken(&number))`. Keep the `?` and the case-insensitive compare as they are. The order of Print's checks
  (taken number, then existing file, then write) doesn't change.
- [ ] **Step 2: Run the check.** `nix develop -c cargo test -p invoice-core`. Expected: 35 pass, among them
  `a_taken_number_is_refused`, `reprinting_keeps_the_snapshot_and_the_counter` and `printing_a_new_invoice`.
- [ ] **Step 3: Commit.** `git add -- invoice-core/src/print.rs`, message
  `refactor(invoice-core): use a let chain for Print's taken-number check`.

### Task 4: 2024 formatting, checked in CI

**Does:** Formats all Rust code once in the 2024 style, pins that style for editors and makes CI fail on unformatted
code.
**Depends on:** Task 2, Task 3
**Adds:** `rustfmt.toml` (`style_edition`); a `cargo fmt --all --check` step in CI's `core` job
**Size:** ~1120

**Files:**
- Create: `rustfmt.toml`
- Modify: `.github/workflows/ci.yml`
- Modify: `CLAUDE.md`
- Modify: `desktop/src/lib.rs`
- Modify: `invoice-core/src/invoice.rs`
- Modify: `invoice-core/src/print.rs`
- Modify: `invoice-core/src/render.rs`
- Modify: `invoice-core/src/store.rs`
- Modify: `invoice-core/tests/invoice.rs`
- Modify: `invoice-core/tests/print.rs`
- Modify: `invoice-core/tests/render.rs`
- Modify: `invoice-core/tests/store.rs`

- [ ] **Step 1: Create `rustfmt.toml`** at the repository root with the single line `style_edition = "2024"`.
- [ ] **Step 2: Format.** `nix develop -c cargo fmt --all`. Expected: only the nine `.rs` files above change (measured
  before the run: those nine). A change to another file is a deviation.
- [ ] **Step 3: Add the CI check.** In `.github/workflows/ci.yml`, job `core`: give `dtolnay/rust-toolchain@stable`
  `with: components: rustfmt` (the action installs the minimal profile, so rustfmt isn't there otherwise), and add
  `- run: cargo fmt --all --check` before `cargo test -p invoice-core`.
- [ ] **Step 4: Note it in `CLAUDE.md`**, under Commands, one line: CI checks formatting, so run
  `nix develop -c cargo fmt --all` before committing.
- [ ] **Step 5: Run the checks.** `nix develop -c cargo fmt --all --check` exits 0;
  `nix develop -c cargo test --workspace` passes the 35 core tests; `nix develop -c cargo build -p dead-invoices`
  passes; `git diff --stat` shows only whitespace and line-break changes in the `.rs` files
  (`git diff -w --word-diff` shows no token change beyond moved breaks and trailing commas).
- [ ] **Step 6: Commit.** `git add -- rustfmt.toml .github/workflows/ci.yml CLAUDE.md desktop/src/lib.rs
  invoice-core/src invoice-core/tests`, message `style: format the code in the Rust 2024 style and check it in CI`.

### Task 5: pin Print's taken-number check with a test

**Does:** Adds tests proving Print refuses a number another printed invoice holds without touching that invoice's PDF,
for a new invoice and for an edit retyped onto another number.
**Depends on:** Task 4
**Added:** 2026-12-11, by the user's decision "Print's taken-number check isn't pinned by a test".
**Adds:** test `editing_onto_another_printed_number_is_refused` in `invoice-core/tests/print.rs`
**Size:** ~35

**Files:**
- Modify: `invoice-core/tests/print.rs`

```files
~ invoice-core/tests/print.rs  the taken-number check gets tests that fail when it is switched off
    ~ a_taken_number_is_refused  second print uses a changed draft and asserts the old PDF's bytes are unchanged
    + editing_onto_another_printed_number_is_refused  edit 2026-005 retyped as 2026-004 is refused, 2026-004's PDF unchanged
```

- [ ] **Step 1: Extend `a_taken_number_is_refused`.** After the first print, read the bytes of
  `Rechnung 2026-004.pdf`. The second call prints a copy of `draft("2026-004")` whose `lines[0].description` is
  `"Aufbau"`, with `overwrite_confirmed = true`. Keep the existing asserts, and add: the file's bytes equal those read
  after the first print.
- [ ] **Step 2: Add `editing_onto_another_printed_number_is_refused`.** `setup("2026-004")`; print `draft("2026-004")`
  and `draft("2026-005")` (both `None`, `false`); read 2026-004's PDF bytes; print a copy of `draft("2026-004")` with
  `lines[0].description = "Aufbau"`, `editing = Some("2026-005")`, `overwrite_confirmed = true`. Assert
  `Ok(PrintOutcome::NumberTaken { invoice_number: "2026-004" })`, `printed_count == 2`, 2026-004's bytes unchanged,
  and `store.printed_invoice("2026-005")` still `Some`.
- [ ] **Step 3: Watch them fail against a disabled check.** Temporarily change the let chain in
  `invoice-core/src/print.rs` (Task 3) to `&& false && …` (M1): `a_taken_number_is_refused` must fail. Then to
  `&& req.editing.is_none()` (M2): `editing_onto_another_printed_number_is_refused` must fail. Restore `print.rs`
  exactly (`git diff -- invoice-core/src/print.rs` empty).
- [ ] **Step 4: Run the check.** `nix develop -c cargo fmt --all --check` exits 0, and
  `nix develop -c cargo test -p invoice-core` passes 36 tests.
- [ ] **Step 5: Commit.** `git add -- invoice-core/tests/print.rs`, message
  `test(invoice-core): pin Print's refusal of another invoice's number to an untouched PDF`.
