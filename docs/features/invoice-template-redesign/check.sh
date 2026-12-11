#!/usr/bin/env bash
# Checks the words and positions of the sample invoice PDFs against the redesign spec.
# Run from the repository root: bash docs/features/invoice-template-redesign/check.sh
set -uo pipefail

if ! command -v pdftotext >/dev/null; then
  exec nix shell nixpkgs#poppler-utils -c bash "$0" "$@"
fi

dir=target/render-samples/check
template=invoice-core/templates/invoice.typ
rm -rf "$dir"
nix develop -c cargo test -p invoice-core --test render || { echo "FAIL render tests"; exit 1; }

failed=0
ok() { echo "ok   $1"; }
fail() { echo "FAIL $1"; failed=1; }
check() { if eval "$2"; then ok "$1"; else fail "$1"; fi; }

text() { pdftotext -layout "${@:2}" "$dir/$1.pdf" -; }
# grep reads all input: with pipefail, an early exit would fail pdftotext on SIGPIPE.
has() { text "$1" | grep -F -- "$2" >/dev/null; }
# One word per line: page xMin yMin xMax yMax word (points, origin top left).
words() {
  pdftotext -bbox "$dir/$1.pdf" - | awk '
    /<page / { p++ }
    /<word / {
      match($0, /xMin="[^"]*" yMin="[^"]*" xMax="[^"]*" yMax="[^"]*"/)
      split(substr($0, RSTART, RLENGTH), a, "\"")
      w = $0; sub(/.*">/, "", w); sub(/<\/word>.*/, "", w)
      print p, a[2], a[4], a[6], a[8], w
    }'
}

# Words: both tax modes, page numbers, optional rows.
for w in "Rechnung 2026-003" Rechnungsnummer Kundennummer Rechnungsdatum Leistungszeitraum Betrag "Gemäß § 19 UStG" \
  "Bitte überweisen Sie" "Vielen Dank für Ihren Auftrag!" Steuernummer IBAN; do
  check "small-business has '$w'" "has small-business '$w'"
done
for w in Netto Seite; do check "small-business lacks '$w'" "! has small-business '$w'"; done
for w in Netto "19 % Umsatzsteuer" "Gesamt (brutto)"; do check "vat19 has '$w'" "has vat19 '$w'"; done
check "vat19 lacks '§ 19'" "! has vat19 '§ 19'"
for w in "Seite 1 von 2" "Seite 2 von 2"; do check "long has '$w'" "has long '$w'"; done
for w in Beschreibung IBAN; do check "long page 2 has '$w'" "text long -f 2 -l 2 | grep -F '$w' >/dev/null"; done
# The running head sits above the 20 mm top margin (56.7 pt); "Rechnung" also appears lower, in the payment text.
check "long page 2 has the running head" "words long | awk '
  \$1 == 2 && \$6 == \"Rechnung\" && \$3 < 56.7 { n++ } END { exit !n }'"
for w in Leistungsdatum Tel.; do check "no-email has '$w'" "has no-email '$w'"; done
check "no-email lacks 'Kundennummer'" "! has no-email Kundennummer"
check "no-email has no line starting or ending with '·'" \
  "! text no-email | sed 's/^[[:space:]]*//; s/[[:space:]]*\$//' | grep -E '^·|·\$' >/dev/null"

# Service period on one line: both 9 pt dates share a baseline.
check "small-business service period on one line" "words small-business | awk '
  \$6 == \"20.10.2026\" { a = \$3 } \$6 == \"22.10.2026\" { b = \$3 }
  END { exit !(a != \"\" && b != \"\" && (a - b) ^ 2 <= 1) }'"

# DIN 5008 window: the return line and the customer's address (page 1, left of the info block,
# above the title) stay in the 85 x 45 mm field 20 mm from the left and 45 mm from the top,
# with the address text at 25 mm or more. 1 mm = 2.8346 pt.
window() { # case, the customer's name and address as one string, its expected line count
  words "$1" | awk -v addr="$2" -v want="$3" '
    $1 != 1 || $2 >= 354 || $3 < 90 || $3 > 280 { next }
    $5 - $3 < 8 {
      if (ret == "" || $3 < ret) ret = $3
      if ($2 < 55.7 || $4 > 297.6) bad = bad " return-x:" $6
      next
    }
    index(addr, $6) == 0 { next }
    {
      n++
      if ($2 < 70.0) bad = bad " x<25mm:" $6
      if ($4 > 297.6) bad = bad " x>105mm:" $6
      if ($3 < 127.6) bad = bad " y<45mm:" $6
      if ($5 > last) last = $5
      rows[int($3)] = 1
    }
    END {
      if (last > 255.1) bad = bad " bottom>90mm"
      if (ret == "" || ret >= 141.7 || ret < 127.6) bad = bad " return-line-y:" ret
      for (y in rows) lines++
      if (lines != want) bad = bad " lines:" lines "/" want
      if (n == 0) bad = bad " no-address-words"
      if (bad != "") { print "   " bad; exit 1 }
    }'
}
check "small-business address in the window" \
  "window small-business $'Jugendverein Musterdorf\nFrau Erika Beispiel\nHauptstr. 1\n79100 Freiburg' 4"
check "long-values address in the window, name on two lines" \
  "window long-values $'Jugendverein Musterdorf-Oberkirchberg im Breisgau-Hochschwarzwald e. V.\nz. Hd. Frau Dr. Erika Beispiel-Langname\nAbteilung Veranstaltungen\nHauptstraße 123a\n79100 Freiburg im Breisgau' 6"

# Logo: the sender's name in the letterhead stays above the address field.
for c in logo-square logo-wide; do
  check "$c letterhead name above 45 mm" "words $c | awk '
    y == \"\" && \$1 == 1 && \$6 == \"Max\" && \$2 > 300 { y = \$5 } END { exit !(y != \"\" && y < 127.6) }'"
done

# Black and grey only: no colour outside luma() in the template (comment lines left out).
check "template uses no colour" "! grep -v '^\s*//' $template | grep -nE 'rgb\(|cmyk\(|oklab\(|oklch\(|color\.|gradient|\b(black|gray|silver|white|navy|blue|aqua|teal|eastern|purple|fuchsia|maroon|red|orange|yellow|olive|green|lime)\b'"

mkdir -p "$dir/png"
for f in "$dir"/*.pdf; do pdftoppm -r 60 -png "$f" "$dir/png/$(basename "$f" .pdf)"; done
echo "PNGs for the eye check: $dir/png/"
exit $failed
