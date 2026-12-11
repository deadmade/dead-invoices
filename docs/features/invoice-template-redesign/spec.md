# Invoice template redesign: spec

## Summary

The invoice PDF gets a calm, properly typeset layout: a DIN 5008 business letter in black and grey with a letterhead,
an info block beside the address, a clean line table and a compact total. Its content and the envelope window stay as
they are, in both tax modes, with or without a logo.

## Problem

The invoice is a formality for him, but today's page looks amateurish ("like a 3 year old played around in Word").
Without a logo, which is his usual case as a Kleinunternehmer, the top of the page is empty: the sender appears only in
a 7 pt return line and the footer. The single "Rechnungsbetrag" sits stranded between two full-width rules. The amount
column is headed "Netto" although he charges no VAT. The unit "Pauschale" runs into the price, prices are left-aligned,
and every block has the same weight, with random gaps between them. The current design was copied from his first Word
sample (invoice-tool spec R14, decision D7); this redesign replaces that design and keeps that structure's legal and
practical parts.

## Goals

- G1 Every invoice looks calm and professionally typeset: the most important facts (who, invoice number, total) stand
  out, and nothing looks improvised.
- G2 The Kleinunternehmer invoice without a logo looks as finished as any other.
- G3 Nothing legally required or practical is lost: every § 14 UStG detail, the window envelope fit and clean black and
  white printing.

## Non-goals

- Choosing colours, fonts or layout variants in the app, or editing the layout there.
- A new font: the page uses the embedded Liberation Sans Regular and Bold.
- An EPC payment QR code.
- E-invoices (ZUGFeRD, XRechnung).
- Any change to amounts, totals, invoice numbers or the history. The stored copy of each printed invoice only gains
  the three display texts the layout needs (amount column header, service date label and date).
- Keeping the old layout for past invoices: the app isn't in production yet, and printing one again gives the new
  layout.

## Requirements

### P0

- **R1** A letterhead at the top right names the sender, with or without a logo.
  - Given a Kleinunternehmer without a logo, when the invoice is shown, then the top right reads his name in large bold
    type, with his street, postcode and town, phone and e-mail in small grey type below it.
  - Given his phone or e-mail is empty, when the invoice is shown, then the letterhead leaves that item out without
    a gap or a stray separator.
- **R2** An info block beside the address lists the invoice's reference data as label and value pairs.
  - Given an invoice with customer number 1042 and a service period, when it is shown, then the block to the right of
    the address reads Rechnungsnummer (in bold), Kundennummer, Rechnungsdatum and Leistungszeitraum, with the labels
    in grey on the left and the values right-aligned.
  - Given no customer number, when the invoice is shown, then the Kundennummer row is left out.
  - Given a single service date, when the invoice is shown, then the row reads "Leistungsdatum" with that date.
- **R3** A title names the invoice with its number.
  - Given invoice 2026-003, when it is shown, then a bold title below the address area reads "Rechnung 2026-003".
- **R4** The line table is easy to read: one hairline between rows, readable column headers, numbers right-aligned.
  - Given any invoice, when it is shown, then the columns are Pos., Beschreibung, Menge, Einheit, Einzelpreis and the
    amount column, headed in sentence case at no less than 8.5 pt.
  - Given a line with the unit "Pauschale" and a price of 1.120,00 €, when it is shown, then unit, price and amount
    stand apart and every amount aligns on its right edge.
  - Given a line with details, when it is shown, then its first line is bold and the details follow in smaller grey
    type.
- **R5** The amount column's header matches the tax mode.
  - Given a Kleinunternehmer invoice, when it is shown, then the amount column is headed "Betrag".
  - Given a 19 % VAT invoice, when it is shown, then it is headed "Netto".
- **R6** The totals form one compact block under the amount column, and the final total stands out.
  - Given a Kleinunternehmer invoice, when it is shown, then "Rechnungsbetrag" and its amount sit right-aligned under
    the table on a rule, in bold, with nothing stranded across the page.
  - Given a 19 % VAT invoice, when it is shown, then "Gesamt (netto)" and "19 % Umsatzsteuer" sit above
    "Gesamt (brutto)", whose row is bold on a rule.
- **R7** The customer's address still shows in a DIN window envelope, and the page keeps its folding marks.
  - Given the printed invoice folded into a DIN window envelope, when he looks at it, then the return line and the full
    customer address show in the window.
  - Given any invoice, when it is printed, then the fold marks (105 and 210 mm) and the hole mark (148.5 mm) are at the
    left edge, and the body text starts 25 mm from the left edge.
- **R8** Every legally required detail stays on the page.
  - Given either tax mode, when the invoice is shown, then it carries the sender's name and address, the customer's name and address,
    the invoice number, invoice date, service date or period, each line's quantity, unit, unit price, description and
    amount, the totals, his Steuernummer or USt-IdNr, and his bank details.
  - Given a Kleinunternehmer invoice, when it is shown, then the § 19 UStG note appears in black at body size.
- **R9** The page uses black and grey only and prints cleanly in black and white.
  - Given the invoice printed on an office laser in black and white, when he looks at it, then every text and rule is
    visible and no area depends on a coloured or tinted fill.

### P1

- **R10** The closing reads as separate, calm statements.
  - Given a Kleinunternehmer invoice, when it is shown, then the § 19 note, the payment request and the thanks each
    stand as their own paragraph, with clear space between them.
- **R11** A long invoice reads well across pages.
  - Given an invoice with 14 lines, when it is shown, then it runs onto a second page, no line is split between the
    pages, the column headers repeat on page 2, and every page reads "Seite n von 2".
  - Given an invoice that fits on one page, when it is shown, then it carries no page number.
  - Given a page after the first, when it is shown, then a small running head names the sender and the invoice number.
- **R12** A logo sits in the letterhead without crowding it.
  - Given he chose a logo in Settings, when the invoice is shown, then the logo sits top right, his name and contact
    lines follow below it, and nothing reaches into the address field or the info block.
  - Given a tall or square logo, when the invoice is shown, then it is scaled down to fit the letterhead area.
- **R13** The footer carries his details on every page in three quiet columns.
  - Given any invoice, when it is shown, then under a thin rule the footer lists his name and address, then phone,
    e-mail and tax numbers, then bank, IBAN and BIC, in small grey type, on every page.

### P2

- **R14** Long values wrap instead of colliding.
  - Given a customer name of 45 characters, a four-line address and a line title wider than its column, when the
    invoice is shown, then each wraps within its own area and overlaps nothing.
