"""Regression check: the Verlauf popup searches all four columns and sorts by a clicked column header.

Drives the real app (fresh data, so Settings opens on start) through tauri-driver on port 4444.
Usage: docs/features/small-business-tax-id-required/run-check.sh <debug binary> docs/features/verlauf-search-sort/check.py
(or python3 check.py with tauri-driver already running, APP=<debug binary> in the environment)
"""

import json
import os
import sys
import time
import urllib.request

BASE = "http://127.0.0.1:4444"


def call(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)["value"]


sid = call("POST", "/session", {"capabilities": {"alwaysMatch": {"tauri:options": {"application": os.environ["APP"]}}}})["sessionId"]
s = f"/session/{sid}"


def js(code, *args):
    return call("POST", f"{s}/execute/sync", {"script": code, "args": list(args)})


def js_async(code, *args):
    return call("POST", f"{s}/execute/async", {"script": code, "args": list(args)})


def click(css):
    # WebKitWebDriver's element click does nothing inside the modal <dialog> under xvfb (measured), so click from JS.
    js(f"document.querySelector('{css}').click()")


def wait(code, what):
    for _ in range(100):
        if js(code):
            return
        time.sleep(0.1)
    raise SystemExit(f"timeout waiting for {what}")


failures = []


def expect(name, got, want):
    ok = got == want
    print(f"{'PASS' if ok else 'FAIL'} {name}: got {got!r}, want {want!r}")
    if not ok:
        failures.append(name)


# Printed in this order, so the Verlauf lists them newest first: R-7, 2026-2, 2026-9, 2026-10.
# Text order would get each column wrong: 2026-10 < 2026-2, 05.03.2026 < 31.12.2025, 1.000,00 € < 9,00 €.
INVOICES = [
    ("2026-10", "2026-03-05", "Bäcker", "120,00"),
    ("2026-9", "2025-12-31", "adler GmbH", "1.000,00"),
    ("2026-2", "2026-01-15", "Zahn", "9,00"),
    ("R-7", "2026-03-05", "Bäcker", "50,00"),
]
PRINTED_ORDER = ["R-7", "2026-2", "2026-9", "2026-10"]
HEADERS = ["Nummer", "Datum", "Kunde", "Betrag"]


def headers_with(header, arrow):
    # Only the sorted column carries an arrow.
    return [f"{h} {arrow}" if h == header else h for h in HEADERS]

PRINT = """const [number, date, name, price, done] = arguments;
const { invoke } = window.__TAURI__.core;
invoke('new_draft').then((draft) => invoke('print_invoice', {
  draft: { ...draft, invoice_number: number, invoice_date: date, service_from: date, service_to: '',
           customer: { name, address: 'Weg 2\\n12345 Ort', customer_number: '' },
           lines: [{ description: 'Arbeit', quantity: '1', unit: 'Std.', unit_price: price }] },
  editing: null, overwriteConfirmed: false,
})).then((reply) => done(reply.kind), (e) => done('error: ' + e));"""

STATE = """const shown = (el) => !!el && !el.hidden && el.offsetParent !== null;
const sorted = document.querySelector('#history-list th[aria-sort]');
return {
  rows: [...document.querySelectorAll('#history-list tbody tr')].filter(shown).map((r) => r.dataset.number),
  search: document.querySelector('#history-search')?.value ?? null,
  searchShown: shown(document.querySelector('#history-search')),
  noMatch: shown(document.querySelector('#history-no-match')),
  empty: shown(document.querySelector('#history-empty')),
  sorted: sorted ? [sorted.textContent.trim(), sorted.getAttribute('aria-sort')] : null,
  headers: [...document.querySelectorAll('#history-list thead button')].map((b) => b.textContent.trim()),
};"""


def state():
    return js(STATE)


def search(text):
    js("const f = document.querySelector('#history-search'); f.value = arguments[0]; f.dispatchEvent(new Event('input'));", text)


def sort_by(header):
    js("[...document.querySelectorAll('#history-list thead button')].find((b) => b.textContent.startsWith(arguments[0])).click();", header)


def row_action(number, label):
    js("""const row = [...document.querySelectorAll('#history-list tbody tr')].find((r) => r.dataset.number === arguments[0]);
          [...row.querySelectorAll('button')].find((b) => b.textContent === arguments[1]).click();""", number, label)


def open_history():
    click("#open-history")
    wait("return document.querySelector('#history-dialog').open", "the Verlauf")


def close_history():
    click("#history-close")
    wait("return !document.querySelector('#history-dialog').open", "the Verlauf to close")


try:
    wait("return document.querySelector('#settings-dialog').open", "the Settings dialog")
    js("""for (const [id, v] of [['s-name', 'Test'], ['s-street', 'Weg 1'], ['s-zip-city', '12345 Ort'], ['s-iban', 'DE00'],
                                ['s-tax-number', '12/345/67890']])
            document.getElementById(id).value = v;""")
    click("#s-save")
    wait("return !document.querySelector('#settings-dialog').open", "Settings to close")

    open_history()
    st = state()
    expect("no invoices: the empty note shows, the search and 'Keine Treffer.' are hidden", [st["empty"], st["searchShown"], st["noMatch"], st["rows"]], [True, False, False, []])
    close_history()

    for number, date, name, price in INVOICES:
        expect(f"print {number}", js_async(PRINT, number, date, name, price), "Printed")
        time.sleep(0.05)  # distinct printed_at

    open_history()
    st = state()
    expect("opens in printed order, nothing sorted, search empty", [st["rows"], st["sorted"], st["search"], st["searchShown"]], [PRINTED_ORDER, None, "", True])

    for header, asc, desc in [
        ("Nummer", ["2026-2", "2026-9", "2026-10", "R-7"], ["R-7", "2026-10", "2026-9", "2026-2"]),
        # Equal dates and equal customers keep the printed order (R-7 before 2026-10), in either direction.
        ("Datum", ["2026-9", "2026-2", "R-7", "2026-10"], ["R-7", "2026-10", "2026-2", "2026-9"]),
        ("Kunde", ["2026-9", "R-7", "2026-10", "2026-2"], ["2026-2", "R-7", "2026-10", "2026-9"]),
        ("Betrag", ["2026-2", "R-7", "2026-10", "2026-9"], ["2026-9", "2026-10", "R-7", "2026-2"]),
    ]:
        sort_by(header)
        st = state()
        expect(f"{header} ascending", [st["rows"], st["sorted"], st["headers"]], [asc, [f"{header} ▲", "ascending"], headers_with(header, "▲")])
        sort_by(header)
        st = state()
        expect(f"{header} descending", [st["rows"], st["sorted"], st["headers"]], [desc, [f"{header} ▼", "descending"], headers_with(header, "▼")])

    for text, want in [("bäck", ["2026-10", "R-7"]), ("  ADLER ", ["2026-9"]), ("31.12", ["2026-9"]), ("1.000", ["2026-9"]), ("R-7", ["R-7"])]:
        search(text)
        # The sort (Betrag descending) stays while searching.
        expect(f"search {text!r}", state()["rows"], want)

    # Enter in the search field must not submit the dialog's form (which would close the Verlauf).
    field = call("POST", f"{s}/element", {"using": "css selector", "value": "#history-search"})
    call("POST", f"{s}/element/{next(iter(field.values()))}/value", {"text": ""})
    time.sleep(0.3)
    expect("Enter in the search keeps the Verlauf open", js("return document.querySelector('#history-dialog').open"), True)

    search("xyz")
    st = state()
    expect("no match: list hidden, 'Keine Treffer.' shows", [st["rows"], st["noMatch"], st["empty"]], [[], True, False])
    expect("no match text", js("return document.querySelector('#history-no-match').textContent"), "Keine Treffer.")

    search("bäck")
    row_action("R-7", "Löschen")
    wait("return document.querySelector('#ask').open", "the delete question")
    click("#ask-yes")
    wait("return !document.querySelector('#history-list tbody tr[data-number=\"R-7\"]')", "R-7 to go")
    st = state()
    expect("after Löschen the search and sort stay", [st["rows"], st["search"], st["sorted"]], [["2026-10"], "bäck", ["Betrag ▼", "descending"]])

    search("")
    row_action("2026-9", "Kopieren")
    wait("return !document.querySelector('#history-dialog').open", "Kopieren to close the Verlauf")
    expect("Kopieren copies its own row", js("return document.querySelector('#customer-name').value"), "adler GmbH")

    open_history()
    st = state()
    expect("reopening resets search and sort", [st["rows"], st["sorted"], st["headers"], st["search"]], [["2026-2", "2026-9", "2026-10"], None, HEADERS, ""])

    sort_by("Betrag")
    row_action("2026-10", "Öffnen")
    wait("return !document.querySelector('#history-dialog').open", "Öffnen to close the Verlauf")
    expect("Öffnen opens its own row", js("return document.querySelector('#invoice-number').value"), "2026-10")
finally:
    call("DELETE", s)

print("FAILED:" if failures else "ALL PASS", ", ".join(failures))
sys.exit(1 if failures else 0)
