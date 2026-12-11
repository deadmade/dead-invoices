---
flow: feature
phase: done
now: 'Done: PR handed over for t3/frontend-tests.'
---

# Frontend tests: flow

## Request

> Hey, I would like to add a proper but lightweight frontend tests

## Artifacts

- Prior art: [prior-art.md](prior-art.md) (running)
- Earlier stub: [../frontend-test-suite/flow.md](../frontend-test-suite/flow.md), an /implement run (untracked) that
  stopped at Read on 2026-12-11 because "a proper test suite for the frontend" left the design open; its Grounding is
  reused below.

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (5 tasks after plan review round 1; base and Task 5 changed at the build's start, see
  Deviations; Task 6 added at Close, after main merged dark mode)
- ADRs: [ADR-0002](../../adr/0002-window-tests-in-headless-chromium.md) (number free on `origin/main` 2026-12-11; check again at commit)
- Glossary:

## Gates

- Gate 1, spec and Design section approved: 2026-12-11. Reopened 2026-12-11: plan review round 1 (main merged #11
  and #13, so the suite moves onto `origin/main` and absorbs `desktop/ui-check/`; the CI check is not required; a
  `.#ui` dev shell; the window helpers renamed) changed the spec (G2, R4, R5, a non-goal), the wiring map, the Flow,
  the Files and D5; D8–D12 added. Approved again: 2026-12-11
- Gate 2, plan approved: 2026-12-11, execution: subagent-driven
- Gate 3, review-code: report: 2026-12-11 (Picks: all, 1–16)
- Gate 4, Decide: decisions a–u confirmed, Parking-lot picks as proposed, commits approved: 2026-12-11

## Skipped

- None: every per-task review, the final review, all nine review lenses, the verifier and the fix check ran. Not run:
  the CI `ui` job on a GitHub runner (first run on the PR). Accepted 2026-12-11 (no Skipped rows; Decide confirmed).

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
- Why (user, 2026-12-11): "there are a bit too many strange things with the other bugs I'm currently fixing". Both
  open bug runs built a throwaway UI check of their own (verified):
  - `t3/fix-einheit-dropdown-reselect` (Einheit datalist only offered the current unit, a Chromium/WebView2 native
    behaviour): a scratchpad `build.py` wrote `check.html` from the real `index.html`, `style.css` and `main.js` with
    a stubbed `window.__TAURI__`, served it, opened it in Chromium and ran `assert.js` in the page; FAIL before, PASS
    after (measured there). Kept outside the repo.
  - `worktree-small-business-tax-id-required` (Settings tax-number rule): `check.py` + `run-check.sh` drive the real
    debug app through tauri-driver/WebKitWebDriver under xvfb with stdlib Python; WebKitWebDriver's element click
    does nothing inside a modal `<dialog>` under xvfb, so it clicks from JS (measured there).
- Browsers available (verified): nixpkgs has `chromium` and `chromedriver` 158.0.8127.107; GitHub's Ubuntu 24.04
  and Windows 2025 runner images ship Google Chrome 158, ChromeDriver, Microsoft Edge 158 and Edge WebDriver
  (`actions/runner-images` readmes, `CHROMEWEBDRIVER`/`EDGEWEBDRIVER` env vars), and Node 22 on Windows.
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

- Recon for the grill (measured 2026-12-11, throwaway scripts in the session scratchpad, nothing in the repo):
  - Synthetic DOM events skip native behaviour: a dispatched Escape `keydown` neither fired `cancel` nor closed a
    modal `<dialog>`, and `el.click()` left the focus where it was.
  - Real input over the DevTools protocol from a 60-line dependency-free Node script: `Page.addScriptToEvaluateOnNewDocument`
    had the fake `window.__TAURI__` in place before the page's own script ran; `Input.dispatchKeyEvent` Escape fired
    `cancel` then `close` and closed the modal; `Input.dispatchMouseEvent` moved the focus to the clicked button;
    Chromium start, page load and all steps took 650 ms.
  - Node 22.23.5 (the GitHub Ubuntu runner's version) and 24.22.3 both have global `WebSocket` and `fetch`.
  - Branch protection on `main` can't be read with the session's token (403) and the repo has no rulesets: whether
    CI checks are required for merging is set by the user in GitHub.

## Options

### How the tests run

Picked: B, the shipped page in real headless Chromium with a fake Tauri backend and no npm. The user asked for "a
lightweight fast thing" and left the choice to the agent (2026-12-11), so B is the agent's call.

- A, a DOM emulator in Node (happy-dom/jsdom + `node:test`): fastest, but adds an npm dependency, and isn't a real
  engine (jsdom has no `showModal`, happy-dom no Esc-close); it wouldn't have shown the Einheit bug. Rejected.
- B, recommended: tests in plain JS run inside the shipped page in headless Chromium (WebView2's engine), with a fake
  `window.__TAURI__` loaded before `main.js`; a dependency-free runner collects results. Headless Chromium 158 starts,
  runs page JS including `showModal`, and exits in ~0.5 s (measured, 2026-12-11).
- C, the real app end to end through tauri-driver: real Rust, but a ~900 MB build, minutes per run, WebKit not
  WebView2, dialog-click workarounds. Rejected; stays a manual recipe (CLAUDE.md).
- Smallest: commit each bug fix's own check and run them by hand. Rejected: no runner, nothing in CI.

## Grill

- Round 1 (2026-12-11): D1–D7 asked with recommendations; the user answered "yes to all". Frontier empty: no
  new glossary terms (test tooling isn't domain language); one ADR (D7).

## Plan review

### Round 1 (2026-12-11)

Reviewers (workflow `wf_5827c7af-2e5`, fresh agents with only the spec, plan, flow sections, prior art and ADRs):
correctness (fable), fit with blast-radius (opus), simpler with ponytail-review (sonnet), naming (opus); each
reviewer's blocking/should-fix findings re-checked by a fresh skeptic (opus/fable). 27 findings: 0 blocking,
16 should-fix, 11 consider; skeptics confirmed 13, partly 3 (two downgraded to consider), refuted 0; none dropped.
Several were measured with throwaway CDP runs against a copy of `desktop/ui`.

Base moved (verified 2026-12-11): this branch (`upgrade-rust-2024-edition`, PR #10 docs-only) forks at 52bafe3;
`origin/main` has since merged #11 (per-mode tax-number rule, f55a02e) and #13 (own Einheit list, +102 lines in
`main.js`, a `desktop/ui-check/` browser check and two CLAUDE.md lines about it). The Design section's line numbers,
the Settings tax test and the CLAUDE.md step are stale against it.

Findings for the user (decisions):
- R1-F1 base and `desktop/ui-check/` (fit1, fit2): build on a new branch from `origin/main`; the suite absorbs
  `desktop/ui-check/` (its checks become `units.test.mjs`, the folder and its CLAUDE.md line go). Reopens Gate 1.
- R1-F2 required check (corr8, fit0): `ci.yml`'s workflow-level `paths-ignore` leaves a required `ui` check pending
  on docs-only PRs (GitHub docs, fetched by the skeptic), and release-please's PR, opened with `github.token`, gets
  no CI at all. Reopens Gate 1 (G2, R4, D5).
- R1-F3 dev shell size (fit5): `chromium` is 166 MiB download / 743 MiB unpacked on this machine (measured); in the
  default shell every Rust command pays it after a nixpkgs bump.
- R1-F4 the remaining fixes, each with the reviewer's recommended option (listed in the message to the user).

Decisions (user, 2026-12-11, all as recommended): R1-F1 rebase onto `origin/main` and absorb `desktop/ui-check/`
(D8); R1-F2 not a required check (D5, D9); R1-F3 an own dev shell `.#ui` (D10); R1-F4 apply all 14 fixes (D11,
D12). What changed: the run moved to the worktree `.claude/worktrees/frontend-tests` on the new branch
`frontend-tests` from `origin/main` 963a586 (this checkout was left alone: another session was changing files in
it); the spec's Problem, G2, R4, R5 and non-goals; the Design section (line numbers re-derived on 963a586,
`window.mjs`, `window.test.mjs`, `units.test.mjs`, `desktop/ui-check/` removed, a `ui` dev shell); the tasks (now 5:
Task 4 moves the Einheit check); ADR-0002 gains the not-required consequence. Gate 1 reopened for these.

Fix check (opus, workflow `wf_7adc7067-f68`): 12 PASS, 4 FAIL (the Escape test's counter was `window.closed`, a
read-only `Window` built-in, so it and its break check pinned nothing; the interrupted-run check raced a group TERM;
Task 4's `git add` named the removed folder). Fresh eyes (fable, sonnet; prototype helpers ran 33 of 34 planned
tests green in ~4 s against 963a586): 0 blocking, 8 should-fix, 5 consider (a totals test with an empty line item,
the Kopieren wait matching the start-up preview, no `save_settings` answer, 5 marked Settings fields not 4, the
arrow-keys test's missing filter, stderr never read, an `after` hook registered inside a test, the CLAUDE.md edit
placement, untracked run docs). All fixed in the plan as the reviewers recommended (the author's call: each is a
correction of the plan to today's code, with no design choice left). Second fix check (opus): 14 PASS, 1 FAIL
("Two edits" named three; fixed). Not changed: a `flake.nix`-only pull request skips CI's `ui` job (`paths-ignore`),
which can't break it, since CI doesn't use the flake. No blocking finding in this round, so no further fresh-eyes
round.

Measured by the author for R1-F4 (cleanup): Chromium 158 started with `--remote-debugging-pipe` exits with all its
processes when the Node parent is killed with SIGKILL or SIGTERM; the profile dir stays (nobody removes it).

## Tasks

- SDD workspace: `.superpowers/sdd/plan/` (ledger `progress.md`, pre-flight table there; git-ignored).
- Task 1: base cc6557b; untracked at start: `docs/adr/0002-window-tests-in-headless-chromium.md`,
  `docs/features/frontend-test-suite/flow.md`, `docs/features/frontend-tests/{flow,plan,prior-art,spec}.md`
  — files clean (5 listed files; size 445 of ~520 plus a 42-line fix; Adds match). Complete: cc6557b..3ac4667.
- Task 2: base 3ac4667; untracked at start: the same run docs and ADR-0002 — files clean (3 listed files, 25 of ~45;
  Adds: the `ui` job). Complete: 3ac4667..d8c6f7d.
- Task 3: base d8c6f7d; untracked at start: the run docs — files clean (2 listed files, 230 of ~270 plus a 17-line
  fix; Adds match). Complete: d8c6f7d..6b3f69d.
- Task 4: base 6b3f69d; untracked at start: the run docs — files clean (4 listed files, 267 of ~270 plus an 18-line
  fix; Adds match). Complete: 6b3f69d..dd16e84.
- Final review (fable, cc6557b..4a93d1a): ready to merge once the first GitHub `ui` run is green; 0 Critical or
  Important, 9 Minor; 43 one-line breaks of `main.js` all caught; 55/55 under load, on 2–16 cores and on Node 22.
  Fix wave `6d0b9d7` (5 Minors), re-review: all addressed. SDD workspace deleted after its rulings were copied here.
- Task 5: base dd16e84; untracked at start: the run docs — files clean (3 listed files, 341 of ~370 plus a 5-line fix;
  Adds match). One fix round (an Important finding: the arrow-key test couldn't tell ArrowUp from ArrowDown). Complete:
  dd16e84..4a93d1a.
- Fix 1–16 (review-code picks, one fix wave): base 6d0b9d7; untracked at start: `docs/audits/2026-12-11-review-frontend-tests.md`, the run docs

- Task 6 (added at Close, "Main merged dark mode with its theme check in desktop/ui-check"): base bf644a3 (the merge of
  `origin/main` 15a1fc9: `CLAUDE.md` resolved, `desktop/ui-check/` deleted); untracked at start: none — files clean
  (`desktop/ui-tests/theme.test.mjs` 148 + `window.mjs` +9 −4 + `CLAUDE.md` +1 −1, 163 of ~170; Adds match). Mutation
  proof (workflow `wf_3c7dae6e-265`, sonnet prover in a scratch worktree): 30 one-line breaks of `theme.js`,
  `style.css` and `index.html` (the dark-mode review's three surviving mutations among them), all 30 caught. Independent
  review: 1 minor confirmed (the no-storage test's storage assertion could not fail; moved before the click as a check
  of the seed), 1 refuted, 3 nits (two done: root `color-scheme` asserted, `beforeLoad` reruns on reload noted; the
  CLAUDE.md WebView2 clause restored). One fix round.

## Rulings

- 2026-12-11, Task 1: its single `test(ui)` commit includes `flake.nix`, as its Step 8 says, though Global
  Constraints give `flake.nix` the `nix` scope — the task's own step is the more specific text and the shell exists
  only for these tests — one `git log` line lacks a `nix` scope. Confirmed 2026-12-11.
- 2026-12-11, Task 1: the review's Minors 1–4 (stale `about:blank` load event, `waitFor` stopping on a throw, `$` in
  the failure text, a close error hiding the failure) fixed at once in `3ac4667` — every later task builds on these
  helpers — one extra commit. Confirmed 2026-12-11.
- 2026-12-11, Task 1: Minors 5–7 parked (Parking lot) — unlikely or cosmetic — an `after` hang only if Chromium
  can't spawn, which the PATH check before it prevents. Confirmed 2026-12-11.
- 2026-12-11, Task 3: the review's Minors 1 (two single-use helpers against the Global Constraint) and 2 (the ↑
  preview unpinned) fixed in `6b3f69d` — cheap, and 1 is a stated constraint — one small commit. Confirmed 2026-12-11.
- 2026-12-11, Task 3: Minor 3 parked (the Abbrechen and Escape tests differ by one line; neither asserts `#ask`
  closed) — the brief lists both, and freed buttons imply the question resolved — none. Confirmed 2026-12-11.
- 2026-12-11, Task 3: the tests follow the code over the brief in two places: the sender banner is read from
  `#sender-error-text` (the banner also holds a button), and non-Printed replies carry `opened: false` as Rust sends —
  the code is the authority for the texts and shapes the tests copy — none. Confirmed 2026-12-11.
- 2026-12-11, Task 4: the review's Minors (the filtered-pick setup didn't prove the form could still scroll; selector
  quoting; an unnamed last check) fixed in `dd16e84` — the first closed a vacuous-pass gap — one small commit. Confirmed 2026-12-11.
- 2026-12-11, Task 4: two departures from the brief kept: no Draft check after a bare Enter (a `waitForCall` there
  could never fail; the field reading `k` covers it) and no `focus({preventScroll: true})` in the filtered-pick test
  (`type` must click; the scroll is set afterwards) — the reviewer judged both sound — an Enter bug that changed only
  the Draft and not the field would go unseen. Confirmed 2026-12-11.
- 2026-12-11, Task 5: the review's Important finding (with two `m` matches, ArrowUp and ArrowDown are the same step)
  went to the fix loop: the arrow test types `r` (all three customers) — the plan names no letter for that test, and
  R7 needs Up and Down to differ — that one test types a different letter than its siblings. Confirmed 2026-12-11.
- 2026-12-11, Task 5: Minors deferred to the final review (repeated dialog-open reads; two unasserted visibility flips
  in History; a one-use `smallBusinessAnswers` fixture) — none makes a test untrustworthy — a little repetition. Confirmed 2026-12-11.
- 2026-12-11, final review: the fix wave `6d0b9d7` takes Minors 3 (the fixed `sleep(100)` in `window.test.mjs`),
  4 (the remove test pins the preview), 5 (Invalid and NumberTaken assert the freed buttons), 6 (`key` throws on an
  unknown name) and 8 (CI `--test-reporter=spec`) — cheap, inside the plan's files, no interface change — a
  12-line commit. Confirmed 2026-12-11.
- 2026-12-11, final review: Minors 1 (group names per file), 2 (a `waitFor` timeout reading the actual state needs a
  new parameter, an interface change), 7 (logged objects print as `Object`) and 9 (no report at the 15 s test limit)
  parked (Parking lot) — cosmetic or unreachable today — a less helpful failure message in rare cases. Confirmed 2026-12-11.
- 2026-12-11, all tasks: the plan's `desktop/ui/main.js` line numbers were re-derived on cc6557b (every reference
  from `:411` on moves by +47; `:345` and below are unchanged), in the wiring map, Task 1 Step 7 and Task 5 Step 4 —
  #14 inserted 47 lines above them — a wrong number only misleads a break check, which names the code it edits. Confirmed 2026-12-11.

## Parking lot

- flows `/implement` Start (`skills/implement/SKILL.md`, "A run's folder is … found in the repository root or a worktree under
  `.worktrees/*/` …"): from a linked worktree, "repository root" is that worktree, so a run in the main checkout's
  `.claude/worktrees/*` isn't found; search every `git worktree list` path. Build through superpowers `writing-skills` (/learn). Pick: follow-up (2026-12-11).
- `desktop/ui-tests/window.mjs`: every Chromium start leaves an empty `org.chromium.Chromium.chromium_chrome_url_fetcher_*`
  dir in `TMPDIR` (pre-existing since Task 1; inside `nix develop` it's the shell's temp dir) (review fix check). Pick: drop (2026-12-11).
- `desktop/ui-tests/window.test.mjs`: the nested `node --test` run has no `spawnSync` timeout; the child is bounded by
  its own 15 s test timeout and 5 s DevTools timeouts (review fix check). Pick: drop (2026-12-11).
- `desktop/ui-tests/*.test.mjs`: test names carry no area (`History`, `Settings`); a `describe` per file would make
  failures easier to place and `--test-name-pattern=History` select a group (final review Minor 1). Pick: follow-up (2026-12-11).
- `desktop/ui-tests/window.mjs`: a `waitFor` timeout names only what it waited for, not what the window showed (final
  review Minor 2; needs a new parameter); logged objects print as `Object` (Minor 7); a test that hits the 15 s limit
  gets no report (Minor 9). Pick: follow-up (2026-12-11).
- `desktop/ui-tests/window.mjs`: `close()` skips `Target.closeTarget` when reading `__fake` throws (a tab stays until `Browser.close`); Task 1 Minors parked: spawn `error` without `exit` could hang `after`, a filtered run counts `tests 2` (`key` now throws on an unlisted name, `6d0b9d7`). Pick: drop (2026-12-11).

## Deviations

### Base moved to cc6557b

Status: decided 2026-12-11 (confirmed at Decide): move the run into this session's worktree, on `t3/frontend-tests` at cc6557b.

`/implement` was started in the T3 worktree `/home/t3/.t3/worktrees/dead-invoices/t3-6d71e401-595cdd30cf7d823b`
(branch `t3/frontend-tests`, at `origin/main` cc6557b). The plan was built on `frontend-tests` at 963a586, and main
has since merged #14 (Verlauf search and sort: +59 lines in `main.js`, a search field and sort buttons in
`index.html`, a CLAUDE.md trap line). The branch `frontend-tests` had no commits, only untracked docs. Options: move
the docs here (recommended: the rebase for free, and the build runs where the session works); fast-forward
`frontend-tests` in `.claude/worktrees/frontend-tests`; build on 963a586. Done: the run folder,
`docs/features/frontend-test-suite/` and ADR-0002 copied here, `diff -r` clean, removed from
`.claude/worktrees/frontend-tests` (that worktree and its branch are left for the user to remove). The plan's
Global Constraint names this worktree and branch.

### Task 5 also pins the Verlauf search and sort

Status: decided 2026-12-11 (confirmed at Decide): add three tests to `history.test.mjs` (Size ~310 → ~370), plus a break check on the
Enter guard.

#14's search field, its Enter guard (CLAUDE.md lists Enter-closes-the-Verlauf as a trap) and the column sort weren't
in the approved Task 5. Options: add three tests in the same file with no new helper (recommended); keep the plan,
leaving them to the real-app `docs/features/verlauf-search-sort/check.py`. Plan's Task 5 Step 1 and Step 4 updated.

### Main merged dark mode with its theme check in desktop/ui-check

Status: decided 2026-12-11: merge `origin/main` into the branch, port `assert-theme.js` into
`desktop/ui-tests/theme.test.mjs` (Task 6), keep `desktop/ui-check/` removed.

At Close, `origin/main` had moved to 15a1fc9 (PR #15, dark mode). Merging it conflicted on `CLAUDE.md` (both sides
rewrote the "check the window without a build" lines) and on `desktop/ui-check/README.md` and `build.py` (deleted
here, changed there), and main added `desktop/ui-check/assert-theme.js`. The 61 window tests passed on the merged
tree (measured). Options: resolve and port the theme check into the window tests (recommended: one way to test the
window); resolve and keep `desktop/ui-check/` for the theme only; abort and rebase; keep the branch.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| R1 one command, a line per test, exit code, under 20 s | 1 | `desktop/ui-tests/window.mjs:278` (`windowTest`) | the full command: 55/55, 4.6–7.9 s measured |
| R2 shipped page, fake answers, every call recorded, unanswered command and page error fail | 1 | `desktop/ui-tests/window.mjs:158`, `desktop/ui-tests/fake-tauri.js:1` | `window.test.mjs:7`, `:14`, `:57` |
| R3 real input, readable state | 1 | `desktop/ui-tests/window.mjs:216` (`click`), `:227` (`type`) | `window.test.mjs:31`, `:46`; `start.test.mjs:11` (Escape) |
| R4 CI runs the tests; a failure turns the PR red | 2 | `.github/workflows/ci.yml:52` | first GitHub run pending (the PR) |
| R5 start with and without Settings | 1 | — (pins `desktop/ui/main.js:706`, `:652`, `:657`) | `start.test.mjs:4`, `:11`, `:28` |
| R5 app message or Interner Fehler | 1 | — (pins `main.js:20`) | `start.test.mjs:38`, `:48` |
| R5 Einheit list offers all units again; filter, keys, click, Escape, free text | 4 | — (pins `main.js:224`, `:280`, `:292`) | `units.test.mjs:12`–`:117` (8 tests) |
| R5 line item move and remove, empty line last, preview follows | 3 | — (pins `main.js:200`) | `lines.test.mjs:10`, `:22`, `:38` |
| R5 Print replies FileExists, Invalid, NumberTaken, Printed; buttons usable again | 3 | — (pins `main.js:334`) | `print.test.mjs:29`–`:107` (9 tests) |
| R6 CLAUDE.md command and test rule | 2 | `CLAUDE.md:14`, `:29`, `:35` | prose (none) |
| R7 History open, copy, delete, error; search and sort (added) | 5 | — (pins `main.js:405`, `:447`, `:451`, `:458`) | `history.test.mjs:33`–`:128` (8 tests) |
| R7 customer list keys and click | 5 | — (pins `main.js:534`, `:546`) | `customers.test.mjs:22`–`:74` (6 tests) |
| R7 Settings validation and save | 5 | — (pins `main.js:606`, `:616`) | `settings.test.mjs:23`–`:118` (8 tests) |
| R7 the newer preview stays | 3 | — (pins `main.js:131`) | `lines.test.mjs:102` |
| R8 page console under a failure | 1 | `desktop/ui-tests/window.mjs:278` | checked by hand in Task 1 Step 7 (Parking lot: no test) |
| R9 one test or group | 1 | node's `--test-name-pattern` | Task 1 Step 7 run, by hand |
| G1 no display, no app build, no npm | 1 | `flake.nix:32` (`.#ui` shell) | the full command |
| G4 nothing test-only ships | all | `desktop/ui/` unchanged (`git diff cc6557b -- desktop/ui` empty) | — |
| D8 the one-off `desktop/ui-check/` goes | 4 | removed | `git grep ui-check` outside `docs/`: none |
| dark mode's theme check (merged from main) runs as window tests | 6 | `desktop/ui-tests/window.mjs:159` (`systemTheme`, `beforeLoad`) | `theme.test.mjs` (12 tests; 30 mutations caught) |

## Review

- Latest run (2026-12-11, HEAD 6d0b9d7, `git status --short`: only `?? docs/features/frontend-test-suite/` and
  `?? docs/features/frontend-tests/`): `nix develop -c cargo fmt --all --check` clean; `nix develop -c cargo test -p
  invoice-core` 36 passed; `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'` 55/55 in 8.6 s.
- `/review-code branch` inline (execution was subagent-driven, so no `interrogate` offer): scope `branch:
  t3/frontend-tests ← origin/main (cc6557b), 17 files, +1200 −135, 10 commits + untracked run docs`. Lenses running
  as workflow `wf_ec911561-68b`: correctness (neutral brief: untracked files), lean, tests, docs, security, risk,
  naming-domain, naming-pattern, naming-meaning; then one verifier.
- Verdict: 2 to fix before merge (two misleading names), 14 worth doing (test gaps, each shown by a surviving
  mutation; small renames); 2 dropped without a case, 2 settled by D5 and Test seams. Audit:
  [2026-12-11-review-frontend-tests.md](../../audits/2026-12-11-review-frontend-tests.md).
- Picks: all (1–16). Fixed in `02bb1d4` (7 test files, +181 −45; 61 tests); fresh fix check (opus): 16/16 PASS, 17
  mutations each now fail a test, no regressions.

- After the merge of `origin/main` (Task 6, HEAD bf644a3 plus the uncommitted Task 6 files): `nix develop -c cargo fmt
  --all --check` clean; `nix develop -c cargo test -p invoice-core` 36 passed; window tests 73/73 in 6.0 s.

## Learned

- CLAUDE.md, "Rules and traps": a window test passes vacuously when its wait matches a state from before the action
  (`waitForCall` returns the newest match; a pending 300 ms preview can land after a click); wait for what only the
  action produces and prove each new test by breaking the line it pins. Four of the run's review rounds found exactly
  this (Task 3's ↑ preview, Task 5's arrow keys, the final wave's remove test, review findings 3–12).
- Memory `implement-run-in-other-worktree`: find a run via `git worktree list` (it sat in the main checkout's
  `.claude/worktrees/frontend-tests` and a `find -maxdepth 8` missed it, so I first reported Gate 2 as open); the
  user picked moving it into the T3 worktree again.
- Parking lot: one conductor fix (below).

## Run verdict

Worked as a whole: yes; clean: yes (checks green at `02bb1d4`: fmt, `invoice-core` 36/36, window tests 61/61; review
not blocked, its 16 picks fixed in one round with the fix check 16/16 PASS; every task review fixed in one round; no task
redone or split; no decision reopened; after merging dark mode, Task 6 by the user's decision: fmt clean, 36/36, 73/73,
its review fixed in one round). By Decide's rules, 2026-12-11.
