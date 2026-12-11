# Frontend tests: plan

## Design

Provisional until the approach is picked in Phase 2: the rows below hold for any approach that loads the real page
with a fake `invoke`; the new files are placeholders for the picked runner.

### Wiring map

| kind | where | what | req |
| --- | --- | --- | --- |
| entry point | `desktop/ui/index.html:7` | loads `main.js` as a classic deferred script; a test loads this page as it is | |
| entry point | `desktop/ui/main.js:1` | reads `window.__TAURI__.core.invoke` at load: the fake goes in before the script runs | |
| entry point | `desktop/ui/main.js:563` | `start()` runs on load: `customers`, `load_settings`, then `new_draft` or the Settings dialog | |
| call site | `desktop/ui/main.js:20` | `errorText` maps a rejection to its text or `Interner Fehler` (D29) | |
| call site | `desktop/ui/main.js:124` | `runPreview` drops a reply older than the one shown | |
| call site | `desktop/ui/main.js:196` | line reorder and remove | |
| call site | `desktop/ui/main.js:246` | Print: buttons disabled, `FileExists` asks through `ask`, `Invalid`, `NumberTaken`, `Printed` | |
| call site | `desktop/ui/main.js:323` | History: open, copy, delete with `ask` | |
| call site | `desktop/ui/main.js:399` | customer combobox keyboard | |
| call site | `desktop/ui/main.js:464` | Settings validation and save; required first-run dialog re-opens on close (`:514`) | |
| must not change | `desktop/ui/main.js:1` | the page reads the global `window.__TAURI__` that `withGlobalTauri` injects; no module system, no build step | |
| must not change | `desktop/tauri.conf.json:8` | `frontendDist` stays `ui`: the installer embeds exactly that folder, so test files must not ship in it unnoticed | |
| must not change | `.github/workflows/ci.yml:37` | the `core` job's fmt check and core tests stay as they are | |
| module touched | `.github/workflows/ci.yml:31` | a frontend test step or job joins CI | |
| new file | `desktop/ui-tests/main.test.js` | the frontend tests (placeholder name and runner) | |

### Flow

```flow
you     @1,1  Developer or CI                {stage 1}
runner  @2,1  Test runner | one command      {key, new, stage 1}
page    @3,1  index.html + main.js | as shipped  {stage 2}
fake    @3,2  Fake invoke | canned replies   {new, stage 2}
check   @2,2  Assertions | DOM and calls     {new, stage 3}
you -> runner: runs                 {hot, stage 1}
runner -> page: loads               {hot, stage 2}
page -> fake: invoke(cmd, args)     {hot, stage 2}
runner -> check: asserts            {stage 3}
stage 1: One command runs the frontend tests, locally and in CI.
stage 2: The shipped page runs against a fake invoke that records each command and answers it.
stage 3: Tests check what the page shows and which commands it sent.
```

### Files

```files
+ desktop/ui-tests/main.test.js  the frontend tests (placeholder)
~ .github/workflows/ci.yml  runs the frontend tests
~ CLAUDE.md  the command to run them
```

### Seams

### Decisions
