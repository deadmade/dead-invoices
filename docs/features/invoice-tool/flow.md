---
flow: feature
phase: finish
now: Waiting for you: pick how the branch ends.
---

# Invoice tool: flow

## Request

Hey, so I would like to build a small Invoice Creation tool. The workflow would be to essentialy type the things done, amount, prive and gesamtprice and the bottom. Then get a print statement that essentialöy generates the stuff using typst. And save the file on the desktop and open it (also a preview would be good) Should be a desktop app that runs on windows on arm and linux) Updating would be important using github as the base. Everything should e bundled in the installer/ exe

## Artifacts

- Prior art: [prior-art.md](prior-art.md) (source-checked and corrected 2026-12-10); [facts-windows-release.md](facts-windows-release.md) (grill fact check, not separately source-checked)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (Design section + 9 tasks)
- ADRs: [0001 Tauri with Typst compiled in, Windows only](../../adr/0001-tauri-with-typst-in-process.md)
- Glossary: [GLOSSARY.md](../../../GLOSSARY.md)

## Gates

- Gate 1, spec and Design section approved: 2026-12-10. Reopened 2026-12-10: Tauri can't compile on the NixOS dev machine (no webkit2gtk-4.1, measured), so the Rust code splits into a Tauri-free `core/` crate plus a thin `src-tauri/` shell, with `shell.nix` and a CI test workflow (D12). Approved again 2026-12-10. Reopened 2026-12-10 (writing tasks): Files gained the files the tasks create (Cargo.lock, core tests, font files, src-tauri/build.rs, two icons), `assets/icon.svg` became must-not-change, and D9 now refuses a taken number instead of only warning. Approved again 2026-12-10. Reopened 2026-12-10 (plan review round 1): D10 SQLite, D13–D24, a Storage seam, the sender seam names `print.rs`, GLOSSARY.md and ci.yml in the wiring map. Approved again 2026-12-10. Reopened 2026-12-10 (plan review round 2): D18, D20, D21 revised, D25–D31 added, spec R1 (Steuernummer or USt-IdNr required) and R4 (customer address required). Approved again 2026-12-10 (with Gate 2).
- Gate 2, plan approved: 2026-12-10, execution: subagent-driven.
- Gate 3, review-code: report approved 2026-12-11, picks all (1–12).
- Gate 4, Decide: decisions confirmed and Skipped rows accepted 2026-12-11.

## Skipped

- pstack `how` / `why`: repository is greenfield (no commits; only `README.md` and `assets/icon.svg` staged), nothing to trace.
- GUI hand checks: native folder and logo pickers, the startup error dialog on a garbage database, Task 6 Step 7's devtools console checks. Reason: no display here (Ruling, pre-flight); the rest of the window ran headless. Accepted by the user at Decide, 2026-12-11 (not passed).
- Real Windows (Task 9 Step 7): pushing the `v0.1.0` tag and checking the release; installing offline on an ARM64 and an x64 PC; the OneDrive Desktop; his PC; the DIN window fold; and the update from `v0.1.0` to `v0.1.1` with data kept. Reason: deferred by Ruling until after the branch decision; nothing here runs Windows. Accepted by the user at Decide, 2026-12-11 (not passed).
- The logo picker path: the 5 MB limit and the two new logo messages in the window. Reason: native dialog; the render check was probed with damaged files. Accepted by the user at Decide, 2026-12-11 (not passed).
- /review-code correctness lens: the neutral ponytail brief ran instead of the built-in code review, because flow.md was uncommitted. Accepted by the user at Decide, 2026-12-11 (not passed).

## Grounding

- Greenfield: `main` has no commits. Staged: `README.md` (T3 Code boilerplate, 5 lines), `assets/icon.svg` (64x64 "DI" badge, sky-blue `#0284c7`). `.web/` holds tool logs (own .gitignore).
- No GLOSSARY.md, no docs/adr/, no CLAUDE.md/AGENTS.md, no build tooling or language chosen yet.

## Prior art

Report landed 2026-12-10 (sonnet agent). Approaches: A Tauri v2 + Typst crate in process (typstudio, klirr, laskugeneraattori); B Tauri v2 + Typst CLI sidecar (dbv-typst-editor, later hybrid); C Electron + electron-updater + typst.ts/CLI; D (gap research) native Rust GUI (Slint/egui) + Typst crates + Velopack (invgen, grammata, faktury). Template: invoice-maker or custom.
Source check (opus, run as a workflow): report 38 confirmed / 5 not supported / 0 couldn't open (4 cite nothing, 4 inferences don't follow) — fixed in the report. Gap research, each re-checked: 75 confirmed / 3 not supported / 0 couldn't open.
Key facts: WebView2 preinstalled on Windows 11; Typst publishes aarch64 Windows + Linux-musl binaries; Tauri updater signing mandatory, deb self-update changelog-only since 2.10.0; Velopack Linux = AppImage only; German E-Rechnung: plain PDF fine for Kleinunternehmer/B2C/≤250 €, B2B regular-tax needs ZUGFeRD/XRechnung from 2027/2028; Typst lacks custom XMP (ZUGFeRD needs a post-processing step).
Grill fact check (sonnet, 2026-12-10, [facts-windows-release.md](facts-windows-release.md)): `windows-11-arm` runner listed for public and private repos (private: billed); updater on Windows uses NSIS `-setup.exe` + `.sig`, `installMode` passive default, per-user NSIS needs no admin; `TAURI_SIGNING_PRIVATE_KEY` must be an env var; folder picker needs `dialog:allow-open`; `openPath` needs `opener:allow-open-path` (scope for a user-picked folder undocumented — check in build); typst-as-lib 0.18.0 on typst ^0.15, add typst-pdf yourself. Unconfirmed: tauri-action merging `latest.json` for `windows-aarch64` (key inferred from updater docs' OS-ARCH); set `updaterJsonPreferNsis: true`; typst-svg with typst-as-lib unchecked.

## Brainstorm notes

- 2026-12-10, user: it's for their brother, who uses a Word template today that the user finds inelegant. Settings should hold the sender etc. Two sample invoices attached (kept outside the repo, contain personal data): a professional one with 19 % USt, net/gross totals, Pos/Anzahl/Preis/Einheit/Beschreibung/Netto columns, a multi-line item description, logo, a three-column footer (address, contact + tax numbers, bank); and a Kleinunternehmer one (§19 UStG note, invoice no. `YYYY-NNN`, due date = date + 7 days, payment block, Verwendungszweck = invoice number).
- 2026-12-10, user: brother is currently Kleinunternehmer (§19). "Currently" → proposal: Kleinunternehmer default, 19 % VAT mode as a Settings switch. Per BMF FAQ, plain PDF stays lawful for Kleinunternehmer, so ZUGFeRD is not needed while he stays one.
- 2026-12-10, user picked C (invoice history: reopen/copy past invoices) — "but make it really simple, nothing complicated". Simplicity is an explicit anti-goal guard.
- 2026-12-10 builder check (two fresh opus agents, engineer + German-invoicing domain, given spec.md and the Design section only). Theirs: repo public/private, Linux users/arch/format, Windows code signing, printed invoice frozen vs editable (+ reprint fidelity: Design joined current Settings at render), history as legal record vs convenience, layout (DIN 5008 window envelope vs sample look), service date vs period. Answered already: none. Minor: none. All carried into grill round 1.
- 2026-12-10 grill round 1 answers: Q1 yes (public repo; name still to give); Q2 Windows only (no Linux build); Q3 unsigned; Q4 yes + an output-folder setting so Print never opens a file dialog; Q5 sample 1; Q6 yes; Q7 "he can just set the number by himself - we just add the number" → read as: suggest last number + 1, he overwrites, no year logic (to confirm). Written into spec R1/R2/R4/R6/R8/R10/R14 and Decisions D2–D10.
- 2026-12-10 grill round 2 answers: also build for regular Windows x64; repo `deadmade/dead-invoices`; copy sample 1's look; numbering yes, plus a Settings field for the number it starts with → read as a "next invoice number" setting that counts up after each new print. My calls (German UI, `1.234,50 €`, free-text units with suggestions, update prompt at start) not objected to. Frontier empty.

## Findings

## Options

### Build approach

Picked: A, Tauri v2 with Typst built in as a Rust library, plain HTML/JS window, invoices and Settings as JSON files (the smallest version of A).
Offered: A Tauri + Typst crate in process (recommended: every requested piece documented, least code); B Tauri + Typst CLI sidecar (rejected: per-platform helper binary, slower preview); C Electron + typst.ts (rejected: larger installers, offline fonts undocumented); D native Rust GUI + Velopack (rejected: clumsier form UI, no ARM64 evidence, .NET in CI, AppImage only).

### How much the app remembers

Picked: C, invoice history (reopen/copy) kept really simple: customers suggested from past invoices, no customer screen.
Offered: A fresh form + number counter; B + customer list (recommended); C + history.

### Tax mode

Picked: Kleinunternehmer default (user: "currently Kleinunternehmer"), 19 % VAT as a Settings switch (my proposal, in the spec).

## Plan review

### Round 1 (2026-12-10)

Four fresh reviewers (workflow): Correctness on fable (ran a Typst scratch crate: json(bytes(..)), table.header(repeat), SVG logo, literal markup, Send+Sync, 40-line page break all confirmed; read tauri-action and plugin sources), Fit on opus (blast-radius; rendered the icon in a scratch crate: 0 text pixels), Simpler on sonnet (ponytail-review, no commands run), Naming on sonnet (naming.md + GLOSSARY). Blocking: 0 (no rulings needed). Merged into 12 should-fix findings (P1–P12) and a consider list; dropped 0.

- P1 concurrent Store writes / double Print (correctness S1)
- P2 Settings dialog writes back a stale next number (correctness S5 + fit 3)
- P3 unreadable settings.json / invoices.json undefined; no fsync (correctness S2)
- P4 failed PDF rename leaves `.tmp` on the Desktop (correctness S3 + simpler 4)
- P5 PDF viewer failing to open after a successful Print (correctness S4)
- P6 release workflow builds with an unpinned npm CLI (correctness S6)
- P7 latest.json merge race across the two matrix jobs (correctness C2 + fit 4)
- P8 generated icon loses the "DI" letters (fit 1, measured)
- P9 printed invoice doesn't keep its totals, against R8/D5 (fit 2)
- P10 first Windows build only at the end; Windows acceptance checks missing (fit 5 + simpler 1)
- P11 no step creates the GitHub repo / pushes; Task 1 commit sweeps staged files; GLOSSARY/docs never committed (fit 6, 9a)
- P12 Tasks 3 and 4 edit the same files in parallel (fit 9b)
- Consider: typst-svg signature + typst-layout dep (C1), stale preview responses (C3), update dialog parent / exit on Windows (C4), increment_number("") rule (C5), productName frozen (fit 7), seam wording + new_draft rejection (fit 8), x64-only (simpler 2), cut P2 logo/status (simpler 3), fewer tests (simpler 5), naming 1–14 (Issuer→?, number→invoice_number/customer_number, Row, Computed, service, store method names, open_invoice, out_dir, replace_file, print::print, crate names, test name, "Gespeichert").
- 2026-12-10 user, while deciding: "could we have a small sqlite for history, settings etc?" → proposed rusqlite 0.44 `bundled` (verified via context7: compiles SQLite in, no system SQLite), one `dead-invoices.db` with settings / invoices / logos tables and `user_version`. User: accepted (changes D10; Gate 1 reopens when the Design is edited). Asked to see the findings restated with SQLite.
- 2026-12-10 user: "lets apply the recomendations" → all P1–P12 and the consider items as recommended (with SQLite). Plan rewritten: Design D10 (SQLite), new D13–D24, Storage seam, sender seam reworded, Files/wiring (GLOSSARY.md, ci.yml), Tasks 1–9 revised (Task 4 → SQLite store after Task 3; renames; Windows CI in Task 6; repo/push, release race check and Windows checklist in Task 9). A splice error briefly duplicated Tasks 2–9; repaired and checked with glance (9 tasks).

### Round 2 (2026-12-10)

Fix check of round 1 on opus (10 of 12 PASS; P7 and P10 FAIL; 9 inconsistencies) and two fresh-eyes reviewers (fable, which ran scratch crates; sonnet). Blocking: 1 (F1), fixed as recommended, so no ruling was needed. Merged duplicates: check-manifest ×3, blocking_show ×2, Smart App Control ×2, legal fields ×2, test flake ×2. Dropped: 0. The user had asked for the recommendations in round 1; round 2 applies the recommended option for each finding, and the user approves them with Gate 2.

- F1 (blocking) `window.confirm` is replaced by the dialog plugin with an async call that `core:default` denies, so replace and delete never ask → D25 in-page `ask` dialog, hand checks for Abbrechen (Tasks 7, 8).
- P7 / F3 / F7 check-manifest has no `GH_TOKEN`/repo, the release is public before the check, and the version isn't tied to the tag; plus inconsistency 1 (`uploadUpdaterJson` is not a v0 input) → D18: draft release from a `create-release` job with a version-vs-tag check, `releaseId` and `includeUpdaterJson`, and a `publish` job that checks the manifest and only then publishes.
- P10 / F4 the first Windows CI run and the first NSIS bundle on ARM64 only happen in Task 9; no toolchain step → D20/D21: repo and push at the end of Task 1, push after each task, Windows jobs get rust-toolchain with targets and `cargo tauri build --bundles nsis` with an artifact, Task 9 pushes before tagging.
- Inconsistency 3 / FE1-1 `blocking_show` in `setup` on the main thread → D29: spawned thread, then exit; hand check with a garbage file (Task 6).
- FE1-4 / F2 a printed invoice may lack the sender's tax number and the customer address (§14 Abs. 4 UStG, G2) → D26, spec R1 and R4 changed; `compute` errors `sender.tax_number` and `customer.address`.
- FE1-5 the next number can move onto a taken number → D27, counted up past taken numbers in `record_print`.
- FE1-3 / F5 Smart App Control → D30: README and a check on the brother's PC before release (Task 9 Step 1).
- FE1-8 `printed_at` sorting across offsets; case-sensitive numbers → D28: UTC, trim, `COLLATE NOCASE`.
- FE1-2 GTK file chooser lacks GSettings schemas in the Nix shell → `gsettings-desktop-schemas` + `XDG_DATA_DIRS` in `shellHook`; pick_folder console check (D31).
- FE1-6 / F6 render test flake (measured failing alone) → `create_dir_all` in the long test.
- Inconsistencies 4–9: late NumberTaken PDF accepted in D13; test helpers described; `Default` on all model types (`TaxMode` default Kleinunternehmer); core called by full path in `lib.rs`; main window `expect`; Flow stage 3 order write → record → open.
- F8 smaller: `0.125` refused, `checked_mul` overflow error, German NSIS, uninstaller README warning (D31); single-instance not added (NumberTaken catches it); time zone left as is.
- Fix check of round 2 (fresh general-purpose agent, 2026-12-10): all 11 bullets PASS, 0 blocking; 7 external facts verified from source (tauri-action v0 inputs and its draft-safe `latest.json` merge with `windows-aarch64`/`windows-x86_64` keys; gh finds drafts by tag; `--bundles nsis`; NSIS `languages: ["German"]`; unmanaged state rejects rather than panics; `blocking_show` works from a spawned thread; updater artifacts without a key fail the build, so Task 6 CI is fine). New issues it found, all fixed: print.rs uses the trimmed number (+ test, print tests now 9); Task 5 Settings helper has a Steuernummer; parse rule for `.5`/`0.50`/`0.125` restated (+ `0.50` assert); `sender.*` errors open Einstellungen; `tagName` added beside `releaseId`; non-German rejections show `Interner Fehler`; nits (Files README line, flow edge order, store delete test setup, `net × 19` checked, explicit schema paths in `shellHook`). Not checkable here: live GitHub draft behaviour, the dialog plugin's `window.confirm` call being denied (D25 avoids it either way).

## Tasks

- Build setup 2026-12-10 (user's answers): baseline commit 75ce756 on `main`, then branch `invoice-tool` in place (no worktree); git author `deadmade <130925709+deadmade@users.noreply.github.com>` set for this repo; after Task 1 the session creates the public repo `deadmade/dead-invoices` with gh, pushes `main` and `invoice-tool`, and pushes after each later task without asking again. `rustup default stable` set (no default toolchain was configured).
- Task 1: base 640ee4923b (HEAD 75ce756 plus this flow.md's edits; untracked then: none); files clean; size ~167 hand-written + 156 Cargo.lock of ~280; adds clean. Review: approved, 0 Critical/Important (sonnet). Commit 31a78cd. Push blocked: the gh token can't create repositories (`createRepository` not accessible); the user was asked to create `deadmade/dead-invoices` by hand. They first created it as `deadmade-dead-invoices`, then renamed it to `dead-invoices` (asked, 2026-12-10). `main` and `invoice-tool` were pushed to `origin` (https://github.com/deadmade/dead-invoices).
- Task 2: base 31a78cd (untracked then: none); commit 66a101c; files clean; size 440 of ~430. Ultracode was turned on 2026-12-10, so task reviews from here on run as a workflow: spec, correctness and quality reviewers, then adversarial checks of each Critical/Important finding. Review: spec compliant; 1 Important (VAT-overflow error path uses the computed-line index) checked and downgraded to Minor; 0 open. CI green on push (run 48658020349).
- Task 3: base 66a101c (untracked then: none); commit 213af0f, pushed; files clean; size ~253 hand-written lines of ~380 (plus Cargo.lock, font binaries and the OFL licence text); adds clean (typst-as-lib 0.18.0, typst crates 0.15.1). Sample 1 was rendered from the user's attachment into the ignored SDD workspace for the eye check; the session looked at the Vat19 and long renders. Review (spec, correctness, layout lenses + 4 verifiers): spec compliant; field text never interpreted as markup and no file, package or network access (probed); 1 Important verified (account holder not printed, plan-mandated → ruling, fixed in 7116161, re-review approved); 3 Importants downgraded to Minor and parked.
- Task 4: base 7116161 (untracked then: none); commit 895781f, pushed; files clean; size 304 of ~330 (plus Cargo.lock); 24 core tests pass (measured). Review (spec, data-safety with byte-compare probes, quality): 0 Critical/Important; `open` writes nothing to garbage, newer, negative-version, locked or read-only files (probed on Linux).
- Task 5: base 895781f (untracked then: none); commit 9a054b1, pushed; files clean; size 221 of ~300; 33 core tests pass (measured). Review (spec, failure paths, quality + 2 verifiers): 1 Important verified (one write message for every cause) → deviation, user decided A, fixed in a0dab0e, re-review approved; the truncated-write finding was downgraded to Minor and parked.
- Task 6: base a0dab0e (untracked then: none); commit d732e2c, pushed; files clean; size 330 of ~360 (plus Cargo.lock and icons); tauri 2.13.0, dialog 2.9.0, opener 2.7.3; the nixpkgs tauri-cli 2.12.6 worked. Headless checks by the implementer: build with no warnings; under xvfb the app started and created `dead-invoices.db`; with a garbage `.db` it stayed up and left the file unchanged (the dialog itself couldn't be seen). The devtools console checks and the visible error dialog go to the user's checklist. Review (spec, correctness, CI/config): 0 Critical/Important; extras confirmed by the user (Deviations). CI run 48666087646 green: core tests on Linux, Windows x64 and Windows ARM64; NSIS installers built for `aarch64-pc-windows-msvc` and `x86_64-pc-windows-msvc` and kept as artifacts (measured on GitHub).
- Task 7: base d732e2c (untracked then: none); commit d3331df, pushed; files clean; size 807 of ~530 (under 2×); `node --check` passes; the app starts under xvfb. Review runs with an end-to-end checker that drives the real app through Step 4 via tauri-driver 2.2.0 and WebKitWebDriver under xvfb, in an isolated scratch HOME (installed `tauri-driver` with cargo into ~/.cargo/bin). End-to-end: Step 4 checks 1–12 all pass in the real app (check 9 with a logo inserted into the scratch DB; the native pickers weren't driven). Review: 1 Important verified (D29 rule shows the store's `Fehler in der Datenbank …` as `Interner Fehler`), fixed in 068fcfc (a list of the app's message starts, checked against all 22 messages), re-review approved.
- Task 8: base 068fcfc (untracked then: none). The first implementer was stopped by a session restart before committing; ~165 uncommitted lines in src/ were handed to a fresh implementer. 2026-12-11: Smart App Control on the brother's PC is `Aus` (user); the user generated the update key (`~/.tauri/dead-invoices.key(.pub)`) and added the Actions secrets by hand (the session's token gets 403 on secrets). Commit 53e91cb, pushed; files clean; size 183 of ~220. End-to-end: Step 3 checks 1–6 pass in the real app. Review: 1 Important verified (Verlauf and Neue Rechnung usable while Print runs, so the reply can land on a different invoice), fixed in 15c3a2c (Verlauf and Neue Rechnung disabled while Print runs, re-driven in the real app), re-review approved.
- Task 9: base 15c3a2c (untracked then: none). Step 1: Smart App Control `Aus` (user, 2026-12-11). Step 2: key generated by the user, secrets added by the user. Commit d8e648f, pushed; files clean; size ~240 (README prose ~100 of it) of ~260; tauri-plugin-updater 2.14.1. Review (spec, release pipeline, README): release pipeline traced against tauri-action v0 and gh sources, no Critical/Important; 1 Important verified (a failed update install was silent) → deviation, user decided A, fixed in c780f2d, re-review approved. Step 7 (release tags, Windows PC checks) deferred until after the final review (Rulings).
- Final whole-branch review (fable, 2026-12-11) at c780f2d: ready "With fixes". 33 core tests pass (measured by the reviewer). 1 Important (a customer suggestion keeps the previous customer's address) was verified and downgraded to Minor: the plan mandates "only fields that are still empty". Minor triage: 3 fix before merge, the rest follow-up or drop. The user decided 3 items (Deviations); fix wave 3bd6375 (opus; 18/18 headless app checks PASS, logo check probed with damaged files). Scoped re-review (sonnet): 1 Important (the sender banner's `Einstellungen öffnen` stays usable during Print) plus Minors, fixed by the controller in 00191e2 (build clean, 33 tests pass). CI for c780f2d's parent d8e648f, the first signed build, is green on both Windows targets (run 48675762000, installers 13.1 MB and 14.7 MB).

- Fix 1–12 (review-code picks, one fix wave): base 00191e2, untracked at start: docs/audits/2026-12-11-review-branch.md. Files: GLOSSARY.md, core/src/invoice.rs, core/tests/{invoice,print,store}.rs, src-tauri/src/lib.rs, src/index.html, src/main.js: each named by its finding, files clean. Fix check: 12/12 PASS. Tests now 34.

## Rulings

- 2026-12-10, pre-flight: Task 5's taken-number check compares the found number with `editing` ignoring case — D28 makes numbers unique ignoring case — a wrong ruling refuses renaming RE-001 to re-001 while editing it. Confirmed 2026-12-11.
- 2026-12-10, pre-flight: Task 4's `record_print` with a next number and no settings row leaves settings absent — Print can't reach it without Settings — cost if wrong: none reachable. Confirmed 2026-12-11.
- 2026-12-10, pre-flight: Task 3's markup and logo tests stay as written (assert only `is_ok`) — compiling is what interpreting markup would break — cost: a weaker test of literal printing, covered by the eye check. Confirmed 2026-12-11.
- 2026-12-10, Task 3: the account holder is printed as `Kontoinhaber: …` at the top of footer column 3 when set, although the plan's footer list leaves it out — spec R1, R11 and R14 count it among the bank details — cost if wrong: one extra footer line. Confirmed 2026-12-11.
- 2026-12-11, Task 8: deleting the invoice that is open for editing keeps editing mode — leaving it can't move the counter backwards, the number was already used (R10) — cost if wrong: a reprint of the deleted entry records it again without counting the next number up. Confirmed 2026-12-11.
- 2026-12-11, Task 9: Step 7 (pushing the `v0.1.0`/`v0.1.1` tags and the checks on real Windows PCs) waits until after the final review and the branch decision — publishing a release is outward-facing and should ship reviewed code — cost if wrong: the first proof on real Windows comes later. Confirmed 2026-12-11.
- 2026-12-11, final review: Einstellungen (both the toolbar button and the sender banner's button) is disabled while Print runs, like Drucken, Verlauf and Neue Rechnung — the Task 8 fix's reason applies: a dialog opened mid-Print writes the old next number back — cost if wrong: he waits under a second to open Settings. Confirmed 2026-12-11.
- 2026-12-10, pre-flight: no display on this machine, so the hand checks in the running app (Task 6 Step 7 console, Task 7 Step 4, Task 8 Step 3) go to a user checklist at Decide and are Skipped until done; the session runs what it can headless (PDFs rendered to PNG for Task 3, builds) — cost: UI wiring bugs found late. Confirmed 2026-12-11.

## Parking lot

- `.github/workflows/release.yml`: a failed `gh release view` inside `$(...)` can leave the release id empty; re-running all jobs makes a second draft; the publish check can't catch a signing key that doesn't match the app's public key (Task 9 review, Minor). Pick: follow-up (2026-12-11).
- `src-tauri/src/lib.rs`: every update-check failure reads "keine Verbindung"; CI's Windows build needs the signing secrets, so pull requests from forks fail (Task 9 review, Minor). Pick: follow-up (2026-12-11).
- `src-tauri/src/lib.rs`: on Linux without `~/.config/user-dirs.dirs`, the Desktop can't be resolved and Print shows `Interner Fehler` (dev machine only; Task 8 report). Pick: drop (2026-12-11).
- `src/main.js`: a preview of the previous form can land on a freshly loaded invoice (Task 8 review, Minor; its untrimmed customer matching is gone with the picklist). Pick: drop (2026-12-11).
- `src/main.js`: a brand-new form shows red errors before he types; edits typed while Print runs are dropped; error notes from an older preview can linger; accessibility gaps (unlabelled line inputs, focus lost on reorder/remove, unnamed ask dialog) (Task 7 review, Minor). Pick: follow-up (2026-12-11).
- `src-tauri/src/lib.rs`: Typst rendering and the blocking pickers run directly on async worker threads; an empty or relative `output_folder` is used as given; Tauri's own errors reach the page in English (Task 6 review, Minor). Pick: drop (2026-12-11).
- `.github/workflows/ci.yml`: no cargo cache on the Windows build jobs, so every push rebuilds Tauri from scratch (Task 6 review, Minor). Pick: follow-up (2026-12-11).
- `core/src/print.rs:66`: a write that fails after the file is created (disk full, network share) leaves a truncated PDF at the final name, and on a confirmed overwrite the old PDF is already gone (Task 5 review, Minor; `fs::write` straight to the final name is the plan's D16). Pick: follow-up (2026-12-11).
- `core/src/print.rs`: an edited invoice renamed to a new number leaves its old PDF; `2026/004` and `2026-004` map to the same file name; editing a number whose row was deleted falls back to the current Settings (Task 5 review, Minor). Pick: drop (2026-12-11).
- `core/src/store.rs`: one row whose JSON can't be decoded breaks the whole history list and the customer suggestions; a busy database reads as "kann nicht gelesen werden" (Task 4 review, Minor). Pick: follow-up (2026-12-11).
- `core/src/store.rs`: number uniqueness folds ASCII case only (SQLite NOCASE), so `Ä`/`ä` differ, which Windows file names don't (Task 4 review, Minor). Pick: drop (2026-12-11).
- `core/src/invoice.rs:64`: clippy `manual_is_multiple_of` (Task 1 code, noted in Task 3). Pick: drop (2026-12-11).
- `core/templates/invoice.typ:77`: unbreakable table rows let a line taller than a page run off it (Task 3 review, Minor). Pick: follow-up (2026-12-11).
- `core/templates/invoice.typ:79`: fixed narrow columns with hyphenation off; units of 10+ characters ("Personentage") overprint the Preis column (Task 3 review, Minor; the suggested units fit). Pick: follow-up (2026-12-11).
- `core/templates/invoice.typ:58`: address line pitch 5.6 mm fits 5 lines in the DIN window; 6+ lines leave it, nothing clips or warns (Task 3 review, Minor). Pick: follow-up (2026-12-11).
- `core/templates/invoice.typ:24`: multi-page invoices have no page numbers or invoice number on following pages (Task 3 review, Minor). Pick: follow-up (2026-12-11).
- `core/src/render.rs:42`: Typst warnings are dropped, so characters missing from Liberation Sans print silently as boxes (Task 3 review, Minor). Pick: follow-up (2026-12-11).
- `core/src/invoice.rs`: VAT-overflow `FieldError` names the computed-line index, not the draft index, when empty lines were skipped (Task 2 review, Minor; practically unreachable). Pick: drop (2026-12-11).
- `core/src/invoice.rs`: payment text reads "1 Tagen"/"0 Tagen"; `payment_days` defaults to 0 for a missing value (UI default is 7) (Task 2 review, Minor). Pick: follow-up (2026-12-11).
- `core/src/invoice.rs`: `parse_quantity` returns amount wording ("Ungültiger Betrag", "Betrag fehlt") for a quantity field (Task 1 review, Minor). Pick: follow-up (2026-12-11).
- `core/src/print.rs:75`: renumbering an edited invoice onto the next number leaves Settings pointing at a taken number; Print then refuses it with "schon vergeben" (final review, Minor; D27's skip loop only runs for new invoices). Pick: follow-up (2026-12-11).
- `src-tauri/src/lib.rs:178`: no feedback while an update downloads, then the app closes for the installer (final review, Minor). Pick: follow-up (2026-12-11).
- `src/main.js`: a half-typed invoice is discarded without asking by Öffnen, Kopieren, Neue Rechnung or closing the window (final review, Minor). Pick: follow-up (2026-12-11).
- `src/main.js`/`src/index.html`: the customer list opens on every focus of a filled name field (also after alt-tab); the list sits inside the name field's `<label>` (fix-wave re-review, Minor). Pick: follow-up (2026-12-11).
- `src-tauri/src/lib.rs`: the logo check compiles Typst once (~0.3 s) on an async worker thread; the 5 MB limit and the two new logo messages were not run through the native picker (fix wave). Pick: drop (2026-12-11).
- check (from /learn): a core or CI test that every `Err` text a Tauri command can return starts with an `APP_MESSAGES` prefix in `src/main.js`. It must fail on Task 7's original umlaut regex (d3331df), which showed `Fehler in der Datenbank…` as `Interner Fehler`; that was found only by the Task 7 review, and fixed in 068fcfc. Pick: follow-up (2026-12-11).

## Deviations

### Task 5: one write error for every cause
Then what: Task 5's review verified an Important finding. `print_invoice` maps every PDF write failure to the plan's one message, "Die PDF konnte nicht gespeichert werden: <Pfad>. Ist sie noch in einem anderen Programm geöffnet?" and drops the OS cause (`core/src/print.rs:66`). When the output folder is gone (moved, a USB stick, OneDrive), he is asked whether the file is still open, which sends him the wrong way. The Review Focus asks for "a clear German error" for the folder-gone case.
Why the plan doesn't hold: the plan's Task 5 Step 6 prescribes that single message. Changing error handling is deviation class 3.
Options: A) the missing-folder case gets its own message naming the folder and pointing to Einstellungen, and every other write failure keeps the plan's message (recommended: one `is_dir` check, and both Review Focus cases get a correct message); B) keep the plan's message and append the OS error text (English or German, depending on the Windows language); C) leave it as planned and park the finding.
Status: decided 2026-12-10, confirmed at Decide 2026-12-11: A. At step 6, a missing output folder returns `Der Speicherort <Ordner> existiert nicht. Bitte in den Einstellungen einen anderen Ordner wählen.`; every other write failure keeps the plan's message.

### Task 6: unplanned error texts and CI settings
Then what: Task 6's review (no Critical or Important findings) reported small additions the plan doesn't word:
- three German error texts for cases the plan left open: `Die Rechnung <n> gibt es nicht mehr.` (opening or copying a number that was deleted), `Das Logo <Pfad> kann nicht gelesen werden: <Fehler>`, `Der Ordner <Pfad> kann nicht angelegt werden: <Fehler>` (the app data folder) (`src-tauri/src/lib.rs:37, 62, 144`);
- `fail-fast: false` on both Windows CI matrices, and an artifact name per target, which upload-artifact@v4 needs for two uploads in one run (`.github/workflows/ci.yml`);
- `jpeg` beside png/jpg/svg in the logo picker filter.
Why the plan doesn't hold: error handling and config it doesn't name are deviations (classes 3 and 5).
Options: A) keep all of them (recommended: each case needs some message or setting, and these are the smallest that work); B) name the ones to change.
Status: decided 2026-12-10: A, keep all. Confirmed at Decide 2026-12-11.

### Task 9: a failed update install is silent
Then what: Task 9's review verified an Important finding. When he clicks `Installieren` and the download or install fails (connection lost, bad signature), `download_and_install`'s error is dropped (`src-tauri/src/lib.rs:175`). He sees nothing, and the Settings footer keeps `Update auf <v> verfügbar`.
Why the plan doesn't hold: Step 3 says only "on yes, download_and_install". Showing the failure is new error handling (class 3).
Options: A) an error dialog over the main window, `Das Update konnte nicht installiert werden. Die bisherige Version läuft weiter.`, and the footer status `Update auf <v> fehlgeschlagen` (recommended: he gets feedback right where he acted, and the old version keeps working); B) only the footer status, no dialog; C) leave it silent and park the finding.
Status: decided 2026-12-11: A. Confirmed at Decide 2026-12-11.

### Final review: customer suggestion, logo check, typed number
Then what: the final whole-branch review found three things the plan decided otherwise or left open:
- The customer suggestion fills address and customer number only into empty fields (plan Task 8 Step 2), so with "Schmidt" and "Schmidt Bau" in the history, typing "Schmidt Bau" leaves Schmidt's address.
- `pick_logo` saves any file, of any size; an image Typst can't decode turns every preview and Print into `Interner Fehler`.
- Saving Einstellungen resets a hand-typed number on a new invoice to the next number (plan Task 7: "After saving, a new form takes the saved next_invoice_number").
Why the plan doesn't hold: each changes plan-decided behaviour or adds error handling (class 3).
Options asked: suggestion A) replace untouched auto-filled fields (recommended) or B) trim only; logo A) check and cap at 5 MB (recommended) or B) leave; number A) keep a typed number (recommended) or B) keep the plan.
Status: decided 2026-12-11. Suggestion: the user's own answer, "just recommend them in a picklist while typing": the datalist and auto-fill are gone; typing shows up to 8 known customers whose name contains the trimmed text, ignoring case; typing alone changes nothing; a click or ArrowUp/Down plus Enter sets name, address and customer number. Logo: A, `Das Logo <Pfad> ist zu groß (höchstens 5 MB).` and `Das Logo <Pfad> kann nicht gelesen werden: kein gültiges Bild.`, the old logo stays. Number: A, replaced only when it still equals the next number the dialog loaded. Built in 3bd6375 and 00191e2. Confirmed at Decide 2026-12-11.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| R1 sender in Settings, Steuernummer or USt-IdNr required | 2, 4, 7 | core/src/invoice.rs:298 (compute checks the sender), core/src/store.rs:71, src/main.js:428 | core/tests/invoice.rs:105, core/tests/store.rs:42; Settings dialog E2E (Task 7 Step 4) |
| R2 one screen to write an invoice | 7 | src/index.html, src/main.js:81 (lines), src/main.js:249 (Print) | Task 7 E2E checks 1–12 (headless) |
| R3 totals per tax mode, to the cent | 1, 2 | core/src/invoice.rs:10, :289, :298 | core/tests/invoice.rs:2, :74, :84, :91 |
| R4 Print saves to the Settings folder and opens it, no dialog | 5, 6 | core/src/print.rs:45, src-tauri/src/lib.rs:100 (Desktop :109, open :122) | core/tests/print.rs:56, :83, :111, :129; opening the PDF not run on Windows (Skipped) |
| R5 live preview shows the printed page | 3, 7 | core/src/render.rs:32, src-tauri/src/lib.rs:91, src/main.js:127 | core/tests/render.rs:46; Task 7 E2E |
| R6 one installer per arch with everything inside | 3, 6, 9 | src-tauri/tauri.conf.json:24 (nsis), core/src/render.rs:19 (embedded template and fonts), .github/workflows/ci.yml | CI run 48675762000: both Windows installers built (measured); install on a real PC not run (Skipped) |
| R7 updates from GitHub Releases | 9 | src-tauri/src/lib.rs:161, src-tauri/tauri.conf.json:35, .github/workflows/release.yml:48 | none automated; v0.1.0 → v0.1.1 check is Task 9 Step 7 (Skipped) |
| R8 history kept complete, reopen, copy, delete | 2, 4, 5, 8 | core/src/store.rs:97, :131, core/src/print.rs:29, src/main.js:306 | core/tests/store.rs:51, :86, core/tests/print.rs:95, core/tests/invoice.rs:118, :129; Task 8 E2E 1–6 |
| R9 customers suggested while typing | 4, 8, final fix | core/src/store.rs:139, src/main.js:360 (picklist), :391 (pick) | core/tests/store.rs:96; fix-wave E2E (a), 3bd6375 |
| R10 next invoice number from Settings, overwritable, counts up | 1, 4, 5, 7, final fix | core/src/invoice.rs:86, core/src/store.rs:97, src/main.js:504 | core/tests/invoice.rs:26, core/tests/store.rs:62, :72, core/tests/print.rs:75; fix-wave E2E (b) |
| R11 payment block: due date, bank, invoice number as reference | 2, 3 | core/src/invoice.rs:298 (payment_text), core/templates/invoice.typ:42 | core/tests/invoice.rs:97; Sample PNG eye check (Task 3) |
| R12 optional logo | 3, 4, 6, final fix | core/templates/invoice.typ:53, core/src/store.rs:149, src-tauri/src/lib.rs:66 | core/tests/render.rs:71, core/tests/store.rs:105; logo picker not run (native dialog) |
| R13 version and last update check in Settings | 9 | src-tauri/src/lib.rs:155, src/main.js:451 | none automated; read in the Task 9 review |
| R14 layout of sample 1, DIN window | 3 | core/templates/invoice.typ:51 | core/tests/render.rs:46, :58, :65; Task 3 PNG eye check; window fold not checked (Skipped) |
| G3 installer once, then self-updating | 6, 9 | see R6, R7 | see R6, R7 |
| G4 one screen, history list, Settings | 7, 8 | src/index.html | Task 7/8 E2E |

## Review

- /review-code branch, 2026-12-11: [audit](../../audits/2026-12-11-review-branch.md). Verdict: 1 to fix before merge (a test-helper name), 11 worth doing; no bugs found. Lenses: correctness, lean, tests, docs, security, risk, naming (combined); 29 candidates, 12 verified, 17 settled by recorded decisions. All 12 picked and fixed (uncommitted until Decide). Checks after the fixes: `cargo test -p invoice-core` 34 passed, `cargo build -p dead-invoices` clean (measured at 00191e2 plus the working tree). CI on 00191e2 green on all jobs (run 48679846230).

## Learned

- `CLAUDE.md` (new): the Nix commands, the headless recipe for driving the real app (it outlives the git-ignored SDD workspace), and the traps: the APP_MESSAGES prefix rule, the identifier/productName that never change, the store's no-recreate rule, the Print order, the private key, and the samples kept out of the repo.
- Memory `gh-token-limits.md`: the gh token can't create repos or set Actions secrets, so the user does those by hand.
- Parking lot: a check for the APP_MESSAGES prefixes (above).

## Run verdict

Worked as a whole: not checked: the GUI hand checks (S1), the real-Windows install and update checks (S2) and the logo picker path (S3) were skipped; clean: no (the final review needed two rounds of fixes: the fix wave 3bd6375, then 00191e2 after its re-review found an Important). By Decide's rules, 2026-12-11.
