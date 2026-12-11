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
