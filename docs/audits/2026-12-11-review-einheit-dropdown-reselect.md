# Review: einheit-dropdown-reselect

branch: t3/fix-einheit-dropdown-reselect ← origin/main (merge-base 8aaf98f), 3 files, +106 −14, uncommitted. Intent: the cause and `Picked:` line in `docs/features/einheit-dropdown-reselect/flow.md`. Execution ran natively (no per-task review).

Checks: `nix develop -c cargo test -p invoice-core` all ok, `node --check desktop/ui/main.js` ok, and the agreed regression check (scratchpad `check/build.py` + `check/assert.js` in Chromium 158) PASS with the fix and FAIL without it. All ran on 8aaf98f with only the three UI files and the run folder changed.

Lenses: correctness (sonnet, neutral brief: the work is uncommitted), lean (opus), tests (flows:pr-test-analyzer, sonnet), docs (sonnet), naming domain/pattern/meaning (combined, sonnet). Verify: workflow wf_0d4f377c-a91 (ultracode), 21 agents: one measured mutation run plus one severity skeptic per test candidate, two refuters per naming candidate, one decision check, and two opus probes of the paths the correctness lens couldn't run.

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1 | med | `desktop/ui/main.js:237` (`showUnitList`), `main.js:249` (`highlightUnit`) | When the Einheit field sits near the bottom of the visible form and more content lies below, the list opens below the visible area of `#invoice` and nothing scrolls it into view; ArrowDown highlights options he can't see. The native datalist popup it replaces was never clipped. | confirmed, measured by probe P1 with real clicks: 900×600 window, 15 lines, `#invoice` scrollTop 538, line 13's Einheit field at y 565–591 → `#unit-list` at y 593–694 against `#invoice` bottom 600, only the 7 px border visible; after ArrowDown ×2 "Stück" is highlighted at y 619–644 and scrollTop stays 538. At the end of the scroll range and at 1280×800 the list shows fully. The probe rated it low; raised to med because it hides the very list this fix adds, in a reachable case (a long invoice in a small window). | After `unitList.hidden = …` in `showUnitList`: `if (!unitList.hidden) unitList.scrollIntoView({ block: 'nearest' });`, and in `highlightUnit` scroll the highlighted option into view the same way. | fix before merge |
| 2 | low | scratchpad `check/assert.js` (outside the repo) | The regression check doesn't assert six behaviours of the fix: Escape (T1), Enter with nothing highlighted (T2), the option `mousedown` guard (T3), click-to-reopen (T4), ArrowUp and its wrap (T6), closing on focusout (T7). A mutant of each still passes the check. | confirmed, each mutant measured PASS on assert.js; real-input effects measured: without the Escape branch the list stays open; with `highlightedUnit >= 0` → `true` a bare Enter writes "undefined" into the field and the draft; without the mousedown guard a real click on "Std." leaves "Pauschal" (pick lost); without the click handler a click into the focused field doesn't reopen the list. Skeptics: all real, low, don't hold the merge (the check is run by hand and lives outside the repo). | Add the assertions (one or two lines each; the `mousedown` one checks `defaultPrevented`, since a synthetic click never moves focus). | worth doing |

Dropped: 5. T5 (case folding): the mutant fails the check, because "Pauschal" has a capital P. N1 (`all`) and N2 (local `unit`): both refuters on each found no reader misled. P2 (re-render, focus, last-line picks, Tab, with real input): all behave; it notes that a re-render under a focused unit field is handled because Chromium 158 fires focusout on removal, untested on WebView2's version.

Picks: 1, 2

Fixed 2026-12-11: 2 — fix check wf_e3b9367b-f28: all six behaviours asserted; mutants M1–M8 each fail the new check and pass the old one.
Fixed 2026-12-11: 1 — round 1 resolved the finding but scrolled the form on a pick from a filtered list (measured with a no-fix control); round 2 marks the pick's input event so the list isn't reopened. Fix check wf_a40ec20e-ce3: 19 of 19 PASS, with a no-guard control that scrolls +21.5 to +45 px.

Settled: L1, merge the unit and customer pickers into one helper (~50 lines fewer) — `docs/features/einheit-dropdown-reselect/flow.md:66` (Ruling) and `:73` (Parking lot).

## Tasks

Fix 1 and Fix 2: lines under **Tasks** in `docs/features/einheit-dropdown-reselect/flow.md`.

## Rulings

## Parking lot

## Deviations

## Skipped

- security and risk lenses: the diff touches no parsing, auth, network, files, processes, secrets, dependencies, interfaces or hot path.
- pstack `interrogate`: offered, declined by the user.
- Real WebView2 (Windows) run and the desktop crate build: not run here.

## Run verdict
