# Prior art: lightweight frontend tests for a no-build Tauri v2 UI

Source check (2026-12-11, three opus checkers): 38 confirmed / 4 not supported (3 distinct claims) / 0 couldn't open; of the inferred claims, 12 follow and 2 don't; 9 claims cited nothing. Corrected below.

Gaps: web search failed (no browser configured), so I found no named open-source Tauri app that tests a no-npm, classic-script UI. Context7 unused; I read official pages directly. Playwright WebKit on NixOS rests on one 2021 issue, no docs. Nothing was run; fit claims are [inferred].

## Approaches

### A. Node DOM emulator (jsdom / happy-dom) + `node:test`, fake `__TAURI__`
- Shape: build a `JSDOM` from `index.html` with `runScripts: "dangerously"`, `resources: "usable"` and a `url`. `beforeParse(window)` installs a fake `window.__TAURI__.core.invoke`. Tests wait for `DOMContentLoaded`.
- Who: Tauri's mocking page (vitest + jsdom); jsdom documents the pattern. No no-build Tauri app found.
- Good at: fast, no browser; covers error mapping, editor, preview ordering, validation [inferred]. `node:test` has `mock.fn` and `mock.timers`, but `mock.timers` patches Node's own timers, and the docs don't say it reaches a jsdom window's timers ([Node docs](https://nodejs.org/api/test.html)).
- Costs: jsdom is an npm dependency tree, so "no package.json" means a vendored copy or a CI install step [inferred]. Dialogs, focus and layout are weak [inferred].
- Bad fit if: combobox keyboard or dialogs need real focus/modal behaviour. [inferred]

### B. Real browser, static files, injected mock (Playwright; WDIO browser mode)
- Shape: serve `desktop/ui/` statically, inject the fake before page scripts, drive real events.
- Who: Playwright documents `addInitScript` for this. WDIO's Tauri service has a browser mode against a Vite dev server.
- Good at: real `<dialog>`, focus, keyboard. The init script runs before `start()`.
- Costs: Node plus package install plus browser download (WebKit 180 MB installed, a macOS sample in the [browsers doc](https://playwright.dev/docs/browsers)). Not WebView2; the closest is Playwright's `msedge` channel (branded Edge), which the browsers doc lists. WDIO browser mode is Chrome only. Real `<dialog>`, focus and keyboard are [inferred]: no cited page discusses them.
- Bad fit if: you want no JS toolchain, or NixOS friction matters.

### C. End-to-end via `tauri-driver` (WebKitWebDriver / msedgedriver)
- Shape: build the app, run `tauri-driver`, drive it with WDIO or Selenium.
- Who: documented by Tauri, but its [webdriver page](https://v2.tauri.app/develop/tests/webdriver/) recommends WDIO + `@wdio/tauri-service`, whose default runs an embedded WebDriver server inside the app (a Tauri plugin added to the app, no external driver); driving `tauri-driver` directly is the route "if you are not using Node.js". Example: [tauri-apps/webdriver-example](https://github.com/tauri-apps/webdriver-example) (linked from manual-setup). This repo's CLAUDE.md "Driving the real app" does it by hand.
- Good at: real IPC and Rust, no mock drift, WebView2 on Windows (via Edge Driver) [inferred].
- Costs: both official examples (Selenium, WebdriverIO) expect Node with npm/yarn/pnpm and ship a package.json. The examples build `tauri build --debug --no-bundle` in their setup hook (what they do, not a requirement). Linux CI needs xvfb; Windows needs a matching msedgedriver. ARM64 Windows is not mentioned in what I read.
- Bad fit if: you want fast per-PR feedback on small DOM behaviour. [inferred]

### D. No JS tests, pin logic in Rust
- Status quo. No source; rests only on the codebase facts. Zero toolchain, but the listed risks (keyboard, reorder, stale preview, dialogs) live in the DOM. [inferred]

## Documented constraints

- `mockIPC` fakes `window.__TAURI_INTERNALS__`; `window.__TAURI__.mocks` exists only with `withGlobalTauri` ([mocks reference](https://v2.tauri.app/reference/javascript/api/namespacemocks/)). A hand-written `__TAURI__.core.invoke` fake is simpler for this script. [inferred] Call `clearMocks` between tests when `window` is reused.
- Tauri's jsdom examples shim `crypto.getRandomValues` because "jsdom doesn't come with a WebCrypto implementation" ([mocking](https://v2.tauri.app/develop/tests/mocking/)).
- WebDriver: recommended is WDIO + `@wdio/tauri-service` (Windows, Linux, macOS). Driving `tauri-driver` directly is Windows and Linux only; macOS has no WKWebView driver ([webdriver](https://v2.tauri.app/develop/tests/webdriver/)). Linux uses WebKitWebDriver; Windows needs a matching Edge Driver or the suite may hang ([manual-setup](https://v2.tauri.app/develop/tests/webdriver/manual-setup/)). CI example: `webkit2gtk-driver`, `xvfb`, `cargo test` first ([ci](https://v2.tauri.app/develop/tests/webdriver/ci/)).
- jsdom: external scripts need `runScripts: "dangerously"` + `resources: "usable"` + non-default `url`; the constructor may return before parsing ends; `beforeParse` adds shims; no layout or navigation; the README warns this runs code with Node access ([README](https://github.com/jsdom/jsdom/blob/main/README.md)).
- `node:test`: stable since v20, per-file child processes, built-in mocks ([Node docs](https://nodejs.org/api/test.html)).
- Deno: runs `Deno.test` and `node:test`; `npm:` specifiers work without `package.json`, from a global cache ([testing](https://docs.deno.com/runtime/test/), [node compat](https://docs.deno.com/runtime/fundamentals/node/)). So `npm:jsdom@x` is a no-package.json route [inferred], but a second runtime to install on all CI targets. [inferred]
- happy-dom + `node:test` goes through `@happy-dom/global-registrator`, which registers globals in the Node process ([wiki](https://github.com/capricorn86/happy-dom/wiki/Setup-as-Test-Environment)); jsdom's README advises against that style.
- Playwright: `addInitScript` is the documented way to mock before the page runs ([mock-browser-apis](https://playwright.dev/docs/mock-browser-apis)).

## Pitfalls

- jsdom has no `HTMLDialogElement.show/showModal`: issue [#3294](https://github.com/jsdom/jsdom/issues/3294) was open, last updated 2025-04-15 (GitHub API). Needs a stub, or B/C. I did not test current jsdom.
- happy-dom added `<dialog>` in 2022 ([#517](https://github.com/capricorn86/happy-dom/issues/517)); `method="dialog"` forms closing a modal was fixed March 2025 ([#1184](https://github.com/capricorn86/happy-dom/issues/1184)). Esc-to-close is not supported: in #1184 the maintainer says closing by Escape "is not something that can be done programmatically in the DOM" and would need a separate Browser API task. Focus trapping: no source.
- happy-dom under Vitest doesn't use Happy DOM's timers, so its waits don't work (wiki above); the wiki's `node:test` section has no such caveat. For `node:test`, `mock.timers` covers Node's global timers ([Node docs](https://nodejs.org/api/test.html)), so a page script's `setTimeout` inside a jsdom window may need its own fake or real waits [inferred].
- Playwright on NixOS: a 2021 issue reports "missing dependencies" because Nix lacks the expected `ldconfig` path ([#5501](https://github.com/microsoft/playwright/issues/5501)); closed. Browsers download from Microsoft's CDN to `~/.cache/ms-playwright` ([browsers](https://playwright.dev/docs/browsers)). Current Nix packaging unchecked.
- WDIO browser mode: "Commands the app calls while a page loads can't be mocked" under either protocol: under BiDi (the default) they are rejected as unmocked, under classic WebDriver they miss the patch ([browser-mode.md](https://github.com/webdriverio/desktop-mobile/blob/main/packages/tauri-service/docs/browser-mode.md)). Its mock also patches `__TAURI_INTERNALS__.invoke`, not `__TAURI__.core.invoke`. `start()` runs at load, so WDIO browser mode can't serve this page; a pre-script hook (`addInitScript`, `beforeParse`) can [inferred].
