# Frontend tests: plan

<!-- glance -->
```
Plan: Frontend tests: plan · 6 tasks · ~1645 lines · 21 files
 1  [1 Window helpers, fake Ru…]
 2  [2 CI job, CLAUDE.md rule … ←1]  [3 Line items, preview and… ←1]  [5 History, customer list … ←1]
     [6 The theme tests replace… ←1]
 3  [4 The Einheit list tests … ←1,2]

#  does                                                          files  adds                            size
1  Adds the command that runs window tests in headless Chromiu…  5      `desktop/ui-tests/window.mjs`…  ~520
2  Runs the window tests on every pull request and on `main`, …  3      the CI job `ui` (ADR-0002 was…  ~45
3  Pins what happens to the line items, the preview's totals a…  2      `desktop/ui-tests/lines.test.…  ~270
4  Moves the Einheit list's one-off browser check into the win…  4      `desktop/ui-tests/units.test.…  ~270
5  Pins the History actions, the customer list's keyboard and …  3      `desktop/ui-tests/history.tes…  ~370
6  Ports dark mode's theme check into the window tests, so `de…  4      `desktop/ui-tests/theme.test.…  ~170
```
<!-- /glance -->

## Design

Approach B (flow.md, Options): the shipped page in real headless Chromium, driven over the DevTools protocol by
dependency-free Node helpers, with a fake `window.__TAURI__` installed before `main.js` runs. Built on the branch
`t3/frontend-tests` from `origin/main` at cc6557b, which already has the per-mode tax-number rule (#11), the own
Einheit list with its one-off check `desktop/ui-check/` (#13) and the Verlauf search and sort (#14).

### Wiring map

| kind | where | what | req |
| --- | --- | --- | --- |
| entry point | `desktop/ui/index.html:7` | loads `main.js` as a classic deferred script; each test loads this page unchanged | R2 |
| entry point | `desktop/ui/main.js:1` | reads `window.__TAURI__.core.invoke` at load: the fake is installed before any page script runs | R2 |
| entry point | `desktop/ui/main.js:706` | `start()` runs on load: `customers`, `load_settings`, then `new_draft` or the Settings dialog | R5 |
| call site | `desktop/ui/main.js:20` | `errorText` maps a rejection to its text or `Interner Fehler` (D29) | R5 |
| call site | `desktop/ui/main.js:122` | `schedulePreview` debounces the preview by 300 ms with `setTimeout` | R1, R5 |
| call site | `desktop/ui/main.js:131` | `runPreview` drops an answer older than the one shown | R7 |
| call site | `desktop/ui/main.js:200` | line reorder and remove | R5 |
| call site | `desktop/ui/main.js:224` | the Einheit list: `showUnitList`, keys (`:280`), `mousedown` keeps the focus (`:292`) | R5 |
| call site | `desktop/ui/main.js:334` | Print: buttons disabled, `FileExists` asks through `ask`, `Invalid`, `NumberTaken`, `Printed` | R5 |
| call site | `desktop/ui/main.js:458` | History: open, copy, delete with `ask` | R7 |
| call site | `desktop/ui/main.js:405` | History search and sort (`renderHistory`); Enter in the search field is held back (`:447`), a column click sorts (`:451`) | R7 |
| call site | `desktop/ui/main.js:534` | customer list keyboard; `mousedown` on the list keeps the focus (`:546`) | R7 |
| call site | `desktop/ui/main.js:606` | Settings validation and save; the per-mode tax-number rule (`:616`, `showVatId` at `:591`) | R7 |
| call site | `desktop/ui/main.js:652` | the required Settings dialog refuses Escape (`cancel`) and re-opens on `close` (`:657`) | R5 |
| must not change | `desktop/ui/main.js:1` | the page reads the global `window.__TAURI__` that `withGlobalTauri` injects; no module system, no build step, no test hooks | G4 |
| must not change | `desktop/tauri.conf.json:7` | `frontendDist` stays `ui`: the installer embeds exactly that folder, so the tests live outside it | G4 |
| must not change | `.github/workflows/ci.yml:37` | the `core` job's fmt check and core tests stay as they are | R4 |
| must not change | `CLAUDE.md:27` | the tauri-driver note (WebDriver clicks inside a modal under xvfb) stays: it is about the real-app recipe | G1 |
| module touched | `.github/workflows/ci.yml:36` | a `ui` job runs the window tests with the GitHub runner's Node and Chromium; not a required check | R4 |
| module touched | `flake.nix:7` | a second dev shell `ui` with `nodejs` and `chromium`; the default shell stays as it is | R1 |
| module touched | `CLAUDE.md:28` | the one-off `desktop/ui-check/` recipe gives way to the window tests' command and the rule that a window change comes with a test | R6 |
| module touched | `desktop/ui-check/assert.js:1` | removed: its Einheit checks move to `units.test.mjs` with real input; `build.py` and `README.md` go with it | R5 |
| new file | `desktop/ui-tests/window.mjs` | the window helpers: start headless Chromium, speak the DevTools protocol over a pipe, open a fresh page per test, click/type/key/read | R1, R2, R3, R8 |
| new file | `desktop/ui-tests/fake-tauri.js` | the fake `window.__TAURI__.core.invoke`: answers from the test's table, records every call | R2 |
| new file | `desktop/ui-tests/window.test.mjs` | the window helpers' own failure reports and real input | R2, R3 |
| new file | `desktop/ui-tests/start.test.mjs` | start with and without Settings; the error-text mapping | R5 |
| new file | `desktop/ui-tests/lines.test.mjs` | line items: empty line at the end, reorder, remove, preview | R5, R7 |
| new file | `desktop/ui-tests/units.test.mjs` | the Einheit list | R5 |
| new file | `desktop/ui-tests/print.test.mjs` | Print replies and the yes/no question | R5 |
| new file | `desktop/ui-tests/history.test.mjs` | History open, copy, delete | R7 |
| new file | `desktop/ui-tests/customers.test.mjs` | the customer list | R7 |
| new file | `desktop/ui-tests/settings.test.mjs` | Settings validation and save | R7 |

### Flow

```flow
you      @1,1  Developer, agent or CI       {stage 1}
nodetest @2,1  node --test | built in       {key, stage 1}
tests    @3,1  *.test.mjs | steps and checks  {new, stage 1}
helpers  @3,2  window.mjs | window helpers  {new, stage 2}
chrome   @2,2  Headless Chromium | real input  {new, stage 2}
page     @2,3  index.html + main.js | as shipped  {stage 2}
fake     @3,3  fake-tauri.js | answers, records  {new, stage 3}
you -> nodetest: runs                  {hot, stage 1}
nodetest -> tests: loads each file     {stage 1}
tests -> helpers: click, type, check   {hot, stage 2}
helpers -> chrome: DevTools pipe       {hot, stage 2}
chrome -> page: fresh page per test    {hot, stage 2}
page -> fake: invoke(cmd, args)        {hot, stage 3}
helpers -> fake: sets answers          {stage 3}
stage 1: One command runs every test file with Node's built-in runner.
stage 2: Each test gets a fresh shipped page in headless Chromium and acts on it with real clicks and keys.
stage 3: The fake answers each invoke from the test's table and records it; the test checks the page and the calls.
```

### Files

```files
+ desktop/ui-tests/window.mjs  the window helpers: Chromium over a DevTools pipe, one fresh page per test
    + windowTest  registers a node:test test with a fresh window
    + openWindow  starts a fresh page with the fake installed
    + answersWithSettings  answers for a window that starts with Settings
+ desktop/ui-tests/fake-tauri.js  the fake invoke, injected before main.js
+ desktop/ui-tests/window.test.mjs  the helpers' own failure reports and real input
+ desktop/ui-tests/start.test.mjs  start and error text
+ desktop/ui-tests/lines.test.mjs  line items and preview
+ desktop/ui-tests/units.test.mjs  the Einheit list
+ desktop/ui-tests/print.test.mjs  Print replies
+ desktop/ui-tests/history.test.mjs  History actions
+ desktop/ui-tests/customers.test.mjs  customer list
+ desktop/ui-tests/settings.test.mjs  Settings form
- desktop/ui-check/assert.js  moved into units.test.mjs
- desktop/ui-check/build.py  no longer needed
- desktop/ui-check/README.md  no longer needed
~ flake.nix  a ui dev shell with nodejs and chromium
~ .github/workflows/ci.yml  a ui job runs the window tests
~ CLAUDE.md  the command and the test rule replace the ui-check recipe
desktop/ui-tests/window.mjs uses desktop/ui-tests/fake-tauri.js
desktop/ui-tests/start.test.mjs uses desktop/ui-tests/window.mjs
desktop/ui-tests/units.test.mjs uses desktop/ui-tests/window.mjs
```

### Seams

- The missing Rust side: resolved in `desktop/ui-tests/fake-tauri.js`; never seen by `desktop/ui/main.js`,
  `desktop/ui/index.html` or the test files, which set answers only through the window helpers.
- The browser and its protocol: resolved in `desktop/ui-tests/window.mjs`; never seen by the test files, which use
  its click, type, key and read helpers.
- Shipping: resolved by the folder: tests live in `desktop/ui-tests/`, outside `frontendDist`; never seen by the
  installer.

### Decisions

- **D1** Do tests act through real input over the DevTools protocol rather than synthetic DOM events → yes: clicks, typing and keys go through `Input.*` (measured: synthetic Escape neither fires `cancel` nor closes a modal, synthetic click doesn't move focus)
- **D2** Is `node:test` the test framework, with the window helpers as its browser layer → yes: `node:test` gives per-test results, exit code, name filtering (R9), timeouts and parallel files; `window.mjs` adds only the browser, the fake's answers and click/type/key/read helpers; no npm
- **D3** Do tests wait in real time for the 300 ms preview, with test files run in parallel → yes: the page's own timers stay real; tests wait for the matching call, up to 2 s; the 20 s budget (R1) is measured in the build
- **D4** Does any uncaught page error or `console.error` fail a test unless the test expects it → yes
- **D5** Does CI run the tests in a new Linux-only `ui` job with the GitHub runner's Node and browser → yes, in `ci.yml`, not a required check (D9); the lookup finds the runner's `/usr/bin/chromium` (a Chromium 158 snapshot) before Google Chrome; nothing downloaded, no Windows or Edge run
- **D6** Does CLAUDE.md make a test part of every window change → yes: a change under `desktop/ui/` or a window bug fix comes with a test in `desktop/ui-tests/` that fails without it; implementers run the tests before committing and reviewers run them too
- **D7** Is the choice recorded as ADR-0002 → yes: [ADR-0002](../../adr/0002-window-tests-in-headless-chromium.md)
- **D8** Main merged #11 and #13 (with `desktop/ui-check/` and its CLAUDE.md line): build on `origin/main` and absorb that check → yes: a new branch `frontend-tests` from `origin/main`; `desktop/ui-check/` becomes `units.test.mjs` and its CLAUDE.md line gives way to the window tests'
- **D9** Is the CI `ui` job a required check → no: `ci.yml`'s workflow-level `paths-ignore` would leave it pending on docs-only pull requests, and release-please's pull request gets no CI; a failure turns the pull request red without GitHub enforcing it (G2, R4)
- **D10** Where do Node and Chromium come from on the dev machine → a second dev shell, `nix develop .#ui`; Chromium is 166 MiB to download and 743 MiB unpacked (measured), so the Rust shell stays without it
- **D11** How do the helpers talk to Chromium → over `--remote-debugging-pipe` (file descriptors 3 and 4, NUL-separated JSON): Chromium exits with all its processes when the test process dies, also on SIGKILL and SIGTERM (measured); no port, no WebSocket
- **D12** Plan review round 1's should-fix and consider findings → all applied as recommended (flow.md, Plan review): a click before the Escape test and its own re-open test, `release` by call number, the real database error text, waiting for Chromium's exit before removing its profile, time limits everywhere, waits that match on arguments, a `dead-invoices-ui-` profile prefix, no unused helper, one page per test without a browser context, `Braun` in the customer fixture, `window.mjs`/`window.test.mjs`, `expectPageError` that fails when the error never comes, and the renames

## Global Constraints

- The missing Rust side: resolved in `desktop/ui-tests/fake-tauri.js`; never seen by `desktop/ui/main.js`,
  `desktop/ui/index.html` or the test files, which set answers only through the window helpers.
- The browser and its protocol: resolved in `desktop/ui-tests/window.mjs`; never seen by the test files, which use
  its click, type, key and read helpers.
- Shipping: resolved by the folder: tests live in `desktop/ui-tests/`, outside `frontendDist`; never seen by the
  installer.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Work in the worktree `/home/t3/.t3/worktrees/dead-invoices/t3-6d71e401-595cdd30cf7d823b` on the branch
  `t3/frontend-tests` (from `origin/main` cc6557b, which has #14's Verlauf search and sort); line numbers in this plan
  are that commit's (flow.md, Deviations, "Base moved to cc6557b").
- No npm, no `package.json`, no lockfile, no downloaded browser: only Node built-ins (`node:test`, `node:assert`,
  `node:child_process`, `node:fs`, `node:os`, `node:path`, `node:url`) and a browser found on `PATH`, `chromium`
  first, then `google-chrome`.
- Node floor: 22 (GitHub's Ubuntu runner has 22.23.5; nixpkgs `nodejs` is 24.22.3).
- `desktop/ui/index.html`, `desktop/ui/main.js` and `desktop/ui/style.css` are not changed by this plan; a break
  check edits them only temporarily and ends with `git diff --exit-code desktop/ui/` clean.
- The command, verbatim, from the repo root: `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'`
  (outside Nix and in CI: `node --test 'desktop/ui-tests/*.test.mjs'`; a bare folder argument fails on Node 22 and
  24, measured); one test or group: add `--test-name-pattern=<text>`.
- The whole suite finishes in under 20 seconds on the dev machine (R1).
- Time limits: each DevTools request 5 s, a page load 5 s, `waitFor`/`waitForCall` 2 s, each `windowTest` 15 s
  (`node:test`'s `timeout`), the CI job 5 minutes.
- The fake's replies have the shapes `invoice-core` serializes: `Settings` (`sender{name,street,zip_city,phone,
  email,tax_number,vat_id,bank_holder,iban,bic,bank_name}`, `tax_mode` `"kleinunternehmer"|"vat19"`,
  `payment_days`, `next_invoice_number`, `output_folder`, `logo_name`), `Draft` (`customer{name,address,
  customer_number}`, `invoice_number`, `invoice_date`, `service_from`, `service_to`, `lines[{description,quantity,
  unit,unit_price}]`), preview `{computed:{lines:[{total,…}],totals:[{label,amount,strong}],…},errors:[{field,
  message}],pages:[]}`, Print `{kind:"Printed"|"Invalid"|"NumberTaken"|"FileExists", path?, errors?,
  invoice_number?, opened}`, `HistoryEntry{invoice_number,invoice_date,customer_name,total}`, `Customer`, `app_info`
  `{version,update_status}`; an error answer is a string that starts with an `APP_MESSAGES` prefix unless the test
  is about `Interner Fehler` (the store's real form: `Fehler in der Datenbank <path>: <error>`).
- Tests import `node:assert/strict`; a page-side variable a test sets is named so it can't collide with a `Window`
  built-in (`window.closeCount`, never `window.closed`).
- Test names and code are English and use the glossary's terms (Draft, Line item, Settings, Print, History); the
  window's texts the tests check are German, copied verbatim from `desktop/ui/main.js` and `desktop/ui/index.html`.
- Commits: Conventional Commits, one sentence, scope `ui` for the tests, `nix` for `flake.nix`; no co-author lines.
  The run's docs (`docs/features/frontend-tests/`, the superseded `docs/features/frontend-test-suite/`) are committed
  at Finish in one `docs:` commit, not by a task.
  No Rust changes, so `cargo fmt` has nothing to do.
- Stack pack: none matches the touched files (JS, Nix, YAML, Markdown); no Rust is touched, so
  `rust-best-practices` is not loaded.

## Test seams

- The command `node --test 'desktop/ui-tests/*.test.mjs'`: catches a broken window, a failing test's exit code, the
  name filter; misses Windows and WebView2 itself.
- `windowTest(name, answers, fn)` with its `Win` helpers (`desktop/ui-tests/window.mjs`): catches what the shipped
  page shows and sends for given Rust answers, with real clicks and keys, page errors and unanswered commands;
  misses whether the real Rust side answers that way (command or argument renames), native popups and pickers.
- `openWindow(answers)` and `Win.close()` (`desktop/ui-tests/window.mjs`): catches the helpers' own failure reports
  (unanswered command, unexpected or missing page error) without failing the suite; misses nothing beyond the
  helpers.
- The CI `ui` job: catches a pull request that breaks the window; misses docs-only pull requests (never run) and
  doesn't stop a merge on its own.

## Review Focus

- A page script error the test didn't look for (a typo in `main.js`, a `null` from a missing element): the test
  fails and prints the error (D4), even when every checked value looks right. Pinned in Task 1.
- A command the page sends that the test gave no answer for (a new `invoke`, or one sent once too often): the test
  fails naming it. Pinned in Task 1.
- A click on an element covered by an open modal: the helper does what a real click does (the covering element gets
  it) instead of reaching the element anyway. Pinned in Task 1.
- Typing into a field that already holds text, or clearing it: the field ends up holding exactly the typed text and
  the page got its `input` events. Pinned in Task 1.
- A Chromium left running or a profile left behind after a test file ends or is killed: none runs afterwards, and
  after a normal run no `dead-invoices-ui-*` profile is left. Pinned in Task 1 (verification step).

---

### Task 1: Window helpers, fake Rust side, dev shell and the start tests

**Does:** Adds the command that runs window tests in headless Chromium against a fake Rust side, the helpers' own
tests, and the first window tests: starting with and without Settings, and how a rejection's text is shown.
**Delivers:** R1, R2, R3, R5, R8, R9
**Depends on:** none
**Adds:** `desktop/ui-tests/window.mjs` (exports `windowTest`, `openWindow`, `answersWithSettings`), `desktop/ui-tests/fake-tauri.js`, `desktop/ui-tests/window.test.mjs`, `desktop/ui-tests/start.test.mjs`; the dev shell `.#ui`
**Size:** ~520

**Files:**
- Create: `desktop/ui-tests/window.mjs`
- Create: `desktop/ui-tests/fake-tauri.js`
- Create: `desktop/ui-tests/window.test.mjs`
- Create: `desktop/ui-tests/start.test.mjs`
- Modify: `flake.nix`

```files
+ desktop/ui-tests/window.mjs  the window helpers
    + windowTest  registers a node:test test with a fresh window
    + openWindow  starts a fresh page with the fake installed
    + answersWithSettings  answers for a window that starts with Settings
+ desktop/ui-tests/fake-tauri.js  the fake invoke, injected before main.js
+ desktop/ui-tests/window.test.mjs  the helpers' own failure reports and real input
+ desktop/ui-tests/start.test.mjs  start and error text
~ flake.nix  a ui dev shell
desktop/ui-tests/window.mjs uses desktop/ui-tests/fake-tauri.js
desktop/ui-tests/window.test.mjs uses desktop/ui-tests/window.mjs
desktop/ui-tests/start.test.mjs uses desktop/ui-tests/window.mjs
```

**Interfaces:**
- Consumes: nothing.
- Produces, from `desktop/ui-tests/window.mjs`:
  - `type Answer = {value: any} | {error: string} | {hold: true}`; `type Answers = {[command: string]: Answer |
    Answer[]}`: a single answer answers every call of the command; an array answers its calls in order, one each.
  - `answersWithSettings(): Answers`: a fresh table for a window that starts with Settings: `load_settings`
    (complete Settings, `kleinunternehmer`, `next_invoice_number` `"RE-2026-001"`, `payment_days` 7), `customers`
    (`[]`), `new_draft` (a Draft numbered `"RE-2026-001"`, dated `"2026-12-11"`, with no lines), `preview` (no
    lines, no totals, no errors, no pages), `app_info` (`{version: "0.1.0", update_status: "Aktuell"}`),
    `save_settings` (`null`).
  - `windowTest(name: string, answers: Answers, fn: (win: Win) => Promise<void>): void`: registers a `node:test`
    test (`timeout` 15 s) that opens a window, runs `fn`, then fails if `win.close()` reports problems; a failure's
    message ends with the page's console log (R8).
  - `openWindow(answers: Answers): Promise<Win>`.
  - `Win`:
    - `click(selector)`, `type(selector, text)`, `key(name)` with `name` one of `Escape`, `Enter`, `ArrowDown`,
      `ArrowUp`, `Tab`;
    - `read(expression)`: evaluated in the page, returned by value; `text(selector)`: trimmed `textContent`;
      `value(selector)`;
    - `waitFor(expression, what)`: polls until truthy, up to 2 s, then throws naming `what`;
    - `calls(command)`: `{cmd, args}[]` of that command, in order;
    - `waitForCall(command, match = () => true)`: the newest call of `command` whose `args` satisfy `match`, polling
      up to 2 s, then throws `no <command> call matching; calls so far: <args JSON>`;
    - `release(command, n, answer)`: settles the `n`-th call of `command` (1-based, all calls counted), which must
      be held;
    - `expectPageError(text)`: a page error containing `text` is expected, and must happen;
    - `close(): Promise<string[]>`: the problems (`no fake answer for <command>`, `page error: <message>`,
      `expected page error not seen: <text>`); closes the page.

- [ ] **Step 1: Add the `ui` dev shell to `flake.nix`**

Next to `default`, `ui = pkgs.mkShell { packages = with pkgs; [ nodejs chromium ]; };`.
Run: `git add flake.nix && nix develop .#ui -c sh -c 'node --version && chromium --version'`
Expected: `v24…` and `Chromium 158…` (the flake only sees files git tracks).

- [ ] **Step 2: Write the failing tests**

`desktop/ui-tests/start.test.mjs`:

```js
windowTest('starts with Settings: loads a new Draft with one empty line item', answersWithSettings(), async (win) => {
  await win.waitForCall('new_draft');
  assert.equal(await win.value('#invoice-number'), 'RE-2026-001');
  assert.equal(await win.read("document.querySelectorAll('#lines tbody tr').length"), 1);
  assert.equal(await win.read("document.querySelector('#settings-dialog').open"), false);
});
windowTest('starts without Settings: Escape after a click neither cancels nor closes the dialog', { ...answersWithSettings(), load_settings: { value: null } }, async (win) => {
  await win.waitFor("document.querySelector('#settings-dialog').open", 'Settings dialog open');
  assert.equal(await win.read("document.querySelector('#s-cancel').hidden"), true);
  await win.click('#s-name');
  await win.read("window.closeCount = 0; document.querySelector('#settings-dialog').addEventListener('close', () => window.closeCount++); true");
  await win.key('Escape');
  assert.equal(await win.read("document.querySelector('#settings-dialog').open"), true);
  assert.equal(await win.read('window.closeCount'), 0);
  assert.deepEqual(await win.calls('new_draft'), []);
});
windowTest('starts without Settings: the dialog opens again when it gets closed', { ...answersWithSettings(), load_settings: { value: null } }, async (win) => {
  await win.waitFor("document.querySelector('#settings-dialog').open", 'Settings dialog open');
  await win.read("document.querySelector('#settings-dialog').close(); true");
  await win.waitFor("document.querySelector('#settings-dialog').open", 'Settings dialog open again');
});
windowTest('an app message is shown as it is', { ...answersWithSettings(), new_draft: { error: 'Bitte zuerst die Einstellungen speichern.' } }, async (win) => {
  await win.waitFor("document.querySelector('#note').textContent !== ''", 'note shown');
  assert.equal(await win.text('#note'), 'Bitte zuerst die Einstellungen speichern.');
  assert.equal(await win.read("document.querySelector('#note').classList.contains('error')"), true);
});
windowTest('any other rejection reads Interner Fehler', { ...answersWithSettings(), new_draft: { error: 'invalid type: null' } }, async (win) => {
  win.expectPageError('invalid type: null');
  await win.waitFor("document.querySelector('#note').textContent !== ''", 'note shown');
  assert.equal(await win.text('#note'), 'Interner Fehler');
});
```

`desktop/ui-tests/window.test.mjs`, through `openWindow` and `close()` (each closes its window):
- `reports a command with no answer`: `openWindow({ ...answersWithSettings(), customers: undefined })` → after `new_draft`, `close()` contains `no fake answer for customers`.
- `reports an unexpected page error, and an expected one that never came`: `read("setTimeout(() => { throw new Error('boom') }); 1")`, then wait 100 ms (`setTimeout` from `node:timers/promises`) → `close()` contains a problem with `boom`; with `expectPageError('boom')` first → no such problem; `expectPageError('never')` alone → `expected page error not seen: never`.
- `type replaces and clears the text and fires input`: `type('#customer-address', 'A')`, `type('#customer-address', 'Hauptstr. 1')` → `value` is `Hauptstr. 1` and `waitForCall('preview', (a) => a.draft.customer.address === 'Hauptstr. 1')` resolves; `type('#customer-address', '')` → `value` is `''` and a preview with an empty address follows.
- `click does what a real click does`: with `load_settings: {value: null}`, `click('#new-invoice')` (covered by the modal) sends no `new_draft`; `click('#s-name')` focuses it (`read('document.activeElement.id')` is `s-name`).
- `release answers a held call by its number`: `preview: [{hold: true}, {value: <empty preview>}]` → `release('preview', 1, {error: 'Bitte X'})` → `#note` reads `Bitte X`.

- [ ] **Step 3: Run them to see them fail**

Run: `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'`
Expected: FAIL: `Cannot find module …/window.mjs`.

- [ ] **Step 4: Write `desktop/ui-tests/fake-tauri.js`**

A classic script, run as the page's first script with `window.__fakeAnswers` set just before it (the helpers
prepend `window.__fakeAnswers = <JSON>;`). It defines `window.__TAURI__ = { core: { invoke } }` and `window.__fake =
{ calls, unanswered, held }`. `invoke(cmd, args)` records `{cmd, args}` (a deep copy), then takes the
answer: an array is shifted, one answer per call; a single answer answers every call; `{value}` resolves to a deep
copy; `{error}` rejects with that string; `{hold: true}` stores `{cmd, n, resolve, reject}` in `held` (with `n` the
call's number for `cmd`) and stays pending; no answer, or an empty array, records `cmd` in `unanswered` and rejects
with `no fake answer for <cmd>`.

- [ ] **Step 5: Write `desktop/ui-tests/window.mjs`**

- Browser, once per test-file process, on first use: `chromium` or else `google-chrome` from `PATH` (neither: throw
  `no chromium or google-chrome on PATH`); profile `mkdtempSync(join(tmpdir(), 'dead-invoices-ui-'))`; args
  `--headless --no-sandbox --disable-gpu --remote-debugging-pipe --user-data-dir=<profile> --window-size=1280,860
  about:blank`, `stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe']`; write requests to fd 3 and read replies and
  events from fd 4, each message JSON followed by `\0`; sessions with `Target.attachToTarget {flatten: true}`. Every
  request fails after 5 s naming its method. Keep the last 20 lines of Chromium's stderr; when the child exits
  early, reject every pending request at once with `chromium exited (<code>): <stderr tail>`. Register a `node:test`
  `after` hook at the top level of `window.mjs` (an `after` registered inside a test runs right after that test):
  `Browser.close`, await the child's `exit` event (up to 5 s), then remove the profile.
- `openWindow`: `Target.createTarget {url: 'about:blank'}`, attach, `Page.enable`, `Runtime.enable`,
  `Page.addScriptToEvaluateOnNewDocument` with `window.__fakeAnswers = ${JSON.stringify(answers)};\n` + the text of
  `fake-tauri.js`, `Page.navigate` to `file://<repo>/desktop/ui/index.html` (resolved from `import.meta.url`), wait
  up to 5 s for `Page.loadEventFired`. Collect `Runtime.exceptionThrown` and `Runtime.consoleAPICalled` (all types
  for the log, `error` ones as page errors).
- `click`: `el.scrollIntoView({block: 'nearest'})` via `Runtime.evaluate`, take the centre of its
  `getBoundingClientRect()`, send `Input.dispatchMouseEvent` `mouseMoved`, `mousePressed`, `mouseReleased` (left,
  `clickCount: 1`) at that point; never `el.click()`.
- `type`: `click(selector)`, select the field's text (`el.select()`), then `Input.insertText` with `text`, or a
  `Backspace` key when `text` is `''`.
- `key`: `Input.dispatchKeyEvent` `keyDown` + `keyUp` with `key`, `code` and `windowsVirtualKeyCode` (Escape 27,
  Enter 13, ArrowDown 40, ArrowUp 38, Tab 9).
- `close`: collect `__fake.unanswered`, unexpected page errors and expected ones never seen into the problem list,
  then `Target.closeTarget`.

- [ ] **Step 6: Run the tests to see them pass, and time the run**

Run: `time nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'`
Expected: all pass; `real` well under 20 s.

- [ ] **Step 7: Check the filter, a failure's message, a break, and that nothing is left behind**

Run: `nix develop .#ui -c node --test --test-name-pattern='Interner Fehler' 'desktop/ui-tests/*.test.mjs'`
Expected: 1 test runs and passes.
Change the `Interner Fehler` test's expected text to `X` and run the command: it fails, the message shows expected
`X`, actual `Interner Fehler`, and the page's console log with `invalid type: null`. Undo the change.
Delete `event.preventDefault()` at `desktop/ui/main.js:653`: the Escape test fails; restore it. Delete the `close`
handler's body at `:657`–`:659`: the re-open test fails; restore it. `git diff --exit-code desktop/ui/` is clean.
With no other session running the window tests (the prefix is shared):
Run: `nix develop .#ui -c sh -c 'node --test "desktop/ui-tests/*.test.mjs"; find "${TMPDIR:-/tmp}" -maxdepth 1 -name "dead-invoices-ui-*"'; ps -eo args | grep -c '[u]ser-data-dir=.*dead-invoices-ui-'`
Expected: no path, and `0`.
Run: `nix develop .#ui -c timeout -s TERM 1 node --test 'desktop/ui-tests/*.test.mjs'`, then poll
`ps -eo args | grep -c '[u]ser-data-dir=.*dead-invoices-ui-'` once a second for up to 10 s.
Expected: `0` within 10 s (Chromium exits when the pipe closes; a TERM to the whole group takes a few seconds). A
killed run leaves its profile dirs in the temp dir; that is accepted.

- [ ] **Step 8: Commit**

```bash
git add flake.nix desktop/ui-tests/window.mjs desktop/ui-tests/fake-tauri.js desktop/ui-tests/window.test.mjs desktop/ui-tests/start.test.mjs
git commit -m "test(ui): run the window in headless Chromium against a fake Rust side"
```

### Task 2: CI job, CLAUDE.md rule and ADR-0002

**Does:** Runs the window tests on every pull request and on `main`, and tells implementers and reviewers to run them
and to add a test with every window change.
**Delivers:** R4, R6
**Depends on:** Task 1
**Adds:** the CI job `ui` (ADR-0002 was written at Gate 1 and is committed here)
**Size:** ~45

**Files:**
- Modify: `.github/workflows/ci.yml`
- Modify: `CLAUDE.md`
- Modify: `docs/adr/0002-window-tests-in-headless-chromium.md`

**Interfaces:**
- Consumes: the command from Task 1.
- Produces: nothing a later task uses.

- [ ] **Step 1: Add the `ui` job to `.github/workflows/ci.yml`**

`runs-on: ubuntu-latest`, `timeout-minutes: 5`; steps: `actions/checkout@v7`, then `run: node --test
'desktop/ui-tests/*.test.mjs'`, using the runner's preinstalled Node and browser (no setup action, no download, no
cache). No `paths-ignore` change. Not a required check (D9).

- [ ] **Step 2: Check the job's command the way CI runs it, without Nix**

Outside `nix develop`, put `chromium` (from `nix build --no-link --print-out-paths --inputs-from . nixpkgs#chromium`)
and `node` as the only entries of a temp `bin` dir, then run `PATH=<that dir> node --test
'desktop/ui-tests/*.test.mjs'`: the browser lookup must not depend on the dev shell.
Expected: all pass.

- [ ] **Step 3: Update `CLAUDE.md`**

Three edits. Under "Commands": `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'` runs the window tests
in headless Chromium against a fake Rust side (`--test-name-pattern=<text>` for some). In "Driving the real app",
replace the `desktop/ui-check/` line (`CLAUDE.md:28`) with: window-only behaviour is tested in `desktop/ui-tests/` (no app build); the helpers send real
clicks and keys, because `dispatchEvent` never moves focus or closes a dialog; a native `<datalist>`/`<select>`
popup and the pickers aren't in the DOM and can't be tested there. Keep line 27 (tauri-driver). Under "Rules and
traps": "A change under `desktop/ui/` or a window bug fix comes with a test in `desktop/ui-tests/` that fails without
it. Run the window tests before committing; reviewers run them too. CI's `ui` job runs them but isn't a required
check, so a red `ui` must not be merged."

- [ ] **Step 4: Check the ADR number is still free on `origin/main`**

Run: `git fetch origin && git ls-tree --name-only origin/main docs/adr/`
Expected: no `0002-*` other than this one; otherwise renumber and fix the links in `flow.md` and `plan.md` D7.

- [ ] **Step 5: Commit**

```bash
git add .github/workflows/ci.yml CLAUDE.md docs/adr/0002-window-tests-in-headless-chromium.md
git commit -m "ci: run the window tests on every pull request"
```
CI runs only on pull requests and `main`, so the `ui` job first runs on this branch's pull request (Finish): it must
pass there.

### Task 3: Line items, preview and Print tests

**Does:** Pins what happens to the line items, the preview's totals and error marks, and every Print reply.
**Delivers:** R5, R7
**Depends on:** Task 1
**Adds:** `desktop/ui-tests/lines.test.mjs`, `desktop/ui-tests/print.test.mjs`
**Size:** ~270

**Files:**
- Create: `desktop/ui-tests/lines.test.mjs`
- Create: `desktop/ui-tests/print.test.mjs`

**Interfaces:**
- Consumes: `windowTest`, `answersWithSettings`, `Win` from Task 1.
- Produces: nothing.

- [ ] **Step 1: Write `desktop/ui-tests/lines.test.mjs`**

Tests (each from `answersWithSettings()` unless named):
- `typing into the empty line item adds a new empty one after it`: `type('[data-field="lines.0.description"]', 'Beratung')` → 2 line items; the second's fields are empty; `waitForCall('preview', (a) => a.draft.lines.length === 1 && a.draft.lines[0].description === 'Beratung')` (the trailing empty line item isn't sent).
- `moving a line item down and up reorders the form and the preview`: fill line items 0 and 1 (`A`, `B`), click line item 0's `button[data-action="1"]` → descriptions read `B`, `A`, the empty line item stays last, a preview with `['B','A']` follows; line item 0's `↑` and the last filled line item's `↓` are disabled.
- `removing a line item drops it and keeps the empty one last`: `A`, `B`, click line item 0's `button[data-action="remove"]` → `['B', '']`.
- `the preview shows line totals and totals rows`: type `Beratung` into line item 0 and wait for its preview; `preview` answers `computed.lines [{total: '120,00 €'}]`, `totals [{label: 'Gesamt', amount: '120,00 €', strong: true}]` → line item 0's `.total` value is `120,00 €`; `#totals` has one `tr.strong` with `Gesamt` and `120,00 €`.
- `preview errors mark their fields and sender errors show the banner`: `errors [{field: 'lines.0.quantity', message: 'Menge fehlt'}, {field: 'sender.iban', message: 'IBAN fehlt'}]` → `[data-field="lines.0.quantity"]` has class `invalid`, its `.msg` reads `Menge fehlt`; `#sender-error` is visible with `IBAN fehlt`.
- `a newer preview stays when an older answer lands last` (R7): `preview: [<empty preview>, {hold: true}, {hold: true}]`; type `A` into line item 0's description, `waitForCall('preview', (a) => a.draft.lines[0]?.description === 'A')`; type `AB`, wait for its call; `release('preview', 3, <totals Neu>)`, then `release('preview', 2, <totals Alt>)` → `#totals` shows `Neu`.

- [ ] **Step 2: Write `desktop/ui-tests/print.test.mjs`**

Each test fills line item 0 (`Beratung`) first and waits for its preview.
- `Printed: shows the note, stays on the invoice to edit it and frees the buttons` (since stop-print-opening-new-invoice; it first loaded a new Draft): `print_invoice: {value: {kind: 'Printed', path: 'C:\\Rechnung RE-2026-001.pdf', opened: true}}` → `#note` reads `Gedruckt: C:\Rechnung RE-2026-001.pdf`; `calls('new_draft')` has 1 and the banner reads `Bearbeitung von Rechnung RE-2026-001`; `#print`, `#open-history`, `#new-invoice`, `#open-settings`, `#sender-settings` not disabled; the `print_invoice` args are `{editing: null, overwriteConfirmed: false}` with the draft without the empty line item.
- `Printed but not opened`: `opened: false` → the note ends with ` (konnte nicht geöffnet werden)`.
- `buttons are disabled while Print runs`: `print_invoice: {hold: true}` → after the click, all five buttons are disabled; `release('print_invoice', 1, <Printed>)` → enabled again.
- `FileExists asks, and Ersetzen prints again with overwriteConfirmed`: answers `[FileExists {path: 'C:\\R.pdf'}, Printed]` → `#ask` is open, `#ask-text` reads `C:\R.pdf gibt es schon. Ersetzen?`, `#ask-yes` reads `Ersetzen`; click `#ask-yes` → the second call has `overwriteConfirmed: true`; the note shows `Gedruckt: …`.
- `FileExists and Abbrechen prints nothing more`: click `#ask-no` → one `print_invoice` call; buttons enabled.
- `FileExists and Escape cancels`: `key('Escape')` → as Abbrechen.
- `Invalid marks the fields and focuses the first`: `errors [{field: 'customer.name', message: 'Name fehlt'}]` → `#customer-name` has `invalid` and is focused.
- `NumberTaken shows the note and focuses the number`: `invoice_number: 'RE-2026-001'` → note `Die Nummer RE-2026-001 ist schon vergeben. Bitte eine andere eingeben.`, class `error`, `#invoice-number` focused.
- `a rejected Print shows its message and frees the buttons`: `{error: 'Die PDF konnte nicht gespeichert werden: C:\\x.pdf. Ist sie noch in einem anderen Programm geöffnet?'}` → the note shows it; buttons enabled.

- [ ] **Step 3: Run them, and check two breaks**

Run: `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'`
Expected: all pass. Then, temporarily: delete `if (seq < previewShown) return;` (`desktop/ui/main.js:131`) and see
the preview-order test fail; change `overwriteConfirmed: true` to `false` (`:345`) and see the FileExists test fail.
Restore; `git diff --exit-code desktop/ui/` is clean.

- [ ] **Step 4: Commit**

```bash
git add desktop/ui-tests/lines.test.mjs desktop/ui-tests/print.test.mjs
git commit -m "test(ui): pin the line items, the preview and every Print reply"
```

### Task 4: The Einheit list tests replace desktop/ui-check

**Does:** Moves the Einheit list's one-off browser check into the window tests, with real clicks and keys, and
removes the old check.
**Delivers:** R5
**Depends on:** Task 1, Task 2
**Adds:** `desktop/ui-tests/units.test.mjs`
**Size:** ~270

**Files:**
- Create: `desktop/ui-tests/units.test.mjs`
- Delete: `desktop/ui-check/assert.js`
- Delete: `desktop/ui-check/build.py`
- Delete: `desktop/ui-check/README.md`

**Interfaces:**
- Consumes: `windowTest`, `answersWithSettings`, `Win` from Task 1.
- Produces: nothing.

- [ ] **Step 1: Write `desktop/ui-tests/units.test.mjs`**

Every assertion of `desktop/ui-check/assert.js` becomes a test step, with `click`, `type` and `key` in place of its
`dispatchEvent` and `el.click()` (the units are `Std.`, `Stück`, `Pauschal`, `km`; `shown` is the text of
`#unit-list:not([hidden]) [role="option"]`):
- `after a pick, a click into the field offers all units again`: click line item 0's Einheit → all four; click `Pauschal` → field and the next preview's `lines[0].unit` read `Pauschal`, the list is closed, the focus stays in the field; `key('Tab')`, click the field again → all four; click `Std.` → `Std.`.
- `a click into the focused field reopens the list after a pick or Escape`: click the field, click `Std.` → list closed; click the field → all four; `key('Escape')` → closed; click the field → all four.
- `typing filters, and a bare Enter keeps the text and the list`: `k` → `Stück`, `km`; Enter → field `k`, list still open.
- `arrow keys wrap and Enter picks`: type `k` (list `Stück`, `km`), ArrowDown twice + Enter → `km`; type `''` (all four), ArrowUp twice + Enter → `Pauschal`; type `''`, ArrowDown five times + Enter → `Std.`.
- `free text stays and a text with no match shows no list`: `Personentage`.
- `leaving the field closes the list`: Tab → hidden, `aria-expanded` `false`.
- `near the bottom of a long invoice the list opens fully in view` and `a pick from a filtered list leaves the form where it was`: the setup (14 line items, scrolling `#invoice`) as in `assert.js`; focus the field through `read("….focus({preventScroll: true}); true")` so the setup's scroll position holds; the setup asserts its own preconditions (`setup:` in the message) as `assert.js` does.

- [ ] **Step 2: Run them; see them fail on the old datalist**

Run: `nix develop .#ui -c node --test 'desktop/ui-tests/units.test.mjs'`
Expected: all pass. Then `git checkout 4643e8e^ -- desktop/ui/` (the datalist before #13's fix), run the same
command: the pick-again tests fail; `git checkout HEAD -- desktop/ui/` and `git diff --exit-code desktop/ui/` is
clean.

- [ ] **Step 3: Remove `desktop/ui-check/`**

Run: `git rm -r desktop/ui-check && grep -rn 'ui-check' --exclude-dir=docs --exclude-dir=.git . || true`
Expected: no hit outside `docs/` (Task 2 replaced CLAUDE.md's line).

- [ ] **Step 4: Commit**

```bash
git add desktop/ui-tests/units.test.mjs
git commit -m "test(ui): move the Einheit list check into the window tests"
```

### Task 5: History, customer list and Settings tests

**Does:** Pins the History actions, the customer list's keyboard and mouse, and the Settings form's checks and save.
**Delivers:** R7
**Depends on:** Task 1
**Adds:** `desktop/ui-tests/history.test.mjs`, `desktop/ui-tests/customers.test.mjs`, `desktop/ui-tests/settings.test.mjs`
**Size:** ~370

**Files:**
- Create: `desktop/ui-tests/history.test.mjs`
- Create: `desktop/ui-tests/customers.test.mjs`
- Create: `desktop/ui-tests/settings.test.mjs`

**Interfaces:**
- Consumes: `windowTest`, `answersWithSettings`, `Win` from Task 1.
- Produces: nothing.

- [ ] **Step 1: Write `desktop/ui-tests/history.test.mjs`**

History answers two entries (`RE-2026-002`, `RE-2026-001`).
- `opens with its entries, or says there are none`: rows read number, date, customer, total; with `[]` → `#history-empty` visible, `#history-list` hidden.
- `Öffnen loads the Printed invoice for editing`: `load_printed_invoice` with `{invoiceNumber: 'RE-2026-002'}` → the dialog is closed; `#editing-banner` reads `Bearbeitung von Rechnung RE-2026-002`; a preview with `editing: 'RE-2026-002'` follows.
- `Kopieren loads a copy as a new invoice`: `copy_printed_invoice` answers a Draft numbered `RE-2026-003` → no banner; a preview with `editing: null` and `draft.invoice_number` `RE-2026-003` follows.
- `Löschen asks, then deletes and reloads the list`: `#ask-text` reads `Rechnung RE-2026-001 aus dem Verlauf löschen? Die PDF bleibt erhalten.`; `#ask-yes` → `delete_printed_invoice` with `{invoiceNumber: 'RE-2026-001'}`, `history` called again; `#ask-no` → no delete.
- `an error shows in the dialog and reloads the list`: `load_printed_invoice: {error: 'Die Rechnung RE-2026-002 gibt es nicht mehr.'}` → `#history-msg` shows it; `history` called again; the dialog stays open.
- `the search filters the rows, and no match says so`: `type('#history-search', '002')` → only `RE-2026-002`; `type('#history-search', 'zzz')` → `#history-no-match` visible, `#history-list` hidden; `type('#history-search', '')` → both rows.
- `Enter in the search field keeps the Verlauf open`: click `#history-search`, `key('Enter')` → `#history-dialog` still open.
- `a column click sorts ascending, a second click descending`: click the `Nummer` header button → rows `RE-2026-001`, `RE-2026-002`, its `th` has `aria-sort` `ascending` and the button ends with `▲`; click again → `RE-2026-002` first, `descending`, `▼`.
(Added 2026-12-11, flow.md Deviations "Task 5 also pins the Verlauf search and sort".)

- [ ] **Step 2: Write `desktop/ui-tests/customers.test.mjs`**

`customers` answers `Müller GmbH` (address `Hauptstr. 1\n12345 Berlin`, number `K-1`), `Meyer AG`, `Braun`.
- `typing part of a name lists the matching customers`: `type('#customer-name', 'm')` → exactly `Müller GmbH`, `Meyer AG`, each with its first address line; `aria-expanded` is `true`.
- `ArrowDown and ArrowUp move the highlight and wrap`: down, down, up → `aria-activedescendant` `customer-0`; up from the first → the last.
- `Enter picks the highlighted customer into all three fields`: name, address and number filled; the list hidden; a preview with that customer follows.
- `Escape closes the list and keeps the text`.
- `a click on an entry picks it` (real mouse: the list's `mousedown` keeps the focus, so the blur doesn't hide it first).
- `leaving the field hides the list`: `key('Tab')` → hidden.

- [ ] **Step 3: Write `desktop/ui-tests/settings.test.mjs`**

- `empty required fields are marked and the first is focused`: start without Settings, click `#s-save` → exactly `s-name`, `s-street`, `s-zip-city`, `s-iban` and `s-tax-number` marked with their `Bitte …` messages, `#settings-msg` reads `Bitte die markierten Felder ausfüllen.`, `#s-name` focused, no `save_settings`.
- `a Kleinunternehmer is asked only for the Steuernummer`: small business checked → the `#s-vat-id` label is hidden; tax number empty → `s-tax-number` marked `Bitte Steuernummer eingeben`.
- `with 19 % either tax number is enough`: click `#s-tax-vat19` → `#s-vat-id` visible; both empty → `s-tax-number` marked `Bitte Steuernummer oder USt-IdNr eingeben`; fill only `s-vat-id` → saves.
- `payment days must be whole days`: `7.5` → `Bitte ganze Tage eingeben`.
- `first save closes the dialog and loads a new Draft`: all filled → the `save_settings` args carry the typed sender, `tax_mode` and `payment_days: 7` as a number; the dialog is closed; `new_draft` called.
- `a rejected save keeps the dialog open with the message`: `save_settings: {error: 'Fehler in der Datenbank C:\\Users\\x\\invoices.db: disk I/O error'}` → `#settings-msg` shows it.
- `an untouched invoice number takes the new next number; a typed one stays`: open Settings from the toolbar on a started window, change `#s-next-number` to `RE-2026-010`, save → `#invoice-number` reads `RE-2026-010`; when `#invoice-number` was typed first, it stays.
- `Abbrechen closes the optional dialog`: from the toolbar, `#s-cancel` visible, click → closed, no save.

- [ ] **Step 4: Run them, and check two breaks**

Run: `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'`
Expected: all pass. Then, temporarily: delete the search field's Enter guard (`desktop/ui/main.js:447`–`:449`) and see
the Enter test fail; delete the customer list's `mousedown` handler (`desktop/ui/main.js:546`) and
see the click-pick test fail; change `!vat19 ||` in the tax rule (`:616`) to `true ||` and see the 19 % test fail.
Restore; `git diff --exit-code desktop/ui/` is clean.

- [ ] **Step 5: Commit**

```bash
git add desktop/ui-tests/history.test.mjs desktop/ui-tests/customers.test.mjs desktop/ui-tests/settings.test.mjs
git commit -m "test(ui): pin History, the customer list and the Settings form"
```

### Task 6: The theme tests replace desktop/ui-check/assert-theme.js

**Depends on:** Task 1
**Added:** 2026-12-11, by the user's decision "Main merged dark mode with its theme check in desktop/ui-check".
**Does:** Ports dark mode's theme check into the window tests, so `desktop/ui-check/` stays removed after merging `origin/main`.
**Delivers:** R5
**Adds:** `desktop/ui-tests/theme.test.mjs`; `openWindow`'s and `windowTest`'s options `systemTheme` and `beforeLoad`; `win.setSystemTheme`
**Size:** ~170

**Files:**
- Create: `desktop/ui-tests/theme.test.mjs`
- Modify: `desktop/ui-tests/window.mjs`
- Modify: `CLAUDE.md` (the merge: its two ui-check lines go)
- Delete: `desktop/ui-check/` (the merge: `assert-theme.js`, `build.py`, `README.md`)

Every assertion group of `assert-theme.js` becomes a test, run under a light and a dark Windows (Chromium's emulated
`prefers-color-scheme`): nothing stored follows Windows; a click flips, stores and keeps the typing; a stored theme
opens before the page is parsed; garbage is ignored; dark colours every surface and leaves the preview page white; no
storage still switches without errors. Added: `theme.js` loads blocking before the stylesheet, and the switch follows
a Windows change until he uses it. Proven by breaking `theme.js`, `style.css` and `index.html` one line at a time.
