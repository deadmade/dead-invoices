"""Regression check: a Kleinunternehmer is asked only for the Steuernummer; 19 % takes either number.

Drives the real app (fresh data, so Settings opens on start) through tauri-driver on port 4444.
Usage: python3 check.py  (with tauri-driver already running, APP=<debug binary> in the environment)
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


def js(code):
    return call("POST", f"{s}/execute/sync", {"script": code, "args": []})


def click(css):
    # WebKitWebDriver's element click does nothing inside the modal <dialog> under xvfb (measured), so click from JS.
    js(f"document.querySelector('{css}').click()")


def wait(code, what):
    for _ in range(100):
        if js(code):
            return
        time.sleep(0.1)
    raise SystemExit(f"timeout waiting for {what}")


STATE = """return {
  invalid: [...document.querySelectorAll('#settings-form .invalid')].map(e => e.id),
  taxMsg: document.querySelector('#s-tax-number').parentElement.querySelector('.msg').textContent,
  vatShown: document.querySelector('#s-vat-id').offsetParent !== null,
};"""

failures = []


def expect(name, got, want):
    ok = got == want
    print(f"{'PASS' if ok else 'FAIL'} {name}: got {got!r}, want {want!r}")
    if not ok:
        failures.append(name)


try:
    wait("return document.querySelector('#settings-dialog').open", "the Settings dialog")
    js("""for (const [id, v] of [['s-name', 'Test'], ['s-street', 'Weg 1'], ['s-zip-city', '12345 Ort'], ['s-iban', 'DE00']])
            document.getElementById(id).value = v;""")
    expect("Kleinunternehmer is the default mode", js("return document.querySelector('#s-tax-small-business').checked"), True)

    click("#s-save")
    st = js(STATE)
    expect("Kleinunternehmer: only Steuernummer is marked", st["invalid"], ["s-tax-number"])
    expect("Kleinunternehmer: the message asks for the Steuernummer", st["taxMsg"], "Bitte Steuernummer eingeben")
    expect("Kleinunternehmer: USt-IdNr is hidden", st["vatShown"], False)

    # A stored USt-IdNr stays in its hidden field; for a Kleinunternehmer it doesn't replace the Steuernummer.
    js("document.getElementById('s-vat-id').value = 'DE123456789';")
    click("#s-save")
    still_open = js("return document.querySelector('#settings-dialog').open")
    expect("Kleinunternehmer: a hidden USt-IdNr doesn't replace the Steuernummer", [js(STATE)["invalid"], still_open], [["s-tax-number"], True])
    js("document.getElementById('s-vat-id').value = '';")

    click("#s-tax-vat19")
    expect("19 %: USt-IdNr shows", js(STATE)["vatShown"], True)
    click("#s-save")
    st = js(STATE)
    expect("19 %: only Steuernummer is marked", st["invalid"], ["s-tax-number"])
    expect("19 %: the message allows either", st["taxMsg"], "Bitte Steuernummer oder USt-IdNr eingeben")

    js("document.getElementById('s-vat-id').value = 'DE123456789';")
    click("#s-save")
    try:
        wait("return !document.querySelector('#settings-dialog').open", "Settings to close")
        expect("19 %: a USt-IdNr alone saves", True, True)
    except SystemExit:
        expect("19 %: a USt-IdNr alone saves", js(STATE)["invalid"], "dialog closed")
finally:
    call("DELETE", s)

print("FAILED:" if failures else "ALL PASS", ", ".join(failures))
sys.exit(1 if failures else 0)
