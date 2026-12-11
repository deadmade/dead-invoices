# Dark mode switch: plan

<!-- glance -->
```
Plan: Dark mode switch: plan · 3 tasks · ~250 lines · 8 files
 1  [1 Colour tokens with a li…]
 2  [2 The switch, the stored … ←1]
 3  [3 The harness snippet dec… ←2]

#  does                                                          files  adds                            size
1  Every colour in the stylesheet becomes a named token with a…  1      CSS custom properties on `:ro…  ~70
2  A ☾/☀ button after "Einstellungen" toggles the window betwe…  6      `desktop/ui/theme.js`; the to…  ~170
3  `build.py`'s `run` snippet wraps its `const checks` in a bl…  1      nothing                         ~10
```
<!-- /glance -->

## Design

Drawn from the code at `origin/main` `963a586` (PR #11 and PR #13 merged), for option B (D1). The run lives in the
worktree `.claude/worktrees/dark-mode` on branch `dark-mode`, cut from that commit.

### Wiring map

| kind | where | what | req |
| --- | --- | --- | --- |
| entry point | `desktop/ui/index.html:10` | The toolbar (`#toolbar`): the switch `#toggle-theme` goes in right after `#open-settings` (`index.html:13`, D3). | R1, R7 |
| entry point | `desktop/ui/index.html:6` | The stylesheet link in `<head>`: `theme.js` loads blocking just before it, so the stored theme is applied before first paint (`main.js` loads with `defer`, `index.html:7`, too late for that). | R5 |
| new file | `desktop/ui/theme.js` | Reads and writes the theme in localStorage, sets `data-theme` on `<html>`, wires the switch. | R1, R2, R4, R5, R7 |
| module touched | `desktop/ui/index.html:2` | `<html lang="de">`: carries `data-theme` once he has chosen. | R1, R2 |
| module touched | `desktop/ui/style.css:11` | `body` hard-codes `#1b1b1b` on `#fff`; every colour in the sheet is a literal (lines 15–344), with no custom properties and no `color-scheme`. Each becomes a token `light-dark(<light>, <dark>)` on `:root`; `:root` gets `color-scheme: light dark`, and `[data-theme]` narrows it to `light` or `dark`. | R1, R4, R6 |
| module touched | `desktop/ui/style.css:283` | `dialog`: its background and text are browser defaults (`Canvas`/`CanvasText`); it gets `background: var(--bg)` only, and `CanvasText` flips with `color-scheme`. | R1 |
| module touched | `desktop/ui-check/build.py:31` | Builds the real window into one page; it also inlines `theme.js` at its `<script>` tag when the tree has one, adds two harness-only probes (errors and an optional throwing localStorage first in `<head>`; the theme right after `theme.js`), and the page's hash names the assertion file it runs (`#check` → `assert.js`, `#theme` → `assert-theme.js`, `build.py:25`). | R1, R2, R4, R5 |
| new file | `desktop/ui-check/assert-theme.js` | The committed check of the switch and the theme, run as `check.html#theme` (D7). | R1, R2, R3, R4, R7 |
| module touched | `desktop/ui-check/README.md:12` | How to run the checks: adds `#theme`. | |
| must not change | `desktop/ui/main.js:649` | `start()` and the rest of `main.js`: the theme never passes through it. | |
| must not change | `desktop/ui/main.js:513` | `openSettings()` and `load_settings`/`save_settings`: the theme is not stored in **Settings** (D1). | |
| must not change | `desktop/ui/style.css:274` | `#preview svg` stays a white page with its shadow: it is the paper preview, and Typst draws black text and `luma(90)` grey on it. Only the surround (`style.css:263`) darkens. | R3 |
| must not change | `invoice-core/templates/invoice.typ:5` | The invoice template and its colours: the PDF looks the same in either theme. | R3 |
| must not change | `invoice-core/src/invoice.rs:148` | `Settings` and its `#[serde(default)]`: the theme stays out of the stored Settings and the Settings snapshot (D1). | |
| must not change | `desktop/tauri.conf.json:3` | `productName` and `identifier` (D24): they pin his data folder and the WebView2 profile, and with it the localStorage that holds the theme. The window (`app.windows[]`) gains no `useHttpsScheme` either: changing it moves localStorage too. | R2 |
| must not change | `desktop/ui/main.js:18` | `APP_MESSAGES`: a new rejecting text needs a listed prefix (D29). The theme rejects nothing. | |
| must not change | `desktop/ui-check/assert.js:1` | The unit-list check keeps running as `check.html#check`. | |

### Flow

```flow
you     @1,1  You | clicks the switch            {stage 1}
toggle  @2,1  Switch | toolbar button             {new, key, stage 1}
apply   @2,2  Set theme | theme.js               {new, stage 2}
store   @3,2  Stored theme | localStorage        {db, new, stage 3}
root    @2,3  html data-theme | index.html        {stage 2}
css     @1,3  Colour tokens | style.css           {key, stage 2}
paper   @1,2  Preview page | stays white          {stage 2}
you -> toggle: clicks                  {hot, stage 1}
toggle -> apply: light or dark          {hot, new, stage 2}
apply -> root: sets                     {hot, new, stage 2}
root -> css: selects colours            {hot, stage 2}
apply -> store: remembers               {new, stage 3}
css -> paper: leaves white              {stage 2}
stage 1: He clicks the switch in the toolbar.
stage 2: The window repaints in the other theme; the invoice preview keeps its white page.
stage 3: The theme is remembered for the next start.
```

### Files

```files
~ desktop/ui/style.css  colours become light-dark() tokens; color-scheme follows data-theme, else Windows
+ desktop/ui/theme.js  applies the stored theme before first paint and toggles it on a click
~ desktop/ui/index.html  loads theme.js in head, adds the switch to the toolbar
~ desktop/ui-check/build.py  inlines theme.js; the hash picks the assertion file
+ desktop/ui-check/assert-theme.js  the committed check of the switch and the theme
~ desktop/ui-check/README.md  how to run the theme check
~ GLOSSARY.md  adds Theme (Design)
desktop/ui/index.html uses desktop/ui/theme.js
desktop/ui/theme.js uses desktop/ui/style.css
desktop/ui-check/build.py uses desktop/ui-check/assert-theme.js
```

### Seams

- Theme choice: resolved in `desktop/ui/theme.js`; never seen by `desktop/ui/main.js`, `desktop/src/`, `invoice-core/`.

### Decisions

- **D1** Where does the theme live? → In the window only: `data-theme` on `<html>`, the theme in the webview's
  localStorage, colour tokens in `style.css`; no Rust, no Settings, no new permission (option B).
- **D2** Two states or three? → Two: light and dark. Until his first click the window follows Windows; after it, his choice holds and there is no way back to "automatic".
- **D3** What does the switch look like, and where in the toolbar? → A small button `#toggle-theme` right after "Einstellungen" showing ☾ while light and ☀ while dark, with the German tooltip "Dunkles Design" / "Helles Design" (the theme a click gives) and `aria-label="Dunkles Design"` plus `aria-pressed` for screen readers. The glyph comes from Windows' symbol font fallback (unchecked on Windows).
- **D4** Which file owns applying and toggling the theme? → A new `desktop/ui/theme.js`, loaded without `defer` in `<head>` before the stylesheet: it sets `data-theme` from localStorage before first paint and wires the switch on `DOMContentLoaded`. `main.js` and all Rust stay untouched.
- **D5** Is the webview's own frame before the page's first paint in scope for R5? → No: R5 covers the page from its first paint; the frame before it would need Rust or the window config. On a start with dark stored, the switch may show ☾ for one frame before `DOMContentLoaded` sets ☀ (accepted, plan review C10).
- **D6** What happens when localStorage can't be read or written? → Silent fallback: a failed read follows Windows, a failed write still switches for this session; no message.
- **D7** How is it verified? → With `desktop/ui-check/` (the real window in Chromium with Tauri stubbed, which matches WebView2 better than WebKitGTK): a committed `assert-theme.js`, run as `check.html#theme` under both a light and a dark Chromium appearance, plus throwaway text and contrast checks of `style.css`. No tauri-driver build. The user checks the real app on Windows once: restart and update keep the theme, R4, R5, the title bar, the glyphs, native controls. Reopened 2026-12-11: PR #13 landed `desktop/ui-check/` on `main`, so a harness now exists.
- **D8** Plan review S1: stale base and line numbers? → Rebased the plan on `origin/main` `963a586`: all line numbers re-derived, the branch is cut from it, the scope check is `git diff origin/main...HEAD`. PR #13 has landed, so `#unit-list` already shares the list rules and takes the same tokens.
- **D9** Plan review S2+S3: dialog text colour and a failing dark pair? → `dialog` gets `background: var(--bg)` only, so light dialog text stays `CanvasText`; dark `--faint` is `#a4a8ae`, and `--faint` on `--hover` and on `--selected` join the contrast pairs. In dark, dialog text is the browser's `CanvasText` (white) while the form's is `#e3e3e3`; accepted (fresh-eyes round).
- **D10** Plan review S4: how is "light is unchanged" proven? → A text check with no build: replace each `var(--x)` with the light value of `--x`'s `light-dark(L, D)` and diff against `origin/main`'s `style.css`; only the `:root` block and the dialog's background may differ.
- **D11** Plan review C1–C11? → All as recommended: a python3 contrast snippet; the wiring row reworded to `light-dark()`; runnable checks (error collector, no console reading); a dark check of a plain button and Windows checklist lines; `--on-accent` stays a literal `#fff`; renames `showTheme`, `shownTheme`, `#toggle-theme`, `--accent-text`; glossary **Theme** (Design); ☾ for one frame accepted (D5); the `matchMedia` listener and the storage `try`/`catch` kept. C5 (`GTK_THEME` under xvfb) is moot with D7's Chromium appearance.
- **D12** Fresh-eyes round N1–N5 and minor items? → All as recommended: `build.py` inlines `theme.js` only when it exists and asserts its replaced tags; two harness-only probes in `check.html` (`window.__check` with errors, `?nostorage`, and `themeAtHead` after `theme.js`); the `<svg>` is read in the same tick; controls are compared with their light colours; `PASS` names the appearance; `useHttpsScheme` joins the must-not-change row; the D10 parse handles nested parentheses; the Windows checklist adds the WebView2 version (≥ 123) and the toolbar height.

## Global Constraints

- Theme choice: resolved in `desktop/ui/theme.js`; never seen by `desktop/ui/main.js`, `desktop/src/`, `invoice-core/`.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Stack pack: none matches. The plan touches plain HTML, CSS and JS plus one Python build script (no npm); no Rust file changes.
- Work in the worktree `.claude/worktrees/dark-mode` on branch `dark-mode` (cut from `origin/main` `963a586`). `git diff --stat origin/main...HEAD -- invoice-core desktop/src desktop/tauri.conf.json desktop/capabilities desktop/ui/main.js desktop/ui-check/assert.js` stays empty: that is how R3's "the PDF is identical" and the seam hold.
- The window stays German: tooltips are exactly "Dunkles Design" and "Helles Design"; `aria-label` is "Dunkles Design".
- Light theme looks exactly as before: every light value equals the literal it replaces (D10).
- `#preview svg` keeps the literal `background: #fff` (R3); it never takes a token.
- The localStorage key is `theme`; its only stored values are `"light"` and `"dark"`. Anything else counts as no choice.
- `theme.js` is a classic script sharing the global scope with `main.js` (which declares `invoke`, `$`, `$$` at top level): all of its code sits inside one IIFE, so it declares no global name.
- The glossary term is **Theme** (Design): steps, comments and commit messages say "theme", not look, mode or palette.
- Commits follow Conventional Commits, one sentence, no co-author lines: scope `ui` for `desktop/ui/`, `test(ui)` for `desktop/ui-check/`.

## Test seams

- **`desktop/ui-check/check.html#theme`** (`assert-theme.js`, Chromium via the T3 preview or any Chromium, served on 127.0.0.1): drives the real `index.html`, `style.css`, `theme.js` and `main.js` with Tauri stubbed. It loads the window in a same-origin `<iframe>`, so localStorage survives the iframe's reloads. Catches the switch, the stored theme over a reload, garbage and failing storage, computed dark colours, the white preview page, `main.js` still starting, and R4 when run under a dark and a light appearance. Misses the real app's restart and update, the title bar, the pre-paint frame, Windows' fonts for ☾/☀, and native popups (date picker, scrollbars).
- **Throwaway checks of `style.css`** (python3 in the scratchpad, not committed): the light-unchanged diff (D10) and WCAG contrast of the dark token pairs (R6). Misses colours the browser draws itself, which `color-scheme` supplies.
- **The user, once on Windows** (D7): the real WebView2 window from the PR's CI installer.

## Review Focus

1. `theme.js` declaring a top-level name that `main.js` also declares: `main.js` then fails to load and the window is dead. Pinned in Task 2's check ("the Draft loads", `__check.errors` empty).
2. A stored value other than `light`/`dark`: it is ignored, not set as `data-theme`. Pinned in Task 2's check.
3. localStorage throwing on read or write: the switch still works for the session, with no error. Pinned in Task 2's check (`check.html?nostorage`: read and write).
4. Dialogs, the customer and unit lists, plain buttons and inputs in dark: browser defaults that stay light without `color-scheme`. Pinned in Task 2's check.
5. Windows switching light/dark while the app is open and no theme is stored: the window follows (CSS does that), and the glyph follows through the `matchMedia` listener. On the Windows checklist (Task 2, Step 7).

---

### Task 1: Colour tokens with a light and a dark value

**Does:** Every colour in the stylesheet becomes a named token with a light and a dark value, and the window takes the dark ones when `<html data-theme="dark">` is set, or when Windows is dark and no theme is set.
**Delivers:** R1, R3, R4, R6
**Depends on:** none
**Adds:** CSS custom properties on `:root` (`--bg`, `--fg`, `--muted`, `--faint`, `--border`, `--rule`, `--rule-faint`, `--hover`, `--selected`, `--accent-text`, `--accent-fill`, `--error`, `--dialog-border`, `--surround`, `--shadow`); `color-scheme` rules keyed on `data-theme`
**Size:** ~70

**Files:**
- Modify: `desktop/ui/style.css`

```files
~ desktop/ui/style.css  colours become light-dark() tokens; color-scheme follows data-theme, else Windows
```

- [ ] **Step 1: Rewrite the colours in `desktop/ui/style.css`.** Add at the top:

  ```css
  :root { color-scheme: light dark; /* the tokens below */ }
  :root[data-theme="light"] { color-scheme: light; }
  :root[data-theme="dark"] { color-scheme: dark; }
  ```

  Each token is `light-dark(<light>, <dark>)` with these exact values, and every rule that used the light literal uses the token instead. The light values are today's literals, so the light theme is unchanged:

  | token | light (today's literal, line) | dark |
  | --- | --- | --- |
  | `--bg` | `#fff` (body 16, `#customer-list, #unit-list` 128, `#editing-banner` 326) | `#1e1f22` |
  | `--fg` | `#1b1b1b` (body 15) | `#e3e3e3` |
  | `--muted` | `#555` (`#lines th` 208, `#history-list th` 339) | `#a9acb2` |
  | `--faint` | `#777` (`#customer-list small` 165) | `#a4a8ae` |
  | `--border` | `#b5b5b5` (`input, textarea` 40, lists 129) | `#5c6067` |
  | `--rule` | `#ddd` (`#toolbar` 68, `fieldset` 95) | `#3b3e43` |
  | `--rule-faint` | `#eee` (`#history-list td` 344) | `#2f3236` |
  | `--hover` | `#f0f0f0` (list hover 154) | `#2c2f34` |
  | `--selected` | `#e3ecf9` (list selected 159) | `#22395e` |
  | `--accent-text` | `#1f5fbf` (`#editing-banner` border and text 329, 331) | `#7eaaf2` |
  | `--accent-fill` | `#1f5fbf` (`button.primary` background and border 25, 26) | `#2a6ad0` |
  | `--error` | `#c62828` (`.invalid` 49–50, `.msg, .error` 55, `.banner` 190, 192) | `#f07c7c` |
  | `--dialog-border` | `#999` (`dialog` 284) | `#5c6067` |
  | `--surround` | `#8a8a8a` (`#preview` 266) | `#3a3b3e` |
  | `--shadow` | `rgba(0, 0, 0, 0.2)` (lists 131) | `rgba(0, 0, 0, 0.6)` |

  `button.primary`'s text stays the literal `#fff` (line 28, the same in both themes). Give `dialog` (283) `background: var(--bg);` and no `color`: its text stays the browser's `CanvasText`, which flips with `color-scheme`. Leave `dialog::backdrop` (290), `#preview svg`'s `background: #fff` (279) and its shadow (280) as they are.

- [ ] **Step 2: Check that light is unchanged (D10).** A throwaway python3 script in the scratchpad (not in the repo) takes `git show origin/main:desktop/ui/style.css` and the new file, replaces every `var(--x)` in the new file's rules with token `--x`'s light value (the first argument of its `light-dark()`, parsed by balanced parentheses, since `--shadow` holds `rgba(...)` commas), and diffs the result against the old file. Expected: the only differences are the added `:root` / `[data-theme]` block and the new `background` line in `dialog`. Every `light-dark()` pair's first value equals the literal it replaced.

- [ ] **Step 3: Check the dark contrast (R6).** A throwaway python3 snippet prints the WCAG contrast ratio of each pair, in both columns. The pairs:
  - `--fg`, `--muted`, `--faint`, `--accent-text` and `--error` on `--bg`;
  - `#fff` on `--accent-fill`;
  - `--fg` and `--faint` on `--hover` and on `--selected`.

  Expected: every dark ratio is ≥ 4.5 (the reviewers computed the lowest as `--faint` on `--selected`, 4.84). Light ratios are printed for the record only. If a dark pair fails, adjust that dark value and update this table.

- [ ] **Step 4: Commit.**

  ```bash
  git add -- desktop/ui/style.css
  git commit -m "feat(ui): give every window colour a light and a dark value"
  ```

### Task 2: The switch, the stored theme and its check

**Does:** A ☾/☀ button after "Einstellungen" toggles the window between light and dark; a small script loaded before the stylesheet restores his last theme before the page is first drawn; a committed browser check pins both.
**Delivers:** R1, R2, R3, R4, R5, R7
**Depends on:** Task 1
**Adds:** `desktop/ui/theme.js`; the toolbar button `#toggle-theme`; the localStorage key `theme`; `desktop/ui-check/assert-theme.js`; the `#theme` hash of `check.html`; the glossary term **Theme**; harness only: the `window.__check` global and the `?nostorage` query of `check.html`
**Size:** ~170

**Files:**
- Create: `desktop/ui-check/assert-theme.js`
- Modify: `desktop/ui-check/build.py`
- Modify: `desktop/ui-check/README.md`
- Create: `desktop/ui/theme.js`
- Modify: `desktop/ui/index.html`
- Modify: `GLOSSARY.md`

```files
+ desktop/ui-check/assert-theme.js  the check of the switch and the stored theme
~ desktop/ui-check/build.py  inlines theme.js; #check runs assert.js, #theme runs assert-theme.js
~ desktop/ui-check/README.md  how to run the theme check
+ desktop/ui/theme.js  applies the stored theme before first paint, toggles and stores it on a click
~ desktop/ui/index.html  loads theme.js before style.css; adds #toggle-theme after #open-settings
~ GLOSSARY.md  adds Theme (Design)
```

**Interfaces:**
- Consumes: Task 1's `:root[data-theme="light"|"dark"]` rules; no `data-theme` means "follow Windows".
- Produces: nothing a later task uses.

- [ ] **Step 1: `desktop/ui-check/build.py`.**
  - **Inline `theme.js` if it exists.** If `<tree>/desktop/ui/theme.js` exists, read it as `theme` (`assert '</script' not in theme`) and `assert '<script src="theme.js"></script>' in html`. Then replace that tag in place, before the stylesheet replacement (line 31), with `<script>{theme}</script>` followed by probe B. A tree without `theme.js` (`origin/main`, or the README's "the code before a fix") builds as before, with no probe B.
  - **Probe A.** Insert it right after `<head>`, so it runs first. It is harness-only: `ui-check/` never ships.
    - It sets `window.__check = { errors: [], themeAtHead: null }`.
    - It pushes every `error` and `unhandledrejection` message into `__check.errors`.
    - When `location.search` contains `nostorage`, it runs `Object.defineProperty(window, 'localStorage', { get() { throw new Error('nostorage'); } })` before `theme.js` runs. Chromium accepts this, per the fresh-eyes prototype.
  - **Probe B.** `<script>__check.themeAtHead = document.documentElement.dataset.theme ?? null;</script>`, placed right after the inlined `theme.js`. It records the theme before the stylesheet and the body exist (R5).
  - **Fail loudly.** Assert that each tag `build.py` replaces is in `html` before its replacement: `<head>` (where probe A goes), the stylesheet link, the `main.js` tag and `</body>`. A changed tag then fails the build instead of the check.
  - **Pick the assertion file by hash.** In the `run` snippet (line 25), `#check` fetches `assert.js` (unchanged) and `#theme` fetches `assert-theme.js`. Copy `assert-theme.js` next to `assert.js`.
  - **Fix the texts.** The module comment (lines 1–2) names `theme.js` among the inlined files and both assertion files. The `run` comment (line 23) names both hashes.
  - `check.html#check` still prints `PASS`, on this tree and on `origin/main`'s.

- [ ] **Step 2: Write `desktop/ui-check/assert-theme.js`.** It returns `PASS` or `FAIL\n<lines>`, like `assert.js`.
  - It loads `check.html` (no hash) into a same-origin `<iframe>` of 1000×700, and starts with `localStorage.removeItem('theme')`.
  - After every load, the iframe's `__check.errors` must be empty. That covers load-time errors in `theme.js` and `main.js` too (Review Focus 1).
  - `dark` means the computed `background-color` of `body` is `rgb(30, 31, 34)`; `light` means `rgb(255, 255, 255)`.
  - The first result line names the appearance it ran under: `PASS (dark appearance)` or `PASS (light appearance)`, and likewise for `FAIL`. It reads that from `matchMedia('(prefers-color-scheme: dark)')`.
  - The whole check sits in its own `try`/`catch`, so a thrown error also returns `FAIL (<appearance> appearance)`, with the error on the next line.

  Assertions, in order:
  1. **First load, nothing stored.**
     - `main.js` ran: the iframe's `#invoice-number` holds `2026-001`.
     - `documentElement.dataset.theme` is `undefined`.
     - The window is `dark` exactly when `matchMedia('(prefers-color-scheme: dark)').matches` (R4). The switch shows ☀ with `aria-pressed="true"` when dark, ☾ with `"false"` when light.
     - Last, record the computed `background-color` and `color` of `#new-invoice` and of the first `input` as the light colours. On a light-appearance run, record them as they are. On a dark-appearance run, click `#toggle-theme` once (it sets `light`), then record them.
  2. **Click `#toggle-theme`** after typing `Muster` into `#customer-name`.
     - `dataset.theme` is the other theme, and `localStorage.theme` holds it.
     - The glyph, `title` ("Dunkles Design" when light, "Helles Design" when dark) and `aria-pressed` match.
     - `#customer-name` still holds `Muster` (R1).
  3. **Set dark, then check every surface.** Click until `dataset.theme === 'dark'`, then assert these computed values:
     - `body` is `dark`;
     - `#preview` background is `rgb(58, 59, 62)`;
     - an `<svg>` injected into `#preview` as `<div class="page"><svg width="10" height="10"></svg></div>` has background `rgb(255, 255, 255)` (R3). Inject it and read its style in the same synchronous tick, because `main.js`'s 300 ms preview timer (`main.js:124`) replaces `#preview`'s content;
     - `#settings-dialog`, after `showModal()`, has background `rgb(30, 31, 34)` and a text colour that isn't `rgb(0, 0, 0)`;
     - `#new-invoice` and the first `input` each have a `background-color` and a `color` that differ from the light colours recorded in assertion 1 (R1, plain controls via `color-scheme`).
  4. **Reload the iframe.** The iframe's `__check.themeAtHead === 'dark'`: the theme was set before the stylesheet and the body (R2, R5). The switch shows ☀.
  5. **Garbage value.** Set `localStorage.theme = 'blue'` and reload: `__check.themeAtHead` is `null` and `dataset.theme` is `undefined` (Review Focus 2).
  6. **Failing storage.** In the parent, set `localStorage.theme = 'dark'`. Then load `check.html?nostorage`, so localStorage throws on read and write from the first script on.
     - `__check.themeAtHead` is `null`. A working read would have given `'dark'`.
     - `#invoice-number` holds `2026-001`.
     - A click on `#toggle-theme` still flips `dataset.theme`.
     - The parent's `localStorage.theme` is still `'dark'`, so the write failed silently.
     - `__check.errors` stays empty (D6, Review Focus 3).

  End, in a `finally`, by removing the iframe and `localStorage.theme`.

- [ ] **Step 3: Run it and see it fail.**
  - Run `python3 desktop/ui-check/build.py <scratch>/ui-check`.
  - Serve it with `python3 -m http.server 8765 --bind 127.0.0.1 --directory <scratch>/ui-check`.
  - Open `http://127.0.0.1:8765/check.html#theme` in a Chromium preview (the T3 preview tools, or any Chromium).
  - Expected: the title is `FAIL (<appearance> appearance)`, and the check threw on the missing `#toggle-theme`.

- [ ] **Step 4: `desktop/ui/index.html`.**
  - In `<head>`, put `<script src="theme.js"></script>` (no `defer`, no `async`) before the `style.css` link (line 6).
  - Right after `#open-settings` (line 13), add `<button type="button" id="toggle-theme" aria-label="Dunkles Design" aria-pressed="false" title="Dunkles Design">☾</button>`. Its flex order stays 0, so it sits before `#note`, and `#print` stays at the far right.

- [ ] **Step 5: `desktop/ui/theme.js`.** All of it sits inside one IIFE (Global Constraints). Its first line is a comment saying it applies the stored theme before first paint and owns the switch (D4).
  - **On load (synchronous):** read `localStorage.getItem('theme')` inside `try`/`catch`. If the value is exactly `'light'` or `'dark'`, set `document.documentElement.dataset.theme` to it. Anything else, or a throw, sets nothing (D6).
  - **`shownTheme()`** returns `'light' | 'dark'`: `dataset.theme` if it is set, otherwise `matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'`.
  - **`showTheme()`** sets `#toggle-theme`'s state. When dark, it shows `☀` with `title` "Helles Design" and `aria-pressed="true"`. Otherwise it shows `☾` with "Dunkles Design" and `"false"`.
  - **On `DOMContentLoaded`:**
    - Call `showTheme()`.
    - On a `#toggle-theme` click, set `dataset.theme` to the opposite of `shownTheme()`. Then call `localStorage.setItem('theme', …)` inside `try`/`catch`, ignoring errors. Then call `showTheme()`.
    - Add `matchMedia('(prefers-color-scheme: dark)').addEventListener('change', showTheme)`.

- [ ] **Step 6: Run the check and see it pass.** Rebuild with `build.py`, then run `check.html#theme` twice: once with the preview's appearance set to light, and once set to dark (`preview_set_appearance` in T3). Reload the page after each appearance change, because navigating to the same URL or changing only the hash doesn't reload it.
  - Expected: `PASS (light appearance)` once and `PASS (dark appearance)` once.
  - `check.html#check` still prints `PASS`.
  - The scope check `git diff --stat origin/main...HEAD -- invoice-core desktop/src desktop/tauri.conf.json desktop/capabilities desktop/ui/main.js desktop/ui-check/assert.js` prints nothing.
  - Take one screenshot of the window in dark with the Settings dialog open, for the user.

- [ ] **Step 7: Docs and commits.**
  - `desktop/ui-check/README.md`: line 3 names both checks (the Einheit unit list and the theme switch); line 8 says `build.py` writes `assert-theme.js` too; after the `#check` line (12), add that `check.html#theme` runs the theme check and should be run under both a light and a dark appearance; the driver one-liner (13–14) names the file to fetch for each check.
  - `GLOSSARY.md`: the **Theme** (Design) entry is already written on this branch by the design run. Keep it as it is.
  - Commit:

  ```bash
  git add -- desktop/ui/theme.js desktop/ui/index.html GLOSSARY.md
  git commit -m "feat(ui): add a dark mode switch that the window remembers"
  git add -- desktop/ui-check/build.py desktop/ui-check/assert-theme.js desktop/ui-check/README.md
  git commit -m "test(ui): add a browser check of the theme switch and the stored theme"
  ```

- [ ] **Step 8: Hand the user the Windows checklist** (D7), to run on the CI installer from the PR:
  - With no theme stored, the window follows Windows' dark/light setting at start and while open, and the glyph follows too (R4, Review Focus 5).
  - Choose dark, close and reopen: it opens dark, with no light frame of the form (R2, R5). After the next update it still opens dark.
  - In dark, scrollbars, the date picker, buttons and fields are dark, and the field borders and red error marks are clearly visible (R1, R6).
  - The title bar follows Windows, not the switch (non-goal).
  - ☾ and ☀ render as symbols, not boxes, and the toolbar's height doesn't change between them (R7).
  - Note the WebView2 runtime version (Windows Settings → Apps → installed apps → "Microsoft Edge WebView2 Runtime"): it should be 123 or newer, the version a reviewer gave for `light-dark()` (unverified).

### Task 3: The harness snippet declares no global name

**Does:** `build.py`'s `run` snippet wraps its `const checks` in a block, so it can't collide with a top-level name in `main.js`.
**Depends on:** Task 2
**Added:** 2026-12-11, by the user's decision "Parking lot g (do now) at Decide".
**Adds:** nothing
**Size:** ~10

**Files:**
- Modify: `desktop/ui-check/build.py`

- [ ] **Step 1:** Wrap the `run` snippet's body in `{ … }` with a one-line comment on why.
- [ ] **Step 2:** Rebuild and run `check.html#check` and `#theme` (light and dark): all PASS.
