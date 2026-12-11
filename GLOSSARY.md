# dead-invoices

A desktop app a Kleinunternehmer uses to write invoices: his details once, the customer and items per invoice, a PDF out.

## Language

**Invoice** (Rechnung):
A numbered request for payment from the **Sender** to one **Customer**, listing **Line items** and their totals.
_Avoid_: Bill, document

**Sender** (Absender):
The person or business issuing every **Invoice**: name, address, contact, tax numbers and bank details, kept in **Settings**.
_Avoid_: Company, user, issuer

**Customer** (Kunde / Rechnungsempfänger):
The person or organization an **Invoice** is addressed to, with an optional customer number.
_Avoid_: Client, recipient, buyer

**Line item** (Position):
One row of an **Invoice**: description, quantity, unit and unit price; its total is quantity times unit price.
_Avoid_: Item, position, row, entry

**Tax mode**:
Whether the **Sender** charges VAT: small business (Kleinunternehmer, § 19 UStG, no VAT, with the exemption note) or 19 % VAT (net, VAT, gross).
_Avoid_: VAT setting, tax type

**Service date** (Leistungsdatum / Leistungszeitraum):
The date the work was done, or a period when an end date is given; distinct from the **Invoice** date.
_Avoid_: Delivery date, work date

**Invoice number** (Rechnungsnummer):
The unique identifier of an **Invoice**, taken from the next invoice number in **Settings**, which counts up by one with each new **Printed invoice**.
_Avoid_: ID, reference

**Draft**:
The **Invoice** being written in the form, before its **Print**; editing a **Printed invoice** loads it into the form as a Draft again.
_Avoid_: Unsaved invoice, open invoice

**Print** (Drucken):
Turning the current **Invoice** into a PDF in the **Output folder** and opening it; it does not involve a paper printer.
_Avoid_: Export, save, generate

**Printed invoice**:
An **Invoice** as it was at its last **Print**, kept complete in the **History** with its own copy of the **Sender** and **Tax mode**.
_Avoid_: Saved invoice, archived invoice

**History** (Verlauf):
The list of **Printed invoices**, newest first; a convenience, not the legal record (the sent PDFs are).
_Avoid_: Archive, database

**Output folder** (Speicherort):
The folder **Print** writes PDFs to, the Desktop unless changed in **Settings**.
_Avoid_: Save location, export folder

**Settings** (Einstellungen):
The **Sender**, **Tax mode**, payment term, **Output folder** and other values set once and used for every new **Invoice**.
_Avoid_: Preferences, config

**Settings snapshot**:
The copy of the **Sender**, **Tax mode**, payment term and logo stored with each **Printed invoice**, so changing **Settings** later doesn't change it.
_Avoid_: Saved settings, old settings

**Theme** (Design):
Whether the window is drawn light or dark; kept by the window alone, never in **Settings** or a **Settings snapshot**, and never on the **Invoice** or its PDF.
_Avoid_: Look, mode, palette, appearance
