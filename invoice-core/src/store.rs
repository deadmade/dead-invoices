//! The one SQLite file with the Settings, the printed invoices and the logos.

use crate::invoice::{Customer, PrintedInvoice, Settings, increment_number};
use rusqlite::{Connection, OptionalExtension, ffi, params};
use std::collections::HashSet;
use std::fmt::Display;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, MutexGuard, PoisonError};

const SCHEMA_V1: &str = "
CREATE TABLE settings (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL);
CREATE TABLE printed_invoices (invoice_number TEXT PRIMARY KEY COLLATE NOCASE, printed_at TEXT NOT NULL,
  invoice_date TEXT NOT NULL, customer_name TEXT NOT NULL, gross_cents INTEGER NOT NULL,
  data TEXT NOT NULL);
CREATE TABLE logos (name TEXT PRIMARY KEY, bytes BLOB NOT NULL);
PRAGMA user_version = 1;
";

fn fail(path: &Path, e: impl Display) -> String {
    format!("Fehler in der Datenbank {}: {e}", path.display())
}

/// FNV-1a 64 bit: stable across runs and Rust versions, unlike `DefaultHasher`.
fn fnv1a(bytes: &[u8]) -> u64 {
    bytes.iter().fold(0xcbf2_9ce4_8422_2325, |h, &b| {
        (h ^ u64::from(b)).wrapping_mul(0x0100_0000_01b3)
    })
}

/// One connection behind one lock, so every method takes `&self`.
pub struct Store {
    conn: Mutex<Connection>,
    path: PathBuf,
}

impl Store {
    /// Creates the file and schema when absent; never writes to a file it can't read or that is newer.
    pub fn open(path: &Path) -> Result<Store, String> {
        let unreadable = |_| {
            format!(
                "Die Datenbank {} kann nicht gelesen werden.",
                path.display()
            )
        };
        let mut conn = Connection::open(path).map_err(unreadable)?;
        // The first read: a file that isn't SQLite fails here, before anything is written.
        let version: i64 = conn
            .pragma_query_value(None, "user_version", |r| r.get(0))
            .map_err(unreadable)?;
        match version {
            0 => {
                let tx = conn.transaction().map_err(|e| fail(path, e))?;
                tx.execute_batch(SCHEMA_V1).map_err(|e| fail(path, e))?;
                tx.commit().map_err(|e| fail(path, e))?;
            }
            1 => {}
            _ => {
                return Err(format!(
                    "Die Datenbank {} stammt von einer neueren Version des Programms.",
                    path.display()
                ));
            }
        }
        Ok(Store {
            conn: Mutex::new(conn),
            path: path.to_path_buf(),
        })
    }

    // A panic while holding the lock leaves no open transaction (it rolls back on drop), so the connection is still sound.
    fn conn(&self) -> MutexGuard<'_, Connection> {
        self.conn.lock().unwrap_or_else(PoisonError::into_inner)
    }

    fn fail(&self, e: impl Display) -> String {
        fail(&self.path, e)
    }

    pub fn settings(&self) -> Result<Option<Settings>, String> {
        let data: Option<String> = self
            .conn()
            .query_row("SELECT data FROM settings WHERE id = 1", [], |r| r.get(0))
            .optional()
            .map_err(|e| self.fail(e))?;
        data.map(|d| serde_json::from_str(&d))
            .transpose()
            .map_err(|e| self.fail(e))
    }

    pub fn save_settings(&self, s: &Settings) -> Result<(), String> {
        let data = serde_json::to_string(s).map_err(|e| self.fail(e))?;
        self.conn()
            .execute(
                "INSERT OR REPLACE INTO settings (id, data) VALUES (1, ?1)",
                [data],
            )
            .map_err(|e| self.fail(e))?;
        Ok(())
    }

    /// Newest `printed_at` first.
    pub fn printed_invoices(&self) -> Result<Vec<PrintedInvoice>, String> {
        let conn = self.conn();
        let mut stmt = conn
            .prepare("SELECT data FROM printed_invoices ORDER BY printed_at DESC")
            .map_err(|e| self.fail(e))?;
        let rows = stmt
            .query_map([], |r| r.get::<_, String>(0))
            .map_err(|e| self.fail(e))?;
        rows.map(|d| serde_json::from_str(&d.map_err(|e| self.fail(e))?).map_err(|e| self.fail(e)))
            .collect()
    }

    pub fn printed_invoice(&self, invoice_number: &str) -> Result<Option<PrintedInvoice>, String> {
        let data: Option<String> = self
            .conn()
            .query_row(
                "SELECT data FROM printed_invoices WHERE invoice_number = ?1",
                [invoice_number],
                |r| r.get(0),
            )
            .optional()
            .map_err(|e| self.fail(e))?;
        data.map(|d| serde_json::from_str(&d))
            .transpose()
            .map_err(|e| self.fail(e))
    }

    /// Replaces `editing` by `inv` and counts up the next number, all or nothing.
    pub fn record_print(
        &self,
        inv: &PrintedInvoice,
        editing: Option<&str>,
        next_invoice_number: Option<&str>,
    ) -> Result<(), String> {
        let c = &inv.computed;
        let data = serde_json::to_string(inv).map_err(|e| self.fail(e))?;
        let mut conn = self.conn();
        let tx = conn.transaction().map_err(|e| self.fail(e))?;
        if let Some(old) = editing {
            tx.execute(
                "DELETE FROM printed_invoices WHERE invoice_number = ?1",
                [old],
            )
            .map_err(|e| self.fail(e))?;
        }
        tx.execute(
            "INSERT INTO printed_invoices (invoice_number, printed_at, invoice_date, customer_name, gross_cents, data)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![c.invoice_number, inv.printed_at, c.invoice_date, c.customer.name, c.gross_cents, data],
        )
        .map_err(|e| match e.sqlite_extended_error_code() {
            Some(ffi::SQLITE_CONSTRAINT_PRIMARYKEY | ffi::SQLITE_CONSTRAINT_UNIQUE) => {
                format!("Die Nummer {} ist schon vergeben.", c.invoice_number)
            }
            _ => self.fail(e),
        })?;
        if let Some(next) = next_invoice_number {
            let taken = |n: &str| {
                tx.query_row(
                    "SELECT EXISTS (SELECT 1 FROM printed_invoices WHERE invoice_number = ?1)",
                    [n],
                    |r| r.get::<_, bool>(0),
                )
            };
            let mut next = next.to_string();
            // `increment_number("")` is "", so an empty number would never stop counting.
            while !next.is_empty() && taken(&next).map_err(|e| self.fail(e))? {
                next = increment_number(&next);
            }
            tx.execute("UPDATE settings SET data = json_set(data, '$.next_invoice_number', ?1) WHERE id = 1", [next])
                .map_err(|e| self.fail(e))?;
        }
        tx.commit().map_err(|e| self.fail(e))
    }

    pub fn delete_printed_invoice(&self, invoice_number: &str) -> Result<(), String> {
        self.conn()
            .execute(
                "DELETE FROM printed_invoices WHERE invoice_number = ?1",
                [invoice_number],
            )
            .map_err(|e| self.fail(e))?;
        Ok(())
    }

    /// One per name ignoring case, as on the newest invoice, sorted by name.
    pub fn customers(&self) -> Result<Vec<Customer>, String> {
        let key = |c: &Customer| c.name.trim().to_lowercase();
        let mut seen = HashSet::new();
        let mut customers: Vec<Customer> = self
            .printed_invoices()?
            .into_iter()
            .map(|p| p.computed.customer)
            .filter(|c| seen.insert(key(c)))
            .collect();
        customers.sort_by_cached_key(key);
        Ok(customers)
    }

    /// Named by content and never overwritten or deleted, so old invoices keep their logo.
    pub fn save_logo(&self, bytes: &[u8], ext: &str) -> Result<String, String> {
        let name = format!("logo-{:016x}.{}", fnv1a(bytes), ext.to_lowercase());
        self.conn()
            .execute(
                "INSERT OR IGNORE INTO logos (name, bytes) VALUES (?1, ?2)",
                params![name, bytes],
            )
            .map_err(|e| self.fail(e))?;
        Ok(name)
    }

    pub fn logo(&self, name: &str) -> Result<Vec<u8>, String> {
        self.conn()
            .query_row("SELECT bytes FROM logos WHERE name = ?1", [name], |r| {
                r.get(0)
            })
            .optional()
            .map_err(|e| self.fail(e))?
            .ok_or_else(|| {
                format!(
                    "Das Logo {name} fehlt in der Datenbank {}.",
                    self.path.display()
                )
            })
    }
}
