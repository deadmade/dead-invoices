---
flow: fix
phase: done
now: Done: PR opened for t3/fix-positionen-textbox-scaling.
---

# Positionen textbox scaling: flow

## Request

"Pls let the textbox in Poistionen scale to the text!"

## Artifacts

- Reproduction: a scratch window test (in the session scratchpad, not in the repo), shown under Findings.

## Gates

- Gate 1, cause approved: 2026-12-11. Reopened 2026-12-11: at Gate 2 the user reopened option 2's resize hook (it missed column width changes); approved 2026-12-11 as a ResizeObserver on the Beschreibung header.
- Gate 2, review-code: report: 2026-12-11 (picks 1, 2, a)

## Skipped

All rows below accepted by the user at Decide, 2026-12-11.

- pstack `interrogate`: offered at review, the user chose to skip it.
- Review: docs, security and risk lenses didn't apply (see the audit).
- The form-scrollbar case has no test: the fix check couldn't build one that fails without the fix; the observer covers it by mechanism.
- WebView2 on Windows and the real app build: not run; only headless Chromium.

- Grounding ran inline (reading the code path and `git log` directly), not through `pstack-picks:how`/`blast-radius`: the path is one function and one CSS rule.
- Context7: monthly quota exceeded; browser support was checked on MDN through a fetch agent instead.

## Grounding

- The Beschreibung textarea of each line is made in `lineRow` (`desktop/ui/main.js:93`): `input('description', 'textarea').rows = 2;`. It has been like this since the first window commit, `226a477`. Nothing else ever sets its height.
- CSS: `textarea { resize: vertical; }` (`desktop/ui/style.css:72`) applies to every textarea. `#lines td` is `vertical-align: top` (`style.css:239`).
- Blast radius: `lineRow` is called by `renderLines` (start, loading a saved invoice, reorder, remove) and the `input` handler, which appends the new empty line (`main.js:192`). The only other textarea is `#customer-address` (`index.html:38`, `rows="3"`). Tests use `#lines textarea` only for its value (`desktop/ui-tests/lines.test.mjs:5`).
- No dependency is involved. The window runs in WebView2 (evergreen Chromium) on Windows. MDN (`developer.mozilla.org/en-US/docs/Web/CSS/field-sizing`, fetched 2026-12-11, verified): `field-sizing` is Baseline "since June 2026", and "`rows`/`cols` have no effect on `<textarea>` elements with `field-sizing: content` set".

## Findings

Phase 5 (fresh agent, measured, scratch worktree of snapshot 0df1db2): with the fix, the three `Beschreibung` tests pass and the full window suite is 76/76; with `desktop/ui/main.js` restored to dabc566, all three fail with `AssertionError: actual: false, expected: true`.

Phase 4 (author's runs, measured): the three new tests in `lines.test.mjs` failed before the fix (`showsAll` false), all passed after; the resize test also failed with only the input and render hooks in place, so it pins the resize hook. Full window suite: `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'` → 76 pass, 0 fail. Baseline before any change: 73 pass.


Reproduction (measured): a scratch window test types six lines into `lines.0.description` and reads the textarea's size.

```
nix develop .#ui -c node --test <scratchpad>/repro.test.mjs
{"rows":2,"clientHeight":39,"scrollHeight":167,"fieldSizing":"fixed","ua":"... HeadlessChrome/158.0.0.0 ..."}
```

The text needs 167 px; the box shows 39 px (two rows) and scrolls.

**Cause** (verified, `main.js:93` and `style.css:64-74`): the description textarea has a fixed height of `rows = 2`, and nothing grows it with its content. That is the browser's default for a textarea (`field-sizing: fixed`, measured above).

## Options

### Fix

Picked: 2. JS auto-resize (the user chose it over the recommended CSS rule). Its third hook, the window resize, became a `ResizeObserver` on the Beschreibung column header at Gate 2.

1. **CSS `field-sizing: content` on `#lines textarea`** (recommended), with a `min-height` of two lines so an empty line looks as it does now (MDN: `rows` is ignored then). The browser grows and shrinks the box as you type, on load, and when the window width changes the wrapping. Touches: only the Positionen textareas. Files: `desktop/ui/style.css`, `desktop/ui-tests/lines.test.mjs`. Limit: needs Chromium 123+ (inferred from Baseline; his WebView2 is evergreen), WebKitGTK on the Linux dev build would keep the fixed box.
2. **JS auto-resize**: set `style.height` from `scrollHeight` on every input, after `renderLines`, and on window resize. Works in any engine, but needs three hooks and misses wrap changes it isn't told about. Files: `desktop/ui/main.js`, `desktop/ui-tests/lines.test.mjs`.

Recommendation: 1. One CSS rule, and the browser handles every case (typing, loading, reorder, window width) itself.

Regression test (both options): in `lines.test.mjs`, type a multi-line description and assert the textarea's `scrollHeight` is no larger than its `clientHeight`.

Out of scope (parked): `#customer-address`.

## Plan review

## Tasks

Task 1: base dabc566a2455375688008ad0e0a1eb024d946e68, untracked at start: docs/features/positionen-textbox-scaling/flow.md; files clean (`desktop/ui/main.js`, `desktop/ui-tests/lines.test.mjs`)

## Rulings

- 2026-12-11, Fix 3: the window-resize test was replaced by the wide-total test, not kept beside it — the observer is one mechanism for both, so a second test would be a near-duplicate — if wrong, a real window resize has no test of its own. confirmed
- 2026-12-11, Fix 3: the wide-total test types `'ab '.repeat(100)`, not `LONG_DESCRIPTION` — the long description's wrapping didn't change at the narrower width, so the test passed without the fix (measured) — if wrong, nothing: the text only needs to fill its lines. confirmed

## Parking lot

- `desktop/ui/style.css`: the Kunde Adresse textarea (`#customer-address`) has the same fixed height; it could get the same rule. Pick: follow-up.

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| Beschreibung grows and shrinks while typing | Task 1 | `desktop/ui/main.js:201`, `:109-112` | `lines.test.mjs` "grows with its text and shrinks back" |
| Loaded, reordered or removed lines fit their text | Task 1 | `desktop/ui/main.js:119` | `lines.test.mjs` "a loaded line item's Beschreibung shows its whole text" |
| A narrower Beschreibung column refits the boxes | Task 1, Fix 3 | `desktop/ui/main.js:211` | `lines.test.mjs` "refits when its column gets narrower" |
| Reordered lines fit their text | Task 1, Fix 1 | `desktop/ui/main.js:119` | `lines.test.mjs` "a moved line item's Beschreibung still shows its whole text" |

## Review

- Verdict: ready (0 fix before merge). Picks 1, 2 and a (reopened resize limit, finding 3) fixed in one round; fresh fix check PASS on all three; window suite 77/77.
- Audit: [2026-12-11-review-positionen-textbox-scaling.md](../../audits/2026-12-11-review-positionen-textbox-scaling.md). Lenses combined (opus), verified (sonnet). 2 worth doing, 0 fix before merge, 1 settled by Gate 1's pick (resize limit), 1 dropped.

## Learned

- `docs/solutions/positionen-beschreibung-box-does-not-grow.md`: the cause (fixed rows; column narrows without a window resize) and the test trap (a fit test needs text that fills its lines).

## Run verdict

Worked as a whole: yes; clean: yes (checks green 77/77, review ready; the Gate 1 reopening at review is a Gates-line reopening, which doesn't count). By Decide's rules, 2026-12-11.
