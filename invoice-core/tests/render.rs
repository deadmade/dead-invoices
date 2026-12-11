use invoice_core::invoice::*;
use invoice_core::render::Renderer;

fn sample(mode: TaxMode, lines: usize) -> ComputedInvoice {
    let snapshot = SettingsSnapshot {
        sender: Sender {
            name: "Max Mustermann".into(),
            street: "Musterweg 2".into(),
            zip_city: "79100 Freiburg".into(),
            phone: "0761 123456".into(),
            email: "max@example.org".into(),
            tax_number: "12/345/67890".into(),
            iban: "DE02 1234 5678 9012 3456 78".into(),
            bic: "GENODEF1XXX".into(),
            bank_name: "Musterbank Freiburg".into(),
            ..Sender::default()
        },
        tax_mode: mode,
        payment_days: 7,
        logo_name: None,
    };
    let draft = Draft {
        customer: Customer {
            name: "Jugendverein Musterdorf".into(),
            address: "Frau Erika Beispiel\nHauptstr. 1\n79100 Freiburg".into(),
            customer_number: "1042".into(),
        },
        invoice_number: "2026-003".into(),
        invoice_date: "2026-12-10".into(),
        service_from: "2026-10-20".into(),
        service_to: "2026-10-22".into(),
        lines: (1..=lines)
            .map(|i| DraftLine {
                description: format!(
                    "Miete Veranstaltung {i}\n4x Akku LED Par; IP65\ninkl. Klemme und Safety"
                ),
                quantity: "2".into(),
                unit: "Stück".into(),
                unit_price: "120,00".into(),
            })
            .collect(),
    };
    let (computed, errors) = compute(&draft, &snapshot);
    assert!(errors.is_empty(), "{errors:?}");
    computed
}

#[test]
fn pdf_and_preview_for_both_tax_modes() {
    let r = Renderer::new();
    for mode in [TaxMode::SmallBusiness, TaxMode::Vat19] {
        let c = sample(mode, 3);
        let pdf = r.pdf(&c, None).unwrap();
        assert!(pdf.starts_with(b"%PDF"));
        assert!(pdf.windows(14).any(|w| w == b"LiberationSans"));
        assert_eq!(r.svg_pages(&c, None).unwrap().len(), 1);
        std::fs::create_dir_all("../target/render-samples").unwrap();
        std::fs::write(format!("../target/render-samples/{mode:?}.pdf"), pdf).unwrap();
    }
}
#[test]
fn long_invoices_break_onto_a_second_page() {
    let r = Renderer::new();
    let c = sample(TaxMode::Vat19, 40);
    assert!(r.svg_pages(&c, None).unwrap().len() >= 2);
    std::fs::create_dir_all("../target/render-samples").unwrap();
    std::fs::write(
        "../target/render-samples/long.pdf",
        r.pdf(&c, None).unwrap(),
    )
    .unwrap();
}
#[test]
fn markup_in_fields_is_printed_literally() {
    let mut c = sample(TaxMode::SmallBusiness, 1);
    c.lines[0].title = "#set page(fill: red) $x$ *fett* @ref <l> #panic()".into();
    c.customer.name = "#import \"x.typ\"".into();
    assert!(Renderer::new().pdf(&c, None).is_ok());
}
#[test]
fn logo_is_drawn_when_given() {
    let c = ComputedInvoice {
        has_logo: true,
        ..sample(TaxMode::SmallBusiness, 1)
    };
    let logo = include_bytes!("../../assets/icon.svg");
    assert!(Renderer::new().pdf(&c, Some(logo)).is_ok());
}
#[test]
fn writes_check_samples() {
    let dir = "../target/render-samples/check";
    std::fs::create_dir_all(dir).unwrap();
    let small = sample(TaxMode::SmallBusiness, 3);
    let mut long_values = sample(TaxMode::SmallBusiness, 2);
    long_values.customer.name =
        "Jugendverein Musterdorf-Oberkirchberg im Breisgau-Hochschwarzwald e. V.".into();
    long_values.customer.address = "z. Hd. Frau Dr. Erika Beispiel-Langname\nAbteilung Veranstaltungen\nHauptstraße 123a\n79100 Freiburg im Breisgau".into();
    long_values.lines[0].title = "Miete Beschallungsanlage mit zwei Topteilen, zwei Subwoofern, Mischpult und Funkmikrofonen".into();
    long_values.lines[1].unit = "Pauschale".into();
    long_values.lines[1].unit_price = "1.120,00 €".into();
    let mut no_email = sample(TaxMode::SmallBusiness, 1);
    no_email.sender.email = String::new();
    no_email.customer.customer_number = String::new();
    no_email.service_label = "Leistungsdatum".into();
    no_email.service_date = "22.10.2026".into();
    let with_logo = ComputedInvoice {
        has_logo: true,
        ..small.clone()
    };
    let wide: &[u8] = br##"<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80"><rect width="240" height="80" fill="#888"/></svg>"##;
    let square: &[u8] = include_bytes!("../../assets/icon.svg");
    let cases: [(&str, &ComputedInvoice, Option<&[u8]>); 7] = [
        ("small-business", &small, None),
        ("vat19", &sample(TaxMode::Vat19, 3), None),
        ("long", &sample(TaxMode::SmallBusiness, 14), None),
        ("long-values", &long_values, None),
        ("no-email", &no_email, None),
        ("logo-wide", &with_logo, Some(wide)),
        ("logo-square", &with_logo, Some(square)),
    ];
    let r = Renderer::new();
    for (name, c, logo) in cases {
        std::fs::write(format!("{dir}/{name}.pdf"), r.pdf(c, logo).unwrap()).unwrap();
    }
}
#[test]
fn empty_draft_renders_and_a_bad_logo_is_rejected() {
    // Mirrors the logo check in desktop/src/lib.rs: an empty draft with a logo set.
    let snapshot = SettingsSnapshot {
        logo_name: Some(String::new()),
        ..SettingsSnapshot::default()
    };
    let (c, _) = compute(&Draft::default(), &snapshot);
    assert!(c.has_logo);
    let r = Renderer::new();
    let logo = include_bytes!("../../assets/icon.svg");
    assert!(r.svg_pages(&c, Some(logo)).is_ok());
    assert!(r.svg_pages(&c, Some(b"not an image")).is_err());
    let c = ComputedInvoice {
        has_logo: false,
        ..c
    };
    assert!(r.svg_pages(&c, None).is_ok());
}
#[test]
fn long_invoice_fills_exactly_two_pages() {
    let c = sample(TaxMode::SmallBusiness, 14);
    assert_eq!(Renderer::new().svg_pages(&c, None).unwrap().len(), 2);
}
