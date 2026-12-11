//! Amounts, quantities, invoice numbers and the invoice model with its totals.

use serde::{Deserialize, Serialize};
use time::{Date, Duration, format_description::FormatItem, macros::format_description};

const INVALID: &str = "Ungültiger Betrag";
const TOO_LARGE: &str = "Betrag ist zu groß";

/// Parses a German or plain amount ("1.234,50", "20.50", "20 €") into cents.
pub fn parse_amount(input: &str) -> Result<i64, String> {
    let s = input.trim().trim_end_matches('€').trim();
    if s.is_empty() {
        return Err("Betrag fehlt".into());
    }
    if !s
        .chars()
        .all(|c| c.is_ascii_digit() || c == '.' || c == ',')
    {
        return Err(INVALID.into());
    }
    let (int, frac) = match s.split_once(',') {
        Some((int, frac)) => (int, frac),
        None => match s.rsplit_once('.') {
            // A single dot followed by one or two digits is a decimal mark.
            Some((int, frac)) if !int.contains('.') && matches!(frac.len(), 1 | 2) => (int, frac),
            _ => (s, ""),
        },
    };
    // At most two decimals; a comma with nothing after it is refused.
    let bad_frac = frac.len() > 2 || (s.contains(',') && frac.is_empty());
    if bad_frac || int.is_empty() || !frac.chars().all(|c| c.is_ascii_digit()) {
        return Err(INVALID.into());
    }
    let groups: Vec<&str> = int.split('.').collect();
    let first = groups[0];
    let grouped = groups.len() > 1;
    let shape_ok = !first.is_empty()
        && (!grouped || (first.len() <= 3 && first != "0"))
        && groups[1..].iter().all(|g| g.len() == 3)
        && groups.iter().all(|g| g.chars().all(|c| c.is_ascii_digit()));
    if !shape_ok {
        return Err(INVALID.into());
    }
    let whole: i64 = groups
        .concat()
        .parse()
        .map_err(|_| String::from(TOO_LARGE))?;
    let frac_cents: i64 = match frac.len() {
        0 => 0,
        1 => frac.parse::<i64>().unwrap_or(0) * 10,
        _ => frac.parse().unwrap_or(0),
    };
    whole
        .checked_mul(100)
        .and_then(|c| c.checked_add(frac_cents))
        .ok_or_else(|| TOO_LARGE.into())
}

/// Parses a quantity into hundredths, by the same rules as `parse_amount`.
pub fn parse_quantity(input: &str) -> Result<i64, String> {
    parse_amount(input)
}

/// Formats cents as `1.234,50 €`.
pub fn format_eur(cents: i64) -> String {
    let int = (cents / 100).to_string();
    let mut grouped = String::new();
    for (i, c) in int.chars().enumerate() {
        if i > 0 && (int.len() - i) % 3 == 0 {
            grouped.push('.');
        }
        grouped.push(c);
    }
    format!("{grouped},{:02} €", cents % 100)
}

/// Formats hundredths as `6`, `1,5` or `1,25`.
pub fn format_quantity(hundredths: i64) -> String {
    let (whole, frac) = (hundredths / 100, hundredths % 100);
    match frac {
        0 => whole.to_string(),
        f if f % 10 == 0 => format!("{whole},{}", f / 10),
        f => format!("{whole},{f:02}"),
    }
}

/// Adds one to the trailing digits, keeping their width unless it overflows.
pub fn increment_number(number: &str) -> String {
    if number.is_empty() {
        return String::new();
    }
    let split = number.trim_end_matches(|c: char| c.is_ascii_digit()).len();
    let (prefix, digits) = number.split_at(split);
    if digits.is_empty() {
        return format!("{prefix}1");
    }
    let mut bytes = digits.as_bytes().to_vec();
    let mut i = bytes.len();
    loop {
        if i == 0 {
            bytes.insert(0, b'1');
            break;
        }
        i -= 1;
        if bytes[i] == b'9' {
            bytes[i] = b'0';
        } else {
            bytes[i] += 1;
            break;
        }
    }
    format!("{prefix}{}", String::from_utf8_lossy(&bytes))
}

const ISO: &[FormatItem<'static>] = format_description!("[year]-[month]-[day]");
const GERMAN: &[FormatItem<'static>] = format_description!("[day].[month].[year]");
const SMALL_BUSINESS_NOTE: &str =
    "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmerregelung).";

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq, Default)]
#[serde(rename_all = "snake_case")]
pub enum TaxMode {
    #[default]
    #[serde(rename = "kleinunternehmer")]
    SmallBusiness,
    Vat19,
}

/// The sender's details; an empty `vat_id` means none.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct Sender {
    pub name: String,
    pub street: String,
    pub zip_city: String,
    pub phone: String,
    pub email: String,
    pub tax_number: String,
    pub vat_id: String,
    pub bank_holder: String,
    pub iban: String,
    pub bic: String,
    pub bank_name: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct Settings {
    pub sender: Sender,
    pub tax_mode: TaxMode,
    pub payment_days: u32,
    pub next_invoice_number: String,
    pub output_folder: Option<String>,
    pub logo_name: Option<String>,
}

/// The address lines are joined by `\n`.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct Customer {
    pub name: String,
    pub address: String,
    pub customer_number: String,
}

/// A line as typed: raw text.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct DraftLine {
    pub description: String,
    pub quantity: String,
    pub unit: String,
    pub unit_price: String,
}

/// Dates are ISO `YYYY-MM-DD`; an empty `service_to` means a single date.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct Draft {
    pub customer: Customer,
    pub invoice_number: String,
    pub invoice_date: String,
    pub service_from: String,
    pub service_to: String,
    pub lines: Vec<DraftLine>,
}

/// The Settings an invoice was printed with, frozen.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct SettingsSnapshot {
    pub sender: Sender,
    pub tax_mode: TaxMode,
    pub payment_days: u32,
    pub logo_name: Option<String>,
}

impl SettingsSnapshot {
    pub fn from_settings(s: &Settings) -> SettingsSnapshot {
        SettingsSnapshot {
            sender: s.sender.clone(),
            tax_mode: s.tax_mode,
            payment_days: s.payment_days,
            logo_name: s.logo_name.clone(),
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct FieldError {
    pub field: String,
    pub message: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct TotalRow {
    pub label: String,
    pub amount: String,
    pub strong: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct ComputedLine {
    pub pos: u32,
    pub quantity: String,
    pub unit: String,
    pub unit_price: String,
    pub title: String,
    pub details: String,
    pub total: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct ComputedInvoice {
    pub sender: Sender,
    pub customer: Customer,
    pub invoice_number: String,
    pub invoice_date: String,
    pub service_label: String,
    pub service_date: String,
    pub due_date: String,
    pub lines: Vec<ComputedLine>,
    pub totals: Vec<TotalRow>,
    pub amount_header: String,
    pub gross_cents: i64,
    pub tax_note: Option<String>,
    pub payment_text: String,
    pub has_logo: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct HistoryEntry {
    pub invoice_number: String,
    pub invoice_date: String,
    pub customer_name: String,
    pub total: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
#[serde(default)]
pub struct PrintedInvoice {
    pub draft: Draft,
    pub snapshot: SettingsSnapshot,
    pub computed: ComputedInvoice,
    pub printed_at: String,
}

impl PrintedInvoice {
    /// Reads the stored `computed`; never recomputes.
    pub fn summary(&self) -> HistoryEntry {
        let date = &self.draft.invoice_date;
        HistoryEntry {
            invoice_number: self.computed.invoice_number.clone(),
            invoice_date: parse_iso(date).map_or_else(|| date.clone(), format_german),
            customer_name: self.computed.customer.name.clone(),
            total: self
                .computed
                .totals
                .iter()
                .rev()
                .find(|r| r.strong)
                .map(|r| r.amount.clone())
                .unwrap_or_default(),
        }
    }
}

fn parse_iso(s: &str) -> Option<Date> {
    Date::parse(s.trim(), ISO).ok()
}

fn format_german(d: Date) -> String {
    d.format(GERMAN).unwrap_or_default()
}

/// Integer division by 100 rounding half up (amounts are never negative).
fn div100_half_up(x: i64) -> Option<i64> {
    x.checked_add(50).map(|v| v / 100)
}

fn err(field: impl Into<String>, message: impl Into<String>) -> FieldError {
    FieldError {
        field: field.into(),
        message: message.into(),
    }
}

/// Always returns something to preview; Print refuses when the errors are not empty.
pub fn compute(draft: &Draft, snapshot: &SettingsSnapshot) -> (ComputedInvoice, Vec<FieldError>) {
    let mut errors = Vec::new();
    let sender = &snapshot.sender;
    if sender.tax_number.trim().is_empty() && sender.vat_id.trim().is_empty() {
        errors.push(err(
            "sender.tax_number",
            "Bitte Steuernummer oder USt-IdNr in den Einstellungen eingeben",
        ));
    }
    if draft.customer.name.trim().is_empty() {
        errors.push(err("customer.name", "Bitte Kundennamen eingeben"));
    }
    if draft.customer.address.trim().is_empty() {
        errors.push(err("customer.address", "Bitte Kundenanschrift eingeben"));
    }
    let invoice_number = draft.invoice_number.trim().to_string();
    if invoice_number.is_empty() {
        errors.push(err("invoice_number", "Bitte Rechnungsnummer eingeben"));
    }

    let invoice_date = parse_iso(&draft.invoice_date);
    if invoice_date.is_none() {
        errors.push(err("invoice_date", "Ungültiges Datum"));
    }
    let from = parse_iso(&draft.service_from);
    if from.is_none() {
        errors.push(err("service_from", "Ungültiges Datum"));
    }
    let to = parse_iso(&draft.service_to);
    let single = draft.service_to.trim().is_empty();
    if !single {
        match (from, to) {
            (_, None) => errors.push(err("service_to", "Ungültiges Datum")),
            (Some(f), Some(t)) if t < f => {
                errors.push(err("service_to", "Ende liegt vor dem Beginn"))
            }
            _ => {}
        }
    }
    let (service_label, service_date) = match (from, to) {
        (Some(f), _) if single => ("Leistungsdatum", format_german(f)),
        (Some(f), Some(t)) => (
            "Leistungszeitraum",
            format!("{} – {}", format_german(f), format_german(t)),
        ),
        _ => ("", String::new()),
    };
    let due =
        invoice_date.and_then(|d| d.checked_add(Duration::days(snapshot.payment_days.into())));

    let mut lines = Vec::new();
    let mut net: i64 = 0;
    for (i, l) in draft.lines.iter().enumerate() {
        let fields = [&l.description, &l.quantity, &l.unit, &l.unit_price];
        if fields.iter().all(|f| f.trim().is_empty()) {
            continue;
        }
        let at = |name: &str| format!("lines.{i}.{name}");
        if l.description.trim().is_empty() {
            errors.push(err(at("description"), "Bitte Beschreibung eingeben"));
        }
        let qty = parse_quantity(&l.quantity).unwrap_or_else(|m| {
            errors.push(err(at("quantity"), m));
            0
        });
        let price = parse_amount(&l.unit_price).unwrap_or_else(|m| {
            errors.push(err(at("unit_price"), m));
            0
        });
        let total = qty.checked_mul(price).and_then(div100_half_up);
        let total = match total.and_then(|t| net.checked_add(t).map(|n| (t, n))) {
            Some((t, n)) => {
                net = n;
                t
            }
            None => {
                errors.push(err(at("unit_price"), TOO_LARGE));
                0
            }
        };
        let (title, details) = l
            .description
            .trim()
            .split_once('\n')
            .unwrap_or((l.description.trim(), ""));
        lines.push(ComputedLine {
            pos: lines.len() as u32 + 1,
            quantity: format_quantity(qty),
            unit: l.unit.trim().into(),
            unit_price: format_eur(price),
            title: title.trim().into(),
            details: details.trim().into(),
            total: format_eur(total),
        });
    }
    if lines.is_empty() {
        errors.push(err("lines", "Mindestens eine Position eingeben"));
    }

    let (totals, gross_cents, tax_note, amount_header) = match snapshot.tax_mode {
        TaxMode::SmallBusiness => (
            vec![TotalRow {
                label: "Rechnungsbetrag".into(),
                amount: format_eur(net),
                strong: true,
            }],
            net,
            Some(SMALL_BUSINESS_NOTE.to_string()),
            "Betrag",
        ),
        TaxMode::Vat19 => {
            let vat = net.checked_mul(19).and_then(div100_half_up);
            let vat = vat.unwrap_or_else(|| {
                let last = lines.len().saturating_sub(1);
                errors.push(err(format!("lines.{last}.unit_price"), TOO_LARGE));
                0
            });
            let gross = net + vat;
            let row = |label: &str, cents, strong| TotalRow {
                label: label.into(),
                amount: format_eur(cents),
                strong,
            };
            (
                vec![
                    row("Gesamt (netto)", net, false),
                    row("19 % Umsatzsteuer", vat, false),
                    row("Gesamt (brutto)", gross, true),
                ],
                gross,
                None,
                "Netto",
            )
        }
    };

    let due_date = due.map(format_german).unwrap_or_default();
    let by = if due_date.is_empty() {
        String::new()
    } else {
        format!(", bis zum {due_date}")
    };
    let payment_text = format!(
        "Bitte überweisen Sie den Rechnungsbetrag innerhalb von {} Tagen{by}, auf untenstehendes Konto. Verwendungszweck: Rechnung {invoice_number}",
        snapshot.payment_days
    );
    let computed = ComputedInvoice {
        sender: snapshot.sender.clone(),
        customer: draft.customer.clone(),
        invoice_number,
        invoice_date: invoice_date.map(format_german).unwrap_or_default(),
        service_label: service_label.into(),
        service_date,
        due_date,
        lines,
        totals,
        amount_header: amount_header.into(),
        gross_cents,
        tax_note,
        payment_text,
        has_logo: snapshot.logo_name.is_some(),
    };
    (computed, errors)
}

/// An empty customer, the next number, and today as invoice and service date.
pub fn new_draft(settings: &Settings, today: Date) -> Draft {
    let today = today.format(ISO).unwrap_or_default();
    Draft {
        invoice_number: settings.next_invoice_number.clone(),
        invoice_date: today.clone(),
        service_from: today,
        ..Draft::default()
    }
}

/// Customer and lines of a printed invoice under a fresh number and dates.
pub fn copy_draft(from: &PrintedInvoice, settings: &Settings, today: Date) -> Draft {
    Draft {
        customer: from.draft.customer.clone(),
        lines: from.draft.lines.clone(),
        ..new_draft(settings, today)
    }
}
