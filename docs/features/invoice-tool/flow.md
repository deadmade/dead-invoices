---
flow: feature
phase: execute
now: Waiting for you: /implement invoice-tool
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

## Skipped

- pstack `how` / `why`: repository is greenfield (no commits; only `README.md` and `assets/icon.svg` staged), nothing to trace.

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

## Rulings

## Parking lot

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |

## Review

## Learned

## Run verdict
