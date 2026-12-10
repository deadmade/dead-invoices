use invoice_core::invoice::*;
#[test] fn amounts_parse_german_and_plain() {
    assert_eq!(parse_amount("20"), Ok(2000));
    assert_eq!(parse_amount("20,5"), Ok(2050));
    assert_eq!(parse_amount("1.234,50"), Ok(123450));
    assert_eq!(parse_amount("20.50"), Ok(2050));
    assert_eq!(parse_amount("1.234"), Ok(123400));
    assert_eq!(parse_amount("0.50"), Ok(50));
    assert_eq!(parse_amount(" 20 € "), Ok(2000));
    for bad in ["", "-5", "abc", "1,234", "2,,0", "0.125", ".5", "99999999999999999999"] { assert!(parse_amount(bad).is_err(), "{bad}"); }
}
#[test] fn quantities_parse_to_hundredths() {
    assert_eq!(parse_quantity("6"), Ok(600));
    assert_eq!(parse_quantity("1,5"), Ok(150));
    assert_eq!(parse_quantity("0,25"), Ok(25));
    assert!(parse_quantity("-1").is_err());
}
#[test] fn euro_and_quantity_formatting() {
    assert_eq!(format_eur(123450), "1.234,50 €");
    assert_eq!(format_eur(0), "0,00 €");
    assert_eq!(format_eur(100_000_000), "1.000.000,00 €");
    assert_eq!(format_quantity(600), "6");
    assert_eq!(format_quantity(150), "1,5");
    assert_eq!(format_quantity(125), "1,25");
}
#[test] fn numbers_count_up_in_their_trailing_digits() {
    assert_eq!(increment_number("2026-004"), "2026-005");
    assert_eq!(increment_number("2026-009"), "2026-010");
    assert_eq!(increment_number("2026-999"), "2026-1000");
    assert_eq!(increment_number("RE-0099"), "RE-0100");
    assert_eq!(increment_number("17"), "18");
    assert_eq!(increment_number("ABC"), "ABC1");
    assert_eq!(increment_number(""), "");
}
