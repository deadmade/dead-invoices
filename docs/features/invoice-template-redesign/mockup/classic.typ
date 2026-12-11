// Classic DIN 5008 (form B) invoice in black and greys. Values are only ever placed as text, never evaluated.
#let inv = json(bytes(sys.inputs.data))
#let logo = sys.inputs.logo
#let s = inv.sender
#let small-business = inv.tax_note != none

// Greys: body black, secondary text, hairlines.
#let ink = luma(0)
#let muted = luma(85)
#let rule = luma(150)
#let hair = 0.4pt + rule

// Joins the non-empty items with the given separator (a line break by default).
#let join-set(items, sep: linebreak()) = {
  let xs = items.filter(l => l != "" and l != none)
  if xs.len() == 0 { "" } else { xs.join(sep) }
}
// Prefixes a label only when the value is set.
#let labeled(label, value) = if value != "" { label + " " + value } else { "" }
// Small grey letter-spaced caps for column and block labels.
#let caps(body) = text(7pt, fill: muted, tracking: 0.06em, upper(body))

#set document(title: "Rechnung " + inv.invoice_number)
#set text(font: "Liberation Sans", size: 10pt, lang: "de", hyphenate: false, fill: ink)
#set par(leading: 0.6em, spacing: 0.9em)
#set page(
  paper: "a4",
  margin: (top: 20mm, left: 25mm, right: 20mm, bottom: 36mm),
  // DIN 5008 fold marks at 105 and 210 mm, punch mark at 148.5 mm.
  background: {
    let mark(y, len) = place(top + left, dx: 5mm, dy: y, line(length: len, stroke: 0.4pt + muted))
    mark(105mm, 4mm)
    mark(148.5mm, 6mm)
    mark(210mm, 4mm)
  },
  // From page 2 on: a quiet running head.
  header: context if here().page() > 1 {
    set text(7.5pt, fill: muted)
    join-set((s.name, "Rechnung " + inv.invoice_number), sep: "  ·  ")
  },
  footer-descent: 8mm,
  footer: context {
    set text(7pt, fill: muted)
    set par(leading: 0.5em)
    let total = counter(page).final().first()
    if total > 1 {
      align(right, [Seite #here().page() von #total])
      v(1mm)
    }
    line(length: 100%, stroke: hair)
    v(1.5mm)
    grid(
      columns: (1fr, 1fr, 1fr),
      column-gutter: 6mm,
      join-set((s.name, s.street, s.zip_city)),
      join-set((
        labeled("Tel.", s.phone),
        s.email,
        labeled("Steuernummer", s.tax_number),
        labeled("USt-IdNr.", s.vat_id),
      )),
      join-set((
        s.bank_name,
        labeled("Kontoinhaber", s.bank_holder),
        "IBAN " + s.iban,
        labeled("BIC", s.bic),
      )),
    )
  },
)

// Letterhead, right-aligned: logo on top when given, then name and contact.
#let letterhead = {
  let with-logo = inv.has_logo and logo != none
  set align(right)
  set par(leading: 0.5em, spacing: 0pt)
  if with-logo {
    context {
      let natural = measure(image(logo))
      let k = calc.min(55mm / natural.width, 14mm / natural.height)
      image(logo, width: natural.width * k)
    }
    v(3mm)
  }
  text(if with-logo { 11pt } else { 15pt }, weight: "bold", tracking: 0.01em, s.name)
  v(if with-logo { 1.5mm } else { 2.5mm })
  text(8pt, fill: muted, join-set((
    join-set((s.street, s.zip_city), sep: " · "),
    join-set((labeled("Tel.", s.phone), s.email), sep: " · "),
  )))
}

// Info block: label/value pairs; the service text "Label: value" is split at its first colon.
#let info-rows = {
  let rows = (("Rechnungsnummer", inv.invoice_number),)
  if inv.customer.customer_number != "" { rows.push(("Kundennummer", inv.customer.customer_number)) }
  rows.push(("Rechnungsdatum", inv.invoice_date))
  if inv.service_text != "" {
    let parts = inv.service_text.split(": ")
    if parts.len() > 1 { rows.push((parts.first(), parts.slice(1).join(": "))) } else { rows.push(("", inv.service_text)) }
  }
  rows
}

// First page head. Origin is the top-left margin corner (25 mm, 20 mm).
#block(width: 100%, height: 73mm, {
  // Letterhead in the 45 mm header zone; with a logo it starts higher.
  place(top + right, dy: if inv.has_logo and logo != none { -8mm } else { 0mm }, letterhead)
  // DIN 5008 form B address field: 20 mm from the left, 45 mm from the top, 85 x 45 mm.
  place(top + left, dx: -5mm, dy: 25mm, block(width: 85mm, height: 45mm, inset: (left: 5mm, top: 4mm, right: 2mm), {
    box(
      width: 100%,
      stroke: (bottom: 0.3pt + rule),
      inset: (bottom: 1.2mm),
      text(6.5pt, fill: muted, join-set((s.name, s.street, s.zip_city), sep: " · ")),
    )
    v(3mm)
    set par(leading: 0.55em, spacing: 0pt)
    join-set((inv.customer.name, ..inv.customer.address.split("\n")))
  }))
  // Info block at 125 mm from the left, 50 mm from the top, ending at the right margin.
  place(top + left, dx: 100mm, dy: 30mm, block(width: 65mm, grid(
    columns: (auto, 1fr),
    column-gutter: 3mm,
    row-gutter: 2.2mm,
    align: (left + bottom, right + bottom),
    ..info-rows.map(((k, v)) => (text(8pt, fill: muted, k), text(9pt, v))).flatten(),
  )))
})

#text(16pt, weight: "bold", tracking: 0.01em)[Rechnung]
#v(5mm)

// Line items: hairlines only, numbers right-aligned, a row never splits across pages.
#set table.cell(breakable: false)
#{
  set text(9.5pt)
  let right-cols = (2, 4, 5)
  table(
    columns: (9mm, 1fr, auto, auto, auto, auto),
    stroke: none,
    inset: (x, _) => (
      left: if x == 0 { 0pt } else if x == 3 { 1.5mm } else { 3mm },
      right: 0pt,
      y: 2.4mm,
    ),
    align: (x, _) => if x in right-cols { right + top } else { left + top },
    table.header(
      repeat: true,
      ..("Pos.", "Beschreibung", "Menge", "Einheit", "Einzelpreis", if small-business { "Betrag" } else { "Netto" })
        .map(caps),
      table.hline(stroke: 0.6pt + ink),
    ),
    ..inv
      .lines
      .map(l => (
        text(fill: muted, str(l.pos)),
        {
          text(weight: "bold", l.title)
          if l.details != "" {
            v(1.2mm, weak: true)
            text(8.5pt, fill: muted, join-set(l.details.split("\n")))
          }
        },
        l.quantity,
        l.unit,
        l.unit_price,
        l.total,
      ) + (table.hline(stroke: hair),))
      .flatten(),
  )
}

// Totals, right-aligned under the amount column; the final row sits on a black rule.
#v(1mm)
#align(right, block(width: 75mm, breakable: false, grid(
  columns: (1fr, auto),
  inset: (x: 0pt, y: 1.6mm),
  align: (left, right),
  ..inv
    .totals
    .map(r => if r.strong {
      (
        grid.hline(stroke: 0.8pt + ink),
        grid.cell(inset: (top: 2.4mm, bottom: 1.6mm), text(10.5pt, weight: "bold", r.label)),
        grid.cell(inset: (top: 2.4mm, bottom: 1.6mm), text(10.5pt, weight: "bold", r.amount)),
      )
    } else {
      (text(9.5pt, fill: muted, r.label), text(9.5pt, r.amount))
    })
    .flatten(),
)))

// Closing: tax note, payment request and thanks as one calm paragraph group.
#v(9mm)
#block(breakable: false, width: 100%, {
  set text(9.5pt)
  set par(leading: 0.6em, spacing: 1em)
  if small-business { par(inv.tax_note) }
  if inv.payment_text != "" { par(inv.payment_text) }
  par[Vielen Dank für Ihren Auftrag!]
})
