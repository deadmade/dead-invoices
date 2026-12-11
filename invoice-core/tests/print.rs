use invoice_core::invoice::*;
use invoice_core::print::*;
use invoice_core::render::Renderer;
use invoice_core::store::Store;
use std::path::{Path, PathBuf};

const NOW: &str = "2026-12-10T09:00:00Z";

fn settings_with_next(n: &str) -> Settings {
    Settings {
        sender: Sender {
            name: "Max Mustermann".into(),
            tax_number: "12/345/67890".into(),
            ..Sender::default()
        },
        tax_mode: TaxMode::SmallBusiness,
        payment_days: 7,
        next_invoice_number: n.into(),
        output_folder: None,
        logo_name: None,
    }
}
fn draft(n: &str) -> Draft {
    Draft {
        customer: Customer {
            name: "CRA-Team".into(),
            address: "Hauptstr. 1\n79100 Freiburg".into(),
            customer_number: String::new(),
        },
        invoice_number: n.into(),
        invoice_date: "2026-12-10".into(),
        service_from: "2026-12-01".into(),
        service_to: String::new(),
        lines: vec![DraftLine {
            description: "Abbau".into(),
            quantity: "6".into(),
            unit: "Std.".into(),
            unit_price: "20,00".into(),
        }],
    }
}
/// A store with Settings, a renderer, and the temporary folder holding the database and an empty `out`.
fn setup(next: &str) -> (tempfile::TempDir, Store, Renderer, PathBuf) {
    let dir = tempfile::tempdir().unwrap();
    let store = Store::open(&dir.path().join("dead-invoices.db")).unwrap();
    store.save_settings(&settings_with_next(next)).unwrap();
    let out = dir.path().join("out");
    std::fs::create_dir(&out).unwrap();
    (dir, store, Renderer::new(), out)
}
fn print(
    store: &Store,
    renderer: &Renderer,
    d: &Draft,
    editing: Option<&str>,
    out: &Path,
    overwrite_confirmed: bool,
) -> Result<PrintOutcome, String> {
    print_invoice(
        store,
        renderer,
        PrintRequest {
            draft: d,
            editing,
            output_folder: out,
            overwrite_confirmed,
            now: NOW,
        },
    )
}
fn next_number(store: &Store) -> String {
    store.settings().unwrap().unwrap().next_invoice_number
}
fn printed_count(store: &Store) -> usize {
    store.printed_invoices().unwrap().len()
}
fn pdf_names(out: &Path) -> Vec<String> {
    let mut names: Vec<String> = std::fs::read_dir(out)
        .unwrap()
        .map(|e| e.unwrap().file_name().to_string_lossy().into_owned())
        .collect();
    names.sort();
    names
}
fn printed_2026_004(out: &Path) -> PrintOutcome {
    PrintOutcome::Printed {
        path: out.join("Rechnung 2026-004.pdf").display().to_string(),
    }
}

#[test]
fn printing_a_new_invoice() {
    let (_dir, store, renderer, out) = setup("2026-004");
    assert_eq!(
        print(&store, &renderer, &draft("2026-004"), None, &out, false),
        Ok(printed_2026_004(&out))
    );
    assert!(
        std::fs::read(out.join("Rechnung 2026-004.pdf"))
            .unwrap()
            .starts_with(b"%PDF")
    );
    let row = store.printed_invoice("2026-004").unwrap().unwrap();
    assert_eq!(
        row.snapshot,
        SettingsSnapshot::from_settings(&settings_with_next("2026-004"))
    );
    assert_eq!(row.computed.gross_cents, 12000);
    assert_eq!(row.printed_at, NOW);
    assert_eq!(next_number(&store), "2026-005");
}
#[test]
fn invalid_drafts_write_nothing() {
    let (_dir, store, renderer, out) = setup("2026-004");
    let d = Draft {
        customer: Customer::default(),
        ..draft("2026-004")
    };
    let Ok(PrintOutcome::Invalid { errors }) = print(&store, &renderer, &d, None, &out, false)
    else {
        panic!("not Invalid")
    };
    assert!(
        errors.iter().any(|e| e.field == "customer.name"),
        "{errors:?}"
    );
    assert!(pdf_names(&out).is_empty());
    assert_eq!(printed_count(&store), 0);
    assert_eq!(next_number(&store), "2026-004");
}
#[test]
fn a_taken_number_is_refused() {
    let (_dir, store, renderer, out) = setup("2026-004");
    print(&store, &renderer, &draft("2026-004"), None, &out, false).unwrap();
    let pdf = std::fs::read(out.join("Rechnung 2026-004.pdf")).unwrap();
    let mut other = draft("2026-004");
    other.lines[0].description = "Aufbau".into();
    let again = print(&store, &renderer, &other, None, &out, true);
    assert_eq!(
        again,
        Ok(PrintOutcome::NumberTaken {
            invoice_number: "2026-004".into()
        })
    );
    assert_eq!(printed_count(&store), 1);
    assert_eq!(pdf_names(&out), ["Rechnung 2026-004.pdf"]);
    assert_eq!(
        std::fs::read(out.join("Rechnung 2026-004.pdf")).unwrap(),
        pdf
    );
}
#[test]
fn editing_onto_another_printed_number_is_refused() {
    let (_dir, store, renderer, out) = setup("2026-004");
    print(&store, &renderer, &draft("2026-004"), None, &out, false).unwrap();
    print(&store, &renderer, &draft("2026-005"), None, &out, false).unwrap();
    let pdf = std::fs::read(out.join("Rechnung 2026-004.pdf")).unwrap();
    let mut retyped = draft("2026-004");
    retyped.lines[0].description = "Aufbau".into();
    let again = print(&store, &renderer, &retyped, Some("2026-005"), &out, true);
    assert_eq!(
        again,
        Ok(PrintOutcome::NumberTaken {
            invoice_number: "2026-004".into()
        })
    );
    assert_eq!(printed_count(&store), 2);
    assert!(store.printed_invoice("2026-005").unwrap().is_some());
    assert_eq!(
        std::fs::read(out.join("Rechnung 2026-004.pdf")).unwrap(),
        pdf
    );
}
#[test]
fn an_existing_file_needs_consent() {
    let (_dir, store, renderer, out) = setup("2026-004");
    let target = out.join("Rechnung 2026-004.pdf");
    std::fs::write(&target, b"old").unwrap();
    let first = print(&store, &renderer, &draft("2026-004"), None, &out, false);
    assert_eq!(
        first,
        Ok(PrintOutcome::FileExists {
            path: target.display().to_string()
        })
    );
    assert_eq!(std::fs::read(&target).unwrap(), b"old");
    assert_eq!(printed_count(&store), 0);
    assert_eq!(next_number(&store), "2026-004");
    assert_eq!(
        print(&store, &renderer, &draft("2026-004"), None, &out, true),
        Ok(printed_2026_004(&out))
    );
    assert!(std::fs::read(&target).unwrap().starts_with(b"%PDF"));
}
#[test]
fn reprinting_keeps_the_snapshot_and_the_counter() {
    let (_dir, store, renderer, out) = setup("2026-004");
    print(&store, &renderer, &draft("2026-004"), None, &out, false).unwrap();
    let mut changed = settings_with_next("2026-010");
    changed.sender.name = "Erika Neu".into();
    store.save_settings(&changed).unwrap();
    let again = print(
        &store,
        &renderer,
        &draft("2026-004"),
        Some("2026-004"),
        &out,
        true,
    );
    assert_eq!(again, Ok(printed_2026_004(&out)));
    assert_eq!(
        store
            .printed_invoice("2026-004")
            .unwrap()
            .unwrap()
            .snapshot
            .sender
            .name,
        "Max Mustermann"
    );
    assert_eq!(next_number(&store), "2026-010");
    assert_eq!(printed_count(&store), 1);
}
#[test]
fn forbidden_characters_in_the_number() {
    assert_eq!(pdf_file_name("2026/004"), "Rechnung 2026-004.pdf");
    assert_eq!(pdf_file_name("a:b*?"), "Rechnung a-b--.pdf");
}
#[test]
fn an_unwritable_folder_or_locked_file_changes_nothing() {
    let (dir, store, renderer, out) = setup("2026-004");
    let missing = dir.path().join("missing");
    let err = print(&store, &renderer, &draft("2026-004"), None, &missing, false).unwrap_err();
    assert!(
        err.contains(&missing.display().to_string()) && err.contains("existiert nicht"),
        "{err}"
    );
    assert!(!missing.exists());
    assert_eq!(printed_count(&store), 0);
    assert_eq!(next_number(&store), "2026-004");

    // A directory with the PDF's name stands in for a PDF a viewer holds open.
    std::fs::create_dir(out.join("Rechnung 2026-004.pdf")).unwrap();
    let err = print(&store, &renderer, &draft("2026-004"), None, &out, true).unwrap_err();
    assert!(
        err.ends_with("Ist sie noch in einem anderen Programm geöffnet?"),
        "{err}"
    );
    assert_eq!(printed_count(&store), 0);
    assert_eq!(next_number(&store), "2026-004");
    assert_eq!(pdf_names(&out), ["Rechnung 2026-004.pdf"]);
    assert!(out.join("Rechnung 2026-004.pdf").is_dir());
}
#[test]
fn the_typed_number_is_trimmed() {
    let (_dir, store, renderer, out) = setup("2026-004");
    assert_eq!(
        print(&store, &renderer, &draft(" 2026-004 "), None, &out, false),
        Ok(printed_2026_004(&out))
    );
    assert_eq!(
        store
            .printed_invoice("2026-004")
            .unwrap()
            .unwrap()
            .draft
            .invoice_number,
        "2026-004"
    );
    assert_eq!(next_number(&store), "2026-005");
}
#[test]
fn no_settings_no_print() {
    let dir = tempfile::tempdir().unwrap();
    let store = Store::open(&dir.path().join("dead-invoices.db")).unwrap();
    let result = print(
        &store,
        &Renderer::new(),
        &draft("2026-004"),
        None,
        dir.path(),
        false,
    );
    assert_eq!(
        result,
        Err("Bitte zuerst die Einstellungen ausfüllen.".to_string())
    );
}
#[test]
fn the_logo_is_printed() {
    let (_dir, store, renderer, out) = setup("2026-004");
    print(&store, &renderer, &draft("2026-004"), None, &out, false).unwrap();
    let (_logo_dir, logo_store, _, logo_out) = setup("2026-004");
    let logo_name = logo_store
        .save_logo(include_bytes!("../../assets/icon.svg"), "svg")
        .unwrap();
    logo_store
        .save_settings(&Settings {
            logo_name: Some(logo_name),
            ..settings_with_next("2026-004")
        })
        .unwrap();
    assert_eq!(
        print(
            &logo_store,
            &renderer,
            &draft("2026-004"),
            None,
            &logo_out,
            false
        ),
        Ok(printed_2026_004(&logo_out))
    );
    let pdf = |out: &Path| std::fs::read(out.join("Rechnung 2026-004.pdf")).unwrap();
    assert!(
        pdf(&logo_out) != pdf(&out),
        "the PDF with the logo equals the one without"
    );
}
