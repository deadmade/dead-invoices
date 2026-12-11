# Invoice tool: plan

<!-- glance -->
```
Plan: Invoice tool: plan · 9 tasks · ~3090 lines · 55 files
 1  [1 Workspace, CI, amounts …]
 2  [2 Invoice model and totals ←1]
 3  [3 Invoice template and Ty… ←2]
 4  [4 SQLite store for Settin… ←3]
 5  [5 The Print steps ←4]
 6  [6 Tauri shell, commands a… ←5]
 7  [7 Window: Settings, invoi… ←6]
 8  [8 Window: history, copy a… ←7]
 9  [9 Updates, releases and R… ←8]

#  does                                                          files  adds                            size
1  Records the existing files in a first commit, sets up the R…  9      `Cargo.toml` workspace; crate…  ~280
2  Defines what an invoice, its customer, lines, the sender's …  2      types `TaxMode`, `Sender`, `S…  ~430
3  Lays out the invoice like the first sample in a Typst templ…  9      `invoice_core::render::Render…  ~380
4  Keeps the Settings, the printed invoices and the logos in o…  5      `invoice_core::store::Store` …  ~330
5  Runs Print from start to finish without any window: choose …  3      `invoice_core::print::{print_…  ~300
6  Creates the desktop app around the core: the window configu…  13     crate `dead-invoices` in `src…  ~360
7  Builds the one window: a Settings dialog, the invoice form …  3      `src/main.js`, `src/style.css`  ~530
8  Adds the history list, where he reopens, corrects, copies o…  3      nothing new (uses Task 6's co…  ~220
9  Makes the app check GitHub for a newer version at start and…  8      dependency `tauri-plugin-upda…  ~260
```
<!-- /glance -->

## Design

Approach A (picked 2026-12-10): a Tauri v2 app. The window is a plain HTML/JS page (no framework, no npm build step;
it calls Rust through Tauri's global `invoke`). Typst runs in the Rust process as a library with the template and fonts
embedded. Settings, printed invoices and logos live in one SQLite file, `dead-invoices.db`, in the app's data folder
(rusqlite with SQLite compiled in, D10). Updates come from GitHub Releases through Tauri's updater, checked from Rust
at start. Shipped only for Windows, as unsigned NSIS installers for ARM64 and x64, from `deadmade/dead-invoices`;
Linux is the development machine only.

The Rust code is a Cargo workspace of two crates (D12): `core/` (crate `invoice-core`) holds everything that decides
anything (totals, storage, rendering, the print steps) and has no Tauri dependency, so `cargo test -p invoice-core`
runs on any machine; `src-tauri/` is a thin shell that resolves paths, shows native dialogs, opens the PDF, runs the
updater and exposes `core` as commands. Measured 2026-12-10: this NixOS dev machine has no `webkit2gtk-4.1`, so the
Tauri crate does not compile here without a Nix shell; `shell.nix` provides one for `cargo tauri dev`.
Greenfield repository: only the staged README and icon plus the run's docs exist, so the wiring map is mostly new files.

### Wiring map

| kind | where | what | req |
| --- | --- | --- | --- |
| module touched | `README.md:1` | Boilerplate README; gets install (SmartScreen, Smart App Control), update, backup, uninstall, release, signing-key and dev-shell notes | R6, R7 |
| module touched | `GLOSSARY.md:32` | Invoice number definition: taken from the next invoice number in Settings | R10 |
| must not change | `assets/icon.svg:1` | "DI" badge; read only, as the source for the generated app and installer icons | R6 |
| new file | `Cargo.toml` | Workspace: `core` and `src-tauri` | |
| new file | `core/Cargo.toml` | Crate `invoice-core`: typst-as-lib, typst, typst-layout, typst-pdf, typst-svg, rusqlite (bundled), serde, serde_json, time | R5, R6 |
| new file | `core/src/lib.rs` | Module list | |
| new file | `core/src/invoice.rs` | Draft, Settings, snapshot and printed-invoice types; amount parsing; totals by tax mode in cents; counting a number up by one | R2, R3, R10, R11 |
| new file | `core/src/render.rs` | Typst engine: computed invoice to SVG pages (preview) and to PDF bytes (print) | R4, R5, R6 |
| new file | `core/src/store.rs` | One SQLite file: Settings, printed invoices (complete, with computed totals) and logos; one lock, one transaction per Print | R1, R8, R9, R10 |
| new file | `core/src/print.rs` | The Print steps: which settings snapshot applies, validate, taken-number and existing-file checks, write PDF, record it | R4, R8, R10 |
| new file | `core/templates/invoice.typ` | The invoice layout after sample 1 (DIN 5008 address field); prints values it is given, computes nothing | R3, R11, R12, R14 |
| new file | `core/fonts/LiberationSans-Regular.ttf` | Embedded Liberation Sans 2.1.5 (SIL OFL 1.1, Arial-like) | R6, R14 |
| new file | `core/fonts/LiberationSans-Bold.ttf` | Bold weight | R6, R14 |
| new file | `core/fonts/LICENSE` | The font's OFL 1.1 licence | |
| new file | `core/tests/invoice.rs` | Tests through `invoice_core::invoice` | R2, R3, R10, R11 |
| new file | `core/tests/render.rs` | Tests through `Renderer` | R5, R14 |
| new file | `core/tests/store.rs` | Tests through `Store` | R1, R8, R9 |
| new file | `core/tests/print.rs` | Tests through `print_invoice` | R4, R8, R10 |
| new file | `Cargo.lock` | Pinned dependency versions | |
| new file | `src-tauri/Cargo.toml` | Shell crate: tauri, invoice-core, updater, dialog and opener plugins | R6 |
| new file | `src-tauri/build.rs` | Tauri's build step | R6 |
| new file | `src-tauri/icons/icon.ico` | Windows app and installer icon, generated from `assets/icon.svg` | R6 |
| new file | `src-tauri/icons/icon.png` | Window icon for the Linux dev build, generated from `assets/icon.svg` | |
| new file | `src-tauri/tauri.conf.json` | Window, NSIS bundle, updater endpoint (`deadmade/dead-invoices` releases) and public key, global `invoke` | R6, R7 |
| new file | `src-tauri/capabilities/default.json` | Window permissions: core only (dialogs, opening and updates run in Rust) | |
| new file | `src-tauri/src/main.rs` | Starts the app | R6 |
| new file | `src-tauri/src/lib.rs` | Commands over `invoice-core`; database path, output folder (Desktop default); pickers; open PDF; update check at start | R1, R4, R5, R7, R8 |
| new file | `src/index.html` | The one window: invoice form, preview pane, history list, Settings dialog | R1, R2, R5, R8 |
| new file | `src/main.js` | Form state; sends the draft to Rust on change; shows totals and preview pages it gets back | R2, R5, R9 |
| new file | `src/style.css` | Window styles | R2 |
| new file | `.github/workflows/release.yml` | On a tag: checks the version matches the tag, builds the Windows ARM64 and x64 installers one after the other into a draft release with one update manifest, and publishes it only when both platforms are in the manifest | R6, R7 |
| new file | `.github/workflows/ci.yml` | On push: core tests on Linux and Windows; the NSIS installer built for Windows ARM64 and x64 and kept as a run artifact | R6 |
| new file | `shell.nix` | Linux dev shell with the WebView/GTK libraries and a font for icon generation | |
| new file | `.gitignore` | Build output | |

### Flow

```flow
you     @1,1  You                                {stage 1}
form    @2,1  Invoice form | main.js             {new, key, stage 1}
cmds    @3,1  Commands | src-tauri lib.rs        {new, stage 2}
calc    @4,1  Totals + tax mode | invoice.rs     {new, key, stage 2}
render  @5,1  Typst | render.rs                  {new, key, stage 2}
preview @5,2  Preview | SVG pages                {new, stage 2}
pdf     @6,1  PDF in output folder               {new, db, stage 3}
viewer  @6,2  PDF viewer                         {stage 3}
store   @4,2  SQLite | store.rs                  {new, db, stage 3}
gh      @3,3  GitHub Releases                    {stage 4}
you -> form: types items          {stage 1}
form -> cmds: draft               {hot, new, stage 2}
cmds -> calc: draft + Settings    {hot, new, stage 2}
calc -> render: computed invoice  {hot, new, stage 2}
render -> preview: pages          {new, stage 2}
render -> pdf: Print              {hot, new, stage 3}
cmds -> store: records on Print   {new, stage 3}
pdf -> viewer: opens              {new, stage 3}
gh -> cmds: update at start       {new, stage 4}
stage 1: He types the customer, dates and line items.
stage 2: Rust adds his Settings, computes the totals for his tax mode, and Typst renders the preview.
stage 3: Print writes the PDF to the folder from Settings (Desktop by default), records the complete invoice in the database in one transaction, then opens the PDF.
stage 4: At start the app checks GitHub Releases and offers a newer version.
```

### Files

```files
~ README.md  install (SmartScreen, Smart App Control), update, backup, uninstall, release, signing-key and dev-shell notes
~ GLOSSARY.md  invoice number wording
+ Cargo.toml  workspace
+ Cargo.lock  pinned versions
+ core/Cargo.toml  invoice-core crate, no Tauri
+ core/src/lib.rs  module list
+ core/src/invoice.rs  invoice model, amounts, totals, numbering
+ core/src/render.rs  Typst preview and PDF
+ core/src/store.rs  SQLite store for Settings, history and logos
+ core/src/print.rs  the Print steps
+ core/templates/invoice.typ  invoice layout
+ core/fonts/LiberationSans-Regular.ttf  embedded font
+ core/fonts/LiberationSans-Bold.ttf  embedded font
+ core/fonts/LICENSE  font licence
+ core/tests/invoice.rs  model and totals tests
+ core/tests/render.rs  renderer tests
+ core/tests/store.rs  store tests
+ core/tests/print.rs  print step tests
+ src-tauri/Cargo.toml  shell crate
+ src-tauri/build.rs  Tauri build step
+ src-tauri/icons/icon.ico  app and installer icon
+ src-tauri/icons/icon.png  dev window icon
+ src-tauri/tauri.conf.json  window, bundle, updater
+ src-tauri/capabilities/default.json  window permissions
+ src-tauri/src/main.rs  entry point
+ src-tauri/src/lib.rs  commands, paths, dialogs, updater
+ src/index.html  the one window
+ src/main.js  form state, calls to Rust, preview display
+ src/style.css  window styles
+ .github/workflows/release.yml  release builds and update manifest
+ .github/workflows/ci.yml  core tests and Windows builds on push
+ shell.nix  Linux dev shell
+ .gitignore  build output
src/main.js uses src-tauri/src/lib.rs
src-tauri/src/lib.rs uses core/src/print.rs
src-tauri/src/lib.rs uses core/src/store.rs
core/src/print.rs uses core/src/invoice.rs
core/src/print.rs uses core/src/render.rs
core/src/print.rs uses core/src/store.rs
core/src/render.rs uses core/templates/invoice.typ
```

### Seams

- Tax mode and money: resolved in `core/src/invoice.rs` (integer cents, total rows and the §19 note decided there); never seen by `src/main.js` or `core/templates/invoice.typ`, which only display the rows and strings they are given.
- Sender details (Settings): frozen into a `SettingsSnapshot` defined in `core/src/invoice.rs`; which snapshot applies (the current Settings for a new invoice, the stored one when editing a printed invoice) is resolved in `core/src/print.rs` (`settings_snapshot_for`); never seen by `src/main.js` form state.
- Output folder (Desktop by default) and opening the PDF: resolved in `src-tauri/src/lib.rs`; never seen by `core/src/render.rs` or `core/src/invoice.rs`; `core/src/print.rs` receives a plain folder path.
- Storage: resolved in `core/src/store.rs` (SQLite, schema version, the one lock and the Print transaction); never seen by `core/src/invoice.rs`, `core/src/render.rs`, `src-tauri/` or `src/main.js`, which pass and receive plain values.
- Tauri: resolved in `src-tauri/`; never seen by `core/` (no Tauri dependency, testable on any machine).

### Decisions

- **D1** Build approach → Tauri v2 with Typst built in as a library, plain HTML/JS window (Approach A, smallest version); storage per D10.
- **D2** Which platforms are shipped? → Windows only: NSIS installers for ARM64 and x64; Linux is used for development only.
- **D3** Code signing? → None: the installer is unsigned; the README walks through SmartScreen's "More info → Run anyway" and the Smart App Control case (D30).
- **D4** Where do releases live? → The public GitHub repository `deadmade/dead-invoices`; its Releases hold both installers and one update manifest.
- **D5** What happens to a printed invoice? → The complete invoice (typed values, settings snapshot, computed lines and totals) is recorded at Print; reopening shows that copy; editing and printing again under the same number replaces the entry and asks before replacing the PDF; entries can be deleted after confirming; the sent PDFs are the record, no backup feature.
- **D6** Where does Print save? → In an output folder set once in Settings with a folder picker, the Desktop by default; Print never shows a file dialog.
- **D7** Which layout? → The first sample's structure and look (black and grey, bold headers, thin rules, bold first item line and gross total), address in the DIN 5008 window position, Liberation Sans embedded.
  Layout replaced by docs/features/invoice-template-redesign (classic DIN 5008 letter); the structure above still holds.
- **D8** Service date or period? → A service date plus an optional end date; with an end date the invoice shows a service period.
- **D9** How are invoice numbers chosen? → Settings hold the next invoice number, set once by him; printing a new invoice numbered N sets it to N with its trailing digits counted up by one; reprinting a past invoice leaves it alone; he can overwrite any number; no automatic year change; a number another printed invoice already has is refused at Print with a message asking for another (no override, so the history holds each number once).
- **D10** How are Settings and the history stored? → One SQLite file `dead-invoices.db` in the app's data folder, through rusqlite 0.44 with SQLite compiled in (`bundled`); tables `settings` (one row), `printed_invoices` (one row per number, with the complete invoice and its gross in cents) and `logos`; schema version in `user_version`, upgraded at start; a file that can't be opened is an error naming it and is never replaced (user's choice 2026-12-10, replacing JSON files).
- **D11** Screen language, number format, units and update prompt? → German screens; amounts as `1.234,50 €`; unit is free text with suggestions (Std., Stück, Pauschal); at start the app asks "Version … ist verfügbar. Jetzt installieren?" over the main window and installs on yes (my calls, not objected to).
- **D12** How is the Rust code split so it can be tested on the dev machine? → A Cargo workspace: `core/` (no Tauri, all logic and the template, tested by `cargo test -p invoice-core` locally and in CI) and a thin `src-tauri/` shell; `shell.nix` for running the app on Linux.
- **D13** Two Prints at once (review P1)? → The store holds its one connection behind a lock, a Print is recorded in one transaction (invoice row plus next number), a second insert of the same number fails, and Drucken is disabled while a Print runs. Accepted gap (round 2): two Prints of one new number at the same moment, which the one window can't start, could leave an unrecorded PDF behind.
- **D14** Stale next number from the Settings dialog (P2)? → The dialog reloads Settings each time it opens; a hand check covers print, then edit and save Settings.
- **D15** Unreadable data (P3)? → SQLite's transactions cover crashes; a database that can't be opened or has a newer schema is an error naming the file, and the app never overwrites or recreates it.
- **D16** The PDF and a locked file (P4)? → The PDF is written directly (no temporary file), and the database changes only after the PDF is written; a locked PDF leaves history and counter untouched.
- **D17** The viewer fails to open the PDF (P5)? → Print still counts as done; the window shows `Gedruckt: <Pfad> (konnte nicht geöffnet werden)`.
- **D18** Release tooling (P6, P7, round 2)? → tauri-action v0 builds with `tauriScript: cargo tauri` into a draft release that a first job creates; the two Windows builds run one after the other (`max-parallel: 1`); a final job (with `GH_TOKEN` and `GH_REPO`) publishes the release only when `latest.json` has `windows-aarch64` and `windows-x86_64` and its version equals the tag, and the first job fails when `tauri.conf.json`'s version differs from the tag.
- **D19** Icon text (P8)? → The SVG is rendered to PNG in the Nix shell with a known font first, then fed to `cargo tauri icon`; "DI" is checked by eye.
- **D20** Early Windows proof and Windows checks (P10, round 2)? → The repository exists and `main` is pushed from Task 1, so CI runs on every task; from Task 6 CI builds the NSIS installer for Windows ARM64 and x64 (`cargo tauri build --bundles nsis`) and runs the core tests on Windows; Task 9's updater crate is proven on both runners by a push before any tag; Task 9 adds a Windows checklist (offline install and print on ARM and x64, OneDrive Desktop, window-envelope fold, Smart App Control).
- **D21** Repository and first commit (P11, round 2)? → The staged README and icon and the run's docs get a baseline commit before Task 1; at the end of Task 1 the user creates the public `deadmade/dead-invoices` repository and, with the user's OK, `main` is pushed; each later task is pushed with the user's OK so CI checks it.
- **D22** Shared files across tasks (P12)? → Task 4 runs after Task 3.
- **D23** Names (naming review)? → `SettingsSnapshot` (was Issuer), `invoice_number` and `customer_number`, `next_invoice_number`, `TotalRow`, `ComputedInvoice`, `service_text`, store methods named for printed invoices, `output_folder` throughout, `overwrite_confirmed`, `print_invoice`, `load_printed_invoice`, UI text "Gedruckt".
- **D24** App name? → `productName` stays `dead-invoices` and, like the identifier, never changes after the first release.
- **D25** How does the app ask before replacing a PDF or deleting a history entry (round 2, blocking)? → With one in-page `<dialog>` (`Ersetzen`/`Löschen` and `Abbrechen`) that `main.js` awaits; never `window.confirm`, which the dialog plugin replaces with an async call the `core:default` capability doesn't allow. A hand check confirms Abbrechen leaves the file and the history untouched.
- **D26** What must an invoice contain before it can be printed (round 2)? → Besides the customer name and one line: the customer's address, and the sender's Steuernummer or USt-IdNr; Settings can't be saved without one of the two (since 2026-12-11, a Kleinunternehmer needs the Steuernummer itself: `docs/features/small-business-tax-id-required/`), and `compute` (which still takes either) reports a missing one so an old snapshot can't print without it (§14 Abs. 4 UStG, G2).
- **D27** Can the next number land on a taken one (round 2)? → No: when Print sets the next number, the store counts it up further until no printed invoice has it, inside the same transaction. A number he types by hand in Settings may still be taken; Print then refuses it as before.
- **D28** How are invoice numbers and print times compared (round 2)? → Invoice numbers are trimmed and unique ignoring case (`COLLATE NOCASE`), as Windows file names are; `printed_at` is stored in UTC so the history sorts correctly across daylight-saving changes.
- **D29** How is an unreadable database shown at start (round 2)? → From a spawned thread (the dialog's `blocking_show` must not run on the main thread), then the app exits; a hand check starts the app on a garbage file. Until the dialog appears, commands reject with Tauri's English "state not managed" text; `main.js` shows any rejection that isn't one of the app's German messages as `Interner Fehler`, with the text in the console.
- **D30** Smart App Control (round 2)? → The README explains it; before the release counts as done, its state is checked on the brother's PC (Windows-Sicherheit → App- & Browsersteuerung). If it is on, the run stops and the user decides (signing is revisited then, not now).
- **D31** Smaller round-2 items → amounts with a dot group after a leading `0` (`0.125`) are refused instead of read as thousands; quantity × price overflowing is an error; the installer speaks German; the README warns that the uninstaller's "delete app data" box deletes the history; the Nix shell exposes the GSettings schemas the file pickers need. No single-instance guard (a second window is caught by `NumberTaken`).

## Global Constraints

- Tax mode and money: resolved in `core/src/invoice.rs` (integer cents, total rows and the §19 note decided there); never seen by `src/main.js` or `core/templates/invoice.typ`, which only display the rows and strings they are given.
- Sender details (Settings): frozen into a `SettingsSnapshot` defined in `core/src/invoice.rs`; which snapshot applies (the current Settings for a new invoice, the stored one when editing a printed invoice) is resolved in `core/src/print.rs` (`settings_snapshot_for`); never seen by `src/main.js` form state.
- Output folder (Desktop by default) and opening the PDF: resolved in `src-tauri/src/lib.rs`; never seen by `core/src/render.rs` or `core/src/invoice.rs`; `core/src/print.rs` receives a plain folder path.
- Storage: resolved in `core/src/store.rs` (SQLite, schema version, the one lock and the Print transaction); never seen by `core/src/invoice.rs`, `core/src/render.rs`, `src-tauri/` or `src/main.js`, which pass and receive plain values.
- Tauri: resolved in `src-tauri/`; never seen by `core/` (no Tauri dependency, testable on any machine).
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Stack skill for builders and reviewers: rust-skills `rust-best-practices`.
- Versions: tauri 2.13, tauri-plugin-updater 2.14, tauri-plugin-dialog 2.9, tauri-plugin-opener 2.7, typst-as-lib 0.18 with typst, typst-layout, typst-pdf and typst-svg 0.15 (all four on the same 0.15.x), rusqlite 0.44 with feature `bundled`, time 0.3. No npm, no JS framework, no bundler.
- The app makes no network request except the update check; Typst never loads packages or system fonts.
- App identifier `io.github.deadmade.dead-invoices` and `productName` `dead-invoices`, never changed after the first release: the data folder hangs on the identifier and the install folder on the name, and updates must keep both.
- Data: one SQLite file `dead-invoices.db` in the app data folder. The app never deletes, truncates or recreates it; a file it can't open, or one with a newer `user_version`, is an error that names the file.
- Print order: the PDF is written directly to its final name first; the database is changed only after that succeeds, in one transaction.
- Questions to him (replace a PDF, delete an entry) use the in-page `ask` dialog, never `window.confirm` or `window.alert` (D25).
- Times are stored in UTC; invoice numbers are trimmed and unique ignoring case (D28).
- Screens and invoice text are German. Amounts show as `1.234,50 €`, dates as `10.12.2026`. The Print outcome is called "Gedruckt", never "Gespeichert".
- PDF file name: `Rechnung <invoice number>.pdf`, with `<>:"/\|?*` and control characters in the number replaced by `-`.
- Kleinunternehmer note, verbatim: `Gemäß § 19 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmerregelung).`
- Releases: GitHub repository `deadmade/dead-invoices`; updater endpoint `https://github.com/deadmade/dead-invoices/releases/latest/download/latest.json`.

## Test seams

- `invoice_core::invoice` (`parse_amount`, `parse_quantity`, `format_eur`, `format_quantity`, `increment_number`, `compute`, `new_draft`, `copy_draft`): catches arithmetic, rounding, tax-mode rows, validation and dates; misses the page layout.
- `invoice_core::render::Renderer` (`pdf`, `svg_pages`): catches template compile errors, page count, embedded fonts, input that looks like Typst markup; misses whether the page looks like sample 1 (checked by eye in Task 3).
- `invoice_core::store::Store`: catches persistence, the Print transaction, a taken number at insert, replace and delete by number, customer suggestions, logos, unreadable and newer databases; misses Windows file locking.
- `invoice_core::print::print_invoice`: catches file naming, an existing file, a taken number, an unwritable folder or locked target, settings snapshots and counting up the next number; misses resolving the Desktop and opening the PDF.
- CI on `windows-11-arm` and `windows-latest`: catches the shell, SQLite and (from Task 9) the updater failing to compile, and the NSIS installer failing to bundle, for either Windows target, and core tests failing on Windows paths; misses running the window.
- The running app (`nix-shell --run "cargo tauri dev"` on Linux, the installer on Windows): a manual checklist per task; catches UI wiring, dialogs and the updater; nothing here is automated.

## Review Focus

- Amounts typed German or English style (`20`, `20,5`, `1.234,50`, `20.50`, `20 €`, `-5`, `abc`): German parsing, clear field error, never a silent 0 on Print. Pinned in Task 1.
- An invoice number with characters Windows forbids in file names (`2026/004`): the PDF is still written, as `Rechnung 2026-004.pdf`. Pinned in Task 5.
- Text that looks like Typst markup in any field (`#set page(fill: red)`, `$x$`, `*fett*`, `@ref`, `<l>`): printed literally, never interpreted. Pinned in Task 3.
- The output folder gone, or the old PDF still open in a viewer (Windows locks it): a clear German error, no stray file, history and next number unchanged. Pinned in Task 5.
- The data file damaged or written by a newer app version: an error that names the file, and the file left exactly as it was. Pinned in Task 4.

---

### Task 1: Workspace, CI, amounts and invoice numbers

**Does:** Records the existing files in a first commit, sets up the Rust workspace and the core library, teaches it to read German amounts, format euros and count an invoice number up by one, and puts the repository on GitHub so CI runs from here on.
**Delivers:** R2, R10
**Depends on:** none
**Adds:** `Cargo.toml` workspace; crate `invoice-core`; `invoice_core::invoice::{parse_amount, parse_quantity, format_eur, format_quantity, increment_number}`; `.github/workflows/ci.yml`; `.gitignore`; GitHub repository `deadmade/dead-invoices`
**Size:** ~280

**Files:**
- Create: `Cargo.toml`
- Create: `Cargo.lock`
- Create: `core/Cargo.toml`
- Create: `core/src/lib.rs`
- Create: `core/src/invoice.rs`
- Create: `core/tests/invoice.rs`
- Create: `.github/workflows/ci.yml`
- Create: `.gitignore`
- Modify: `GLOSSARY.md`

**Interfaces:**
- Produces: `pub fn parse_amount(input: &str) -> Result<i64, String>` (cents); `pub fn parse_quantity(input: &str) -> Result<i64, String>` (hundredths); `pub fn format_eur(cents: i64) -> String`; `pub fn format_quantity(hundredths: i64) -> String`; `pub fn increment_number(number: &str) -> String`. Error strings are German and shown to the user as they are.

- [ ] **Step 0: Baseline commit, before this task's base is recorded.** The repository has no commits; `README.md` and `assets/icon.svg` are staged, and `GLOSSARY.md` and `docs/` are untracked. Commit exactly those, then take the task's base from that commit.

```bash
git add -- README.md assets/icon.svg GLOSSARY.md docs/
git commit -m "Add the README, icon, glossary and design documents."
```

- [ ] **Step 1: Write the failing tests** in `core/tests/invoice.rs`:

```rust
use invoice_core::invoice::*;
#[test] fn amounts_parse_german_and_plain() {
    assert_eq!(parse_amount("20"), Ok(2000));
    assert_eq!(parse_amount("20,5"), Ok(2050));
    assert_eq!(parse_amount("1.234,50"), Ok(123450));
    assert_eq!(parse_amount("20.50"), Ok(2050));
    assert_eq!(parse_amount("1.234"), Ok(123400));
    assert_eq!(parse_amount("0.50"), Ok(50));
    assert_eq!(parse_amount(" 20 € "), Ok(2000));
    for bad in ["", "-5", "abc", "1,234", "2,,0", "0.125", ".5", "99999999999999999999"] { assert!(parse_amount(bad).is_err(), "{bad}"); }
}
#[test] fn quantities_parse_to_hundredths() {
    assert_eq!(parse_quantity("6"), Ok(600));
    assert_eq!(parse_quantity("1,5"), Ok(150));
    assert_eq!(parse_quantity("0,25"), Ok(25));
    assert!(parse_quantity("-1").is_err());
}
#[test] fn euro_and_quantity_formatting() {
    assert_eq!(format_eur(123450), "1.234,50 €");
    assert_eq!(format_eur(0), "0,00 €");
    assert_eq!(format_eur(100_000_000), "1.000.000,00 €");
    assert_eq!(format_quantity(600), "6");
    assert_eq!(format_quantity(150), "1,5");
    assert_eq!(format_quantity(125), "1,25");
}
#[test] fn numbers_count_up_in_their_trailing_digits() {
    assert_eq!(increment_number("2026-004"), "2026-005");
    assert_eq!(increment_number("2026-009"), "2026-010");
    assert_eq!(increment_number("2026-999"), "2026-1000");
    assert_eq!(increment_number("RE-0099"), "RE-0100");
    assert_eq!(increment_number("17"), "18");
    assert_eq!(increment_number("ABC"), "ABC1");
    assert_eq!(increment_number(""), "");
}
```

- [ ] **Step 2: Run them to see them fail**

Run: `cargo test -p invoice-core --test invoice`
Expected: FAIL to compile (`invoice_core` has no `invoice` module yet).

- [ ] **Step 3: Create the workspace and crate.** Root `Cargo.toml`: `[workspace] members = ["core"]`, `resolver = "2"` (Task 6 adds `"src-tauri"`). `core/Cargo.toml`: package `invoice-core`, edition 2021, dependencies `serde` (derive), `serde_json`, `time` (features `formatting`, `parsing`, `macros`); Tasks 3 and 4 add the Typst crates and rusqlite. `core/src/lib.rs`: `pub mod invoice;`.

- [ ] **Step 4: Implement the five functions in `core/src/invoice.rs`.** Parsing rules: trim, drop a trailing `€` and spaces; reject empty, a sign, or any character other than digits, `.` and `,`; with a comma, dots are thousands separators and the comma is the decimal mark; without one, a single dot followed by one or two digits is the decimal mark (`0.50` is 50 cents), otherwise dots are thousands separators; an empty integer part (`.5`) is always refused, and so is a first group of `0` when the dots would be thousands separators (`0.125` is an English decimal, not 125); at most two decimals; a value too large for `i64` cents is refused (`Betrag ist zu groß`), never wrapped. `parse_quantity` uses the same rules. `increment_number` adds one to the run of trailing digits, keeping its width unless it overflows; a non-empty number with no trailing digits gets `1` appended; an empty number stays empty.

- [ ] **Step 5: Run the tests**

Run: `cargo test -p invoice-core --test invoice`
Expected: 4 passed.

- [ ] **Step 6: Add CI, ignores and the glossary fix.** `.github/workflows/ci.yml`: on push and pull request, job `core` on `ubuntu-latest`, `dtolnay/rust-toolchain@stable`, `cargo test -p invoice-core` (Task 6 adds the Windows jobs). `.gitignore`: `target/`, `src-tauri/gen/`. In `GLOSSARY.md`, the **Invoice number** definition becomes: "The unique identifier of an **Invoice**, taken from the next invoice number in **Settings**, which counts up by one with each new **Printed invoice**."

- [ ] **Step 7: Commit**

```bash
git add -- Cargo.toml Cargo.lock core/Cargo.toml core/src/lib.rs core/src/invoice.rs core/tests/invoice.rs .github/workflows/ci.yml .gitignore GLOSSARY.md
git commit -m "Add the core crate with amount parsing, euro formatting and invoice number counting."
```

- [ ] **Step 8: Repository and first push (user step).** Ask the user to create the public GitHub repository `deadmade/dead-invoices`, empty. With the user's OK, run `git remote add origin git@github.com:deadmade/dead-invoices.git` and `git push -u origin main`. From here on, each task's commit is pushed with the user's OK.
Expected: the CI workflow's `core` job passes on GitHub.

### Task 2: Invoice model and totals

**Does:** Defines what an invoice, its customer, lines, the sender's Settings and their frozen copy are, and computes every value the page shows: line totals, totals for the tax mode, the service date text and the payment text.
**Delivers:** R2, R3, R8, R11
**Depends on:** Task 1
**Adds:** types `TaxMode`, `Sender`, `Settings`, `Customer`, `DraftLine`, `Draft`, `SettingsSnapshot`, `PrintedInvoice`, `FieldError`, `TotalRow`, `ComputedLine`, `ComputedInvoice`, `HistoryEntry`; functions `compute`, `new_draft`, `copy_draft`, `SettingsSnapshot::from_settings`, `PrintedInvoice::summary`
**Size:** ~430

**Files:**
- Modify: `core/src/invoice.rs`
- Modify: `core/tests/invoice.rs`

**Interfaces:**
- Consumes: Task 1's parsing and formatting functions.
- Produces (all `Serialize + Deserialize + Clone + Debug + PartialEq + Default`, `#[serde(default)]` on structs so older stored rows still load):
  - `enum TaxMode { #[default] Kleinunternehmer, Vat19 }` (serde `snake_case`)
  - `struct Sender { name, street, zip_city, phone, email, tax_number, vat_id, bank_holder, iban, bic, bank_name: String }` (`vat_id` empty = none)
  - `struct Settings { sender: Sender, tax_mode: TaxMode, payment_days: u32, next_invoice_number: String, output_folder: Option<String>, logo_name: Option<String> }`
  - `struct Customer { name: String, address: String /* lines joined by \n */, customer_number: String }`
  - `struct DraftLine { description, quantity, unit, unit_price: String }` (raw text as typed)
  - `struct Draft { customer: Customer, invoice_number: String, invoice_date: String, service_from: String, service_to: String, lines: Vec<DraftLine> }` (dates ISO `YYYY-MM-DD`, `service_to` empty = single date)
  - `struct SettingsSnapshot { sender: Sender, tax_mode: TaxMode, payment_days: u32, logo_name: Option<String> }` with `fn from_settings(s: &Settings) -> SettingsSnapshot`
  - `struct PrintedInvoice { draft: Draft, snapshot: SettingsSnapshot, computed: ComputedInvoice, printed_at: String }` with `fn summary(&self) -> HistoryEntry` (reads `computed`, never recomputes)
  - `struct HistoryEntry { invoice_number, invoice_date /* 10.12.2026 */, customer_name, total /* "120,00 €" */: String }`
  - `struct FieldError { field: String, message: String }`; field paths `sender.tax_number`, `customer.name`, `customer.address`, `invoice_number`, `invoice_date`, `service_from`, `service_to`, `lines`, `lines.<i>.description|quantity|unit_price`
  - `struct TotalRow { label: String, amount: String, strong: bool }`
  - `struct ComputedLine { pos: u32, quantity, unit, unit_price, title, details, total: String }`
  - `struct ComputedInvoice { sender: Sender, customer: Customer, invoice_number, invoice_date, service_text, due_date: String, lines: Vec<ComputedLine>, totals: Vec<TotalRow>, gross_cents: i64, tax_note: Option<String>, payment_text: String, has_logo: bool }`
  - `pub fn compute(draft: &Draft, snapshot: &SettingsSnapshot) -> (ComputedInvoice, Vec<FieldError>)`: always returns something to preview; Print refuses when the errors are not empty
  - `pub fn new_draft(settings: &Settings, today: time::Date) -> Draft`; `pub fn copy_draft(from: &PrintedInvoice, settings: &Settings, today: time::Date) -> Draft`

- [ ] **Step 1: Write the failing tests** in `core/tests/invoice.rs`. Helpers, defined in the test file:
  - `fn snapshot(mode: TaxMode) -> SettingsSnapshot`: a sender with name, address, IBAN and Steuernummer `12/345/67890`, a 7-day term, no logo;
  - `fn draft(lines: &[(&str, &str, &str, &str)]) -> Draft`: customer "CRA-Team" at "Hauptstr. 1\n79100 Freiburg", invoice number "2026-003", invoice date `2026-12-10`, service date `2026-10-20`;
  - `fn settings_with_next(n: &str) -> Settings`: `snapshot(TaxMode::Kleinunternehmer)`'s values with `next_invoice_number` `n`;
  - `fn printed(n: &str, date: &str) -> PrintedInvoice`: `draft` with that number and invoice date, `snapshot(Kleinunternehmer)`, its `compute` result, `printed_at` `2026-01-01T00:00:00Z`.

```rust
#[test] fn kleinunternehmer_has_one_total_and_the_note() {
    let (c, errs) = compute(&draft(&[("Abbau Kalender-Party\nFessenheim", "6", "Std.", "20,00")]), &snapshot(TaxMode::Kleinunternehmer));
    assert!(errs.is_empty());
    assert_eq!(c.lines[0].total, "120,00 €");
    assert_eq!(c.lines[0].title, "Abbau Kalender-Party");
    assert_eq!(c.lines[0].details, "Fessenheim");
    assert_eq!(c.totals, vec![TotalRow { label: "Rechnungsbetrag".into(), amount: "120,00 €".into(), strong: true }]);
    assert_eq!(c.gross_cents, 12000);
    assert_eq!(c.tax_note.as_deref(), Some("Gemäß § 19 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmerregelung)."));
}
#[test] fn vat19_net_plus_vat_is_gross() {
    let (c, _) = compute(&draft(&[("Miete", "1", "Stück", "120,00")]), &snapshot(TaxMode::Vat19));
    let rows: Vec<_> = c.totals.iter().map(|r| (r.label.as_str(), r.amount.as_str(), r.strong)).collect();
    assert_eq!(rows, vec![("Gesamt (netto)", "120,00 €", false), ("19 % Umsatzsteuer", "22,80 €", false), ("Gesamt (brutto)", "142,80 €", true)]);
    assert_eq!(c.gross_cents, 14280);
    assert_eq!(c.tax_note, None);
}
#[test] fn rounding_is_half_up_per_line_then_on_vat() {
    // 1,5 × 0,33 € = 0,495 → 0,50 €; 0,50 × 19 % = 0,095 → 0,10 €
    let (c, _) = compute(&draft(&[("A", "1,5", "Std.", "0,33")]), &snapshot(TaxMode::Vat19));
    assert_eq!(c.lines[0].total, "0,50 €");
    assert_eq!(c.totals[1].amount, "0,10 €");
}
#[test] fn service_period_and_payment_text() {
    let mut d = draft(&[("A", "1", "Std.", "10")]);
    d.service_from = "2026-11-01".into(); d.service_to = "2026-11-30".into();
    let (c, _) = compute(&d, &snapshot(TaxMode::Kleinunternehmer));
    assert_eq!(c.service_text, "Leistungszeitraum: 01.11.2026 – 30.11.2026");
    assert_eq!(c.due_date, "17.12.2026");
    assert_eq!(c.payment_text, "Bitte überweisen Sie den Rechnungsbetrag innerhalb von 7 Tagen, bis zum 17.12.2026, auf untenstehendes Konto. Verwendungszweck: Rechnung 2026-003");
}
#[test] fn errors_name_the_field_and_empty_lines_are_ignored() {
    let mut d = draft(&[("A", "x", "Std.", "10"), ("", "", "", "")]);
    d.customer.name.clear(); d.customer.address = " ".into(); d.invoice_number = " 2026-003 ".into();
    let mut no_tax_id = snapshot(TaxMode::Kleinunternehmer); no_tax_id.sender.tax_number.clear();
    let (c, errs) = compute(&d, &no_tax_id);
    let fields: Vec<_> = errs.iter().map(|e| e.field.as_str()).collect();
    assert_eq!(fields, vec!["sender.tax_number", "customer.name", "customer.address", "lines.0.quantity"]);
    assert_eq!(c.invoice_number, "2026-003"); // trimmed
    let (_, errs) = compute(&draft(&[("", "", "", "")]), &snapshot(TaxMode::Kleinunternehmer));
    assert_eq!(errs[0].field, "lines");
    d = draft(&[("A", "1", "Std.", "10")]); d.service_from = "2026-11-30".into(); d.service_to = "2026-11-01".into();
    assert_eq!(compute(&d, &snapshot(TaxMode::Kleinunternehmer)).1[0].field, "service_to");
}
#[test] fn new_and_copied_drafts() {
    let s = settings_with_next("2026-004");
    let today = time::macros::date!(2026 - 12 - 10);
    let n = new_draft(&s, today);
    assert_eq!((n.invoice_number.as_str(), n.invoice_date.as_str(), n.service_from.as_str()), ("2026-004", "2026-12-10", "2026-12-10"));
    let old = printed("2026-001", "2025-01-05");
    let c = copy_draft(&old, &s, today);
    assert_eq!(c.customer, old.draft.customer);
    assert_eq!(c.lines, old.draft.lines);
    assert_eq!((c.invoice_number.as_str(), c.invoice_date.as_str(), c.service_to.as_str()), ("2026-004", "2026-12-10", ""));
}
#[test] fn history_entries_read_the_stored_totals() {
    let mut p = printed("2026-001", "2026-01-05");
    p.computed.totals = vec![TotalRow { label: "Rechnungsbetrag".into(), amount: "99,99 €".into(), strong: true }];
    assert_eq!(p.summary().total, "99,99 €"); // not recomputed from the draft
}
```

- [ ] **Step 2: Run them to see them fail**

Run: `cargo test -p invoice-core --test invoice`
Expected: FAIL to compile (types not defined).

- [ ] **Step 3: Implement the types and functions in `core/src/invoice.rs`.** Line total = `round_half_up(quantity_hundredths × unit_price_cents / 100)`; net = sum of line totals; VAT = `round_half_up(net × 19 / 100)`; gross = net + VAT. A line whose four fields are all empty is skipped and gets no `pos`. An unparsable value counts as 0 in the preview and adds its `FieldError` (messages: `Bitte Steuernummer oder USt-IdNr in den Einstellungen eingeben` when both are empty, `Bitte Kundennamen eingeben`, `Bitte Kundenanschrift eingeben`, `Bitte Rechnungsnummer eingeben`, `Mindestens eine Position eingeben`, `Bitte Beschreibung eingeben`, plus the parser's own message; `Ende liegt vor dem Beginn` for `service_to`; `Ungültiges Datum` for dates). `service_text` is `Leistungsdatum: <date>` without an end date. `title` is the description's first line, `details` the rest. `has_logo` is `snapshot.logo_name.is_some()`. The invoice number is trimmed. Line totals, their sum and `net × 19` use `checked_mul`/`checked_add`; an overflow is a `FieldError` on that line's `unit_price` (`Betrag ist zu groß`). `summary().total` is the last `strong` row of `computed.totals`. Dates go through `time::Date` with the format `[day].[month].[year]`.

- [ ] **Step 4: Run the tests**

Run: `cargo test -p invoice-core --test invoice`
Expected: 11 passed.

- [ ] **Step 5: Commit**

```bash
git add -- core/src/invoice.rs core/tests/invoice.rs
git commit -m "Add the invoice model with totals for both tax modes, service dates and payment text."
```

### Task 3: Invoice template and Typst renderer

**Does:** Lays out the invoice like the first sample in a Typst template, and renders a computed invoice to SVG pages for the preview and to PDF bytes for Print, with the font built in.
**Delivers:** R3, R5, R6, R12, R14
**Depends on:** Task 2
**Adds:** `invoice_core::render::Renderer` with `new`, `pdf`, `svg_pages`; `core/templates/invoice.typ`; Liberation Sans 2.1.5 font files; dependencies `typst-as-lib = "0.18"`, `typst = "0.15"`, `typst-layout = "0.15"`, `typst-pdf = "0.15"`, `typst-svg = "0.15"`
**Size:** ~380

**Files:**
- Modify: `core/Cargo.toml`
- Modify: `Cargo.lock`
- Modify: `core/src/lib.rs`
- Create: `core/src/render.rs`
- Create: `core/templates/invoice.typ`
- Create: `core/fonts/LiberationSans-Regular.ttf`
- Create: `core/fonts/LiberationSans-Bold.ttf`
- Create: `core/fonts/LICENSE`
- Create: `core/tests/render.rs`

**Interfaces:**
- Consumes: `ComputedInvoice` (Task 2).
- Produces: `pub struct Renderer`; `Renderer::new() -> Renderer` (builds the engine once with the template and both fonts from `include_str!`/`include_bytes!`); `fn pdf(&self, invoice: &ComputedInvoice, logo: Option<&[u8]>) -> Result<Vec<u8>, String>`; `fn svg_pages(&self, invoice: &ComputedInvoice, logo: Option<&[u8]>) -> Result<Vec<String>, String>`. `Renderer` is `Send + Sync`.

- [ ] **Step 1: Write the failing tests** in `core/tests/render.rs`, with a helper `fn sample(mode: TaxMode, lines: usize) -> ComputedInvoice` built through Task 2's `compute`:

```rust
#[test] fn pdf_and_preview_for_both_tax_modes() {
    let r = Renderer::new();
    for mode in [TaxMode::Kleinunternehmer, TaxMode::Vat19] {
        let c = sample(mode, 3);
        let pdf = r.pdf(&c, None).unwrap();
        assert!(pdf.starts_with(b"%PDF"));
        assert!(pdf.windows(14).any(|w| w == b"LiberationSans"));
        assert_eq!(r.svg_pages(&c, None).unwrap().len(), 1);
        std::fs::create_dir_all("../target/render-samples").unwrap();
        std::fs::write(format!("../target/render-samples/{mode:?}.pdf"), pdf).unwrap();
    }
}
#[test] fn long_invoices_break_onto_a_second_page() {
    let r = Renderer::new();
    let c = sample(TaxMode::Vat19, 40);
    assert!(r.svg_pages(&c, None).unwrap().len() >= 2);
    std::fs::create_dir_all("../target/render-samples").unwrap();
    std::fs::write("../target/render-samples/long.pdf", r.pdf(&c, None).unwrap()).unwrap();
}
#[test] fn markup_in_fields_is_printed_literally() {
    let mut c = sample(TaxMode::Kleinunternehmer, 1);
    c.lines[0].title = "#set page(fill: red) $x$ *fett* @ref <l> #panic()".into();
    c.customer.name = "#import \"x.typ\"".into();
    assert!(Renderer::new().pdf(&c, None).is_ok());
}
#[test] fn logo_is_drawn_when_given() {
    let c = ComputedInvoice { has_logo: true, ..sample(TaxMode::Kleinunternehmer, 1) };
    let logo = include_bytes!("../../assets/icon.svg");
    assert!(Renderer::new().pdf(&c, Some(logo)).is_ok());
}
```

- [ ] **Step 2: Run them to see them fail**

Run: `cargo test -p invoice-core --test render`
Expected: FAIL to compile (`render` module missing).

- [ ] **Step 3: Add the fonts.** From the liberationfonts/liberation-fonts 2.1.5 release (the TTF archive), copy `LiberationSans-Regular.ttf` and `LiberationSans-Bold.ttf` into `core/fonts/` and the licence file as `core/fonts/LICENSE`. Check that the licence file says SIL Open Font License 1.1.

- [ ] **Step 4: Implement `core/src/render.rs`.** The engine gets two inputs: `data`, the `ComputedInvoice` as a JSON string (`serde_json::to_string`), and `logo`, the bytes or `none`. The template reads `#let inv = json(bytes(sys.inputs.data))` and only ever places values as text (`#inv.customer.name`, never `eval`), which is why markup in a field prints literally. `compile_with_input` produces a `typst_layout::PagedDocument`. The PDF comes from `typst_pdf::pdf(&doc, &Default::default())`, the pages from `typst_svg::svg(page, &Default::default())` for each of `doc.pages()`. Typst diagnostics are joined into the `Err` string.

- [ ] **Step 5: Write `core/templates/invoice.typ` after sample 1.**
  - Page: A4, Liberation Sans 10pt, black and grey.
  - Sender's return line in 7pt above the address. The address field sits in the DIN 5008 form B window: 45 mm from the top, 20 mm from the left, 85 × 45 mm.
  - Logo top right, 60 mm wide at most, only when `inv.has_logo`.
  - Under a thin rule: `Rechnung <invoice_number>` in bold on the left. On the right: `Kundennummer: …` (only when set), `Rechnungsdatum: …` and `inv.service_text`.
  - Line table with columns `Pos`, `Anzahl`, `Einheit`, `Preis`, `Beschreibung`, `Netto`. Bold header, `table.header(repeat: true)`. Item title in bold, details below it in regular weight.
  - A thick rule, then the total rows right-aligned, with `strong` rows in bold.
  - `inv.tax_note` when present. `Vielen Dank für Ihren Auftrag!`, then `inv.payment_text`.
  - Footer on every page in 7pt and three columns:
    1. name, street, zip and city;
    2. phone and email, then `Steuernummer: …` and `USt-IdNr: …` (only when set);
    3. bank name, `IBAN: …`, `BIC: …`.

- [ ] **Step 6: Run the tests**

Run: `cargo test -p invoice-core --test render`
Expected: 4 passed.

- [ ] **Step 7: Check the look by eye.** Open `target/render-samples/Kleinunternehmer.pdf` and `Vat19.pdf` next to sample 1. They should match its structure and look: return line, address block, number and date block, table, totals, footer. In `long.pdf`, the header repeats on page 2 and the totals follow the last line.

- [ ] **Step 8: Commit**

```bash
git add -- core/Cargo.toml Cargo.lock core/src/lib.rs core/src/render.rs core/templates/invoice.typ core/fonts/LiberationSans-Regular.ttf core/fonts/LiberationSans-Bold.ttf core/fonts/LICENSE core/tests/render.rs
git commit -m "Add the invoice template after sample one and the Typst renderer for preview and PDF."
```

### Task 4: SQLite store for Settings, history and logos

**Does:** Keeps the Settings, the printed invoices and the logos in one SQLite file, records a Print in one transaction, lists customers from past invoices, and refuses to touch a file it can't read.
**Delivers:** R1, R8, R9, R10
**Depends on:** Task 3
**Adds:** `invoice_core::store::Store` with `open`, `settings`, `save_settings`, `printed_invoices`, `printed_invoice`, `record_print`, `delete_printed_invoice`, `customers`, `save_logo`, `logo`; dependency `rusqlite = { version = "0.44", features = ["bundled"] }`; dev-dependency `tempfile`
**Size:** ~330

**Files:**
- Modify: `core/Cargo.toml`
- Modify: `Cargo.lock`
- Modify: `core/src/lib.rs`
- Create: `core/src/store.rs`
- Create: `core/tests/store.rs`

**Interfaces:**
- Consumes: `Settings`, `PrintedInvoice`, `Customer` (Task 2).
- Produces (`Store` is `Send + Sync`; it holds one `rusqlite::Connection` in a `Mutex`, so every method takes `&self`; errors are German `String`s naming the file where it matters):
  - `Store::open(path: &Path) -> Result<Store, String>`. Creates the file and schema when it is absent. A `user_version` of 0 creates the tables and sets it to 1. A higher version than 1 → `Err("Die Datenbank <path> stammt von einer neueren Version des Programms.")`. A file that isn't a readable SQLite database → `Err("Die Datenbank <path> kann nicht gelesen werden.")`. The file is never written to in either error case.
  - `settings(&self) -> Result<Option<Settings>, String>`; `save_settings(&self, s: &Settings) -> Result<(), String>`
  - `printed_invoices(&self) -> Result<Vec<PrintedInvoice>, String>` (newest `printed_at` first); `printed_invoice(&self, invoice_number: &str) -> Result<Option<PrintedInvoice>, String>`
  - `record_print(&self, inv: &PrintedInvoice, editing: Option<&str>, next_invoice_number: Option<&str>) -> Result<(), String>`. In one transaction:
    1. delete the row `editing`;
    2. insert `inv` with a plain `INSERT`, so a number another row has (ignoring case) fails with `Err("Die Nummer <n> ist schon vergeben.")` and nothing changes;
    3. when given, set Settings' `next_invoice_number`, first counting it up with `increment_number` for as long as a row has it.
  - `delete_printed_invoice(&self, invoice_number: &str) -> Result<(), String>`
  - `customers(&self) -> Result<Vec<Customer>, String>` (one per name ignoring case, the newest invoice's data, sorted by name)
  - `save_logo(&self, bytes: &[u8], ext: &str) -> Result<String, String>` (name `logo-<hash of bytes>.<ext>`; never overwritten or deleted, so old invoices keep their logo); `logo(&self, name: &str) -> Result<Vec<u8>, String>`
- Schema (version 1):

```sql
CREATE TABLE settings (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL);           -- Settings as JSON
CREATE TABLE printed_invoices (invoice_number TEXT PRIMARY KEY COLLATE NOCASE, printed_at TEXT NOT NULL,  -- printed_at in UTC
  invoice_date TEXT NOT NULL, customer_name TEXT NOT NULL, gross_cents INTEGER NOT NULL,
  data TEXT NOT NULL);                                                                       -- PrintedInvoice as JSON
CREATE TABLE logos (name TEXT PRIMARY KEY, bytes BLOB NOT NULL);
```

- [ ] **Step 1: Write the failing tests** in `core/tests/store.rs`. Each test uses a `tempfile::tempdir()` and `Store::open(&dir.join("dead-invoices.db"))`.

```rust
#[test] fn settings_round_trip_and_start_empty() { /* settings() == None; save; drop and reopen Store; == saved */ }
#[test] fn printed_invoices_newest_first_and_replaced_on_edit() {
    // record 2026-001 (printed_at 2026-12-01T10:00:00Z), 2026-002 (2026-12-02T10:00:00Z)
    // printed_invoices() numbers == ["2026-002", "2026-001"]
    // record edited 2026-001 renumbered to 2026-005 with editing Some("2026-001") and printed_at 2026-12-03T10:00:00Z
    // printed_invoices() numbers == ["2026-005", "2026-002"]
}
#[test] fn a_taken_number_changes_nothing() {
    // record RE-001; record another new invoice re-001 with next Some("re-002")
    // → Err("Die Nummer re-001 ist schon vergeben."); still one row; settings' next number unchanged
}
#[test] fn record_print_counts_up_in_the_same_transaction() {
    // settings next "2026-004"; record 2026-004 with next Some("2026-005") → settings().next_invoice_number == "2026-005"
    // record an edit with next None → next number unchanged
    // with 2026-006 and 2026-007 recorded, record new 2026-005 with next Some("2026-006") → next == "2026-008"
}
#[test] fn delete_removes_only_that_number() { /* record 2026-002 and 2026-005; delete 2026-002 → only 2026-005 left; deleting an unknown number is Ok */ }
#[test] fn customers_are_unique_by_name_with_newest_address() {
    // "CRA-Team" at "Alt 1" (older) and "cra-team" at "Neu 2" (newer), plus "Jugend Huisheim"
    // customers() == [cra-team at "Neu 2" (name as on the newest), Jugend Huisheim]
}
#[test] fn logos_are_kept_by_content() { /* same bytes → same name; different bytes → second name; logo(name) == bytes */ }
#[test] fn a_garbage_file_is_an_error_and_left_alone() {
    // write b"not a database" to the path; open → Err containing the path and "kann nicht gelesen werden";
    // the file's bytes are unchanged afterwards
}
#[test] fn a_newer_database_is_refused() {
    // open, set PRAGMA user_version = 2 through a separate rusqlite::Connection, drop;
    // open → Err containing "neueren Version"; user_version still 2
}
```

- [ ] **Step 2: Run them to see them fail**

Run: `cargo test -p invoice-core --test store`
Expected: FAIL to compile.

- [ ] **Step 3: Implement `core/src/store.rs`.**
  - Opening: check the file with `PRAGMA user_version` (a read). Only an absent file, or one at version 0, gets the schema. The schema and `PRAGMA user_version = 1` go in one transaction.
  - `printed_invoices` and `customers` decode the `data` column. The other columns exist for ordering and for the unique number.
  - The hash is any stable 64-bit hash of the bytes, written as hex.

- [ ] **Step 4: Run the tests**

Run: `cargo test -p invoice-core --test store`
Expected: 9 passed.

- [ ] **Step 5: Commit**

```bash
git add -- core/Cargo.toml Cargo.lock core/src/lib.rs core/src/store.rs core/tests/store.rs
git commit -m "Add the SQLite store for settings, printed invoices, customers and logos."
```

### Task 5: The Print steps

**Does:** Runs Print from start to finish without any window: choose the right settings snapshot, check the invoice, refuse a number another invoice already has, ask before replacing a PDF, write the PDF, then record the invoice and count up the next number.
**Delivers:** R4, R8, R10
**Depends on:** Task 4
**Adds:** `invoice_core::print::{print_invoice, settings_snapshot_for, pdf_file_name, PrintRequest, PrintOutcome}`
**Size:** ~300

**Files:**
- Modify: `core/src/lib.rs`
- Create: `core/src/print.rs`
- Create: `core/tests/print.rs`

**Interfaces:**
- Consumes: `Store` (Task 4), `Renderer` (Task 3), `compute`, `SettingsSnapshot`, `PrintedInvoice`, `increment_number` (Tasks 1–2).
- Produces:
  - `pub fn settings_snapshot_for(store: &Store, editing: Option<&str>) -> Result<SettingsSnapshot, String>`: the stored invoice's snapshot when editing, else `SettingsSnapshot::from_settings`; `Err("Bitte zuerst die Einstellungen ausfüllen.")` without Settings
  - `pub fn pdf_file_name(invoice_number: &str) -> String`
  - `pub struct PrintRequest<'a> { pub draft: &'a Draft, pub editing: Option<&'a str>, pub output_folder: &'a Path, pub overwrite_confirmed: bool, pub now: &'a str }`
  - `#[derive(Serialize)] #[serde(tag = "kind")] pub enum PrintOutcome { Printed { path: String }, Invalid { errors: Vec<FieldError> }, NumberTaken { invoice_number: String }, FileExists { path: String } }`
  - `pub fn print_invoice(store: &Store, renderer: &Renderer, req: PrintRequest) -> Result<PrintOutcome, String>`; `Err` carries a German message for the window

- [ ] **Step 1: Write the failing tests** in `core/tests/print.rs`. Each uses a temporary database and a temporary output folder, with Settings from a helper `settings_with_next("2026-004")` built like Task 2's (sender with Steuernummer `12/345/67890`, so `compute` accepts it).

```rust
#[test] fn printing_a_new_invoice() {
    // print draft 2026-004 → Printed { path: out/"Rechnung 2026-004.pdf" }, file starts with %PDF
    // printed_invoice("2026-004") has the snapshot from Settings and computed.gross_cents set;
    // settings().next_invoice_number == "2026-005"
}
#[test] fn invalid_drafts_write_nothing() { /* empty customer → Invalid with "customer.name"; no file; next number unchanged */ }
#[test] fn a_taken_number_is_refused() { /* print 2026-004, then a new draft also 2026-004 → NumberTaken; one row; out holds one file */ }
#[test] fn an_existing_file_needs_consent() {
    // a file "Rechnung 2026-004.pdf" already in out → FileExists, file untouched, nothing recorded;
    // again with overwrite_confirmed: true → Printed, file replaced
}
#[test] fn reprinting_keeps_the_snapshot_and_the_counter() {
    // print 2026-004; change Settings sender name and next number to "2026-010";
    // print editing Some("2026-004") with overwrite_confirmed: true → the row keeps the old sender name;
    // next number still "2026-010"; still one row 2026-004
}
#[test] fn forbidden_characters_in_the_number() {
    assert_eq!(pdf_file_name("2026/004"), "Rechnung 2026-004.pdf");
    assert_eq!(pdf_file_name("a:b*?"), "Rechnung a-b--.pdf");
}
#[test] fn an_unwritable_folder_or_locked_file_changes_nothing() {
    // output folder does not exist → Err naming the folder; no rows; next number unchanged
    // a directory named "Rechnung 2026-004.pdf" in out (stands in for a PDF locked by a viewer), overwrite_confirmed: true
    //   → Err; no rows; next number unchanged; out contains only that directory (no stray file)
}
#[test] fn the_typed_number_is_trimmed() { /* print " 2026-004 " → Printed at out/"Rechnung 2026-004.pdf"; printed_invoice("2026-004") exists; next number "2026-005" */ }
#[test] fn no_settings_no_print() { /* empty database → Err("Bitte zuerst die Einstellungen ausfüllen.") */ }
```

- [ ] **Step 2: Run them to see them fail**

Run: `cargo test -p invoice-core --test print`
Expected: FAIL to compile.

- [ ] **Step 3: Implement `core/src/print.rs`.** The order is fixed:
  1. snapshot (`settings_snapshot_for`)
  2. `compute`; any error → `Invalid`
  3. number held by an invoice other than `editing` → `NumberTaken`
  4. target exists and `!overwrite_confirmed` → `FileExists`
  5. render the PDF, with the logo bytes from the store when `snapshot.logo_name` is set
  6. write it with `std::fs::write` straight to the final path; failure → `Err("Die PDF konnte nicht gespeichert werden: <path>. Ist sie noch in einem anderen Programm geöffnet?")`
  7. `store.record_print` with `editing`, and with `Some(increment_number(&draft.invoice_number))` only for a new invoice; its taken-number error maps to `NumberTaken` (only reachable by two Prints at once, D13)

  Steps 3–7 use the trimmed number (`computed.invoice_number`), and the recorded draft carries it too. The database changes only in step 7.

- [ ] **Step 4: Run the tests**

Run: `cargo test -p invoice-core`
Expected: all core tests pass (invoice 11, render 4, store 9, print 9).

- [ ] **Step 5: Commit**

```bash
git add -- core/src/lib.rs core/src/print.rs core/tests/print.rs
git commit -m "Add the print steps with number, file and folder checks and the recorded snapshot."
```

### Task 6: Tauri shell, commands and Windows CI

**Does:** Creates the desktop app around the core: the window configuration, the commands the window calls, the database and Desktop paths, the folder and logo pickers, opening the printed PDF, the app icon, a Nix shell to run it on Linux, and CI that builds it for Windows ARM64 and x64.
**Delivers:** R1, R4, R5, R6, R12
**Depends on:** Task 5
**Adds:** crate `dead-invoices` in `src-tauri/`; commands `load_settings`, `save_settings`, `pick_folder`, `pick_logo`, `new_draft`, `preview`, `print_invoice`, `history`, `load_printed_invoice`, `copy_printed_invoice`, `delete_printed_invoice`, `customers`, `app_info`; type `PrintReply`; `shell.nix`; icons generated from `assets/icon.svg`; CI jobs `windows-core`, `windows-build`
**Size:** ~360

**Files:**
- Modify: `Cargo.toml`
- Modify: `Cargo.lock`
- Modify: `.github/workflows/ci.yml`
- Create: `src-tauri/Cargo.toml`
- Create: `src-tauri/build.rs`
- Create: `src-tauri/tauri.conf.json`
- Create: `src-tauri/capabilities/default.json`
- Create: `src-tauri/icons/icon.ico`
- Create: `src-tauri/icons/icon.png`
- Create: `src-tauri/src/main.rs`
- Create: `src-tauri/src/lib.rs`
- Create: `src/index.html`
- Create: `shell.nix`

**Interfaces:**
- Consumes: everything `invoice_core` exports (Tasks 1–5).
- Produces, for Tasks 7–9 (called as `window.__TAURI__.core.invoke(name, args)` with camelCase argument names; errors arrive as a rejected promise carrying the German message string):
  - `load_settings() -> Option<Settings>`; `save_settings({settings})`
  - `pick_folder() -> Option<String>`; `pick_logo() -> Option<String>` (picks PNG/JPG/SVG and returns the stored logo name)
  - `new_draft() -> Draft`, which rejects with `Bitte zuerst die Einstellungen ausfüllen.` without Settings
  - `preview({draft, editing}) -> { computed: ComputedInvoice, errors: Vec<FieldError>, pages: Vec<String> }`, which rejects the same way without Settings and `editing`
  - `print_invoice({draft, editing, overwriteConfirmed}) -> PrintReply`, where `#[derive(Serialize)] struct PrintReply { #[serde(flatten)] outcome: PrintOutcome, opened: bool }`
  - `history() -> Vec<HistoryEntry>`
  - `load_printed_invoice({invoiceNumber}) -> Draft`; `copy_printed_invoice({invoiceNumber}) -> Draft`; `delete_printed_invoice({invoiceNumber})`
  - `customers() -> Vec<Customer>`
  - `app_info() -> { version: String, update_status: String }`

- [ ] **Step 1: Write `shell.nix`.**
  - Packages: `rustup`, `pkg-config`, `webkitgtk_4_1`, `gtk3`, `libsoup_3`, `openssl`, `librsvg`, `cargo-tauri`, `dejavu_fonts`, `gsettings-desktop-schemas`.
  - Set `FONTCONFIG_FILE` from `makeFontsConf { fontDirectories = [ dejavu_fonts ]; }`.
  - `shellHook`: `export XDG_DATA_DIRS=${gsettings-desktop-schemas}/share/gsettings-schemas/${gsettings-desktop-schemas.name}:${gtk3}/share/gsettings-schemas/${gtk3.name}:$XDG_DATA_DIRS`, so the GTK file chooser finds its schemas.
  - Set `WEBKIT_DISABLE_DMABUF_RENDERER=1`.

  Check it:

Run: `nix-shell --run "rustup default stable && cargo --version && pkg-config --modversion webkit2gtk-4.1 && fc-match sans-serif"`
Expected: a cargo version, a webkit2gtk-4.1 version, and `DejaVuSans.ttf`.

- [ ] **Step 2: Create the crate.**
  - Add `"src-tauri"` to the workspace members.
  - `src-tauri/Cargo.toml`: package `dead-invoices`, `[lib] name = "dead_invoices_lib"`, crate-type `["staticlib", "cdylib", "rlib"]`.
    - dependencies: `tauri = { version = "2.13", features = [] }`, `tauri-plugin-dialog = "2.9"`, `tauri-plugin-opener = "2.7"`, `invoice-core = { path = "../core" }`, `serde`, `serde_json`, `time` (`local-offset`)
    - build-dependency: `tauri-build = "2"`
  - `build.rs` calls `tauri_build::build()`.
  - `main.rs` sets `#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]` and calls `dead_invoices_lib::run()`.

- [ ] **Step 3: Write `src-tauri/tauri.conf.json` and the capability.**
  - `productName` `dead-invoices`, `identifier` `io.github.deadmade.dead-invoices`, `version` `0.1.0`.
  - `build.frontendDist` `../src`, `app.withGlobalTauri: true`.
  - One window labelled `main`, titled `Rechnungen`, 1280×860, min 1000×700.
  - `bundle.active: true`, `bundle.targets: ["nsis"]`, `bundle.windows.nsis.installMode: "currentUser"`, `bundle.windows.nsis.languages: ["German"]`, `bundle.icon: ["icons/icon.png", "icons/icon.ico"]`.

  `capabilities/default.json`: window `main`, permissions `["core:default"]` only. The pickers and opening the PDF run in Rust, and the opener's Rust API does not check capability scopes (tauri-plugin-opener 2.7.3 `src/lib.rs:128-137`, per the plan review).

- [ ] **Step 4: Generate the icons with the "DI" text.**

Run: `nix-shell --run "rsvg-convert -w 1024 -h 1024 assets/icon.svg -o target/icon-1024.png && cargo tauri icon target/icon-1024.png -o src-tauri/icons"`, then delete everything in `src-tauri/icons/` except `icon.ico` and `icon.png`.
Expected:
- two files remain;
- opening `src-tauri/icons/icon.png` shows white "DI" on the blue badge (by eye);
- `git diff --quiet -- assets/icon.svg` succeeds.

- [ ] **Step 5: Implement `src-tauri/src/lib.rs`.**
  - `run()` registers the dialog and opener plugins and manages `AppState { store: Store, renderer: Renderer }`. The store is opened in `setup` at `app.path().app_data_dir()/dead-invoices.db`, creating the folder. If opening fails, the state is not managed; a spawned thread shows the error with `handle.dialog().message(..).kind(MessageDialogKind::Error).blocking_show()` (never on the main thread, where it freezes) and then calls `handle.exit(1)`. The file is not touched.
  - Every command is `async` (rendering never blocks the window) and maps errors to `String`. Commands share names with core functions (`print_invoice`, `new_draft`), so `lib.rs` calls core by full path (`invoice_core::print::print_invoice`) and imports no core function by name.
  - Today's date comes from `OffsetDateTime::now_local()`, falling back to `now_utc()`; `now` is `OffsetDateTime::now_utc()` in RFC 3339.
  - Output folder: `settings.output_folder`, else `app.path().desktop_dir()`. This is the only place the Desktop is resolved.
  - `print_invoice`: on `Printed`, call `app.opener().open_path(path, None::<&str>)` and set `opened` from whether it succeeded. An open failure never turns the reply into an error.
  - `pick_folder` uses `app.dialog().file().blocking_pick_folder()`; `pick_logo` uses `blocking_pick_file()` with a PNG/JPG/SVG filter, then `store.save_logo`.
  - `app_info.version` is `app.package_info().version`; `update_status` reads `"–"` until Task 9.
  - `src/index.html` is a placeholder page with the title `Rechnungen` until Task 7.

- [ ] **Step 6: Add the Windows CI jobs** to `.github/workflows/ci.yml`. Both run on a matrix of `windows-11-arm` (target `aarch64-pc-windows-msvc`) and `windows-latest` (target `x86_64-pc-windows-msvc`), and start with checkout and `dtolnay/rust-toolchain@stable` with `targets: <target>`:
  - `windows-core`: `cargo test -p invoice-core`.
  - `windows-build`: `cargo install tauri-cli --version ^2.13 --locked`, then `cargo tauri build --target <target> --bundles nsis`; upload `target/<target>/release/bundle/nsis/*-setup.exe` with `actions/upload-artifact@v4`. Env `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` from secrets (empty until Task 9, which first needs them).

- [ ] **Step 7: Build and run**

Run: `nix-shell --run "cargo build -p dead-invoices && cargo test -p invoice-core"`
Expected: the build succeeds and the core tests pass.

Run: `nix-shell --run "cargo tauri dev"`. In the window's devtools console:
- `await __TAURI__.core.invoke('load_settings')` → `null`.
- `await __TAURI__.core.invoke('new_draft')` rejects with `Bitte zuerst die Einstellungen ausfüllen.`
- `~/.local/share/io.github.deadmade.dead-invoices/dead-invoices.db` exists.
- `await __TAURI__.core.invoke('pick_folder')` opens the folder chooser; Abbrechen → `null`.

Close the app, write `not a database` over the `.db` file and start it again.
- Expected: an error dialog naming the file; OK closes the app; the file still holds `not a database`. Then delete the file.

- [ ] **Step 8: Commit**

```bash
git add -- Cargo.toml Cargo.lock .github/workflows/ci.yml src-tauri/Cargo.toml src-tauri/build.rs src-tauri/tauri.conf.json src-tauri/capabilities/default.json src-tauri/icons/icon.ico src-tauri/icons/icon.png src-tauri/src/main.rs src-tauri/src/lib.rs src/index.html shell.nix
git commit -m "Add the Tauri shell with commands over the core, a Nix dev shell and Windows CI builds."
```

With the user's OK, `git push`.
Expected: `core`, `windows-core` and `windows-build` pass, and the run has an ARM64 and an x64 `*-setup.exe` artifact.

### Task 7: Window: Settings, invoice form, preview and Print

**Does:** Builds the one window: a Settings dialog, the invoice form with its lines, the live preview beside it, and the Print button with its questions and messages.
**Delivers:** R1, R2, R4, R5, R10, R12
**Depends on:** Task 6
**Adds:** `src/main.js`, `src/style.css`
**Size:** ~530

**Files:**
- Modify: `src/index.html`
- Create: `src/main.js`
- Create: `src/style.css`

**Interfaces:**
- Consumes: Task 6's commands.

- [ ] **Step 1: Lay out `src/index.html`.**
  - A toolbar with `Neue Rechnung`, `Verlauf` (wired in Task 8), `Einstellungen` and `Drucken` (primary).
  - Left column, the form:
    - customer name (with a `<datalist>`), address (textarea), customer number;
    - invoice number, invoice date, `Leistungsdatum`, `bis (optional)` (date inputs);
    - the lines table: Beschreibung (textarea), Menge, Einheit (text with a `<datalist>`: Std., Stück, Pauschal, km), Einzelpreis, the line total (read-only), buttons ↑ ↓ ✕;
    - `+ Position`;
    - the totals rows (read-only).
  - Right column: the preview pages.
  - A small `<dialog id="ask">` for yes/no questions (D25).
  - A `<dialog>` for Settings with every `Settings` field:
    - tax mode as two radio buttons (`Kleinunternehmer (§ 19 UStG)`, `19 % Umsatzsteuer`);
    - `Speicherort` as read-only text plus `Ändern…` (`pick_folder`) and `Desktop` (clears it);
    - logo with `Logo wählen…` (`pick_logo`) and `Entfernen`;
    - `Nächste Rechnungsnummer`;
    - `Zahlungsziel (Tage)`, defaulting to 7.

- [ ] **Step 2: Write `src/main.js`.**
  - **Start:** `load_settings`. With none, open the Settings dialog, which can't be dismissed until name, street, zip/city, IBAN and the Steuernummer (in 19 % mode: the Steuernummer or USt-IdNr) are filled; saving later checks the same fields. Then `new_draft`.
  - **Settings dialog:** calls `load_settings` every time it opens and fills from that, never from an earlier copy. After saving, a new (not editing) form takes the saved `next_invoice_number`.
  - **Editing:** the form state is one `Draft` object plus `editing` (null for a new invoice). Every input updates it and schedules `preview` 300 ms after the last keystroke. Each request carries an increasing counter, and a response older than the newest one shown is dropped.
  - **Preview result:** line totals and total rows come from `computed`; the preview pane shows `pages` as SVG; each `FieldError` marks its field; `sender.*` errors, which have no field in the form, show as a message with a button that opens Einstellungen. Nothing is computed in JS.
  - **Lines:** an empty line always stays at the end of the table.
  - **Asking (D25):** `ask(text, yesLabel)` opens the one `<dialog id="ask">` (text, a `yesLabel` button and `Abbrechen`) and resolves `true` only for the yes button; Escape and Abbrechen resolve `false`. `window.confirm` and `window.alert` are never used.
  - **Drucken:** disabled from click until the reply settles. Calls `print_invoice` and handles `kind`:
    - `Invalid` → mark the fields and focus the first;
    - `NumberTaken` → `Die Nummer <n> ist schon vergeben. Bitte eine andere eingeben.`;
    - `FileExists` → `await ask("<Datei> gibt es schon. Ersetzen?", "Ersetzen")`, and on yes call again with `overwriteConfirmed: true`;
    - `Printed` → a short note `Gedruckt: <path>`, plus ` (konnte nicht geöffnet werden)` when `opened` is false. Stay on the invoice, now editing it under its trimmed number; `Neue Rechnung` starts the next one.
    - A rejected promise is shown as an error message (D29: a non-German rejection shows as `Interner Fehler`).

- [ ] **Step 3: Style it in `src/style.css`.** Plain system font; form and preview side by side; the preview pages on a grey background at their natural width, scaled to the column.

- [ ] **Step 4: Check it by hand**

Run: `nix-shell --run "cargo tauri dev"` with a fresh data folder (`rm -rf ~/.local/share/io.github.deadmade.dead-invoices`). Expected, in order:
1. Settings opens and can't be closed while empty.
2. After filling Settings with next number `2026-004`, the form shows `2026-004` and today's dates.
3. Typing `6` and `20,00` shows `120,00 €` in the line and in `Rechnungsbetrag`; the preview updates within a second.
4. `bis` set → the preview shows `Leistungszeitraum`.
5. Drucken → `Rechnung 2026-004.pdf` on the Desktop opens, the note reads `Gedruckt: …`, and the form stays on `2026-004` under `Bearbeitung von Rechnung 2026-004`; Neue Rechnung → the new form shows `2026-005`.
6. Open Settings, change the phone number and save → the form still shows `2026-005`, and Settings still reads `2026-005`.
7. Drucken with an empty customer name marks that field and writes nothing.
8. Settings switched to 19 % → the next preview shows net, VAT and gross.
9. A logo chosen → it shows top right.
10. Double-clicking Drucken prints once.
11. Drucken again on an invoice whose PDF exists → `… gibt es schon. Ersetzen?`; Abbrechen → the PDF's modified time and the history are unchanged; Ersetzen → it is replaced.
12. Drucken without a customer address marks the address field; Settings with neither Steuernummer nor USt-IdNr can't be saved.

- [ ] **Step 5: Commit**

```bash
git add -- src/index.html src/main.js src/style.css
git commit -m "Add the invoice window with settings, line editing, live preview and printing."
```

### Task 8: Window: history, copy and customer suggestions

**Does:** Adds the history list, where he reopens, corrects, copies or deletes printed invoices, and fills in a returning customer's address from a suggestion.
**Delivers:** R8, R9
**Depends on:** Task 7
**Adds:** nothing new (uses Task 6's commands in the existing window files)
**Size:** ~220

**Files:**
- Modify: `src/index.html`
- Modify: `src/main.js`
- Modify: `src/style.css`

**Interfaces:**
- Consumes: `history`, `load_printed_invoice`, `copy_printed_invoice`, `delete_printed_invoice`, `customers` (Task 6).

- [ ] **Step 1: Add the history dialog.**
  - `Verlauf` opens a `<dialog>` listing `history()`: number, date, customer, total, plus `Öffnen`, `Kopieren`, `Löschen` per row.
  - `Öffnen` loads `load_printed_invoice` into the form with `editing` set to that number, and shows `Bearbeitung von Rechnung <n>` above the form.
  - `Kopieren` loads `copy_printed_invoice` with `editing` null.
  - `Löschen` asks `await ask("Rechnung <n> aus dem Verlauf löschen? Die PDF bleibt erhalten.", "Löschen")`; on yes it deletes and refreshes the list.
  - `Neue Rechnung` leaves editing mode.

- [ ] **Step 2: Add customer suggestions.** On start and after each Print, fill the name `<datalist>` from `customers()`. When the typed name equals a suggestion (ignoring case), fill in its address and customer number, but only fields that are still empty.

- [ ] **Step 3: Check it by hand** in `cargo tauri dev`, after Task 7's steps. Expected:
1. Verlauf lists 2026-004 first, with its total.
2. Öffnen, change a line, Drucken, replace → still one entry, now with the new total; the next number is unchanged.
3. Change the sender in Settings, Öffnen 2026-004 → the preview shows the old sender.
4. Kopieren → same customer and lines, today's dates, the next number.
5. A new invoice, typing `cra` → the suggestion fills the address.
6. Löschen, then Abbrechen → the entry is still there. Löschen, then Löschen → the entry is gone and the PDF stays on the Desktop.

- [ ] **Step 4: Commit**

```bash
git add -- src/index.html src/main.js src/style.css
git commit -m "Add the history list with reopen, copy and delete, and customer suggestions."
```

### Task 9: Updates, releases and README

**Does:** Makes the app check GitHub for a newer version at start and install it, builds signed-update Windows installers for ARM64 and x64 whenever a version tag is pushed, documents installing, updating, backing up and releasing, and checks the result on real Windows PCs.
**Delivers:** R6, R7, R13
**Depends on:** Task 8
**Adds:** dependency `tauri-plugin-updater = "2.14"`; updater config (endpoint, public key); `.github/workflows/release.yml`; repository secrets `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`
**Size:** ~260

**Files:**
- Modify: `src-tauri/Cargo.toml`
- Modify: `Cargo.lock`
- Modify: `src-tauri/tauri.conf.json`
- Modify: `src-tauri/src/lib.rs`
- Modify: `src/index.html`
- Modify: `src/main.js`
- Create: `.github/workflows/release.yml`
- Modify: `README.md`

**Interfaces:**
- Consumes: `app_info` (Task 6).

- [ ] **Step 1: Smart App Control on his PC (user step, D30).** Ask the user to look on the brother's PC under Windows-Sicherheit → App- & Browsersteuerung → Smart App Control. If it is `Ein`, stop and ask the user how to go on; `Aus` or `Evaluierung` → go on (in evaluation mode Windows may switch it on later; the README says what to do then).

- [ ] **Step 2: Update signing key (user step).** Ask the user to run `nix-shell --run "cargo tauri signer generate -w ~/.tauri/dead-invoices.key"` and keep the key file and its password safe. Add both as repository secrets, `TAURI_SIGNING_PRIVATE_KEY` (the file's contents) and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, by hand or with `gh secret set` after the user agrees. Put the printed public key in `plugins.updater.pubkey`. Never commit the private key.

- [ ] **Step 3: Wire the updater.**
  - Config: `bundle.createUpdaterArtifacts: true`, `plugins.updater.endpoints` set to the endpoint in Global Constraints, `plugins.updater.windows.installMode: "passive"`.
  - `lib.rs`: register `tauri_plugin_updater::Builder::new().build()`. In `setup`, spawn an async check: `app.updater()?.check().await`.
    - On `Some(update)`: ask with `app.dialog().message(format!("Version {} ist verfügbar. Jetzt installieren?", update.version)).title("Update verfügbar").parent(&main_window).buttons(MessageDialogButtons::OkCancelCustom("Installieren".into(), "Später".into())).blocking_show()`, where `main_window = app.get_webview_window("main").expect("main window")`; the check runs on an async task, never on the main thread.
    - On yes, `download_and_install`. On Windows the plugin starts the installer and exits the process itself, and the passive installer restarts the app. `app.restart()` after it only matters on other platforms.
    - Record the outcome for `app_info.update_status`, kept in memory: `Aktuell (geprüft <hh:mm>)`, `Update auf <v> verfügbar`, or `Nicht geprüft: keine Verbindung`.
    - A failed check is never shown as an error.
  - Settings dialog footer: `Version <version> · <update_status>`.

- [ ] **Step 4: Write `.github/workflows/release.yml`.**
  - Trigger on tags `v*`; `permissions: contents: write`; env `GH_TOKEN: ${{ github.token }}` and `GH_REPO: ${{ github.repository }}` for every `gh` call.
  - Job `create-release` on `ubuntu-latest`: checkout; fail unless `jq -r .version src-tauri/tauri.conf.json` equals `${GITHUB_REF_NAME#v}`; `gh release create "$GITHUB_REF_NAME" --draft --title "dead-invoices $GITHUB_REF_NAME"`; output the release id (`gh release view "$GITHUB_REF_NAME" --json databaseId -q .databaseId`).
  - Job `build`, `needs: create-release`:
    - `strategy.max-parallel: 1`, `fail-fast: false`, so the two jobs never race on the release or on `latest.json`;
    - matrix: `windows-11-arm` with `--target aarch64-pc-windows-msvc`, and `windows-latest` with `--target x86_64-pc-windows-msvc`.
  - Steps:
    - checkout;
    - `dtolnay/rust-toolchain@stable` with the target;
    - `cargo install tauri-cli --version ^2.13 --locked`;
    - `tauri-apps/tauri-action@v0`, with (v0 input names):
      - `tauriScript: cargo tauri`;
      - `releaseId: ${{ needs.create-release.outputs.id }}` and `tagName: ${{ github.ref_name }}` (with a release id the tag only pins the download links in `latest.json` to this version);
      - `args: --target <target>`, `includeUpdaterJson: true`, `updaterJsonPreferNsis: true`;
      - env `GITHUB_TOKEN`, `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.
  - Job `publish`:
    - `needs: build`, on `ubuntu-latest`;
    - downloads the draft's `latest.json` with `gh release download "$GITHUB_REF_NAME" -p latest.json`;
    - fails unless `jq -e --arg v "${GITHUB_REF_NAME#v}" '.version == $v and .platforms["windows-aarch64"] and .platforms["windows-x86_64"]' latest.json` passes;
    - then `gh release edit "$GITHUB_REF_NAME" --draft=false --latest`. A failed check leaves only a draft, which no installed app sees.

- [ ] **Step 5: Rewrite `README.md`.**
  - What the app does.
  - Installing on Windows: which installer for ARM or x64, and SmartScreen's `Weitere Informationen → Trotzdem ausführen`. If Smart App Control blocks it, there is no click-through: where to see its state, and that switching it off can't be undone without resetting Windows.
  - Where the data lives, `%APPDATA%\io.github.deadmade.dead-invoices\dead-invoices.db`. A backup is copying that one file while the app is closed.
  - Uninstalling: leave the uninstaller's box for deleting app data unticked, or the history is gone.
  - Updating, which is automatic at start.
  - Releasing: bump `version` in `src-tauri/tauri.conf.json`, tag `vX.Y.Z`, push the tag.
  - The signing key and what losing it means.
  - Development: `nix-shell`, `cargo tauri dev`, `cargo test -p invoice-core`.

- [ ] **Step 6: Commit and push** (before any tag is pushed)

```bash
git add -- src-tauri/Cargo.toml Cargo.lock src-tauri/tauri.conf.json src-tauri/src/lib.rs src/index.html src/main.js .github/workflows/release.yml README.md
git commit -m "Add the GitHub updater, the Windows ARM64 and x64 release workflow and the README."
```

With the user's OK, `git push`.
Expected: `windows-build` passes on both runners with the updater crate and signed updater artifacts, before any tag exists.

- [ ] **Step 7: Release twice and check on Windows (with the user's go-ahead to push tags).** Push `v0.1.0`.
  - Expected: the release is published (not a draft) with one ARM64 and one x64 `*-setup.exe`, each with a `.sig`. `publish` passes.

  On an ARM64 PC and an x64 PC, with networking off, install the matching 0.1.0 and print one invoice.
  - Expected: it works with nothing else installed.

  On one PC, set the Desktop to OneDrive backup and print.
  - Expected: the PDF lands on the OneDrive Desktop.

  Install on the brother's PC (Step 1's Smart App Control state).
  - Expected: the installer runs after SmartScreen's `Trotzdem ausführen`; Settings and one Print work.

  Print one page, fold it into a DIN window envelope.
  - Expected: the whole address shows in the window.

  Bump to `0.1.1` and push `v0.1.1`.
  - Expected: starting 0.1.0 shows `Version 0.1.1 ist verfügbar. Jetzt installieren?` over the main window. Yes installs it and restarts. Settings and history are still there, and the Settings footer reads `Version 0.1.1`.
