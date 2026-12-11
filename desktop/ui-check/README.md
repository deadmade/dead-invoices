# UI check

Regression checks of the window in a Chromium browser, without building the app: the Einheit unit list and the theme
switch. WebView2 is Chromium, so Chrome, Edge or a Chromium preview stand in for it. It lives outside `desktop/ui/`,
because everything under `desktop/ui/` ships inside the app (`frontendDist`).

```sh
python3 desktop/ui-check/build.py /tmp/ui-check   # writes check.html (the real window, Tauri stubbed), assert.js and assert-theme.js
python3 -m http.server 8765 --bind 127.0.0.1 --directory /tmp/ui-check
```

Open `http://127.0.0.1:8765/check.html#check` for the unit list. The tab title becomes `PASS` or `FAIL`, and the
console lists every failed assertion. `check.html#theme` runs the theme check: run it once under a light and once
under a dark appearance (reload the page after switching; its title names the appearance it ran under). To run a check
from a driver instead, evaluate `fetch('assert.js').then((r) => r.text()).then((t) => (0, eval)(t))` in the page, with
`assert-theme.js` for the theme check.

- Use a fresh page for each run: the assertions type into the form.
- The window should be at least 1000×700, the app's minimum size. The scroll assertions check their own setup and
  fail with `setup:` when the window is too small.
- `build.py <out> <tree>` builds another checkout, for example the code before a fix, to see the check fail there.
- `dispatchEvent` never moves focus, so the check asserts `defaultPrevented` for the option `mousedown`. Blur and
  scroll behaviour under real clicks still needs a look with real input.
