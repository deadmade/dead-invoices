# Prior art: German invoice PDF in Typst

Source check (2026-12-11, three opus checkers, workflow `wf_39cd80ed-a88`): 45 confirmed, 1 not supported, 0 couldn't open, 10 cite nothing, 10 inferences follow, 1 doesn't. Corrections below are marked _(corrected)_.

Gaps: web search had no browser and context7 hit its quota, so I opened known URLs only. Not researched: DIN 5008 fold marks and address-field width (edv-lehrgang.de timed out), letter-pro and satz source (README pages only), KOMA scrlttr2 internals, Typst `grid`/`place` pages, product invoices, print guidance on tints and hairlines (all [inferred]). Whether typst-as-lib takes variable fonts is unchecked.

## Implementations

1. **classy-german-invoice 0.3.2**, [lib.typ](https://raw.githubusercontent.com/typst/packages/main/packages/preview/classy-german-invoice/0.3.2/lib.typ). One column, small-caps return line above the recipient, hline-only table (no fills, no vertical rules), old-style figures in prose and lining in tables, § 19 note, EPC QR (via the Universe packages cades and ibanator, which this app can't load). [Page](https://typst.app/universe/package/classy-german-invoice) claims DIN 5008 window fit.
2. **invoice-maker 1.1.0**, [invoice-maker.typ](https://raw.githubusercontent.com/ad-si/invoice-maker/master/invoice-maker.typ) _(corrected: that link is master, version 1.0.0; the published 1.1.0 is typst/packages `invoice-maker/1.1.0/lib.typ`, and they agree on every point here)_. Centred bold title, centred meta table, optional banner image, Liberation Sans 11pt default. hlines only; total row filled `luma(245)`; bank block grey box.
3. **satz 0.2.0 `invoice`**, [package page](https://typst.app/universe/package/satz). Adapted from its DIN 5008 letter (fold marks, window, EPC QR). Black-on-white default, one overridable accent (`brand-primary`). Pulls in Universe packages.
4. **letter-pro 3.0.0**, [README](https://github.com/Sematre/typst-letter-pro). DIN 5008 letter, geometry reference only.
5. **mrzool/invoice-boilerplate** (LaTeX), [README](https://github.com/mrzool/invoice-boilerplate). Serif heading and sender, sans table; optional letterhead PDF background.

## Approaches

**A. DIN 5008 form, refined typography** (1, 3, 4)
- Shape [inferred _(corrected: no cited page names Form B, an info block right or bank details in a footer; classy puts the bank block in the body)_]: Form B window top left, info block right, hline-only table, small caps or grey labels, bank details in the footer.
- Good at: window envelopes, black-and-white printing, keeping today's structure. [inferred]
- Costs: polish comes only from type, spacing and rules; can stay plain without an accent. [inferred]
- Bad fit if: he wants a visible brand look. [inferred]

**B. Accent colour, banner, info block** (2)
- Shape: image header, meta table, grey-filled total and bank boxes [source: its code]; _(corrected)_ invoice-maker sets no header colour, so "coloured header" is [inferred].
- Good at: looks modern quickly; one accent plus `luma(245)` fills is cheap. [inferred] _(corrected: was untagged; invoice-maker itself uses no accent colour)_
- Costs: invoice-maker puts recipient and biller in a two-column box, ignoring the window [source: its code]. A banner must keep the window zone clear. [inferred]
- Bad fit if: he prints on letterhead paper. [inferred] _(corrected: the black-and-white half doesn't follow; no page here shows a `luma(245)` fill failing in print)_

**C. Minimal Swiss style** (5)
- Shape: whitespace, few rules, serif/sans pairing.
- Costs: only Liberation Regular and Bold are embedded, so hierarchy has little range and a pairing needs a new font. [inferred]
- Bad fit if: the window position must stay (the boilerplate does not target DIN 5008). [inferred]

Recommendation [inferred]: A plus one restrained accent (title, header rule, total only), Liberation Sans, no new font.

## Typst 0.15 ([docs](https://typst.app/docs))

- [`text`](https://typst.app/docs/reference/text/text/): `number-width: "tabular"` is `tnum`; `features: ("tnum",)` also works; `number-type: "lining"|"old-style"`; `tracking`, `weight`. 0.15 validates `features` strictly (bad tags now error) and added variable fonts.
- [`table`](https://typst.app/docs/reference/model/table/): `fill: (x, y) => ...` for zebra rows, `stroke` as function or dictionary, `table.hline(start:, end:, stroke:)` overrides cell strokes, `table.header(repeat:)`, `table.footer`; default `inset` 5pt.
- [`page`](https://typst.app/docs/reference/layout/page/): settable `header`, `footer`, `background`, `foreground`; their content is invisible to assistive tech. `fill: auto` is transparent in PDF.
- [0.15 changelog](https://typst.app/docs/changelog/0.15.0/): baselines now kept in `box`, `block`, lists, which can silently shift layouts. `path` and `pattern` removed (`curve`, `tiling`).

**Liberation Sans and tnum** (inspected locally in `invoice-core/fonts/`, not a web page): digits 0-9 all advance 1139/2048 em, so they are tabular by default. The `tnum` tag is absent, so `number-width` changes nothing and does no harm.

## Pitfalls

- DIN 5008 ([Wikipedia](https://de.wikipedia.org/wiki/DIN_5008)): address field 32 mm (Form A) or 50 mm (Form B) from the top edge, 40 or 45 mm high; return line 8pt; left alignment line 2.5 cm; bank, USt-IdNr and register data usually in the footer; info block may sit right of the address. Verify fold marks against a primary source before coding.
- § 14 Abs. 4 UStG ([gesetze-im-internet.de](https://www.gesetze-im-internet.de/ustg_1980/__14.html)): names and addresses, Steuernummer or USt-IdNr, date, unique number, kind and quantity, time of supply, net by rate, rate and tax or exemption note. Keep all visible.
- Fonts: [Inter](https://github.com/rsms/inter) is OFL 1.1 with tabular numbers, but "Inter" is a Reserved Font Name. _(corrected: it also ships nine static weights, so the variable font is no drawback)_ Liberation is OFL ([repo](https://github.com/liberationfonts/liberation-fonts)). Source Sans 3, IBM Plex Sans, Noto Sans: OFL from memory, not fetched.
- Print [inferred]: tints lighter than about `luma(245)` may vanish; strokes under about 0.4pt print thin. Keep contrast independent of fills.

## Gap fill (after the source check)

Two fact-finders filled gaps the design rests on (same workflow). Each fact is labelled.

- DIN 5008 Form B, from letter-pro 3.0.0 [src/lib.typ](https://raw.githubusercontent.com/typst/packages/main/packages/preview/letter-pro/3.0.0/src/lib.typ) [source]. The address box is 45 mm from the top and 20 mm from the left, 85 × 45 mm, with a 5 mm sender line at 7 pt. The info block is at x = 125 mm, 75 mm wide, about 5 mm below the box top. The fold marks are at 105 and 210 mm and the hole mark at 148.5 mm, all at dx 5 mm. Wikipedia [DIN 5008](https://de.wikipedia.org/wiki/DIN_5008) says Form B is 50 mm from the top, which conflicts with letter-pro's 45 mm. The norm itself couldn't be opened. Today's template matches letter-pro (measured from the code).
- The Fluchtlinie is 25 mm from the left edge, per [Geschäftsbrief](https://de.wikipedia.org/wiki/Gesch%C3%A4ftsbrief) [source]. Today's body starts at 20 mm.
- typst-as-lib 0.18.0 `fonts()` takes several byte slices in one call (crate source `lib.rs:553-562`) [source]. Typst picks the closest weight in a family [inferred from `book.rs:138-153`], and 0.15 supports variable fonts ([v0.15.0 release](https://github.com/typst/typst/releases/tag/v0.15.0)) [source].
- Liberation Sans 2.1.5 has only Regular, Bold, Italic and BoldItalic, with no Medium or SemiBold [measured: tarball listing]. All candidate families are OFL 1.1 [measured: licence files]: Inter, Source Sans 3, IBM Plex Sans and Noto Sans. Each extra static TTF adds about its file size, 0.2 to 0.6 MB, to the binary [inferred]. IBM Plex is the smallest at about 0.2 MB per weight [measured].
