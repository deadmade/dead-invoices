# Review: dark-mode

branch: t3/dark-mode ← main (merge-base cc6557b), 7 files, +231 −37, 3 commits, plus the untracked run folder
`docs/features/dark-mode/`.

Intent: `docs/features/dark-mode/spec.md`, `docs/features/dark-mode/plan.md` and the `Picked:` line in
`docs/features/dark-mode/flow.md` (option B: the switch lives in the window, with `data-theme`, localStorage and colour tokens).

Checks (HEAD 42454f0, `git status --short`: `?? docs/features/dark-mode/`): `nix develop -c cargo fmt --all --check`
exit 0; `nix develop -c cargo test -p invoice-core` exit 0 (36 passed); `nix develop -c cargo build -p dead-invoices`
exit 0. Also `desktop/ui-check` `check.html#theme` PASS (light appearance), PASS (dark appearance), and `#check` PASS,
in the T3 Chromium preview (Task 2).

Lenses: correctness (neutral brief: the tree has untracked files, so the built-in review doesn't apply), lean, tests
(`flows:pr-test-analyzer`), docs, and naming-domain, -pattern and -meaning run together as one agent. Verify: workflow
`wf_33c5caf6-f0a`, run because ultracode was on. It gave each candidate a fresh prover, which ran a mutation in headless
Chromium 158 on a scratch copy where it could, and gave the six key candidates an independent skeptic as well (21
agents).

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1 | low | `desktop/ui-check/build.py:53` | The check never pins that `theme.js` loads before the stylesheet (R5). Probe B is inlined right after wherever the tag is, so moving `<script src="theme.js">` to the end of `<body>` still passes. That placement would paint the form light before a stored dark theme applies. | Headless Chromium, check run on copies with the tag moved after the link and to the end of `<body>`: `PASS (light appearance)` and `PASS (dark appearance)` on each. Confirmed by prover and skeptic. | Inside the `theme.js` branch, `assert html.index('<script src="theme.js"></script>') < html.index('<link rel="stylesheet" href="style.css">')`. | worth doing |
| 2 | low | `desktop/ui-check/assert-theme.js:73` | A stored `light` is never reloaded (R2). Changing `theme.js:8` to accept only `'dark'` passes every assertion, and someone on a dark Windows who picked light would then reopen dark. | Mutated copy: `PASS (light appearance)` and `PASS (dark appearance)`. With the proposed assertion added, the mutated copy gives `FAIL` under both and HEAD gives `PASS` under both. Confirmed by prover and skeptic. | After assertion 4: store `light`, reload, assert `themeAtHead === 'light'`, `shown() === 'light'` and `switchShows(…, 'light')`. | worth doing |
| 3 | low | `desktop/ui-check/assert-theme.js:56` | The customer and unit lists' dark background isn't asserted, though plan Review Focus 4 says the check pins it. Putting `#customer-list, #unit-list` back to `#fff` passes, which leaves a white list with light text in dark. | Mutated copy: `PASS` under both appearances. Confirmed by prover and skeptic. | In assertion 3, `eq` the computed `backgroundColor` of `#customer-list` and `#unit-list` against `DARK_BG`. Computed style works while `hidden`. | worth doing |
| 4 | low | `CLAUDE.md:28` | The diff made this untrue: the window-only recipe says to inline `index.html`, `style.css` and `main.js`. A page built that way has a dead `#toggle-theme` and never applies the stored theme. | `CLAUDE.md:28` against `desktop/ui/index.html:6` and `theme.js:6-11,25-32`; `git diff cc6557b --stat -- CLAUDE.md` is empty. Confirmed by both, by reading (no page built). | Name `theme.js` in the list ("`index.html`, `style.css`, `theme.js` and `main.js`"). | worth doing |
| 5 | low | `CLAUDE.md` (Rules and traps) | Nothing tells a future session that the window keeps one value outside the store: localStorage `theme`, tied to the WebView2 profile and so to `identifier` (D24) and to `useHttpsScheme`. | `rg localStorage CLAUDE.md` finds nothing; `theme.js:28` writes it. Confirmed. | One line in Rules and traps naming the key, the file, and that `identifier` and `useHttpsScheme` move it. | worth doing |
| 6 | low | `docs/features/dark-mode/plan.md:194` | Task 2's `Adds:` line omits the harness-only `window.__check` and the `?nostorage` query that `build.py` adds. Step 1 and D12 do describe them. | `plan.md:194` against `build.py:24-33`. Confirmed. | Add both to the `Adds:` line. Bookkeeping only. | worth doing |
| 7 | low | `desktop/ui-check/build.py:26` | `probe_a` and `probe_b` are positional labels among descriptive neighbours (`html`, `css`, `stub`, `run`). | `build.py:24-53`. Confirmed (naming-pattern). | Rename them `probe_errors` and `probe_theme`, and fix the comment at line 24. | worth doing |
| 8 | low | `desktop/ui-check/build.py:45` | `tags` holds the anchor strings the build asserts before replacing them. "Tag" blurs that, though D12 itself says tags. | `build.py:45-47`. Confirmed but weak (naming-meaning). | Rename `tags` to `anchors` and `tag` to `anchor`. | worth doing |
| 9 | low | `desktop/ui-check/assert-theme.js:23` | `switchShows` is a verb phrase among plain helper names, and `shown` is one letter from `theme.js`'s `shownTheme`. | `assert-theme.js:13,23`. Plausible (naming-pattern). | Rename it `assertSwitch`. Optionally rename `shown` to `renderedTheme`. | worth doing |
| 10 | low | `desktop/ui/style.css:9` | `--rule` and `--rule-faint` don't say that they are divider lines, as opposed to the control outlines `--border` and `--dialog-border`. | `style.css:9-10` and their uses at the toolbar, fieldset and history cells. Plausible (naming-meaning). The names come from plan Task 1's `Adds:` line. | Rename them `--divider` and `--divider-faint`, and the plan table with them. | worth doing |

Dropped: 1 without a concrete case (`--faint`/`--muted` ordering: the names are roles, and the plan's token table chose
them, `plan.md:133`).

- Settled: the "typed text kept" assertion can't fail (delete candidate) — `docs/features/dark-mode/plan.md:243-246` (assertion 2 written for spec R1, kept as its record)
- Settled: `appearance` in the check's result line and README against the glossary's Avoid list — `docs/features/dark-mode/plan.md:234` (D12: `PASS` names the appearance; it names Chromium's emulated system setting, not the window's Theme)
- Settled: `showTheme`/`shownTheme` names — `docs/features/dark-mode/plan.md:95` (D11 renamed them to exactly these)
- Settled: the `matchMedia` change listener has no automated test — `docs/features/dark-mode/plan.md:95` (D11 keeps the listener) and `plan.md:301` (Step 8 puts it on the Windows checklist)

- Gate 3, review-code: report picks: 2026-12-11

Picks: 1, 2, 3, 4, 5, 6

Fixed 2026-12-11: 1
Fixed 2026-12-11: 2
Fixed 2026-12-11: 3
Fixed 2026-12-11: 4
Fixed 2026-12-11: 5 (second round: the first fix named `app.security.useHttpsScheme` and failed its fix check; the key is per window, `tauri-utils-2.11.0/src/config.rs:2587`; corrected in CLAUDE.md and `plan.md:38`, re-check PASS)
Fixed 2026-12-11: 6

## Tasks

- Fix 1: base 42454f0 (untracked then: the run folder, the audit file) — files clean (`desktop/ui-check/build.py`, +2). RED→GREEN: theme.js moved to the end of `<body>`: old check PASS light and dark; new build fails with `AssertionError`.
- Fix 2: base 42454f0 — files clean (`desktop/ui-check/assert-theme.js`). RED→GREEN: `theme.js:8` accepting only `'dark'`: old check PASS light and dark; new check FAIL light and dark.
- Fix 3: base 42454f0 — files clean (`desktop/ui-check/assert-theme.js`; Fixes 2–3 together +6 −1). RED→GREEN: the lists' background back to `#fff`: old check PASS; new check FAIL light and dark.
- Fix 4: base 42454f0 — files clean (`CLAUDE.md:28`, names `theme.js`).
- Fix 5: base 42454f0 — files clean (`CLAUDE.md`, one Rules-and-traps line on the stored theme).
- Fix 6: base 42454f0 — files clean (`docs/features/dark-mode/plan.md` Task 2 Adds line; glance re-run).
- After the fixes (headless Chromium 158, fixed tree): `check.html#check` PASS, `#theme` PASS (light appearance) and PASS (dark appearance).
## Rulings

## Parking lot

## Deviations

## Skipped

- pstack `interrogate`: offered because execution ran natively; skipped by the user, 2026-12-11.
- security and risk lenses: don't apply (no input parsing, auth, network, file, process, secret, dependency, config or hot path in the app's diff).
- naming lenses: run as one combined agent (the user's pick), so the three kinds saw each other's findings.
- Accepted by the user at Decide, 2026-12-11.

## Run verdict

Worked as a whole: yes; clean: no (Fix 5 failed its fix check, fixed in a second round). By Decide's rules, 2026-12-11. The build run's record is `docs/features/dark-mode/flow.md`.
