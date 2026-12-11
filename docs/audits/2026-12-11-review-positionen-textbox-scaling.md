# Review: positionen-textbox-scaling

branch: t3/fix-positionen-textbox-scaling ← origin/main (dabc566), 2 files, +43 −0, uncommitted (plus the run's flow.md)

Intent: the cause and fix of `docs/features/positionen-textbox-scaling/flow.md` (Beschreibung textarea fixed at `rows = 2`; `Picked: 2. JS auto-resize`).

Checks: `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'` → 76 pass, 0 fail, on dabc566 with `M desktop/ui/main.js`, `M desktop/ui-tests/lines.test.mjs`, `?? docs/features/positionen-textbox-scaling/`. Core tests and `cargo fmt` don't apply (no Rust changed).

Lenses: combined (small diff), one fresh opus agent: correctness (neutral brief: the tree is uncommitted, so the built-in code review doesn't apply), lean, tests, naming-pattern, naming-meaning, naming-domain. Verified by one fresh sonnet agent.

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1   | low | `desktop/ui-tests/lines.test.mjs:147-178` | No test covers ↑/↓/✕ with a long text: moving `fitDescriptions()` from `renderLines` into `fillForm` keeps all three new tests green while reorder/remove would rebuild rows at 2 rows. | confirmed: verifier made the mutation in a scratch worktree; the three tests pass; a scratch reorder test passes on the real code and fails under the mutation. | Add one test: a long line, then a second line, click ↓ on row 0, assert row 1 shows all its text. | worth doing |
| 2   | low | `desktop/ui-tests/lines.test.mjs:147` | `LONG` names no noun next to `EMPTY_PREVIEW`; a reader can take it for a length. | confirmed: `lines.test.mjs:4` `EMPTY_PREVIEW`, `:147` `LONG`. | Rename to `LONG_DESCRIPTION`. | worth doing |

Dropped: 2.

- Settled: C1, the Beschreibung column narrows without a window resize (a line total from 10.000 € up widens Gesamt; the form gaining a scrollbar), so fitted boxes near a wrap point hide a line. Measured by both agents (lens: 200→190 px, `scrollHeight - clientHeight = 16`; verifier: 24 of 70 text lengths hidden after a `12.345,00 €` total). Settled by `docs/features/positionen-textbox-scaling/flow.md:53-56` (option 2, "misses wrap changes it isn't told about"). Fix if reopened: replace the resize listener with `new ResizeObserver(fitDescriptions).observe($('#lines th'))` (lens measured both cases clean, no loop error) and a test for a wide total.
- Dropped: C2, dragging a box taller snaps back on the next keystroke: intended auto-fit behaviour, no defect (`resize: none` would be a design choice).

Gate 2, review-code: report: 2026-12-11

Picks: 1, 2, and a (the settled C1 reopened by the user as finding 3)

| 3   | med | `desktop/ui/main.js:211` | The boxes refit only on a window resize; a wide line total or a scrollbar narrows the Beschreibung column without one, and a fitted box hides its last line. | confirmed (both agents measured it; author's probe: box 211→170 px, `scrollHeight` 55 > `clientHeight` 39 after a `12.345.678,00 €` total). | Observe the Beschreibung header with a `ResizeObserver` in place of the resize listener; test with a wide total. | worth doing |

Fixed 2026-12-11: 1, 2, 3 (fresh fix check: all PASS; full window suite 77/77; the move test fails under the `fillForm` mutation; the column test times out with the old resize listener, after the wide total showed).

## Tasks

Fix 1: base 0df1db22de0d8a2f7b6656365a55c4b1734c6367, untracked at start: docs/features/positionen-textbox-scaling/flow.md, docs/audits/2026-12-11-review-positionen-textbox-scaling.md; files clean (`desktop/ui-tests/lines.test.mjs`)
Fix 2: base 0df1db22de0d8a2f7b6656365a55c4b1734c6367, same untracked; files clean (`desktop/ui-tests/lines.test.mjs`)
Fix 3: base 0df1db22de0d8a2f7b6656365a55c4b1734c6367, same untracked; files clean (`desktop/ui/main.js`, `desktop/ui-tests/lines.test.mjs`)

## Rulings

- 2026-12-11, Fix 3: the window-resize test was replaced by the wide-total test, not kept beside it — the observer is one mechanism for both, so a second test would be a near-duplicate — if wrong, a real window resize has no test of its own. confirmed
- 2026-12-11, Fix 3: the wide-total test types `'ab '.repeat(100)`, not `LONG_DESCRIPTION` — the long description's wrapping didn't change at the narrower width, so the test passed without the fix (measured) — if wrong, nothing: the text only needs to fill its lines. confirmed

## Parking lot

## Deviations

## Skipped

All accepted by the user at Decide, 2026-12-11.

- pstack `interrogate`: offered, the user chose to skip it.
- docs, security and risk lenses: the diff touches no doc the lens covers (the run's own flow.md aside), no input parsing, auth, network, files, processes, secrets or dependencies, and no migration, interface, wire format, config or hot path.
- The form-scrollbar case of finding 3: the fix check could not build a test that fails without the fix (15 px never moved a wrap boundary in ~25 tries); the observer covers it by mechanism, not by a test.
- WebView2 on Windows and the real app build: not run (lens and verifier ran headless Chromium only).

## Run verdict

See `docs/features/positionen-textbox-scaling/flow.md` (Run verdict).
