//! Print: check the invoice, write the PDF, then record it and count up the next number.

use crate::invoice::{
    Draft, FieldError, PrintedInvoice, SettingsSnapshot, compute, increment_number,
};
use crate::render::Renderer;
use crate::store::Store;
use serde::Serialize;
use std::path::Path;

pub struct PrintRequest<'a> {
    pub draft: &'a Draft,
    /// The number of the printed invoice being edited; `None` for a new invoice.
    pub editing: Option<&'a str>,
    pub output_folder: &'a Path,
    pub overwrite_confirmed: bool,
    /// Stored as `printed_at`, as given.
    pub now: &'a str,
}

#[derive(Serialize, Debug, PartialEq)]
#[serde(tag = "kind")]
pub enum PrintOutcome {
    Printed { path: String },
    Invalid { errors: Vec<FieldError> },
    NumberTaken { invoice_number: String },
    FileExists { path: String },
}

/// The stored invoice's snapshot when editing, else the current Settings.
pub fn settings_snapshot_for(
    store: &Store,
    editing: Option<&str>,
) -> Result<SettingsSnapshot, String> {
    if let Some(printed) = editing
        .map(|n| store.printed_invoice(n))
        .transpose()?
        .flatten()
    {
        return Ok(printed.snapshot);
    }
    let settings = store
        .settings()?
        .ok_or("Bitte zuerst die Einstellungen ausfüllen.")?;
    Ok(SettingsSnapshot::from_settings(&settings))
}

/// `Rechnung <n>.pdf`, with characters Windows forbids in file names replaced by `-`.
pub fn pdf_file_name(invoice_number: &str) -> String {
    let safe: String = invoice_number
        .chars()
        .map(|c| {
            if c.is_control() || r#"<>:"/\|?*"#.contains(c) {
                '-'
            } else {
                c
            }
        })
        .collect();
    format!("Rechnung {safe}.pdf")
}

/// The database changes only after the PDF is written, so a failure leaves history and counter as they were.
pub fn print_invoice(
    store: &Store,
    renderer: &Renderer,
    req: PrintRequest,
) -> Result<PrintOutcome, String> {
    let snapshot = settings_snapshot_for(store, req.editing)?;
    let (computed, errors) = compute(req.draft, &snapshot);
    if !errors.is_empty() {
        return Ok(PrintOutcome::Invalid { errors });
    }
    let number = computed.invoice_number.clone();
    let taken = |n: &str| PrintOutcome::NumberTaken {
        invoice_number: n.to_string(),
    };
    if let Some(held) = store.printed_invoice(&number)?
        && !req
            .editing
            .is_some_and(|e| held.computed.invoice_number.eq_ignore_ascii_case(e))
    {
        return Ok(taken(&number));
    }
    let target = req.output_folder.join(pdf_file_name(&number));
    let path = target.display().to_string();
    if target.exists() && !req.overwrite_confirmed {
        return Ok(PrintOutcome::FileExists { path });
    }
    let logo = snapshot
        .logo_name
        .as_deref()
        .map(|n| store.logo(n))
        .transpose()?;
    let pdf = renderer.pdf(&computed, logo.as_deref())?;
    if !req.output_folder.is_dir() {
        return Err(format!(
            "Der Speicherort {} existiert nicht. Bitte in den Einstellungen einen anderen Ordner wählen.",
            req.output_folder.display()
        ));
    }
    std::fs::write(&target, pdf).map_err(|_| {
        format!("Die PDF konnte nicht gespeichert werden: {path}. Ist sie noch in einem anderen Programm geöffnet?")
    })?;
    let next = req.editing.is_none().then(|| increment_number(&number));
    let printed = PrintedInvoice {
        draft: Draft {
            invoice_number: number.clone(),
            ..req.draft.clone()
        },
        snapshot,
        computed,
        printed_at: req.now.to_string(),
    };
    // Only two Prints at once get here with a taken number (D13); the PDF written above then stays.
    match store.record_print(&printed, req.editing, next.as_deref()) {
        Err(e) if e == format!("Die Nummer {number} ist schon vergeben.") => Ok(taken(&number)),
        result => result.map(|()| PrintOutcome::Printed { path }),
    }
}
