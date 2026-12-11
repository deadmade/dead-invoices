---
flow: implement
phase: done
now: Done: PR handed over for t3/verlauf-popup-search-sort.
---

# Verlauf search and sort: flow

## Request

"Hey, pls add a search bar to the verluaf popup sop I can sort based on the indivdual fields"

## Artifacts

- Ticket: written under **Grounding** once the open decisions are answered.

## Gates

- Gate 1, ticket approved: 2026-12-11
- Gate 2, review-code: report picks: 2026-12-11 (all: 1-8)
- Gate 3, decide: decisions a-d confirmed, Skipped rows accepted: 2026-12-11

## Skipped

- pstack interrogate: offered at review, skipped by the user 2026-12-11 (disk risk from four app builds). Accepted 2026-12-11.
- risk lens: its triggers don't apply (no migration, public interface, wire format, config or hot path). Accepted 2026-12-11.
- The failed Öffnen/Kopieren that reloads the list (criterion 3): not driven by check.py; it goes through the same showHistory → renderHistory path as Löschen. Accepted 2026-12-11.
- Todo list per phase: this session has no task tool; progress is kept in this file.
- Windows installer builds (ci.yml `windows-build`, both targets): run only in CI, not on this branch yet. Accepted 2026-12-11.

## Grounding

- The Verlauf dialog: `desktop/ui/index.html:102-119`. A `<table id="history-list">` with header cells Nummer,
  Datum, Kunde, Betrag and an empty tools column, plus `#history-empty` and `#history-msg`.
- Its code: `desktop/ui/main.js:284-340`. `historyRow` builds one row from a `HistoryEntry`; `showHistory` calls
  `invoke('history')` and replaces the tbody; the click handler on the tbody runs Öffnen/Kopieren/Löschen and calls
  `showHistory` again after a delete or a failure.
- Its style: `desktop/ui/style.css:282-284` (dialog width) and `desktop/ui/style.css:323-344` (table cells; the
  Betrag column is right-aligned).
- The data: `HistoryEntry` (`invoice-core/src/invoice.rs:255-260`) is four display strings: `invoice_number`,
  `invoice_date` in German form `10.12.2026` (or the raw stored text if it doesn't parse, `invoice.rs:277`),
  `customer_name` and `total` as `1.234,50 €` (`invoice.rs:64-74`). The `history` command
  (`desktop/src/lib.rs:171`) maps `printed_invoices()`, which sorts by `printed_at DESC`
  (`invoice-core/src/store.rs:105`): the GLOSSARY defines the History as newest first.
- Domain docs: GLOSSARY "History (Verlauf)"; spec R8 (`docs/features/invoice-tool/spec.md:88`); plan D25 (asking
  through `ask()`), D28 (printed_at sort). No ADR covers the history list.
- Test seam: there is no JS test runner (no npm). The window is checked through the real app under tauri-driver, as
  `docs/features/small-business-tax-id-required/check.py` and `run-check.sh` do.

### Ticket

**Changes:** the Verlauf popup gets a search field above the list and sortable column headers. UI only; the
`history` command and `HistoryEntry` stay as they are.

**Done when:**

1. A search field (`Suchen`) above the list shows only the rows where Nummer, Datum, Kunde or Betrag contains the
   typed text, ignoring case and surrounding spaces. Empty text shows all rows. Entries exist but none match: the
   list is hidden and `Keine Treffer.` shows. No entries at all: as today, `Noch keine Rechnungen gedruckt.`, and the
   search field is hidden.
2. The headers Nummer, Datum, Kunde and Betrag are buttons. A click sorts by that column ascending; a second click on
   the same column sorts descending. The sorted header carries `aria-sort` and an arrow (▲/▼). Nummer sorts
   naturally (`2026-9` before `2026-10`), Kunde alphabetically ignoring case, Datum by the real date, Betrag by the
   amount. Equal values keep the printed order.
3. Each opening starts with an empty search and the printed order (newest printed first, no column marked). After
   Löschen, or a failed Öffnen/Kopieren that reloads the list, the search and the sort stay.
4. Öffnen, Kopieren and Löschen work on the row they sit in, whatever the search and sort.

**Files:** `desktop/ui/index.html`, `desktop/ui/main.js`, `desktop/ui/style.css`,
`docs/features/verlauf-search-sort/check.py`, `docs/features/verlauf-search-sort/run-check.sh`. (Review fix 4 dropped the runner copy: the check runs through `docs/features/small-business-tax-id-required/run-check.sh <binary> <check.py>`.)

**Test:** `check.py` drives the real app under tauri-driver (as the small-business-tax-id-required check does): it
prints a few invoices with distinct numbers, dates, customers and totals, then checks each criterion above.

## Findings

- Baseline 2026-12-11 at ed51244: `nix develop -c cargo test -p invoice-core` exit 0; the debug build succeeds.
- check.py against the unchanged app: fails at "opens in printed order" (no search field) and then on the missing header buttons (measured, the failing test first).
- check.py against the change: 26 PASS, ALL PASS (measured). With the Enter guard removed, "Enter in the search keeps the Verlauf open" fails (measured), so the step covers it.

## Options

### What the search matches

Picked: one search field matching any of Nummer, Datum, Kunde, Betrag.

Offered: one field over all columns (recommended: smallest that finds an invoice by any detail), one field plus a
column picker, one filter per column.

### How sorting works

Picked: clickable column headers, a second click reverses.

Offered: clickable headers (recommended), a "Sortieren nach" dropdown.

### Whether search and sort persist

Picked: reset on each opening; kept while the popup is open.

Offered: reset on open (recommended), keep until app restart.

### Route

Picked: treat the request plus these answers as a ticket.

Offered: ticket (recommended: a small UI-only change), /design-feature.

## Plan review

## Tasks


Task 1: base ed51244e06d3d2e07fa7947934a965330a53e601, untracked at start: docs/features/verlauf-search-sort/flow.md; files clean (index.html, main.js, style.css, check.py, run-check.sh; 73 added, 7 removed in the UI)
Fix 1-8: base 45ad81cc77f99b8fa95d3171e3d340967fc92950, untracked at start: docs/audits/2026-12-11-review-verlauf-search-sort.md, docs/features/verlauf-search-sort/{check.py,flow.md,run-check.sh}; files: desktop/ui/main.js (renames 1, 5, 6), check.py (2, 3, usage line), docs/features/small-business-tax-id-required/run-check.sh and CLAUDE.md:27 (4, the copy deleted), README.md (7), flow.md (8); files clean (each is named by its finding).

## Rulings

2026-12-11, Task 1: Enter in the search field is blocked (`preventDefault`) — the field sits in the dialog's `<form method="dialog">`, where Enter submits and closes the Verlauf (measured) — if wrong, Enter does nothing there, which a search-as-you-type field doesn't need. — confirmed
2026-12-11, Task 1: sorting and searching ignore case but not accents (`Intl.Collator('de', { sensitivity: 'accent' })`, `toLowerCase`) — the ticket says "ignoring case" only — if wrong, "backer" doesn't find "Bäcker". — confirmed
2026-12-11, Task 1: the search matches the text as shown (`1.000,00 €`, `31.12.2025`), so "1000" doesn't find "1.000,00 €" — the ticket says the columns contain the typed text — if wrong, a typed amount without the dot finds nothing. — confirmed
2026-12-11, Task 1: a third click on the same header sorts ascending again (no way back to the printed order but reopening) — the ticket names only the first two clicks — if wrong, he closes and reopens the Verlauf to get the printed order. — confirmed

## Parking lot

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| 1 search over all four columns; Keine Treffer.; hidden without entries | Task 1 | `desktop/ui/main.js:317-321`, `desktop/ui/main.js:324-328`, `desktop/ui/main.js:357-361`, `desktop/ui/index.html:106-107` | check.py: "no invoices…", "search '…'", "no match…", "Enter in the search keeps the Verlauf open" |
| 2 header buttons sort ascending, then descending; natural/real-date/amount order; ties keep printed order | Task 1 | `desktop/ui/main.js:303-315`, `desktop/ui/main.js:322-323`, `desktop/ui/main.js:329-334`, `desktop/ui/main.js:363-368`, `desktop/ui/index.html:111-114` | check.py: "<column> ascending/descending" (8 steps, each also checks that only the sorted header has an arrow) |
| 3 reset on opening; kept after Löschen | Task 1 | `desktop/ui/main.js:349-355`, `desktop/ui/main.js:337-346` | check.py: "opens in printed order…", "after Löschen the search and sort stay", "reopening resets search and sort" |
| 4 row actions act on their own row | Task 1 | `desktop/ui/main.js:370-373` (unchanged: rows carry `data-number`) | check.py: "Kopieren copies its own row", "Öffnen opens its own row" |

## Review

- Checks before the lenses (2026-12-11, HEAD ed51244, tree: ` M desktop/ui/{index.html,main.js,style.css}`, `?? docs/features/verlauf-search-sort/`): `nix develop -c cargo fmt --all --check` exit 0; `nix develop -c cargo test -p invoice-core` exit 0 (36 passed); `cargo tauri build --debug --no-bundle` green; `run-check.sh <binary>` 26 PASS, ALL PASS. The Windows installer builds run only in CI (not run here).
- Execution ran natively (one task, no per-task review). pstack `interrogate` offered and skipped by the user (each adversary would build the app; disk risk).
- Lenses ran as workflow wf_6ee794c8-55e: correctness (neutral brief: uncommitted tree), lean, tests, docs, security, naming-domain, naming-pattern, naming-meaning; risk skipped (no migration, public interface, wire format, config or hot path).
- Gate 2 picks: all (1-8). Fixed 2026-12-11: 1, 2, 3, 4, 5, 6, 7, 8 (one round). Checks after the fixes (measured): desktop build green; Verlauf check ALL PASS and tax-id check ALL PASS, both through the shared runner; mutant "no-match guard dropped" fails the no-invoices step; mutant "stale arrows" fails 7 steps. Fix check (fresh agent): 8/8 PASS; it found the ticket's Files line still naming the dropped runner copy, now annotated.
- Verdict: 1 to fix before merge (8 findings: 1 med naming, 7 low). Audit file: [2026-12-11-review-verlauf-search-sort.md](../../audits/2026-12-11-review-verlauf-search-sort.md).

## Learned

- `CLAUDE.md`, Rules and traps: Enter in a text field inside the `<form method="dialog">` of the Verlauf or the yes/no dialog closes the dialog; a new field needs a keydown guard (measured: check.py's Enter step fails without it).
- `CLAUDE.md`, Driving the real app: sending keys (`element/{id}/value`) works inside a modal `<dialog>` under xvfb, where element click doesn't (measured by check.py's Enter step). The runner line there was already updated by review fix 4.

## Run verdict

- Final checks (measured, HEAD ed51244 + the uncommitted tree as `git status --short` lists it): `cargo fmt --all --check` exit 0; `cargo test -p invoice-core` 36 passed; `cargo tauri build --debug --no-bundle` exit 0; `run-check.sh <binary> docs/features/verlauf-search-sort/check.py` 26 PASS, exit 0; `run-check.sh <binary>` (tax-id check) ALL PASS.

Worked as a whole: not checked: the Windows CI builds (ci.yml `windows-build`) haven't run on this branch; clean: not checked: follows from worked as a whole (no rework: one task, one round of review fixes, fix check 8/8 PASS, no decision reopened). By Decide's rules, 2026-12-11.
