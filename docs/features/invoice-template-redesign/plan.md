# Invoice template redesign: plan

<!-- glance -->
```
Plan: Invoice template redesign: plan · 3 tasks · ~515 lines · 9 files
 1  [1 compute names the amoun…]
 2  [2 sample PDFs and a check… ←1]
 3  [3 the classic template ←2]

#  does                                                          files  adds                            size
1  The invoice calculation also says what the amount column is…  3      `ComputedInvoice.amount_heade…  ~45
2  The render tests write one PDF per sample case, and a scrip…  2      `docs/features/invoice-templa…  ~140
3  It replaces the invoice layout with the approved classic de…  4      nothing new                     ~330
```
<!-- /glance -->

## Design

### Wiring map

| kind | where | what | req |
| --- | --- | --- | --- |
| module touched | `invoice-core/templates/invoice.typ:1` | the whole page layout, rewritten | |
| module touched | `invoice-core/src/render.rs:8` | embeds the template and the fonts; unchanged (D2) | |
| module touched | `invoice-core/src/invoice.rs:238` | `ComputedInvoice` gains `amount_header`, `service_label`, `service_date`; `service_text` goes (D6) | R2, R5 |
| call site | `invoice-core/src/invoice.rs:351` | compute words the service date or period | R2 |
| call site | `invoice-core/src/invoice.rs:412` | compute picks totals labels by tax mode; the amount header joins them | R5 |
| module touched | `invoice-core/tests/invoice.rs:137` | compute tests assert the service wording | R2, R5 |
| module touched | `docs/features/invoice-tool/spec.md:113` | R14 gets a note that this run replaces its layout (D4) | |
| module touched | `docs/features/invoice-tool/plan.md:173` | D7 gets the same note (D4) | |
| call site | `desktop/src/lib.rs:135` | live preview renders SVG pages | |
| call site | `desktop/src/lib.rs:101` | a new logo is test-rendered before it is saved | |
| call site | `invoice-core/src/print.rs:95` | Print renders the PDF | |
| module touched | `invoice-core/tests/render.rs:49` | render tests: both tax modes, page break, literal markup, logo | |
| must not change | `invoice-core/src/invoice.rs:238` | `ComputedInvoice` stays the template's whole input; amounts, dates and labels stay formatted in Rust, and its other fields keep their meaning | |
| must not change | `invoice-core/src/invoice.rs:412` | totals, gross and the § 19 note are computed exactly as today | R8 |
| must not change | `invoice-core/src/render.rs:24` | the engine embeds only Liberation Sans Regular and Bold, no packages, no system fonts | R9 |
| must not change | `invoice-core/templates/invoice.typ:1` | values are only ever placed as text, never evaluated | |
| must not change | `invoice-core/templates/invoice.typ:52` | the customer's address sits in the DIN 5008 window | |
| must not change | `invoice-core/src/print.rs:95` | Print writes the PDF first, then records it | |

### Flow

```flow
you      @1,1  He types | the form          {stage 1}
comp     @2,1  compute | + tax-mode labels    {stage 1}
rend     @3,1  Renderer | template + fonts  {key, stage 2}
prev     @4,1  Preview | SVG pages          {stage 3}
pdf      @4,2  Print | PDF on disk          {stage 3}
you -> comp: draft + settings    {stage 1}
comp -> rend: JSON input         {hot, stage 2}
rend -> prev: svg_pages          {stage 3}
rend -> pdf: pdf                 {hot, stage 3}
stage 1: Every keystroke computes the invoice in Rust, now with the amount column header and the split service date.
stage 2: The redesigned template lays it out.
stage 3: The same layout feeds the preview and the printed PDF.
```

### Files

```files
~ invoice-core/templates/invoice.typ  the redesigned layout
~ invoice-core/src/invoice.rs  compute hands the template its amount column header and the split service date
    ~ ComputedInvoice  gains amount_header, service_label, service_date; loses service_text
    ~ compute  fills the new fields
~ invoice-core/tests/invoice.rs  asserts the new fields in both tax modes
~ docs/features/invoice-tool/spec.md  R14 notes the new layout
~ docs/features/invoice-tool/plan.md  D7 notes the new layout
~ invoice-core/tests/render.rs  writes one sample PDF per layout case; empty draft with logo; two-page invoice
+ docs/features/invoice-template-redesign/check.sh  reads the sample PDFs and checks their words, positions and colours
```

### Seams

- Tax mode: resolved in `invoice::compute` (`invoice-core/src/invoice.rs`); never seen by `templates/invoice.typ`, `render.rs` or the desktop shell, which only place the labels compute words.
- Service date wording: resolved in `invoice::compute`; never seen by `templates/invoice.typ`, which places `service_label` and `service_date` as given.

### Decisions

- **D1** Which direction? → Classic: a black-and-grey DIN 5008 Form B letter with a letterhead, an info block beside the address, a hairline table and a compact ruled total. It takes the judges' fixes: sentence-case column headers at 8.5 pt or more, the invoice number bold in the info block and in the title, and more space in the closing. The info block keeps the mockup's 8/9 pt so a service period stays on one line (plan review S3). The starting point is the mockup `mockup/classic.typ` (user's pick 2026-12-11).
- **D2** Which font? → Liberation Sans Regular and Bold only, so `render.rs` and the installer stay unchanged. Classic needs no third weight (my call).
- **D3** DIN geometry? → Address field 45 mm from the top, 20 mm from the left, 85 × 45 mm, with a 5 mm return-line zone. Fold marks at 105 and 210 mm, hole mark at 148.5 mm. The Fluchtlinie (body text) is 25 mm from the left. The info block is at x = 125 mm, aligned with the address field. Sources: letter-pro 3.0.0 and Wikipedia, in prior-art.md (my call; the norm couldn't be opened).
- **D4** Where does the earlier layout decision go? → The invoice-tool spec R14 and plan D7 each get a one-line note saying this run replaces their layout; their structure stays (my call).
- **D5** Glossary and ADR? → No new domain term: letterhead and info block are page parts, not things he handles. No ADR: the change is easy to reverse and holds no surprising trade-off (my call).
- **D6** Where do the amount column header ("Netto"/"Betrag") and the split service label and date come from? → Rust. `compute` adds `amount_header`, `service_label` and `service_date` to `ComputedInvoice` and drops `service_text`, which only the template and two test asserts read. `#[serde(default)]` on the struct keeps stored rows loading (user's pick 2026-12-11).
- **D7** Does printing a past invoice again use the new layout? → Yes. The app is not in production yet, so no sent invoice exists in the old layout (user, 2026-12-11).

## Global Constraints

- Tax mode: resolved in `invoice::compute` (`invoice-core/src/invoice.rs`); never seen by `templates/invoice.typ`, `render.rs` or the desktop shell, which only place the labels compute words.
- Service date wording: resolved in `invoice::compute`; never seen by `templates/invoice.typ`, which places `service_label` and `service_date` as given.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Stack skill: rust-skills `rust-best-practices` (for the Rust in Task 1 and the tests).
- Typst 0.15.1 through typst-as-lib 0.18.0. No packages. Only Liberation Sans Regular and Bold (`render.rs` stays unchanged). No italic, no other weight.
- The template places every value as text, never as markup or code (`markup_in_fields_is_printed_literally` stays green).
- Black and grey only: every colour in the template is a `luma(...)`. No `rgb`, `cmyk`, `oklab`, `oklch`, `color.`, `gradient` or named colour, and no tinted fills.
- The PDF's words stay German. Code and comments are in English.
- `ComputedInvoice` keeps `#[serde(default)]` at struct level, so stored printed invoices still load.
- Before each commit: `nix develop -c cargo fmt --all` and `nix develop -c cargo test -p invoice-core`.
- Commits: Conventional Commits with scope `invoice-core`; a docs-only commit uses the type `docs:` without a scope. One sentence, no co-author lines.

## Test seams

- `invoice::compute` (`invoice-core/tests/invoice.rs`): catches the wrong amount header or service wording per tax mode and date input. Misses anything about layout.
- `Renderer::pdf` and `Renderer::svg_pages` (`invoice-core/tests/render.rs`): catch template compile errors, a field the template reads but `ComputedInvoice` lacks, page counts, literal markup and the logo and empty-draft cases. `writes_check_samples` also writes each sample PDF to `target/render-samples/check/`. They miss what the page looks like.
- `docs/features/invoice-template-redesign/check.sh` (reads the PDFs the render tests wrote): catches missing or wrong words (Rechnungsnummer, Betrag/Netto, Seite n von N, no Kundennummer row when empty, no stray separators), the customer's address outside the window, left of 25 mm or past the field's right edge, a service period wrapped onto two lines (word boxes from `pdftotext -bbox`), and any colour in the template. It renders PNGs for an eye check against `mockup/classic-all.png`. It misses taste, and it doesn't run in CI (docs paths are ignored there).

## Review Focus

1. An empty draft with a logo (the logo check at `desktop/src/lib.rs:96-101` renders `Draft::default()` with `logo_name: Some("")`, so `has_logo` is true): every field is "", there are no lines and the totals are zero. The template must compile with a real image and fail on garbage bytes, or Settings would save a broken logo. Test: `empty_draft_renders_with_and_without_logo`, Task 2.
2. Sender fields left empty (no phone, no e-mail, no BIC, no tax number): no stray "·", "Tel." or empty label. Check: the `no-email` case in check.sh (phone set, e-mail empty), Task 2.
3. A long customer name and a four-line address: they wrap inside the 85 × 45 mm field and never pass 90 mm from the top or 105 mm from the left. Check: the `long-values` case bbox assertion, Task 2.
4. A square or tall logo: scaled into the letterhead and never reaching the return line at 45 mm. Check: the `logo-square` case bbox, Task 2.
5. An invoice whose table ends at the very bottom of a page: the totals may start the next page alone. Accepted: the totals block is unbreakable, and no test forces this layout.

---

### Task 1: compute names the amount column and splits the service date

**Does:** The invoice calculation also says what the amount column is called ("Netto" or "Betrag") and gives the service date's label and date separately, so the layout never has to guess them.
**Delivers:** R2, R5
**Depends on:** none
**Adds:** `ComputedInvoice.amount_header`, `ComputedInvoice.service_label`, `ComputedInvoice.service_date` (all `String`); removes `ComputedInvoice.service_text`
**Size:** ~45

**Files:**
- Modify: `invoice-core/src/invoice.rs`
- Modify: `invoice-core/tests/invoice.rs`
- Modify: `invoice-core/templates/invoice.typ`

**Interfaces:**
- Produces: `ComputedInvoice { amount_header: String, service_label: String, service_date: String, .. }`, with `amount_header` set to `"Betrag"` for `TaxMode::SmallBusiness` and `"Netto"` for `TaxMode::Vat19`. `service_label` is `"Leistungsdatum"` for a single date, `"Leistungszeitraum"` for a period, and `""` when the date is missing or invalid. `service_date` is `"20.10.2026"` or `"01.11.2026 – 30.11.2026"` (en dash with spaces), or `""`.

- [ ] **Step 1: Write the failing tests.** In `invoice-core/tests/invoice.rs`, replace the two `service_text` asserts (lines 137 and 193):

```rust
// in the small-business test (line 137)
assert_eq!(c.service_label, "Leistungsdatum");
assert_eq!(c.service_date, "20.10.2026");
assert_eq!(c.amount_header, "Betrag");
// in service_period_and_payment_text (line 193)
assert_eq!(c.service_label, "Leistungszeitraum");
assert_eq!(c.service_date, "01.11.2026 – 30.11.2026");
```

Then add to the VAT test that asserts `c.tax_note == None` (line 175): `assert_eq!(c.amount_header, "Netto");`. Add one test:

```rust
#[test]
fn missing_service_date_leaves_both_parts_empty() {
    let mut d = draft(&[("A", "1", "Std.", "10")]);
    d.service_from = String::new();
    let (c, _) = compute(&d, &snapshot(TaxMode::SmallBusiness));
    assert_eq!((c.service_label.as_str(), c.service_date.as_str()), ("", ""));
}
```

- [ ] **Step 2: Run them to see them fail.** Run `nix develop -c cargo test -p invoice-core --test invoice`. Expected: a compile error, "no field `service_label`".
- [ ] **Step 3: Implement.** In `ComputedInvoice` (`invoice.rs:238`), replace `service_text` with `service_label` and `service_date`, and add `amount_header` after `totals`. In `compute`, turn the `service_text` match (`invoice.rs:351`) into a `(service_label, service_date)` tuple with the same arms. Set `amount_header` in the `TaxMode` match (`invoice.rs:412`) beside the totals labels, as a fourth tuple element.
- [ ] **Step 4: Keep the current template compiling.** At `invoice.typ:76`, replace `inv.service_text,` with `if inv.service_label != "" { inv.service_label + ": " + inv.service_date } else { "" },`.
- [ ] **Step 5: Run every core test.** Run `nix develop -c cargo test -p invoice-core`. Expected: all pass, render tests included.
- [ ] **Step 6: Commit.** Run `git add -- invoice-core/src/invoice.rs invoice-core/tests/invoice.rs invoice-core/templates/invoice.typ`, then `git commit -m "feat(invoice-core): compute the amount column header and split the service date for the template"`.

### Task 2: sample PDFs and a check that reads them

**Does:** The render tests write one PDF per sample case, and a script reads those PDFs to check the words and positions the spec asks for. The script fails on today's template. This is prep: it delivers no requirement itself, but it is the check Task 3 must pass.
**Depends on:** Task 1
**Adds:** `docs/features/invoice-template-redesign/check.sh`; render tests `writes_check_samples` and `empty_draft_renders_with_and_without_logo`
**Size:** ~140

**Files:**
- Modify: `invoice-core/tests/render.rs`
- Create: `docs/features/invoice-template-redesign/check.sh`

**Interfaces:**
- Consumes: Task 1's `ComputedInvoice` fields.
- Produces: `target/render-samples/check/{small-business,vat19,long,long-values,no-email,logo-wide,logo-square}.pdf`, written by `cargo test -p invoice-core --test render`. `check.sh` exits 0 only when every assertion holds.

- [ ] **Step 1: Write the sample test.** Add `writes_check_samples` to `invoice-core/tests/render.rs`. It first runs `create_dir_all("../target/render-samples/check")` (check.sh deletes the folder before each run), then renders and writes these cases to `../target/render-samples/check/<name>.pdf` (its own folder: `long_invoices_break_onto_a_second_page` keeps writing `../target/render-samples/long.pdf`, `render.rs:66`):
  - `small-business`: `sample(SmallBusiness, 3)`.
  - `vat19`: `sample(Vat19, 3)`.
  - `long`: `sample(SmallBusiness, 14)`.
  - `long-values`: `sample(SmallBusiness, 2)` with the customer name `"Jugendverein Musterdorf-Oberkirchberg im Breisgau-Hochschwarzwald e. V."` (more than 60 characters) and the address `"z. Hd. Frau Dr. Erika Beispiel-Langname\nAbteilung Veranstaltungen\nHauptstraße 123a\n79100 Freiburg im Breisgau"`. `lines[0].title` is 90 characters, `lines[1].unit` is `"Pauschale"` and `lines[1].unit_price` is `"1.120,00 €"`.
  - `no-email`: `sample(SmallBusiness, 1)` with `sender.email` and `customer_number` set to "" (the phone stays), and a single date: `service_label = "Leistungsdatum"`, `service_date = "22.10.2026"`.
  - `logo-wide`: `small-business` with `has_logo: true` and an inline 240 × 80 SVG.
  - `logo-square`: `small-business` with `has_logo: true` and `assets/icon.svg`.
- [ ] **Step 2: Write the empty-draft test.** Add `empty_draft_renders_with_and_without_logo`. It mirrors `desktop/src/lib.rs:96-101`: `compute(&Draft::default(), &SettingsSnapshot { logo_name: Some(String::new()), ..SettingsSnapshot::default() })`, ignoring the errors, so `has_logo` is true. Assert that `svg_pages` succeeds with `Some(include_bytes!("../../assets/icon.svg"))` and fails with `Some(b"not an image")`. Then assert that the same computed invoice with `has_logo: false` renders with `None`.
- [ ] **Step 3: Run the render tests.** Run `nix develop -c cargo test -p invoice-core --test render`. Expected: all pass on today's template.
- [ ] **Step 4: Write `check.sh`.** It takes no argument and runs from the repository root. It deletes `target/render-samples/check/`, runs `nix develop -c cargo test -p invoice-core --test render` and exits 1 if that fails, then checks the PDFs in `target/render-samples/check/` with `pdftotext -layout` and `pdftotext -bbox` from `nix shell nixpkgs#poppler-utils`. It prints one `ok`/`FAIL` line per assertion and exits 1 on any failure. Assertions:
  - `small-business` contains `Rechnung 2026-003`, `Rechnungsnummer`, `Kundennummer`, `Rechnungsdatum`, `Leistungszeitraum`, `Betrag`, `Gemäß § 19 UStG`, `Steuernummer` and `IBAN`. It contains neither `Netto` nor `Seite`.
  - `vat19` contains `Netto`, `19 % Umsatzsteuer` and `Gesamt (brutto)`, and does not contain `§ 19`.
  - `long` contains `Seite 1 von 2` and `Seite 2 von 2`, and its page 2 (`-f 2 -l 2`) contains `Beschreibung` and `IBAN`.
  - `no-email` contains `Leistungsdatum` and `Tel.`, and does not contain `Kundennummer`. No line starts or ends with `·`.
  - Service period, on `small-business`: the two dates share one yMin (±1 pt). Both are 9 pt, so a wrap moves one of them a full line.
  - Window, on `small-business` and `long-values`: every word of the customer's address block has xMin ≥ 70.0 pt (25 mm is 70.87 pt, less 1 pt of tolerance), xMax ≤ 297.6 pt (105 mm) and yMin ≥ 127.6 pt (45 mm). The last address word has yMax ≤ 255.1 pt (90 mm). The return line's first word has yMin < 141.7 pt (50 mm). In `long-values` the customer name takes two lines.
  - Logo, on `logo-square` and `logo-wide`: the sender name in the letterhead has yMax < 127.6 pt. This is the first word box whose text is the sender name and whose xMin > 300 pt.
  - Colour: on the template with `//` comment lines removed (`grep -v '^\s*//'`, since the mockup's comments say "black and greys"), `grep -nE 'rgb\(|cmyk\(|oklab\(|oklch\(|color\.|gradient|\b(black|gray|silver|white|navy|blue|aqua|teal|eastern|purple|fuchsia|maroon|red|orange|yellow|olive|green|lime)\b' ` finds nothing. The German text in the template holds none of these words.
  - Finally it renders every sample to PNG with `pdftoppm -r 60 -png` into `target/render-samples/check/png/` and prints that folder for the eye check.
- [ ] **Step 5: Run it against today's template.** Run `bash docs/features/invoice-template-redesign/check.sh`. Expected: exit 1, with FAIL at least on `Rechnungsnummer`, `Betrag` and the 25 mm window xMin. Note the failures for Task 3.
- [ ] **Step 6: Commit.** Run `nix develop -c cargo fmt --all`, then `git add -- invoice-core/tests/render.rs docs/features/invoice-template-redesign/check.sh`, then `git commit -m "test(invoice-core): write a sample PDF per layout case and check their words and positions"`.

### Task 3: the classic template

**Does:** It replaces the invoice layout with the approved classic design: letterhead, info block, heading with the number, hairline table, compact ruled total, calm closing and a grey footer. It also notes in the old invoice-tool docs that their layout is replaced.
**Delivers:** R1, R2, R3, R4, R5, R6, R7, R8, R9, R10, R11, R12, R13, R14
**Depends on:** Task 2
**Adds:** nothing new
**Size:** ~330

**Files:**
- Modify: `invoice-core/templates/invoice.typ`
- Modify: `invoice-core/tests/render.rs`
- Modify: `docs/features/invoice-tool/spec.md`
- Modify: `docs/features/invoice-tool/plan.md`

**Interfaces:**
- Consumes: `inv.amount_header`, `inv.service_label` and `inv.service_date` (Task 1). Every other `ComputedInvoice` field stays as it is.

- [ ] **Step 1: Start from the mockup.** Replace `invoice.typ` with `docs/features/invoice-template-redesign/mockup/classic.typ` and make these changes. The values come from the judges' fixes (D1):
  - Remove `small-business`. The amount header is `inv.amount_header`, and the closing shows the tax note when `inv.tax_note != none`.
  - Remove the service-text split in `info-rows`. Push `(inv.service_label, inv.service_date)` when `inv.service_label != ""`.
  - Column headers: sentence case, 8.5 pt, bold, `muted`. Drop `caps`/`upper` and the tracking. Use 3 mm of inset left of `Einheit` so "Menge" and "Einheit" read as two labels.
  - Table body 10 pt. Details 9 pt `muted`.
  - Title: `"Rechnung " + inv.invoice_number`, 16 pt bold.
  - Info block: keep the mockup's labels at 8 pt `muted` and values at 9 pt, so "20.10.2026 – 22.10.2026" fits on one line in the 65 mm block. The Rechnungsnummer value is bold.
  - Return line: 7 pt `muted`.
  - Closing: 10 pt, paragraph spacing 1.3 em. The tax note is black (`ink`).
  - Totals: the plain rows are 10 pt. The strong row is 11 pt bold on the 0.8 pt rule.
  - Footer: the sender's name in the first column is bold.
  - Geometry as D3: margins top 20, left 25, right 20 and bottom 36 mm. The address field is at dx −5 mm and dy 25 mm from the margin corner (20 mm and 45 mm from the edge), 85 × 45 mm. The info block is at dx 100 mm and dy 30 mm, 65 mm wide. The marks are at 105, 148.5 and 210 mm.
  - Keep the header comment "Values are only ever placed as text, never evaluated." and the short English comments.
- [ ] **Step 2: Pin the page count, then run the render tests.** Add `long_invoice_fills_exactly_two_pages`: `sample(SmallBusiness, 14)` gives `svg_pages(..).len() == 2` (R11). Run `nix develop -c cargo test -p invoice-core --test render`. Expected: all pass. If `long` makes 3 pages, tighten the row inset (2.4 mm is the mockup's) rather than changing the test.
- [ ] **Step 3: Run the check.** Run `bash docs/features/invoice-template-redesign/check.sh`. Expected: exit 0.
- [ ] **Step 4: Eye check.** Open the PNGs in `target/render-samples/check/png/` and compare each with `docs/features/invoice-template-redesign/mockup/classic-all.png`, against the fixes in Step 1. Nothing may overlap or clip. In `long-values`, the long title wraps in its column and "Pauschale" stands clear of "1.120,00 €". In `logo-square`, the logo sits above the name. Record what you saw in flow.md under **Tasks**.
- [ ] **Step 5: Note the replaced layout in the old docs.** Append one line to `docs/features/invoice-tool/spec.md` R14 (line 113) and to `docs/features/invoice-tool/plan.md` D7 (line 173): `Layout replaced by docs/features/invoice-template-redesign (classic DIN 5008 letter); the structure above still holds.`
- [ ] **Step 6: Run every core test.** Run `nix develop -c cargo fmt --all && nix develop -c cargo test -p invoice-core`. Expected: all pass.
- [ ] **Step 7: Commit.** Run `git add -- invoice-core/templates/invoice.typ invoice-core/tests/render.rs docs/features/invoice-tool/spec.md docs/features/invoice-tool/plan.md`, then `git commit -m "feat(invoice-core): redesign the invoice as a calm DIN 5008 letter"`.
