//! The desktop shell: opens the store, resolves the Desktop, opens printed PDFs and checks for updates; everything else is `invoice_core`.

use invoice_core::invoice::{
    Customer, Draft, HistoryEntry, PrintedInvoice, Settings, SettingsSnapshot,
};
use invoice_core::print::{PrintOutcome, PrintRequest};
use invoice_core::render::Renderer;
use invoice_core::store::Store;
use serde::Serialize;
use serde_json::{Value, json};
use std::path::PathBuf;
use std::sync::{Mutex, PoisonError};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_updater::{Update, UpdaterExt};
use time::format_description::well_known::Rfc3339;
use time::{Date, OffsetDateTime};

struct AppState {
    store: Store,
    renderer: Renderer,
}

/// The outcome of the update check at start, shown in the Settings footer; kept in memory only.
struct UpdateStatus(Mutex<String>);

#[derive(Serialize)]
struct PrintReply {
    #[serde(flatten)]
    outcome: PrintOutcome,
    opened: bool,
}

fn now_local() -> OffsetDateTime {
    OffsetDateTime::now_local().unwrap_or_else(|_| OffsetDateTime::now_utc())
}

fn today() -> Date {
    now_local().date()
}

fn current_settings(store: &Store) -> Result<Settings, String> {
    store
        .settings()?
        .ok_or_else(|| "Bitte zuerst die Einstellungen ausfüllen.".to_string())
}

fn require_printed(store: &Store, invoice_number: &str) -> Result<PrintedInvoice, String> {
    store
        .printed_invoice(invoice_number)?
        .ok_or_else(|| format!("Die Rechnung {invoice_number} gibt es nicht mehr."))
}

#[tauri::command]
async fn load_settings(state: State<'_, AppState>) -> Result<Option<Settings>, String> {
    state.store.settings()
}

#[tauri::command]
async fn save_settings(state: State<'_, AppState>, settings: Settings) -> Result<(), String> {
    state.store.save_settings(&settings)
}

#[tauri::command]
async fn pick_folder(app: AppHandle) -> Result<Option<String>, String> {
    let folder = app.dialog().file().blocking_pick_folder();
    folder
        .map(|f| {
            f.into_path()
                .map(|p| p.display().to_string())
                .map_err(|e| e.to_string())
        })
        .transpose()
}

#[tauri::command]
async fn pick_logo(app: AppHandle, state: State<'_, AppState>) -> Result<Option<String>, String> {
    let picked = app
        .dialog()
        .file()
        .add_filter("Bild", &["png", "jpg", "jpeg", "svg"])
        .blocking_pick_file();
    let Some(file) = picked else { return Ok(None) };
    let path = file.into_path().map_err(|e| e.to_string())?;
    let unreadable =
        |e: std::io::Error| format!("Das Logo {} kann nicht gelesen werden: {e}", path.display());
    if std::fs::metadata(&path).map_err(unreadable)?.len() > 5 * 1024 * 1024 {
        return Err(format!(
            "Das Logo {} ist zu groß (höchstens 5 MB).",
            path.display()
        ));
    }
    let bytes = std::fs::read(&path).map_err(unreadable)?;
    // A file Typst can't decode would break every preview and Print, so it's refused before it replaces the old logo.
    let snapshot = SettingsSnapshot {
        logo_name: Some(String::new()),
        ..SettingsSnapshot::default()
    };
    let (computed, _) = invoice_core::invoice::compute(&Draft::default(), &snapshot);
    if state.renderer.svg_pages(&computed, Some(&bytes)).is_err() {
        return Err(format!(
            "Das Logo {} kann nicht gelesen werden: kein gültiges Bild.",
            path.display()
        ));
    }
    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or_default();
    state.store.save_logo(&bytes, ext).map(Some)
}

#[tauri::command]
async fn new_draft(state: State<'_, AppState>) -> Result<Draft, String> {
    Ok(invoice_core::invoice::new_draft(
        &current_settings(&state.store)?,
        today(),
    ))
}

#[tauri::command]
async fn preview(
    state: State<'_, AppState>,
    draft: Draft,
    editing: Option<String>,
) -> Result<Value, String> {
    let snapshot = invoice_core::print::settings_snapshot_for(&state.store, editing.as_deref())?;
    let (computed, errors) = invoice_core::invoice::compute(&draft, &snapshot);
    let logo = snapshot
        .logo_name
        .as_deref()
        .map(|n| state.store.logo(n))
        .transpose()?;
    let pages = state.renderer.svg_pages(&computed, logo.as_deref())?;
    Ok(json!({ "computed": computed, "errors": errors, "pages": pages }))
}

#[tauri::command]
async fn print_invoice(
    app: AppHandle,
    state: State<'_, AppState>,
    draft: Draft,
    editing: Option<String>,
    overwrite_confirmed: bool,
) -> Result<PrintReply, String> {
    let output_folder = match state.store.settings()?.and_then(|s| s.output_folder) {
        Some(folder) => PathBuf::from(folder),
        None => app.path().desktop_dir().map_err(|e| e.to_string())?,
    };
    let now = OffsetDateTime::now_utc()
        .format(&Rfc3339)
        .map_err(|e| e.to_string())?;
    let req = PrintRequest {
        draft: &draft,
        editing: editing.as_deref(),
        output_folder: &output_folder,
        overwrite_confirmed,
        now: &now,
    };
    let outcome = invoice_core::print::print_invoice(&state.store, &state.renderer, req)?;
    // The PDF is written and recorded; failing to open it is reported in `opened`, never as an error.
    let opened = match &outcome {
        PrintOutcome::Printed { path } => app.opener().open_path(path, None::<&str>).is_ok(),
        _ => false,
    };
    Ok(PrintReply { outcome, opened })
}

#[tauri::command]
async fn history(state: State<'_, AppState>) -> Result<Vec<HistoryEntry>, String> {
    Ok(state
        .store
        .printed_invoices()?
        .iter()
        .map(PrintedInvoice::summary)
        .collect())
}

#[tauri::command]
async fn load_printed_invoice(
    state: State<'_, AppState>,
    invoice_number: String,
) -> Result<Draft, String> {
    Ok(require_printed(&state.store, &invoice_number)?.draft)
}

#[tauri::command]
async fn copy_printed_invoice(
    state: State<'_, AppState>,
    invoice_number: String,
) -> Result<Draft, String> {
    let from = require_printed(&state.store, &invoice_number)?;
    Ok(invoice_core::invoice::copy_draft(
        &from,
        &current_settings(&state.store)?,
        today(),
    ))
}

#[tauri::command]
async fn delete_printed_invoice(
    state: State<'_, AppState>,
    invoice_number: String,
) -> Result<(), String> {
    state.store.delete_printed_invoice(&invoice_number)
}

#[tauri::command]
async fn customers(state: State<'_, AppState>) -> Result<Vec<Customer>, String> {
    state.store.customers()
}

#[tauri::command]
async fn app_info(app: AppHandle) -> Value {
    let update_status = app
        .state::<UpdateStatus>()
        .0
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .clone();
    json!({ "version": app.package_info().version.to_string(), "update_status": update_status })
}

/// Asks GitHub for a newer version (the app's only network request) and offers to install it.
async fn check_for_update(app: AppHandle) {
    let checked: tauri_plugin_updater::Result<Option<Update>> =
        async { app.updater()?.check().await }.await;
    let status = match &checked {
        Ok(None) => {
            let now = now_local();
            format!("Aktuell (geprüft {:02}:{:02})", now.hour(), now.minute())
        }
        Ok(Some(update)) => format!("Update auf {} verfügbar", update.version),
        // Offline is normal: a failed check only shows in Settings, never as an error.
        Err(_) => "Nicht geprüft: keine Verbindung".to_string(),
    };
    *app.state::<UpdateStatus>()
        .0
        .lock()
        .unwrap_or_else(PoisonError::into_inner) = status;
    let Ok(Some(update)) = checked else { return };
    let main_window = app.get_webview_window("main").expect("main window");
    // This runs on an async runtime thread, never the main thread, so the dialog may block.
    let install = app
        .dialog()
        .message(format!(
            "Version {} ist verfügbar. Jetzt installieren?",
            update.version
        ))
        .title("Update verfügbar")
        .parent(&main_window)
        .buttons(MessageDialogButtons::OkCancelCustom(
            "Installieren".into(),
            "Später".into(),
        ))
        .blocking_show();
    // On Windows the plugin starts the passive installer and exits; the installer restarts the app.
    if !install {
        return;
    }
    if let Err(e) = update.download_and_install(|_, _| {}, || {}).await {
        eprintln!("Update auf {} fehlgeschlagen: {e}", update.version);
        *app.state::<UpdateStatus>()
            .0
            .lock()
            .unwrap_or_else(PoisonError::into_inner) =
            format!("Update auf {} fehlgeschlagen", update.version);
        app.dialog()
            .message(
                "Das Update konnte nicht installiert werden. Die bisherige Version läuft weiter.",
            )
            .title("Update fehlgeschlagen")
            .kind(MessageDialogKind::Error)
            .parent(&main_window)
            .blocking_show();
        return;
    }
    app.restart();
}

fn open_store(app: &tauri::App) -> Result<Store, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| {
        format!(
            "Der Ordner {} kann nicht angelegt werden: {e}",
            dir.display()
        )
    })?;
    Store::open(&dir.join("dead-invoices.db"))
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            app.manage(UpdateStatus(Mutex::new("–".to_string())));
            tauri::async_runtime::spawn(check_for_update(app.handle().clone()));
            match open_store(app) {
                Ok(store) => {
                    app.manage(AppState {
                        store,
                        renderer: Renderer::new(),
                    });
                }
                // Without managed state every command rejects; the dialog blocks, so it can't run on the main thread.
                Err(message) => {
                    let handle = app.handle().clone();
                    std::thread::spawn(move || {
                        handle
                            .dialog()
                            .message(message)
                            .kind(MessageDialogKind::Error)
                            .blocking_show();
                        handle.exit(1);
                    });
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_settings,
            save_settings,
            pick_folder,
            pick_logo,
            new_draft,
            preview,
            print_invoice,
            history,
            load_printed_invoice,
            copy_printed_invoice,
            delete_printed_invoice,
            customers,
            app_info
        ])
        .run(tauri::generate_context!())
        .expect("error while running the Tauri application");
}
