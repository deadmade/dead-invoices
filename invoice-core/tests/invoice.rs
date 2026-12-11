use invoice_core::invoice::*;
#[test]
fn amounts_parse_german_and_plain() {
    assert_eq!(parse_amount("20"), Ok(2000));
    assert_eq!(parse_amount("20,5"), Ok(2050));
    assert_eq!(parse_amount("1.234,50"), Ok(123450));
    assert_eq!(parse_amount("20.50"), Ok(2050));
    assert_eq!(parse_amount("1.234"), Ok(123400));
    assert_eq!(parse_amount("0.50"), Ok(50));
    assert_eq!(parse_amount(" 20 € "), Ok(2000));
    for bad in [
        "",
        "-5",
        "abc",
        "1,234",
        "2,,0",
        "0.125",
        ".5",
        "1234.567",
        "99999999999999999999",
    ] {
        assert!(parse_amount(bad).is_err(), "{bad}");
    }
}
#[test]
fn quantities_parse_to_hundredths() {
    assert_eq!(parse_quantity("6"), Ok(600));
    assert_eq!(parse_quantity("1,5"), Ok(150));
    assert_eq!(parse_quantity("0,25"), Ok(25));
    assert!(parse_quantity("-1").is_err());
}
#[test]
fn euro_and_quantity_formatting() {
    assert_eq!(format_eur(123450), "1.234,50 €");
    assert_eq!(format_eur(0), "0,00 €");
    assert_eq!(format_eur(100_000_000), "1.000.000,00 €");
    assert_eq!(format_quantity(600), "6");
    assert_eq!(format_quantity(150), "1,5");
    assert_eq!(format_quantity(125), "1,25");
}
#[test]
fn numbers_count_up_in_their_trailing_digits() {
    assert_eq!(increment_number("2026-004"), "2026-005");
    assert_eq!(increment_number("2026-009"), "2026-010");
    assert_eq!(increment_number("2026-999"), "2026-1000");
    assert_eq!(increment_number("RE-0099"), "RE-0100");
    assert_eq!(increment_number("17"), "18");
    assert_eq!(increment_number("ABC"), "ABC1");
    assert_eq!(increment_number(""), "");
}

fn snapshot(mode: TaxMode) -> SettingsSnapshot {
    SettingsSnapshot {
        sender: Sender {
            name: "Max Mustermann".into(),
            street: "Musterweg 2".into(),
            zip_city: "79100 Freiburg".into(),
            iban: "DE02 1234 5678 9012 3456 78".into(),
            tax_number: "12/345/67890".into(),
            ..Sender::default()
        },
        tax_mode: mode,
        payment_days: 7,
        logo_name: None,
    }
}
fn draft(lines: &[(&str, &str, &str, &str)]) -> Draft {
    Draft {
        customer: Customer {
            name: "CRA-Team".into(),
            address: "Hauptstr. 1\n79100 Freiburg".into(),
        },
        invoice_number: "2026-003".into(),
        invoice_date: "2026-12-10".into(),
        lines: lines
            .iter()
            .map(|(d, q, u, p)| DraftLine {
                description: (*d).into(),
                quantity: (*q).into(),
                unit: (*u).into(),
                unit_price: (*p).into(),
            })
            .collect(),
    }
}
fn settings_with_next(n: &str) -> Settings {
    let s = snapshot(TaxMode::SmallBusiness);
    Settings {
        sender: s.sender,
        tax_mode: s.tax_mode,
        payment_days: s.payment_days,
        next_invoice_number: n.into(),
        output_folder: None,
        logo_name: None,
    }
}
fn printed(n: &str, date: &str) -> PrintedInvoice {
    let mut d = draft(&[("Abbau", "6", "Std.", "20,00")]);
    d.invoice_number = n.into();
    d.invoice_date = date.into();
    let snap = snapshot(TaxMode::SmallBusiness);
    let (computed, _) = compute(&d, &snap);
    PrintedInvoice {
        draft: d,
        snapshot: snap,
        computed,
        printed_at: "2026-01-01T00:00:00Z".into(),
    }
}

#[test]
fn small_business_has_one_total_and_the_note() {
    let (c, errs) = compute(
        &draft(&[("Abbau Kalender-Party\nFessenheim", "6", "Std.", "20,00")]),
        &snapshot(TaxMode::SmallBusiness),
    );
    assert!(errs.is_empty());
    assert_eq!(c.lines[0].total, "120,00 €");
    assert_eq!(c.lines[0].title, "Abbau Kalender-Party");
    assert_eq!(c.lines[0].details, "Fessenheim");
    assert_eq!(
        c.totals,
        vec![TotalRow {
            label: "Rechnungsbetrag".into(),
            amount: "120,00 €".into(),
            strong: true
        }]
    );
    assert_eq!(c.gross_cents, 12000);
    assert_eq!(
        c.tax_note.as_deref(),
        Some("Gemäß § 19 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmerregelung).")
    );
    assert_eq!(c.amount_header, "Betrag");
}
#[test]
fn tax_modes_keep_their_stored_names() {
    assert_eq!(
        serde_json::to_string(&TaxMode::SmallBusiness).unwrap(),
        "\"kleinunternehmer\""
    );
    assert_eq!(serde_json::to_string(&TaxMode::Vat19).unwrap(), "\"vat19\"");
    assert_eq!(
        serde_json::from_str::<TaxMode>("\"kleinunternehmer\"").unwrap(),
        TaxMode::SmallBusiness
    );
    assert_eq!(
        serde_json::from_str::<TaxMode>("\"vat19\"").unwrap(),
        TaxMode::Vat19
    );
}
#[test]
fn vat19_net_plus_vat_is_gross() {
    let (c, _) = compute(
        &draft(&[("Miete", "1", "Stück", "120,00")]),
        &snapshot(TaxMode::Vat19),
    );
    let rows: Vec<_> = c
        .totals
        .iter()
        .map(|r| (r.label.as_str(), r.amount.as_str(), r.strong))
        .collect();
    assert_eq!(
        rows,
        vec![
            ("Gesamt (netto)", "120,00 €", false),
            ("19 % Umsatzsteuer", "22,80 €", false),
            ("Gesamt (brutto)", "142,80 €", true)
        ]
    );
    assert_eq!(c.gross_cents, 14280);
    assert_eq!(c.tax_note, None);
    assert_eq!(c.amount_header, "Netto");
}
#[test]
fn rounding_is_half_up_per_line_then_on_vat() {
    // 1,5 × 0,33 € = 0,495 → 0,50 €; 0,50 × 19 % = 0,095 → 0,10 €
    let (c, _) = compute(
        &draft(&[("A", "1,5", "Std.", "0,33")]),
        &snapshot(TaxMode::Vat19),
    );
    assert_eq!(c.lines[0].total, "0,50 €");
    assert_eq!(c.totals[1].amount, "0,10 €");
}
#[test]
fn due_date_and_payment_text() {
    let (c, _) = compute(
        &draft(&[("A", "1", "Std.", "10")]),
        &snapshot(TaxMode::SmallBusiness),
    );
    assert_eq!(c.due_date, "17.12.2026");
    assert_eq!(
        c.payment_text,
        "Bitte überweisen Sie den Rechnungsbetrag innerhalb von 7 Tagen, bis zum 17.12.2026, auf untenstehendes Konto. Verwendungszweck: Rechnung 2026-003"
    );
}
#[test]
fn errors_name_the_field_and_empty_lines_are_ignored() {
    let mut d = draft(&[("A", "x", "Std.", "10"), ("", "", "", "")]);
    d.customer.name.clear();
    d.customer.address = " ".into();
    d.invoice_number = " 2026-003 ".into();
    d.invoice_date.clear();
    let mut no_tax_id = snapshot(TaxMode::SmallBusiness);
    no_tax_id.sender.tax_number.clear();
    let (c, errs) = compute(&d, &no_tax_id);
    let fields: Vec<_> = errs.iter().map(|e| e.field.as_str()).collect();
    assert_eq!(
        fields,
        vec![
            "sender.tax_number",
            "customer.name",
            "customer.address",
            "invoice_date",
            "lines.0.quantity"
        ]
    );
    assert_eq!(c.invoice_number, "2026-003"); // trimmed
    let (_, errs) = compute(
        &draft(&[("", "", "", "")]),
        &snapshot(TaxMode::SmallBusiness),
    );
    assert_eq!(errs[0].field, "lines");
}
#[test]
fn new_and_copied_drafts() {
    let s = settings_with_next("2026-004");
    let today = time::macros::date!(2026 - 12 - 10);
    let n = new_draft(&s, today);
    assert_eq!(
        (n.invoice_number.as_str(), n.invoice_date.as_str()),
        ("2026-004", "2026-12-10")
    );
    let old = printed("2026-001", "2025-01-05");
    let c = copy_draft(&old, &s, today);
    assert_eq!(c.customer, old.draft.customer);
    assert_eq!(c.lines, old.draft.lines);
    assert_eq!(
        (c.invoice_number.as_str(), c.invoice_date.as_str()),
        ("2026-004", "2026-12-10")
    );
}
#[test]
fn history_entries_read_the_stored_totals() {
    let mut p = printed("2026-001", "2026-01-05");
    p.computed.totals = vec![TotalRow {
        label: "Rechnungsbetrag".into(),
        amount: "99,99 €".into(),
        strong: true,
    }];
    let entry = HistoryEntry {
        invoice_number: "2026-001".into(),
        invoice_date: "05.01.2026".into(),
        customer_name: "CRA-Team".into(),
        total: "99,99 €".into(), // not recomputed from the draft
    };
    assert_eq!(p.summary(), entry);
}
#[test]
fn invoices_have_no_service_date() {
    let mut d = new_draft(
        &settings_with_next("2026-003"),
        time::macros::date!(2026 - 12 - 10),
    );
    d.customer = draft(&[]).customer;
    d.lines = draft(&[("A", "1", "Std.", "10")]).lines;
    let (c, errors) = compute(&d, &snapshot(TaxMode::Vat19));
    assert_eq!(errors, vec![]);
    assert!(!serde_json::to_string(&c).unwrap().contains("Leistungs"));
    assert!(!include_str!("../templates/invoice.typ").contains("Leistungs"));
}
#[test]
fn a_printed_invoice_with_a_service_date_still_loads() {
    let p: PrintedInvoice = serde_json::from_str(
        r#"{"draft":{"invoice_number":"2026-003","service_from":"2026-10-20","service_to":""},
            "computed":{"invoice_number":"2026-003","service_label":"Leistungsdatum","service_date":"20.10.2026"}}"#,
    )
    .unwrap();
    assert_eq!(
        (
            p.draft.invoice_number.as_str(),
            p.computed.invoice_number.as_str()
        ),
        ("2026-003", "2026-003")
    );
}
#[test]
fn invoices_have_no_customer_number() {
    let (c, _) = compute(
        &draft(&[("A", "1", "Std.", "10")]),
        &snapshot(TaxMode::Vat19),
    );
    assert_eq!(
        serde_json::to_value(&c.customer).unwrap(),
        serde_json::json!({"name": "CRA-Team", "address": "Hauptstr. 1\n79100 Freiburg"})
    );
    assert!(!include_str!("../templates/invoice.typ").contains("Kundennummer"));
}
#[test]
fn a_printed_invoice_with_a_customer_number_still_loads() {
    let p: PrintedInvoice = serde_json::from_str(
        r#"{"draft":{"customer":{"name":"Braun","address":"Am Markt 3","customer_number":"K-3"}},
            "computed":{"customer":{"name":"Braun","address":"Am Markt 3","customer_number":"K-3"}}}"#,
    )
    .unwrap();
    let braun = Customer {
        name: "Braun".into(),
        address: "Am Markt 3".into(),
    };
    assert_eq!((&p.draft.customer, &p.computed.customer), (&braun, &braun));
}
