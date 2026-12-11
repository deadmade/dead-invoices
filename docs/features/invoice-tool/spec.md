# Invoice tool: spec

## Summary

A small desktop app for a Kleinunternehmer to write invoices: his details live in Settings, each invoice is a customer,
a service date and a few line items, a live preview shows the finished page, and Print saves the PDF to his chosen
folder (the Desktop unless he changes it) and opens it. Past invoices can be reopened, corrected or copied. It installs
from one file on Windows (ARM and regular x64 PCs) and keeps itself up to date from GitHub.

## Problem

The user's brother writes his invoices from a Word template. Every invoice means fiddling with layout, retyping his own
details and the customer's address, and adding up totals by hand; columns get mixed up (the current sample has
quantity and unit swapped). The result looks inconsistent. He needs something that only asks for what changes between
invoices and always produces the same clean, correct page.

## Goals

- G1 An invoice for a returning customer takes about a minute: pick the customer, type the items, Print.
- G2 Every printed invoice contains what German law requires for his tax status, laid out cleanly and the same way
  every time.
- G3 He installs the app once from a single file, with nothing else to install, and it updates itself afterwards.
- G4 The app stays simple: one main screen, a history list and Settings.

## Non-goals

- E-invoices (ZUGFeRD / XRechnung): a plain PDF is allowed for a Kleinunternehmer; needed only if he leaves the
  scheme and invoices businesses.
- Accounting: tracking paid or unpaid invoices, reminders (Mahnungen), reports, tax exports.
- Quotes (Angebote), credit notes (Gutschriften), cancellations (Stornorechnungen) as separate document types.
- More than one user, sync between computers, cloud storage, backups of the app's data (the PDFs he sends are his
  record).
- Linux and macOS builds: the app is only shipped for Windows.
- Code signing: the installer is unsigned, and the README explains the one-time SmartScreen click-through.
- Languages other than German, currencies other than euro, VAT rates other than 19 %, discounts.
- Editing the invoice layout inside the app.

## Requirements

### P0

- **R1** Settings hold the sender once: name or business name, address, phone, email, the Steuernummer
  (Kleinunternehmer) or, in 19 % VAT mode, the Steuernummer or USt-IdNr (at least one), bank details (account
  holder, IBAN, BIC, bank name), payment term in days, the tax mode (Kleinunternehmer or 19 % VAT), the next invoice
  number, and the folder printed invoices go to (the Desktop by default, picked once with a folder picker).
  - Given a fresh install, when he opens the app, then it asks him to fill in Settings before he can print.
  - Given Settings are saved, when he restarts the app, then they are still there.
  - Given Kleinunternehmer mode and no Steuernummer, when he saves Settings, then he is asked for the Steuernummer,
    and the USt-IdNr field isn't shown.
  - Given 19 % VAT mode and neither Steuernummer nor USt-IdNr filled in, when he saves Settings, then he is asked for one.
- **R2** One screen to write an invoice: customer (name, address lines, optional customer number), invoice number,
  invoice date, service date with an optional end date, and line items with description (several lines allowed),
  quantity, unit and unit price.
  - Given a new invoice, when the screen opens, then the invoice date and service date are today and the invoice
    number is filled in as described in R10.
  - Given he fills in the optional end date, when the invoice is shown, then it reads as a service period
    ("Leistungszeitraum 01.11.2026 – 30.11.2026") instead of a single service date.
  - Given he types a quantity of `6` and a unit price of `20,00`, when he leaves the field, then the line shows
    `120,00 €`.
  - Given he adds, removes or reorders lines, when he looks at the totals, then they match the lines.
- **R3** Totals follow the tax mode from Settings, to the cent.
  - Given Kleinunternehmer mode, when the invoice is shown, then it has one total, no VAT line, and the note
    "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmerregelung)."
  - Given 19 % VAT mode, when the invoice is shown, then it has net total, 19 % Umsatzsteuer and gross total, and
    net plus VAT equals gross exactly.
- **R4** Print saves the invoice as a PDF in the folder from Settings and opens it in his PDF viewer, without asking
  where to save.
  - Given a complete invoice, when he presses Print, then `Rechnung <number>.pdf` appears in that folder and opens; by
    default that is his Desktop, also a Desktop that Windows has moved into OneDrive.
  - Given a file with that name is already there, when he presses Print, then the app asks before replacing it.
  - Given a required field is empty (customer name, customer address, at least one line), when he presses Print, then nothing is saved
    and the empty field is pointed out.
- **R5** A live preview shows exactly the page that Print will produce.
  - Given he types in any field, when he pauses, then the preview shows the change within about a second.
- **R6** One Windows installer contains everything: the app, Typst, the layout and the fonts; there is one for ARM
  PCs and one for regular x64 PCs.
  - Given a Windows 11 computer, ARM or x64, without internet, when he installs the matching installer and prints,
    then it works with nothing else installed.
  - Given an update, when it installs, then each PC gets the build for its own processor.
- **R7** The app updates itself from the project's GitHub Releases.
  - Given a newer release exists, when he starts the app with internet, then it offers the update, and on yes it
    installs it and restarts.
  - Given no internet, when he starts the app, then it starts normally without an error.
  - Given an update, when the app restarts, then his Settings and past invoices are still there.

### P1

- **R8** History: printed invoices are kept complete (his sender details, tax mode, lines and totals as printed) and
  listed, newest first, with number, date, customer and total.
  - Given he opens a past invoice and changed his Settings since, when he presses Print, then he gets the same PDF
    as before.
  - Given he opens a past invoice, corrects a line and presses Print, then the history entry under that number is
    replaced, not duplicated.
  - Given he deletes a past invoice, when he confirms, then it is gone from the history; the PDF stays where it is.
  - Given he presses Copy on a past invoice, when the new invoice opens, then it has the same customer and lines,
    today's dates and the next free number.
- **R9** Customers from past invoices are suggested while he types a customer name.
  - Given he printed an invoice for "CRA-Team", when he types "CRA" in a new invoice, then picking the suggestion
    fills in the address and customer number.
- **R10** The invoice number comes from the "next invoice number" in Settings, which he sets once to where his
  numbering stands; after each new invoice is printed it counts up by one, and he can overwrite the number on any
  invoice or change the setting at any time.
  - Given the next number in Settings is 2026-004, when he starts a new invoice, then it gets 2026-004, and after he
    prints it the setting reads 2026-005.
  - Given he overwrites the number with 2027-001 and prints, when he starts the next one, then it gets 2027-002.
  - Given he corrects and reprints a past invoice, when he starts a new one, then the next number is unchanged.
  - Given he types a number that another printed invoice already has, when he presses Print, then nothing is
    printed and he is asked to choose another number.
- **R11** The payment block states the due date and the bank details, with the invoice number as the payment
  reference.
  - Given a 7-day term and invoice date 10.12.2026, when the invoice is shown, then it reads "bis zum 17.12.2026".

- **R14** The page follows the layout of his first sample: a return-address line above the recipient, positioned for
  a window envelope (DIN 5008), invoice number and dates, the line table, totals, payment text and a three-column
  footer with address, contact and tax numbers, and bank details; it also follows its look: black and grey, an
  Arial-like font, bold column headers, thin rules, the first line of each item and the gross total in bold.
  Layout replaced by docs/features/invoice-template-redesign (classic DIN 5008 letter); the structure above still holds.
  - Given a printed invoice folded into a DIN window envelope, when he looks at the envelope, then the full
    recipient address shows in the window.

### P2

- **R12** An optional logo from Settings appears at the top of the invoice.
  - Given he picks a PNG or SVG logo, when the invoice is shown, then the logo sits top right and the layout is
    otherwise unchanged.
- **R13** The app shows its version and the last update check in Settings.
  - Given he opens Settings, when he looks at the bottom, then he sees the version number.
