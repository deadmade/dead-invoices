---
flow: feature
phase: brainstorm
now: Waiting for you: brainstorming asked what the frontend tests should protect against; the prior-art report is still running.
---

# Frontend tests: flow

## Request

> Hey, I would like to add a proper but lightweight frontend tests

## Artifacts

- Prior art: [prior-art.md](prior-art.md) (running)
- Earlier stub: [../frontend-test-suite/flow.md](../frontend-test-suite/flow.md), an /implement run (untracked) that
  stopped at Read on 2026-12-11 because "a proper test suite for the frontend" left the design open; its Grounding is
  reused below.

- Spec:
- Plan: [plan.md](plan.md) (Design section only until Gate 1)
- ADRs:
- Glossary:

## Gates

- Gate 1, spec and Design section approved:
- Gate 2, plan approved:

## Skipped

## Grounding

- The frontend is three files with no build step and no npm: `desktop/ui/index.html` (174 lines),
  `desktop/ui/main.js` (563 lines), `desktop/ui/style.css` (340 lines). `tauri.conf.json` sets
  `withGlobalTauri: true` and `frontendDist: "ui"`, so the page gets `window.__TAURI__` injected.
- `main.js` is a classic script loaded with `defer` (`desktop/ui/index.html:7`): it reads
  `window.__TAURI__.core.invoke` at load (`desktop/ui/main.js:1`), binds every listener at top level and calls
  `start()` at the end (`desktop/ui/main.js:563`). Nothing is exported, so no function can be imported on its own: a
  test loads the whole page with a fake `invoke`, or drives the real app. All Rust traffic goes through that one
  `invoke`: it is the page's only seam.
- The page calls 13 Tauri commands (`desktop/src/lib.rs:323`): `load_settings`, `save_settings`, `pick_folder`,
  `pick_logo`, `new_draft`, `preview`, `print_invoice`, `history`, `load_printed_invoice`, `copy_printed_invoice`,
  `delete_printed_invoice`, `customers`, `app_info`.
- Logic worth pinning: `errorText`/`APP_MESSAGES` (`main.js:18`–`25`, D29); the trailing empty line and `sentDraft`
  (`:48`–`61`); line reorder/remove (`:196`); stale-preview ordering (`:124`–`134`); `markErrors` (`:157`); the Print
  reply flow with the D25 `ask` dialog and the buttons disabled while it runs (`:246`–`282`); History actions
  (`:323`); the customer combobox keyboard (`:399`); Settings validation, the required first-run dialog and its
  re-open on close (`:425`–`516`).
- It uses `HTMLDialogElement.showModal`/`close`/`returnValue`, `<form method="dialog">`, `cancel` events, `focus`,
  `closest`, `:scope >` selectors, `Array.prototype.at`, `setTimeout` (300 ms preview debounce). No layout APIs.
- Tests today (`docs/features/invoice-tool/plan.md:220`) cover only `invoice-core`; the running app is "a manual
  checklist per task … nothing here is automated". CI (`.github/workflows/ci.yml`) runs `cargo fmt --check` and
  `cargo test -p invoice-core` on ubuntu-latest, windows-latest and windows-11-arm, and builds the NSIS installers; no
  UI job, and `paths-ignore` skips docs and tooling files.
- Tooling: no Node, Deno or Bun in `flake.nix`; Node 24.22.3 is on the dev machine's PATH (system-wide, measured),
  Deno and Bun are not. GitHub's ubuntu and windows runners ship Node (assumed; prior art to confirm).
- The invoice-tool run drove the real app end to end, by an agent, through tauri-driver and WebKitWebDriver under
  xvfb (`docs/features/invoice-tool/flow.md:125`–`126`); CLAUDE.md "Driving the real app" records the recipe.
  Native pickers and the startup error dialog can't be driven.
- Open follow-ups a suite would touch: a check that every Rust `Err` text starts with an `APP_MESSAGES` prefix
  (`docs/features/invoice-tool/flow.md`, Parking lot, last line), and several `main.js` Minor findings.
- Domain docs: `GLOSSARY.md` (Draft, Print, Line item, History, Settings, …); one ADR,
  `docs/adr/0001-tauri-with-typst-in-process.md` (plain HTML/JS, no framework; Windows only). Nothing contradicts a
  test suite.

## Prior art

- Report: [prior-art.md](prior-art.md) (sonnet, 2026-12-11). Web search failed for the agent, so no comparable
  no-build Tauri app was found; it read official docs directly. Four approaches: A DOM emulator (jsdom/happy-dom)
  under `node:test` with a fake `__TAURI__`; B a real browser (Playwright, WDIO browser mode) on the static files with
  an injected fake; C end to end through `tauri-driver`; D no JS tests, logic pinned in Rust (status quo).
- Constraints it raised: `mockIPC` fakes `__TAURI_INTERNALS__`, not the `__TAURI__.core.invoke` this page reads; the
  fake must be in place before `start()` runs; jsdom lacks `showModal` (issue #3294); happy-dom has `<dialog>`; every
  option except D needs an npm package, a browser download or a second runtime.
- Source check (2026-12-11, three opus checkers by source cluster, workflow `wf_6f5cd9e1-c54`): 38 confirmed / 4 not
  supported (3 distinct claims) / 0 couldn't open; inferred claims 12 follow, 2 don't; 9 cited nothing. Corrected in
  the report: WDIO browser mode can't mock load-time calls under either protocol (so it can't serve `start()`);
  Tauri now recommends WDIO + an embedded WebDriver plugin over bare `tauri-driver`; happy-dom doesn't support
  Esc-to-close; `node:test`'s `mock.timers` isn't shown to reach a jsdom window's timers; Playwright's `msedge`
  channel is the closest to WebView2.

## Findings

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
