// Invoice layout after sample 1. Values are only ever placed as text, never evaluated.
#let inv = json(bytes(sys.inputs.data))
#let logo = sys.inputs.logo
#let s = inv.sender
#let grey = luma(90)

// Joins the non-empty lines with line breaks.
#let lines(..items) = items.pos().filter(l => l != "").join(linebreak())

#set document(title: "Rechnung " + inv.invoice_number)
#set text(font: "Liberation Sans", size: 10pt, lang: "de", hyphenate: false)
#set par(leading: 0.55em)
#set page(
  paper: "a4",
  margin: (top: 20mm, left: 20mm, right: 20mm, bottom: 38mm),
  // DIN 5008 fold marks at 105 and 210 mm, punch mark at 148.5 mm.
  background: {
    let mark(y, len) = place(top + left, dx: 5mm, dy: y, line(length: len, stroke: 0.4pt + grey))
    mark(105mm, 4mm)
    mark(148.5mm, 6mm)
    mark(210mm, 4mm)
  },
  footer-descent: 12mm,
  footer: {
    set text(7pt)
    grid(
      columns: (1fr, 1fr, 1fr),
      align: (left, center, right),
      lines(s.name, s.street, s.zip_city),
      stack(
        spacing: 2mm,
        lines(
          if s.phone != "" { "Tel.: " + s.phone } else { "" },
          if s.email != "" { "E-Mail: " + s.email } else { "" },
        ),
        lines(
          if s.tax_number != "" { "Steuernummer: " + s.tax_number } else { "" },
          if s.vat_id != "" { "USt-IdNr: " + s.vat_id } else { "" },
        ),
      ),
      lines(
        if s.bank_holder != "" { "Kontoinhaber: " + s.bank_holder } else { "" },
        s.bank_name,
        "IBAN: " + s.iban,
        "BIC: " + s.bic,
      ),
    )
  },
)

// First page head: logo top right, DIN 5008 form B address field 45 mm from the top, 20 mm from the left, 85 x 45 mm.
#block(height: 80mm, width: 100%, {
  if inv.has_logo and logo != none {
    place(top + right, context {
      let natural = measure(image(logo))
      let k = calc.min(60mm / natural.width, 35mm / natural.height)
      image(logo, width: natural.width * k)
    })
  }
  place(top + left, dy: 25mm, block(width: 85mm, height: 45mm, inset: (top: 5mm), {
    text(7pt, fill: grey, (s.name, s.street, s.zip_city).filter(l => l != "").join(" · "))
    v(4mm)
    set par(leading: 0.9em)
    lines(inv.customer.name, ..inv.customer.address.split("\n"))
  }))
})

#line(length: 100%, stroke: 0.5pt + grey)
#v(-0.4em)
#grid(
  columns: (1fr, auto),
  strong("Rechnung " + inv.invoice_number),
  align(right, lines(
    if inv.customer.customer_number != "" { "Kundennummer: " + inv.customer.customer_number } else { "" },
    "Rechnungsdatum: " + inv.invoice_date,
    if inv.service_label != "" { inv.service_label + ": " + inv.service_date } else { "" },
  )),
)

#v(12mm)
// A line never splits across pages.
#set table.cell(breakable: false)
#table(
  columns: (12mm, 16mm, 17mm, 22mm, 1fr, auto),
  stroke: none,
  inset: (x, _) => (left: 0pt, right: if x == 5 { 0pt } else { 6pt }, y: 4pt),
  align: (x, _) => if x == 5 { right } else { left },
  table.header(
    repeat: true,
    ..([Pos], [Anzahl], [Einheit], [Preis], [Beschreibung], [Netto]).map(strong),
    table.hline(stroke: 1pt),
  ),
  ..inv.lines.map(l => (
    str(l.pos),
    l.quantity,
    l.unit,
    l.unit_price,
    {
      strong(l.title)
      if l.details != "" {
        v(0.5em, weak: true)
        lines(..l.details.split("\n"))
      }
    },
    l.total,
  )).flatten(),
)

#v(6mm)
#block(breakable: false, {
  line(length: 100%, stroke: 1.5pt)
  v(-0.3em)
  grid(
    columns: (1fr, auto),
    align: (left, right),
    row-gutter: 0.6em,
    ..inv.totals.map(r => (
      strong(r.label + ":"),
      text(11pt, weight: if r.strong { "bold" } else { "regular" }, r.amount),
    )).flatten(),
  )
  v(4mm)
  line(length: 100%, stroke: 0.5pt)
})

#v(8mm)
#if inv.tax_note != none [
  #inv.tax_note
  #v(2mm)
]
Vielen Dank für Ihren Auftrag!
#v(2mm)
#inv.payment_text
