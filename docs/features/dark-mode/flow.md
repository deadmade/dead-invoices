---
flow: feature
phase: finish
now: Waiting for you: pick how the branch ends.
---

# Dark mode switch: flow

## Request

Hey, lets pls add a dark mode switch!

## Artifacts

- Prior art: [prior-art.md](prior-art.md) (source check done)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (Design section + 2 tasks)
- Worktree: `.claude/worktrees/dark-mode`, branch `dark-mode`, cut from `origin/main` `963a586`; the run moved here from the main checkout on 2026-12-11
- Worktree (build): the T3 worktree `t3-ac0aa0eb-95aa77719005988d`, branch `t3/dark-mode`, at `origin/main` `cc6557b`; the run moved here from `.claude/worktrees/dark-mode` on 2026-12-11 (see Deviations)
- ADRs: none (nothing here is hard to reverse)
- Glossary: `GLOSSARY.md` adds **Theme** (Design) (plan review C9)

## Gates

- Gate 1, spec and Design section approved: 2026-12-11. Reopened 2026-12-11: plan review S1 (rebased on origin/main, line numbers), D7 (ui-check harness landed with PR #13), D8–D11, glossary term **Theme**, spec says "theme" not "look". Approved again 2026-12-11.
- Gate 2, plan approved: 2026-12-11, execution: native
- Gate 3, review-code: report picks: 2026-12-11
- Gate 4, decisions confirmed: 2026-12-11

## Skipped

- Brainstorming's builder check: a small change, so the short spec went straight to the grill.
- /review-code: pstack `interrogate` (offered because execution ran natively): skipped by the user, 2026-12-11.
- /review-code: security and risk lenses don't apply (no input parsing, auth, network, files, config or hot path in the app's diff).
- /review-code: the three naming lenses ran as one sonnet agent (user's pick, 2026-12-11), so they saw each other's findings.
- The real WebView2 window (restart and update keep the theme, title bar, ☾/☀ fonts, native popups, WebView2 ≥ 123): can't run here; on the user's Windows checklist (D7, plan Task 2 Step 8).

Accepted by the user at Decide, 2026-12-11: every row above.

## Grounding

Codebase walkthrough (Explore agent, lines checked against the code):

- The window is `desktop/ui/{index.html,main.js,style.css}`, no build step. Every colour is a literal hex in
  `style.css` (body `#1b1b1b` on `#fff`, `style.css:15-16`; borders, list highlights, banners, dialog border, lines
  15–328). No custom properties, no `color-scheme`, no `prefers-color-scheme`; buttons, date inputs, dialogs and
  scrollbars are browser defaults, hence light. `main.js` sets no inline styles.
- The preview is inline SVG from Typst (`main.js:137`, `invoice-core/src/render.rs:43`), forced onto a white page
  (`style.css:258-265`) on a grey surround (`style.css:250`). The template draws black and `luma(90)`
  (`invoice.typ:5`): the page must stay white.
- No preference is stored anywhere today: no localStorage, no config file. **Settings** is one JSON row
  (`invoice-core/src/store.rs:11`), `#[serde(default)]` struct at `invoice-core/src/invoice.rs:146`; it is `None`
  until first-run setup is saved, is saved whole from the dialog, and its sender/tax/logo parts are copied into each
  Settings snapshot.
- The Tauri window has no `theme` (`desktop/tauri.conf.json:11-20`); `desktop/src/lib.rs` calls no `set_theme`; the
  capability grants only `core:default` (`desktop/capabilities/default.json`).
- No frontend tests exist; `docs/features/frontend-tests/` designs a headless-Chromium harness (at the grill, not
  built). The real app can be driven with tauri-driver under xvfb (CLAUDE.md).
- Glossary: **Settings** is "values set once and used for every new Invoice" (`GLOSSARY.md`); ADR 0001: WebView2 on
  Windows 11.

## Prior art

Report: [prior-art.md](prior-art.md). Four approaches: CSS only following Windows; webview owns it (`data-theme` on
`<html>` + localStorage); native theme as source of truth (Tauri `set_theme`, persisted in the backend); hybrid (JS
state plus `setTheme` from JS, which needs `core:window:allow-set-theme`). Gaps: Context7 over quota; no named Tauri
app read; nothing tested on Windows. Source check: 20 confirmed / 2 not supported (corrected in the report) / 0 couldn't open. Notable: Tauri maps a non-Dark theme to WebView2 `Light`, never `Auto`; whether an explicit `set_theme` reaches `prefers-color-scheme` on Windows is unproven.

## Findings

## Options

### Where the theme lives

Picked: B, a switch in the window that the window remembers (`data-theme` on `<html>`, localStorage, colour tokens
in `style.css`); the title bar keeps following Windows.

- A, CSS only, follow Windows: smallest, but no switch.
- B, switch in the webview + localStorage: recommended; only the UI files change.
- C, native theme in Rust, stored in the database: title bar matches; Rust, Settings and unproven Windows behaviour.
- D, B plus `setTheme` from JS: title bar matches after a click; new permission, C's unproven behaviour.

Why: "it's just nice to have when working late". Size: small change.

## Plan review

### Round 1 (workflow `wf_4f352963-3c4`: correctness on fable, fit on opus, simpler on sonnet, naming on opus)

No blocking findings; none dropped. Merged into 4 should-fix and 11 consider (decisions: D8–D11 in plan.md):

- **S1** (fit F1, verified: `git diff --stat HEAD origin/main -- desktop/ui` shows 3 files, +18/−4; PR #13 open) Stale base and line numbers; `git diff main` scope check wrong.
- **S2** (correctness 1, fit F2) `dialog { color: var(--fg) }` changes light dialog text from `CanvasText` `#000` to `#1b1b1b`.
- **S3** (correctness 2, fit F3) dark `--faint` on `--selected` = 4.30:1 (R6 fails); the check omits that pair.
- **S4** (simpler 1, fit F4) Light-unchanged proof heavy and flaky.
- **C1–C11** consider: python3 snippet instead of a Node parser; wiring-map row describes media queries, not `light-dark()`; run-check mechanics (error collector, WebDriver Refresh, wait before restart); dark buttons check + Windows checklist lines; try `GTK_THEME=Adwaita:dark` for R4; keep or drop the `matchMedia` listener; keep or drop the failing-storage driven check; `--on-accent` is `#fff` in both columns; names (`showSwitch`, `current`, `#theme`, `--accent`, a glossary term); ☾ for one paint on a stored-dark start; `invoice.rs:146` off by one.

Decisions (user, 2026-12-11): S1 A (rebase on origin/main), S2+S3 as recommended, S4 A (text check), C1–C11 all
as recommended. While rebasing, PR #13 turned out merged with `desktop/ui-check/`; the user re-decided D7: use
ui-check and commit `assert-theme.js` (Gate 1 reopened). Plan rewritten in the worktree.

**Fix check** (workflow `wf_bee85035-dc3`, opus): S1 PASS, S2 PASS, S3 PASS (ratios recomputed: lowest dark 4.84), S4 PASS.

### Round 2: fresh eyes (same workflow: fable, which prototyped both tasks in the T3 Chromium preview; sonnet, read-only)

No blocking findings; none dropped. Merged:

- **N1** (fix check 1, fable F1, sonnet 5; measured: `FileNotFoundError`) `build.py` crashes without `theme.js` (Step 1/3 order, README's old-tree use); replaces fail silently; harness texts go stale.
- **N2** (fix check 2, fable F2, sonnet 1–2; measured in Chromium) error counters and the `DOMContentLoaded` hook die on reload; R5's script order and the storage read path are untested.
- **N3** (fix check 4, sonnet 3) the injected `<svg>` races `main.js`'s 300 ms preview timer.
- **N4** (fable F3; measured: light button `rgb(239,239,239)`) the plain-button assertion can't fail.
- **N5** (fable F4, sonnet 4) a `PASS` doesn't say which appearance ran.
- Consider: dialog text pure white in dark (fable F5); `useHttpsScheme` also pins localStorage (fable F6); D10 parse needs balanced parentheses (sonnet 7, fix-check nit); `light-dark()` needs Chromium 123+, so note the WebView2 version (sonnet 8); glyph fallback may shift the toolbar height (sonnet 10); iframe sizing (sonnet 6; fable measured it fine) and dialog/input text contrast (sonnet 9; fable measured `#fff` on `#1e1f22`) need nothing.

Decisions (user, 2026-12-11): N2 harness probes; N1, N3–N5 and the minor items as recommended (D12).

**Fix check** (opus, prototyped in the T3 Chromium preview): N1 PASS, N3 PASS, N5 PASS; N2 FAIL (assertion 6
passed with the probe off), N4 FAIL (the recording click came before the no-theme checks). Plan edited (assertion 6
stores `dark` first and checks the write failed; recording moved last; the check catches its own throw; every
replaced tag asserted; Step 6 reloads). Re-check: N2, N4, N5, Step 6 all PASS; the probe-off variant now FAILs.
Two nits fixed inline (Step 3's expected title; cleanup in `finally`; `<head>` asserted). No shape change, so no
further fresh-eyes round.

## Tasks

- Task 1: base 5b28277 (untracked then: the run folder) — files clean (style.css only; size 81 of ~70; adds: the 15 named tokens and the color-scheme rules). Light diff (D10) and dark contrast (lowest 4.84) as expected. Commit 6947089.
- Task 2: base 0ebc355 (untracked then: the run folder) — files clean (README, build.py, index.html, theme.js, assert-theme.js; GLOSSARY.md already in the base snapshot; size 183 of ~170; adds as named, plus the harness-only `window.__check` the step names). RED: `check.html#theme` threw on the missing `#toggle-theme`; GREEN: `PASS (light appearance)`, `PASS (dark appearance)`; `#check` PASS on this tree and on origin/main's; scope check empty. Commits 1cd6b11, 42454f0.
- Fix 1: base 42454f0 (untracked then: the run folder, the audit file) — files clean (`desktop/ui-check/build.py`, +2). RED→GREEN: theme.js moved to the end of `<body>`: old check PASS light and dark; new build fails with `AssertionError`.
- Fix 2: base 42454f0 — files clean (`desktop/ui-check/assert-theme.js`). RED→GREEN: `theme.js:8` accepting only `'dark'`: old check PASS light and dark; new check FAIL light and dark.
- Fix 3: base 42454f0 — files clean (`desktop/ui-check/assert-theme.js`; Fixes 2–3 together +6 −1). RED→GREEN: the lists' background back to `#fff`: old check PASS; new check FAIL light and dark.
- Fix 4: base 42454f0 — files clean (`CLAUDE.md:28`, names `theme.js`).
- Fix 5: base 42454f0 — files clean (`CLAUDE.md`, one Rules-and-traps line on the stored theme). Fix check FAIL (wrong path `app.security.useHttpsScheme`); second round names the window's `useHttpsScheme` (`app.windows[]`) in CLAUDE.md and `plan.md:38`; re-check PASS.
- Fix 6: base 42454f0 — files clean (`docs/features/dark-mode/plan.md` Task 2 Adds line; glance re-run).
- Task 3 (added at Decide, Parking lot g): base 23d2e52 — files clean (`desktop/ui-check/build.py`, +7 −5 of ~10). No behaviour change, so no failing test; the checks below ran after it.
- After the fixes (headless Chromium 158, fixed tree): `check.html#check` PASS, `#theme` PASS (light appearance) and PASS (dark appearance).

## Rulings

- 2026-12-11, Final: the final reviewer's declined-to-judge items (pre-paint frame, ☾ frame, no way back to automatic, white dialog text, title bar, Windows-only items) stand — each is a plan decision (D2, D5, D7, D9) or on the Windows checklist — a Windows-only defect would be found by the user's checklist instead. — confirmed

- 2026-12-11, Task 1: the task-done command is the throwaway CSS check, read by eye — the plan names no runnable stylesheet test — a regression it prints without failing would still be ledgered. — confirmed
- 2026-12-11, Task 2: the task-done command is `build.py`; the browser results are recorded on the Task 2 line — they can't be rerun from that command alone. — confirmed

## Parking lot

Final review (executing-plans, opus; ready to merge, 0 Critical, 0 Important), deferred minors:

- `desktop/ui/style.css`: on WebView2 < 123 (no `light-dark()`), the light theme breaks too (inputs lose borders, "Drucken" white on transparent); an `@supports not (color: light-dark(#000, #fff))` block with the 15 light values, or accept (evergreen runtime). — follow-up
- `desktop/ui/theme.js`: in dark, the name "Dunkles Design" plus the description "Helles Design" (from `title`) read contradictory to a screen reader; follows D3. — drop
- `desktop/ui-check/build.py:38`: `const checks` is a top-level name in the harness snippet; wrap it in a block. — do now (Task 3)
- `docs/features/dark-mode/`: untracked; commit with the branch. — do now

/learn:

- flows `design-feature` plan review / `executing-plans` final review (skill fix, through superpowers `writing-skills`): a Review Focus item that says "Pinned in Task N's check" is taken on trust; this run's review found three such pins false by mutating the code (R5 script order, a stored light theme, the lists' dark colours). A plan or final reviewer should mutate each claimed pin once and see the check fail. — follow-up

## Deviations

### Build worktree and base

Status: decided 2026-12-11: move the run into the T3 worktree on `t3/dark-mode` (at `cc6557b`). Confirmed at Decide.

The plan's Global Constraints name `.claude/worktrees/dark-mode` on `dark-mode`, cut from `963a586`; `main` has since
moved to `cc6557b` (PR #14: two `style.css` rules with no colour literals, `#history-list td` moves 344 → 357; three
Verlauf lines in `index.html` at 101–110, so the plan's toolbar and `<head>` lines hold). Options: move here
(recommended: `dark-mode` had no commits, this session works here natively) or fast-forward `dark-mode` and build
there. The run folder and the `GLOSSARY.md` change were copied, `diff -r` clean, and removed from the old worktree.
The scope check stays `git diff origin/main...HEAD`.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| R1 one click turns everything dark and back, typing kept | 1, 2 | `desktop/ui/style.css:2-27` (tokens, `color-scheme`), `desktop/ui/theme.js:25-32` (click), `desktop/ui/index.html:15` (switch) | `assert-theme.js` 2, 3 (`desktop/ui-check/assert-theme.js:41,54`) |
| R2 opens in the last theme | 2 | `desktop/ui/theme.js:6-11` | `assert-theme.js` 4 (`:70`); restart and update: Windows checklist |
| R3 preview page white, PDF unchanged | 1 | `desktop/ui/style.css:307` (literal `#fff` kept); no change under `invoice-core/` (scope check) | `assert-theme.js` 3 (`:54`); scope check empty |
| R4 follows Windows until first use | 1, 2 | `desktop/ui/style.css:3` (`light dark`), `desktop/ui/theme.js:13,34` | `assert-theme.js` 1 (`:33`) under both appearances; while open: Windows checklist |
| R5 no other-theme first paint | 2 | `desktop/ui/index.html:6` (blocking, before the stylesheet) | `assert-theme.js` 4 (`themeAtHead`); real first frame: Windows checklist |
| R6 dark contrast ≥ 4.5:1 | 1 | `desktop/ui/style.css:4-18` | throwaway contrast check (lowest 4.84) |
| R7 ☾/☀, German tooltip, `aria-pressed` | 2 | `desktop/ui/theme.js:15-21`, `desktop/ui/index.html:15` | `assert-theme.js` 1, 2, 4 (`switchShows`) |
| D10 light unchanged | 1 | `desktop/ui/style.css` | throwaway light diff (only the `:root` block and `dialog`'s background) |

Every changed file maps to a goal above (`build.py`, `README.md` and `GLOSSARY.md` are the check and the term the plan
names); no code without a goal, no goal without code.

## Review

/review-code branch (inline), scope `t3/dark-mode ← main (cc6557b)`, 7 files, +231 −37, 3 commits + the untracked run
folder. Checks at `42454f0` (`git status --short`: `?? docs/features/dark-mode/`): `cargo fmt --all --check` exit 0;
`cargo test -p invoice-core` 36 passed; `cargo build -p dead-invoices` exit 0; `check.html#theme` PASS under light and
dark and `#check` PASS (Task 2). Lenses: correctness (neutral brief: untracked files), lean, tests, docs, naming
(combined). Verify: workflow `wf_33c5caf6-f0a` (ultracode on): a prover per candidate, plus an independent skeptic for
the six key ones.

- Audit file: [docs/audits/2026-12-11-review-dark-mode.md](../../audits/2026-12-11-review-dark-mode.md)
- Verdict: ready (10 worth doing, 0 fix before merge; 1 dropped, 4 settled by recorded decisions).
- Picks 1–6, fixed: three proven test gaps in the theme check (R5 script order in `build.py`, a stored light theme on
  reload, the lists' dark background), `CLAUDE.md`'s window-only recipe now names `theme.js` plus a line on the stored
  theme, and Task 2's Adds line. Fix check: workflow `wf_369959a8-63b` (Fixes 1–4 and 6 PASS; Fix 5 FAIL, fixed in a
  second round, re-check PASS).

## Learned

- `CLAUDE.md` (Driving the real app): how to run a ui-check headless in Chromium, light or dark, from the shell. The review's verifiers used it to prove three gaps in the theme check by mutation (measured: Chromium 158 via `nix shell nixpkgs#chromium`).
- Memory `implement-run-in-other-worktree`: when a run's folder sits uncommitted in another worktree than the T3 thread, the user moves it into the T3 worktree.
- Parked (skill fix, below): the plan said Review Focus items were "pinned in Task 2's check" without anyone mutating them; three of the pins weren't real.

## Run verdict

Checks before the commits (HEAD `42454f0` plus the uncommitted fixes, Task 3, CLAUDE.md and the run docs):
`cargo fmt --all --check` exit 0; `cargo test -p invoice-core` 36 passed; ui-check `#check` PASS, `#theme` PASS
(light appearance) and PASS (dark appearance), headless Chromium 158; `cargo build -p dead-invoices` green at
`42454f0`, with no `desktop/ui` or Rust change since.

Worked as a whole: yes; clean: no (Fix 5 failed its fix check: it named `app.security.useHttpsScheme`; the key is per window, fixed in a second round). By Decide's rules, 2026-12-11.
