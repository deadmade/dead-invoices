use invoice_core::invoice::*;
use invoice_core::store::Store;
use std::path::PathBuf;

fn snapshot() -> SettingsSnapshot {
    SettingsSnapshot {
        sender: Sender {
            name: "Max Mustermann".into(),
            tax_number: "12/345/67890".into(),
            ..Sender::default()
        },
        tax_mode: TaxMode::SmallBusiness,
        payment_days: 7,
        logo_name: None,
    }
}
fn settings_with_next(n: &str) -> Settings {
    let s = snapshot();
    Settings {
        sender: s.sender,
        tax_mode: s.tax_mode,
        payment_days: s.payment_days,
        next_invoice_number: n.into(),
        output_folder: None,
        logo_name: None,
    }
}
fn printed_for(n: &str, printed_at: &str, name: &str, address: &str) -> PrintedInvoice {
    let d = Draft {
        customer: Customer {
            name: name.into(),
            address: address.into(),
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
    };
    let snap = snapshot();
    let (computed, _) = compute(&d, &snap);
    PrintedInvoice {
        draft: d,
        snapshot: snap,
        computed,
        printed_at: printed_at.into(),
    }
}
fn printed(n: &str, printed_at: &str) -> PrintedInvoice {
    printed_for(n, printed_at, "CRA-Team", "Hauptstr. 1\n79100 Freiburg")
}
fn db() -> (tempfile::TempDir, PathBuf) {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("dead-invoices.db");
    (dir, path)
}
fn numbers(store: &Store) -> Vec<String> {
    store
        .printed_invoices()
        .unwrap()
        .into_iter()
        .map(|p| p.computed.invoice_number)
        .collect()
}

#[test]
fn settings_round_trip_and_start_empty() {
    let (_dir, path) = db();
    let store = Store::open(&path).unwrap();
    assert_eq!(store.settings(), Ok(None));
    let s = settings_with_next("2026-004");
    store.save_settings(&s).unwrap();
    drop(store);
    assert_eq!(Store::open(&path).unwrap().settings(), Ok(Some(s)));
}
#[test]
fn printed_invoices_newest_first_and_replaced_on_edit() {
    let (_dir, path) = db();
    let store = Store::open(&path).unwrap();
    store
        .record_print(&printed("2026-001", "2026-12-01T10:00:00Z"), None, None)
        .unwrap();
    store
        .record_print(&printed("2026-002", "2026-12-02T10:00:00Z"), None, None)
        .unwrap();
    assert_eq!(numbers(&store), ["2026-002", "2026-001"]);
    store
        .record_print(
            &printed("2026-005", "2026-12-03T10:00:00Z"),
            Some("2026-001"),
            None,
        )
        .unwrap();
    assert_eq!(numbers(&store), ["2026-005", "2026-002"]);
    assert_eq!(store.printed_invoice("2026-001"), Ok(None));
    assert_eq!(
        store
            .printed_invoice("2026-005")
            .unwrap()
            .unwrap()
            .printed_at,
        "2026-12-03T10:00:00Z"
    );
}
#[test]
fn a_taken_number_changes_nothing() {
    let (_dir, path) = db();
    let store = Store::open(&path).unwrap();
    store.save_settings(&settings_with_next("RE-002")).unwrap();
    store
        .record_print(&printed("RE-001", "2026-12-01T10:00:00Z"), None, None)
        .unwrap();
    let again = store.record_print(
        &printed("re-001", "2026-12-02T10:00:00Z"),
        None,
        Some("re-002"),
    );
    assert_eq!(
        again,
        Err("Die Nummer re-001 ist schon vergeben.".to_string())
    );
    assert_eq!(numbers(&store), ["RE-001"]);
    assert_eq!(
        store.settings().unwrap().unwrap().next_invoice_number,
        "RE-002"
    );
}
#[test]
fn record_print_counts_up_in_the_same_transaction() {
    let (_dir, path) = db();
    let store = Store::open(&path).unwrap();
    let next = || store.settings().unwrap().unwrap().next_invoice_number;
    store
        .save_settings(&settings_with_next("2026-004"))
        .unwrap();
    store
        .record_print(
            &printed("2026-004", "2026-12-01T10:00:00Z"),
            None,
            Some("2026-005"),
        )
        .unwrap();
    assert_eq!(next(), "2026-005");
    store
        .record_print(
            &printed("2026-004", "2026-12-02T10:00:00Z"),
            Some("2026-004"),
            None,
        )
        .unwrap();
    assert_eq!(next(), "2026-005");
    store
        .record_print(&printed("2026-006", "2026-12-03T10:00:00Z"), None, None)
        .unwrap();
    store
        .record_print(&printed("2026-007", "2026-12-04T10:00:00Z"), None, None)
        .unwrap();
    store
        .record_print(
            &printed("2026-005", "2026-12-05T10:00:00Z"),
            None,
            Some("2026-006"),
        )
        .unwrap();
    assert_eq!(next(), "2026-008");
}
#[test]
fn delete_removes_only_that_number() {
    let (_dir, path) = db();
    let store = Store::open(&path).unwrap();
    store
        .record_print(&printed("2026-002", "2026-12-01T10:00:00Z"), None, None)
        .unwrap();
    store
        .record_print(&printed("2026-005", "2026-12-02T10:00:00Z"), None, None)
        .unwrap();
    store.delete_printed_invoice("2026-002").unwrap();
    assert_eq!(numbers(&store), ["2026-005"]);
    assert_eq!(store.delete_printed_invoice("2026-999"), Ok(()));
    assert_eq!(numbers(&store), ["2026-005"]);
}
#[test]
fn customers_are_unique_by_name_with_newest_address() {
    let (_dir, path) = db();
    let store = Store::open(&path).unwrap();
    store
        .record_print(
            &printed_for("2026-001", "2026-12-01T10:00:00Z", "CRA-Team", "Alt 1"),
            None,
            None,
        )
        .unwrap();
    store
        .record_print(
            &printed_for("2026-002", "2026-12-02T10:00:00Z", "cra-team", "Neu 2"),
            None,
            None,
        )
        .unwrap();
    // Newest first would put Jugend Huisheim first; only the sort by name puts it last.
    store
        .record_print(
            &printed_for(
                "2026-003",
                "2026-12-03T10:00:00Z",
                "Jugend Huisheim",
                "Dorf 3",
            ),
            None,
            None,
        )
        .unwrap();
    let customer = |name: &str, address: &str| Customer {
        name: name.into(),
        address: address.into(),
        customer_number: String::new(),
    };
    assert_eq!(
        store.customers(),
        Ok(vec![
            customer("cra-team", "Neu 2"),
            customer("Jugend Huisheim", "Dorf 3")
        ])
    );
}
#[test]
fn logos_are_kept_by_content() {
    let (_dir, path) = db();
    let store = Store::open(&path).unwrap();
    let first = store.save_logo(b"png one", "PNG").unwrap();
    assert_eq!(store.save_logo(b"png one", "PNG"), Ok(first.clone()));
    let second = store.save_logo(b"png two", "png").unwrap();
    assert_ne!(first, second);
    assert!(
        first.starts_with("logo-") && first.ends_with(".png"),
        "{first}"
    );
    assert_eq!(store.logo(&first), Ok(b"png one".to_vec()));
    assert_eq!(store.logo(&second), Ok(b"png two".to_vec()));
}
#[test]
fn a_garbage_file_is_an_error_and_left_alone() {
    let (_dir, path) = db();
    std::fs::write(&path, b"not a database").unwrap();
    let err = Store::open(&path).err().unwrap();
    assert!(
        err.contains(&path.display().to_string()) && err.contains("kann nicht gelesen werden"),
        "{err}"
    );
    assert_eq!(std::fs::read(&path).unwrap(), b"not a database");
}
#[test]
fn a_newer_database_is_refused() {
    let (_dir, path) = db();
    drop(Store::open(&path).unwrap());
    let conn = rusqlite::Connection::open(&path).unwrap();
    conn.pragma_update(None, "user_version", 2).unwrap();
    drop(conn);
    let before = std::fs::read(&path).unwrap();
    let err = Store::open(&path).err().unwrap();
    assert!(
        err.contains(&path.display().to_string()) && err.contains("neueren Version"),
        "{err}"
    );
    assert_eq!(std::fs::read(&path).unwrap(), before);
    let conn = rusqlite::Connection::open(&path).unwrap();
    assert_eq!(
        conn.pragma_query_value(None, "user_version", |r| r.get::<_, i64>(0))
            .unwrap(),
        2
    );
}
