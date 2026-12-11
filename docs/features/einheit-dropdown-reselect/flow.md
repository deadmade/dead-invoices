---
flow: fix
phase: done
now: Done: PR handed over for t3/fix-einheit-dropdown-reselect.
---

# Einheit dropdown reselect: flow

## Request

"Hey, can we pls fix the Einheit tab [screenshot: the Einheit field of a line holds "Paus…", its dropdown shows only "Pauschal"] after the selection from one its not possible to change it again!"

## Artifacts

- Screenshot: the user's attachment (kept outside the repo).

## Gates

- Gate 1, cause approved: 2026-12-11
- Gate 2, review-code: report: 2026-12-11

## Skipped

- review-code security and risk lenses: the diff touches no parsing, auth, network, files, processes, secrets, dependencies, interfaces or hot path. Accepted at Decide 2026-12-11.
- review-code pstack `interrogate`: offered (native execution), declined by the user 2026-12-11. Accepted at Decide 2026-12-11.
- desktop crate build (`nix develop -c cargo build -p dead-invoices`, documented in CLAUDE.md; it embeds `desktop/ui`): not run — 4.7 GB free on the disk with `target/` at 4.3 GB, and the build adds several GB. CI builds both Windows targets on the PR. Accepted at Decide 2026-12-11.
- the real app in WebView2: not run; only on Windows. The Chromium 158 preview stands in. Accepted at Decide 2026-12-11.

## Grounding

- The Einheit field is a plain `<input>` bound to the native `<datalist id="units">` (Std., Stück, Pauschal, km): `desktop/ui/index.html:78-83`, wired in `lineRow` at `desktop/ui/main.js:95` (verified). Unchanged since it came in with 226a477 (2026-12-10), so no recent change is the suspect.
- Blast radius: `#units` is referenced only by `main.js:95`; the unit reaches the draft through the form's generic `input` handler (`main.js:181-195`, verified), which writes `event.target.value` to `draft.lines[i].unit`. Lines are re-rendered by `renderLines` (move/remove) and appended by `keepEmptyLineAtEnd`. Nothing in Rust depends on the datalist; the unit stays free text (D11).
- Existing pattern: the customer name field had the same datalist and was replaced by an own listbox (`#customer-list`, `main.js:356-416`, `style.css:110-142`) by the user's decision recorded in `docs/features/invoice-tool/flow.md:202`.
- Upstream: browsers filter datalist suggestions by the field's current value; Chromium matches the value as a substring of the option's value or label (Chromium code review 2183773003, https://codereview.chromium.org/2183773003; summary in https://hongkiat.com/blog/search-select-using-datalist, which notes a second click as the only manual way to see all). Not a bug Chromium will change: it is the specified behaviour. Weaker provenance: from a web search, sources not opened.

## Findings

- Reproduction (measured, partly): a minimal page with the same markup (`input list="units" value="Pauschal"` plus the same four options) in the thread's Chromium (UA `Chrome/158`); click the field, ArrowDown. The field renders with the same ▼ indicator as the user's screenshot, but the native suggestion popup is drawn outside the page and does not appear in the screenshot or the accessibility tree (`combobox [active]: Pauschal`, no options). So the popup's content can't be measured here.
- The user's screenshot is the measured symptom: in WebView2 (Chromium) the field holds "Pauschal" (clipped to "Paus") and the list shows only "Pauschal".
- Root cause (verified against Chromium's documented behaviour, applied to `main.js:95`; inferred for WebView2 since it is Chromium): the native datalist shows only the options that contain the field's current text. After a pick, the text is the whole unit, so the only match is that unit; the other units come back only after he deletes the text. Nothing in our code clears or widens the list.
- No UI test harness exists (no npm, tests only in `invoice-core`), and the native popup can't be read by a test.
- Regression check (agreed at Gate 1): `/tmp/claude-1000/-home-t3--t3-worktrees-dead-invoices-t3-1ba5d833-e9a3c80f04f88153/0eb0b629-b510-4a92-8912-2c62e24adaf3/scratchpad/check/build.py <tree>` writes `check.html` (the real index.html, style.css and main.js with a stubbed `window.__TAURI__`); served from that folder (`python3 -m http.server 8765 --bind 127.0.0.1`), opened in the thread's Chromium preview, then `/tmp/claude-1000/-home-t3--t3-worktrees-dead-invoices-t3-1ba5d833-e9a3c80f04f88153/0eb0b629-b510-4a92-8912-2c62e24adaf3/scratchpad/check/assert.js` evaluated in the page.
- Before the fix (base 8aaf98f, measured): `FAIL` — `all units on focus after a pick: got [], want ["Std.","Stück","Pauschal","km"]`, `field after clicking Std.: got "Pauschal"`, `draft after clicking Std.: got "Pauschal"`, `typing filters: got []`, `ArrowDown twice + Enter picks km: got ["k","k"]`. The draft held "Pauschal", so the stubbed page is wired; the failure is the missing list.
- With the fix (measured): `PASS`, twice on fresh loads. Also with real preview clicks: type "Pauschal", click Menge, click Einheit → all four units under the field; click "Std." → field and draft "Std.", focus stays; click again → all four again, none clipped (list 77.6 px wide).
- Full suite (measured, uncommitted tree on 8aaf98f): `nix develop -c cargo test -p invoice-core` all ok (12 + 10 + 4 + 9 tests); `node --check desktop/ui/main.js` ok. The core suite doesn't cover the UI; the desktop crate wasn't built (it embeds the UI as static files).
- Phase 5 proof (fresh sonnet agent, scratch worktree of snapshot b68c3d3, measured by it; its cleanup re-checked here): with the fix `PASS`; with the three fix files restored to 8aaf98f, `FAIL` with the same five reasons as above, page loaded (`draft.lines.length` = 2). Repo status unchanged before and after.

## Options

### Fix

Picked: A, an own unit list like the customer picker, with the Chromium-preview regression check kept in the scratchpad.

- **A, recommended: an own unit list, as the customer field has.** Drop the datalist; under the focused Einheit field show a listbox of the four units: on focus or click all four; while typing, the units containing the typed text (ignoring case), and all four again when the text is empty or equals a unit. Click or ArrowUp/Down + Enter picks, Escape closes; free text stays. Touches `desktop/ui/index.html` (datalist → one listbox), `desktop/ui/main.js` (`lineRow` and new handlers, modelled on `showCustomerList`/`pickCustomer`), `desktop/ui/style.css` (the `#customer-list` rules shared with the unit list). Why: the behaviour is ours, not the WebView's, it matches the picker he already uses for customers, and the list is in the DOM, so it can be checked.
- **B: keep the datalist and empty the field while the list opens.** On click, stash the unit, set the field to '' so the WebView shows all four, restore it on blur if nothing was picked. Smaller (~10 lines in `main.js`), but it fights native behaviour (the input event writes '' to the draft and the preview flickers, keyboard opening differs) and stays unprovable here.
- **C: a `<select>`.** Shows all units always, but drops free text units (D11), so not offered as a real option.

Regression check (no harness exists, needs your yes): a script run in the thread's Chromium preview that loads the real `index.html`, `style.css` and `main.js` with a stubbed `window.__TAURI__`, puts "Pauschal" into line 1's Einheit, focuses it, and asserts that four unit options are shown and that clicking "Std." sets the field and the draft to "Std.". Before the fix it fails (no option is shown in the page: the datalist's popup is native); with A it passes. Kept in the scratchpad, not the repo.

## Plan review

## Tasks

Task 1: base 8aaf98f952ec961ebbfa447f391f0ea38ba9ed70, untracked at start: docs/features/einheit-dropdown-reselect/flow.md. Files: desktop/ui/index.html, desktop/ui/main.js, desktop/ui/style.css (the check stays in the scratchpad). files clean.
Fix 1: base 51ab6ed862bd0c5a261902264467ca27fee20fc0, untracked at start: docs/audits/2026-12-11-review-einheit-dropdown-reselect.md, docs/features/einheit-dropdown-reselect/flow.md. Files: desktop/ui/main.js (the check's new assertion lives in the scratchpad assert.js). files clean (main.js +2; round 2: main.js +5 −2 in all).
Fix 2: base 51ab6ed862bd0c5a261902264467ca27fee20fc0, untracked at start: as Fix 1. Files: scratchpad check/assert.js only (outside the repo). files clean.
Task 2: base 1282d0ab2648b0935001edec8aa26e602c18eda4, untracked at start: docs/audits/2026-12-11-review-einheit-dropdown-reselect.md, docs/features/einheit-dropdown-reselect/flow.md, docs/solutions/datalist-offers-only-the-picked-option.md. Files: desktop/ui-check/build.py, desktop/ui-check/assert.js, desktop/ui-check/README.md. Added 2026-12-11, by the user's decision at Decide (Parking lot h: do now). files clean (only desktop/ui-check/ beyond the run's own records).

## Rulings

- 2026-12-11, Task 2: the committed check reports a run that throws as `FAIL` (`check.html#check` catches it) and its lookups are null-safe, so the code before the fix gives a clean FAIL list instead of a TypeError (seen on the first run against 8aaf98f) — costs nothing. — confirmed (Decide 2026-12-11)

- 2026-12-11, Task 2: the check goes to `desktop/ui-check/`, not `desktop/ui/check/` — `frontendDist` is `ui`, so anything under `desktop/ui/` ships inside the app — costs nothing. — confirmed (Decide 2026-12-11)

- 2026-12-11, Fix 1 round 2: the pick marks its input event (`detail: 'picked'`) so the handler doesn't reopen the list — `pickUnit` keeps reusing the handler for the draft, the new line and the preview instead of copying them; checking `isTrusted` instead would break the check's synthetic typing — costs a second meaning for the input event if another caller ever dispatches one. — confirmed (Decide 2026-12-11)

- 2026-12-11, Fix 1: scroll only the list into view, not each highlighted option — once the list is fully visible every option is — costs a hidden highlight only if the form is shorter than the list (~100 px). — confirmed (Decide 2026-12-11)

- 2026-12-11, Task 1: the unit list is its own copy of the customer picker's code (show/hide/highlight/pick, ~70 lines) rather than one shared picker for both — merging would rewrite the working customer field, outside this fix — costs duplicated logic if wrong (parked below). — confirmed (Decide 2026-12-11)
- 2026-12-11, Task 1: one `#unit-list` element, moved into the focused Einheit cell and held in a constant, since `renderLines` replaces the rows — costs a stale list position only if a row is re-rendered while the list is open (it closes on blur first). — confirmed (Decide 2026-12-11)
- 2026-12-11, Task 1: the list grows to its widest unit (`right: auto; min-width: 100%`), since "Pauschal" clipped in the 5.5em column (seen in the preview) — costs nothing for the four units; a long free-text unit isn't in the list. — confirmed (Decide 2026-12-11)
- 2026-12-11, Task 1: the check serves the generated page from the scratchpad on 127.0.0.1:8765 (python http.server) because the preview only opens http URLs — costs nothing; stopped after the run. — confirmed (Decide 2026-12-11)

## Parking lot

- `desktop/ui/main.js`: the customer and unit pickers share their logic in two copies; one small picker helper would serve both. — follow-up (Decide 2026-12-11)
- check (from /learn): the regression check lives only in the scratchpad (`check/build.py`, `check/assert.js`), which a reboot can clear, and the UI has no test harness in the repo. Commit it (e.g. under `desktop/ui/check/`) with a short how-to; it must fail on the datalist version (shown: base 8aaf98f FAIL, 5 assertions). — do now (Decide 2026-12-11): Task 2

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| A picked unit can be changed: the list shows all units when the field is empty or holds a unit | Task 1 | `desktop/ui/main.js:224` (`showUnitList`) | scratchpad `check/assert.js`: "all units on focus after a pick", "field/draft after clicking Std." |
| Typing still filters and free text stays | Task 1 | `desktop/ui/main.js:226-228`, input handler `main.js:191` | "typing filters", "free text stays in the draft", "no match, no list" |
| Keyboard: ArrowUp/Down, Enter, Escape | Task 1 | `desktop/ui/main.js:277-286` | "ArrowDown twice + Enter picks km" (Escape not asserted) |
| A click into the focused field reopens the list | Task 1 | `desktop/ui/main.js:273-275` | real-click run in Findings (not in assert.js) |
| The native datalist is gone; the list sits under the field | Task 1 | `desktop/ui/index.html:78`, `desktop/ui/style.css:110-150` | real-click run in Findings |

## Review

- Scope: `branch: t3/fix-einheit-dropdown-reselect ← origin/main (merge-base 8aaf98f), 3 files, +106 −14, uncommitted`. origin/main has moved (db34c88, the Rust 2024 upgrade; no `desktop/ui` change). Local `main` is stale (bd9dfd8).
- Lens docs (sonnet): no findings. `docs/features/invoice-tool/plan.md:851,853,927` still name datalists, but they are the original build's plan steps (historical), as with the customer datalist replaced earlier; CLAUDE.md made untrue by nothing.
- Lens correctness (sonnet, neutral brief since the work is uncommitted): no findings; traced by reading, not run. Not exercised: real WebView2, the list in the last row against `#invoice { overflow: auto }`, focus loss when a focused field is removed from the DOM.
- Lens tests (flows:pr-test-analyzer, sonnet): candidates, reasoned mutations (not run): T1 Escape untested (`main.js:282`); T2 bare Enter with nothing highlighted untested, mutation would write "undefined" (`main.js:283`); T3 the mousedown guard untested, synthetic events can't show blur (`main.js:289`); T4 click-to-reopen untested (`main.js:272-274`); low: T5 case folding, T6 ArrowUp/wrap, T7 focusout and rows other than 0.
- Lens naming (domain, pattern, meaning combined, sonnet): Domain and Pattern none; Meaning N1 `all` (`main.js:227`) reads as a list, N2 local `unit` (`main.js:95`) holds the input element while `unit` elsewhere is the string. Both low.
- Lens lean (opus): no findings. One smaller way offered: L1 merge the unit and customer pickers into one listbox helper (~50 lines fewer); already a Ruling and a Parking-lot line.
- Verify (ultracode on, the user's opt-in 2026-12-11): workflow wf_0d4f377c-a91 — per test candidate one measured mutation run in Chromium plus one severity skeptic; per naming candidate two refuters; L1 checked against the decision records; probes P1 (list in the last row vs `#invoice` scrolling) and P2 (re-render, focus, last-line picks, Tab) for the paths the correctness lens couldn't run.
- Verify result: 2 findings (1 fix before merge, 1 worth doing), 5 dropped, 1 settled. Audit: [docs/audits/2026-12-11-review-einheit-dropdown-reselect.md](../../audits/2026-12-11-review-einheit-dropdown-reselect.md).
- Verdict: 1 to fix before merge.
- Fixes (Gate 2 picks 1, 2): the check gained the six Fix 2 assertions and a Fix 1 assertion (a long invoice, line 13's Einheit field 10 px above the scrolled form's bottom edge, the list must open fully in view); previous version kept as scratchpad `check/assert.v1.js`. Before Fix 1 (measured): `FAIL\nthe list opens fully in view: got false, want true`, every other assertion passing. After `unitList.scrollIntoView({ block: 'nearest' })` in `showUnitList` (`main.js:238-239`): `PASS`. Not added: scrolling the highlighted option into view, since the whole list is in view once it opens.
- Latest full run (after the fixes, HEAD 8aaf98f, tree = the three UI files plus the untracked audit and run folder): `node --check desktop/ui/main.js` ok; `nix develop -c cargo test -p invoice-core` all ok (12 + 10 + 4 + 9); the check PASS.
- Fix check round 1 (workflow wf_e3b9367b-f28: a fix checker on opus, an adversary on opus, a mutant rerun on sonnet): Fix 1 resolves the finding (real clicks at 900x600: list y 498-600 inside `#invoice` 44-600, highlighted options visible, the document never scrolls; `#customer-list` can't open out of view, measured). Fix 2: all six behaviours asserted, mutants M1-M8 each killed by the new check and all passing the old one. **FAIL, next to Fix 1** (measured by the adversary with a no-fix control): a pick from a filtered list near the bottom scrolled the form 25-71 px, because `pickUnit`'s input event made the input handler reopen the full list and `scrollIntoView` before the list was hidden.
- Fix 1 round 2: new assertion "a pick from a filtered list leaves the form where it was" FAILED first (`got ["Pauschal",383], want ["Pauschal",319.5]`); `pickUnit` now dispatches `CustomEvent('input', { detail: 'picked' })` and the input handler skips `showUnitList` for it (`main.js:191`, `main.js:258-260`); then PASS. Re-run: `node --check` ok, `cargo test -p invoice-core` all ok, files check `main.js` only (+5 −2 since the fix base).
- Fix check round 2 (workflow wf_a40ec20e-ce3, two fresh opus agents): 19 of 19 PASS — (a) and (b) with real input at 1000x700 and 1280x800, against a control without the `picked` guard that scrolls +21.5 to +45 px; picks on the last line still add the empty line and schedule the preview; typing after a pick reopens and filters; no other `input` listener or dispatch in main.js; the customer picker still works.
- Review outcome: Verdict line "1 to fix before merge" at the report; both picks fixed (Fixed lines in the audit). Rework: Fix 1 failed its first fix check once.
- Task 2 (Decide round 1, Parking lot h): `desktop/ui-check/build.py`, `assert.js`, `README.md`. Measured: on the current tree `check.html#check` → title `PASS`; on 8aaf98f's `desktop/ui` (via `git archive`) first a TypeError, then after making the lookups null-safe a clean `FAIL` with 16 reasons (no list, field keeps "Pauschal", …). A fresh sonnet agent followed the README literally: PASS on the current tree, the same clean FAIL on the old tree, no README errors, repo status unchanged, no `__pycache__` left.
- Latest full run (after Task 2; HEAD 8aaf98f, uncommitted: the three UI files, `desktop/ui-check/`, CLAUDE.md, the run's docs): `node --check desktop/ui/main.js` ok, `node --check desktop/ui-check/assert.js` ok, `python3 -m py_compile desktop/ui-check/build.py` ok, `nix develop -c cargo test -p invoice-core` all ok (12 + 10 + 4 + 9), the UI check PASS.
- Checks: the run in Findings (core tests, `node --check`, the regression check) on 8aaf98f with only the three UI files and flow.md changed.

## Learned

- `CLAUDE.md` ("Driving the real app"): one line — check window-only behaviour without a build: one page with a stubbed `window.__TAURI__`, served on 127.0.0.1, in a Chromium preview; native datalist/select popups aren't in the DOM; `dispatchEvent` never moves focus.
- `docs/solutions/datalist-offers-only-the-picked-option.md`: the root cause, the fix and how to spot it.
- Parked: committing the UI check to the repo — built at Decide's pick as Task 2 (`desktop/ui-check/`).

## Run verdict

Worked as a whole: not checked: the desktop crate build was skipped (disk space; accepted, CI builds it); clean: no (Fix 1 failed its first fix check: a pick from a filtered list scrolled the form; fixed in round 2). By Decide's rules, 2026-12-11.
