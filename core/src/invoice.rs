//! Amounts, quantities and invoice numbers.

const INVALID: &str = "Ungültiger Betrag";
const TOO_LARGE: &str = "Betrag ist zu groß";

/// Parses a German or plain amount ("1.234,50", "20.50", "20 €") into cents.
pub fn parse_amount(input: &str) -> Result<i64, String> {
    let s = input.trim().trim_end_matches('€').trim();
    if s.is_empty() {
        return Err("Betrag fehlt".into());
    }
    if !s.chars().all(|c| c.is_ascii_digit() || c == '.' || c == ',') {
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
    let whole: i64 = groups.concat().parse().map_err(|_| String::from(TOO_LARGE))?;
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
    let abs = cents.unsigned_abs();
    let int = (abs / 100).to_string();
    let mut grouped = String::new();
    for (i, c) in int.chars().enumerate() {
        if i > 0 && (int.len() - i) % 3 == 0 {
            grouped.push('.');
        }
        grouped.push(c);
    }
    let sign = if cents < 0 { "-" } else { "" };
    format!("{sign}{grouped},{:02} €", abs % 100)
}

/// Formats hundredths as `6`, `1,5` or `1,25`.
pub fn format_quantity(hundredths: i64) -> String {
    let abs = hundredths.unsigned_abs();
    let sign = if hundredths < 0 { "-" } else { "" };
    let (whole, frac) = (abs / 100, abs % 100);
    match frac {
        0 => format!("{sign}{whole}"),
        f if f % 10 == 0 => format!("{sign}{whole},{}", f / 10),
        f => format!("{sign}{whole},{f:02}"),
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
