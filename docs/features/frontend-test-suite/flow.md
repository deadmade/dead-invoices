---
flow: implement
phase: read
now: Waiting for you: the request is neither a ticket nor a plan, so it needs /design-feature frontend-test-suite first; /implement frontend-test-suite continues once a plan exists.
---

# Frontend test suite: flow

## Request

> Hey, could we pls implement a proper test suite for the frontend?

## Artifacts

- None yet: the request is a wish, not a ticket or a plan.

## Gates

## Skipped

## Grounding

- The frontend is three files with no build step and no npm: `desktop/ui/index.html` (174 lines),
  `desktop/ui/main.js` (563 lines), `desktop/ui/style.css` (340 lines).
- `main.js` is a classic script (`index.html` loads it with `defer`, not as a module): it reads
  `window.__TAURI__.core.invoke` at load (`desktop/ui/main.js:1`), binds every listener at top level and calls
  `start()` at the end (`desktop/ui/main.js:563`). Nothing is exported, so no function can be imported on its own;
  a test has to load the whole page with a fake `invoke`, or drive the real app.
- The UI calls 14 Tauri commands (`desktop/src/lib.rs:323`, handlers at `desktop/src/lib.rs:56`–`226`): settings,
  pickers, `new_draft`, `preview`, `print_invoice`, history, customers, `app_info`.
- Logic worth pinning in the page: `errorText` and `APP_MESSAGES` (`desktop/ui/main.js:18`–`25`, D29); the trailing
  empty line and `sentDraft` (`:48`–`61`); line reorder and remove (`:196`); stale-preview ordering (`:124`–`134`);
  error marking (`:157`); the Print reply flow, including the D25 `ask` dialog (`:246`–`282`); history actions
  (`:323`); the customer combobox keyboard (`:357`–`416`); Settings validation and the required first-run dialog
  (`:425`–`516`).
- Today's test seams (`docs/features/invoice-tool/plan.md:220`) cover only `invoice-core`; the running app is "a
  manual checklist per task … nothing here is automated". CI (`.github/workflows/ci.yml`) runs `cargo fmt --check`
  and `cargo test -p invoice-core` on Linux and both Windows targets, and builds the installers; no UI job.
- Prior art: the invoice-tool run drove the real app end to end once, by hand, through tauri-driver and
  WebKitWebDriver under xvfb (`docs/features/invoice-tool/flow.md:125`); CLAUDE.md "Driving the real app" records the
  recipe. Native pickers and the startup error dialog can't be driven.
- Open follow-ups that a suite would touch: an `APP_MESSAGES` check against every Rust `Err` text
  (`docs/features/invoice-tool/flow.md:170`) and several `main.js` Minor findings (`:149`, `:167`, `:168`).

## Findings

- Not a ticket: it leaves the design open (which seam: a fake `invoke` in a DOM, a headless browser, or the real
  app over WebDriver; what runtime and tooling with no npm; whether CI runs it, and on which OS; which behaviours
  count as "proper" coverage; whether `main.js` may be restructured to be testable). Stopped at Phase 1 and offered
  /design-feature, 2026-12-11.

## Options

## Plan review

## Tasks

## Rulings

## Parking lot

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |

## Review

## Learned

## Run verdict
