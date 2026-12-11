# UI check

A regression check of the window's own pickers (today the Einheit unit list) in a Chromium browser, without building
the app. WebView2 is Chromium, so Chrome, Edge or a Chromium preview stand in for it. It lives outside `desktop/ui/`,
because everything under `desktop/ui/` ships inside the app (`frontendDist`).

```sh
python3 desktop/ui-check/build.py /tmp/ui-check   # writes check.html (the real window, Tauri stubbed) and assert.js
python3 -m http.server 8765 --bind 127.0.0.1 --directory /tmp/ui-check
```

Open `http://127.0.0.1:8765/check.html#check`. The tab title becomes `PASS` or `FAIL`, and the console lists every
failed assertion. To run it from a driver instead, evaluate
`fetch('assert.js').then((r) => r.text()).then((t) => (0, eval)(t))` in the page.

- Use a fresh page for each run: the assertions type into the form.
- The window should be at least 1000×700, the app's minimum size. The scroll assertions check their own setup and
  fail with `setup:` when the window is too small.
- `build.py <out> <tree>` builds another checkout, for example the code before a fix, to see the check fail there.
- `dispatchEvent` never moves focus, so the check asserts `defaultPrevented` for the option `mousedown`. Blur and
  scroll behaviour under real clicks still needs a look with real input.
