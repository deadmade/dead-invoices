# Dark mode in a webview desktop app: prior art

**Source check (fresh agent, other model):** 20 confirmed, 2 not supported (corrected below), 0 couldn't open.
`tauri-runtime-wry` on dev matches the `tauri-v2.13.0` tag; the wry `set_theme` cited matches wry 0.58.2, which
`Cargo.lock` pins. Two inferences are only partly supported and are marked below.

**Gaps:** Context7 hit its monthly quota, and the web search tool had no browser, so I found nothing through search. I opened docs and GitHub pages directly. I read no awesome-tauri app's source, so every approach below rests on docs, framework behaviour and issues, not on a named app. The Tauri JS API page shows the latest docs, not 2.13.0 exactly. Of the Tauri/wry/tao sources, I read only parts: `tauri-runtime-wry/src/lib.rs` on the dev branch and wry's `webview2/mod.rs`. I did not check them against the 2.13.0 tag. I did not test anything on Windows.

## Facts that constrain the design

- `Window::set_theme` takes `Some(Light | Dark)` or `None`; on Linux and macOS it is app-wide. [docs.rs `Window`, "Window setters"](https://docs.rs/tauri/2.13.0/tauri/window/struct.Window.html) That `None`/`null` means "follow the system" is said on the JS page, not docs.rs. [Tauri JS window API, setTheme](https://v2.tauri.app/reference/javascript/api/namespacewindow/)
- From JS, `setTheme` needs `core:window:allow-set-theme`, which is not in `core:window:default`. Only the getters (`theme()`) are. [Tauri JS window API, setTheme](https://v2.tauri.app/reference/javascript/api/namespacewindow/) This repo's capability is `core:default` only (`desktop/capabilities/default.json`), so JS would need the permission added.
- The window config `theme` sets the initial theme. It defaults to the system theme and is only implemented on Windows and macOS 10.14+. [Config reference, WindowConfig.theme](https://v2.tauri.app/reference/config/)
- On Windows, Tauri does reach the webview. At webview creation it calls wry `with_theme(window.theme())`. On tao `ThemeChanged` it calls wry `webview.set_theme`; both are `#[cfg(windows)]` and map anything that isn't Dark to wry `Light`, so the webview is never set to `Auto` this way. [tauri-runtime-wry lib.rs](https://github.com/tauri-apps/tauri/blob/dev/crates/tauri-runtime-wry/src/lib.rs) wry then sets the WebView2 profile's `PreferredColorScheme`. [wry webview2/mod.rs](https://github.com/tauri-apps/wry/blob/eb9c719f957bb43c5d5507647ee56ebde6d76801/src/webview2/mod.rs) Microsoft documents that property as setting `prefers-color-scheme`, and as the colour scheme for WebView2 UI such as dialogs, prompts and menus. [Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/api/microsoft.web.webview2.core.corewebview2profile.preferredcolorscheme)
- [inferred, only partly supported] So `set_theme` should flip title bar and `prefers-color-scheme` together on Windows. The source check found no cited page showing that tao emits `ThemeChanged` after an explicit `set_theme` (only after a system change), nor one saying `set_theme` changes the Windows title bar. Issue [wry#806](https://github.com/tauri-apps/wry/issues/806) reported that they were not linked (Tauri 1.2, wry 0.23, 2022, closed). I could not tell what fixed it, and I did not test 2.13.0.
- `color-scheme: light dark` on `:root` switches canvas, scrollbars and form controls. [MDN color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/color-scheme) `<meta name="color-scheme">` before the CSS helps prevent screen flashes during load. [MDN color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/color-scheme)
- `light-dark()` only works when `color-scheme` includes both values. [MDN light-dark()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/light-dark)
- The webview data directory holds localStorage. Changing `useHttpsScheme` between releases changes the localStorage location. [Config reference](https://v2.tauri.app/reference/config/) The same page says the `identifier` is used in the path to the webview data directory. [inferred, only partly supported: no page covers updater installs] localStorage then survives restarts and updater installs as long as `identifier` and the scheme stay as they are, which CLAUDE.md already pins for `identifier`.
- Linux only: tao emits `ThemeChanged` with a dummy window id, so the Tauri theme event never reaches JS there. [tauri#16423](https://github.com/tauri-apps/tauri/issues/16423) Windows sends a real id. This does not affect a Windows-only app.

## Approach 1: CSS only, follow the system

- **Shape:** `:root { color-scheme: light dark }`. Colours come from `prefers-color-scheme` queries or `light-dark()`. No JS, no stored state.
- **Who:** The MDN pattern. It is also Electron's default, where native UI follows the OS. [Electron dark-mode tutorial](https://www.electronjs.org/docs/latest/tutorial/dark-mode)
- **Good at:** No flash, since the browser decides before first paint. Nothing to persist.
- **Costs:** There is no user choice. This does not meet the requirement.
- **Bad fit:** Any app that needs a user override. [inferred] (Corrected: MDN's "you generally should not override their preferences" is on the [`light-dark()` page](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/light-dark) and is about an author forcing a scheme, not a toggle the user picks.)

## Approach 2: webview owns it (data attribute plus localStorage)

- **Shape:** JS sets `data-theme="light|dark"` on `<html>`. CSS maps it to `color-scheme` and custom properties. The choice goes in localStorage, with "system" meaning no attribute.
- **Who:** [web.dev](https://web.dev/articles/prefers-color-scheme) describes the override pattern (not the `data-theme`/localStorage shape itself), with a `<dark-mode-toggle>` element that offers a "remember" option. It defaults to the browser signal and allows an opt-out override.
- **Good at:** Synchronous and entirely in the frontend. Works with no npm. No permission and no Rust change.
- **Costs:** [inferred, cites nothing] The title bar stays on the OS theme, because `color-scheme` does not reach native chrome. [inferred] Avoiding the flash needs a blocking script in `<head>`, because `main.js` is loaded with `defer`. [inferred] A CSP may block an inline script; this repo's `tauri.conf.json` sets no `csp` (source check).
- **Bad fit:** If the title bar must follow the choice, this alone is not enough. [inferred]

## Approach 3: native theme is the source of truth

- **Shape:** One call sets the native theme to `light`, `dark` or system. The webview's `prefers-color-scheme` follows, so CSS needs only media queries or `light-dark()`.
- **Who:** Electron's `nativeTheme.themeSource`. It sets native UI and `prefers-color-scheme` together, and its docs describe a Follow OS / Dark / Light state machine. [Electron nativeTheme](https://www.electronjs.org/docs/latest/api/native-theme) Tauri's `set_theme` with the config `theme` is the equivalent.
- **Good at:** One state, and the title bar and scrollbars stay consistent. The theme is applied before the page paints if Rust sets it at startup. [inferred]
- **Costs:** The choice must be persisted in the backend (SQLite or a settings file), and Rust must apply it before the window is shown. A JS-side toggle also needs `core:window:allow-set-theme`. Tauri issue [#13303](https://github.com/tauri-apps/tauri/issues/13303) reports a background change under a non-auto theme on Windows. [source: issue only, closed as completed, not reproduced]
- **Bad fit:** Per-window themes on Linux/macOS (app-wide there). [source] Not relevant here.

## Approach 4: hybrid (JS state, native sync)

- **Shape:** Approach 2 for the CSS, plus `getCurrentWindow().setTheme(...)` on each change so the title bar follows. localStorage persists the choice.
- **Who:** No named example found.
- **Good at:** Frontend-only state with a native title bar. No schema change.
- **Costs:** Two sources of truth, and they can disagree at startup. The title bar then shows the system theme until JS runs. A persisted backend value avoids that. [inferred]
- **Bad fit:** If the title bar must be right on the first frame. [inferred] Use Approach 3 or a startup `set_theme` from Rust.

## Not found

- I found no reported WebView2 case where `prefers-color-scheme` fails to update on Windows with current wry. Only the old wry#806 report.
- I found no source for "flash of wrong theme" in Tauri on Windows. [wry docs](https://docs.rs/wry/latest/wry/struct.WebViewBuilder.html) show `with_background_color` ("Specify the webview background color"; corrected: the page says nothing about before load). I did not check whether Tauri's `backgroundColor` window option maps to it.
