# Window tests run the shipped page in headless Chromium, with no npm

The window's tests load the shipped `desktop/ui/` page unchanged in headless Chromium, with a fake `window.__TAURI__` installed before `main.js` runs, and act on it with real clicks and keys over the DevTools protocol. A dependency-free Node script drives the browser and Node's built-in `node:test` runs the tests, so the repo stays free of npm and the tests need neither an app build nor a display. Chromium is WebView2's engine, and real input matters here: a synthetic Escape doesn't close a modal `<dialog>` and a synthetic click doesn't move the focus, both measured on 2026-12-11.

## Considered Options

- A DOM emulator in Node (jsdom or happy-dom): fastest, but an npm dependency, and not a real engine (jsdom has no `showModal`, happy-dom doesn't close a dialog on Escape).
- Playwright or WebdriverIO: real browsers with good helpers, but an npm install and a browser download; WebdriverIO's browser mode can't fake the calls a page makes while it loads, which `start()` does.
- The real app end to end through tauri-driver: real Rust, but a ~900 MB debug build, minutes per run, and WebKit rather than WebView2 on Linux. It stays a manual recipe in CLAUDE.md.

## Consequences

- The tests never run the Rust side: a command or argument renamed on one side only is not caught by them.
- Native widgets drawn outside the page (a datalist's popup, file pickers) can't be tested.
- The DevTools protocol client is our own code; a Chromium change to the protocol would surface as a failure of the window helpers.
- CI runs the tests on every pull request that touches code, but GitHub doesn't enforce the check: `ci.yml` skips docs-only pull requests and release-please's pull request gets no CI, so a required check would block both. A red `ui` check is a rule for people and agents, not a merge gate.
