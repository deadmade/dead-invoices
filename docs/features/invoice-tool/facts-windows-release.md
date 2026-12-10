# Facts: Tauri v2, Windows 11 ARM64, GitHub Actions + Releases (fetched 2026-12-10)

## Not found / not verified
- No fetched page states that `tauri-action` emits the key `windows-aarch64`, or how it merges `latest.json` across matrix jobs.
- The README has no `includeUpdaterJson` input. The real input is `uploadUpdaterJson`.
- No fetched page says whether an x64 Windows runner cross-builds ARM64 NSIS, or that an ARM64 runner builds it.
- No fetched page says which installer (NSIS or MSI) the updater runs when both exist.
- No fetched page describes a runtime or dynamic scope for `opener:allow-open-path`.
- The updater page has no `window.__TAURI__.updater` snippet.
- I did not fetch `typst-svg` or any docs.rs page showing it used with a `typst-as-lib` document.

## 1. Windows ARM64 runner
- Label is `windows-11-arm`, alias `windows-11-vs2026-arm`. Source: [GitHub-hosted runners reference](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). The page lists it in both the public-repo table (4 CPU / 16 GB, free) and the private-repo table (2 CPU / 8 GB, billed per minute).
- The same page says "Ranges of GitHub-hosted runners are available for use in public and private repositories."
- Conflict: the [Tauri GitHub pipeline guide](https://v2.tauri.app/distribute/pipelines/github/) comments `ubuntu-22.04-arm # Only available in public repos`. That is about the Linux ARM runner, and GitHub's own table disagrees with it.

## 2. Build and tauri-action
- [Tauri Windows installer guide, "Building for 32-bit or ARM"](https://v2.tauri.app/distribute/windows-installer/): for ARM64, install the VS "C++ ARM64 build tools" and run `rustup target add aarch64-pc-windows-msvc`. Then run `tauri build --target aarch64-pc-windows-msvc`.
- Same page: the CLI builds for the machine's architecture by default, and `--target` selects another one. The cross-compile section only covers Linux/macOS to Windows, using NSIS plus `cargo-xwin`, and its example is `x86_64`.
- [inferred] An x64 Windows runner with the ARM64 build tools can cross-compile. A `windows-11-arm` runner builds it natively.
- [tauri-action README](https://raw.githubusercontent.com/tauri-apps/tauri-action/dev/README.md) (inputs):
  - Pass the target via `args: '--target ...'`.
  - `uploadUpdaterJson` defaults to `true`.
  - `updaterJsonPreferNsis` defaults to `false`, and "false (for legacy reasons)" means it uses MSI when both bundle types exist. Set it to `true` for NSIS.
  - `releaseAssetNamePattern` has `[arch]` and `[setup]` variables.
  - The README never mentions Windows ARM64.
- [tauri-action CHANGELOG](https://raw.githubusercontent.com/tauri-apps/tauri-action/dev/CHANGELOG.md): "Fix detection of windows arm64 bundles" (#516), and "looked for `x64` artifacts on native ARM runners" fixed (#1125).
- [Updater docs, static JSON](https://v2.tauri.app/plugin/updater/): platform keys are `OS-ARCH`, with `ARCH` one of `x86_64`, `aarch64`, `i686`, `armv7`. [inferred] The key is therefore `windows-aarch64`.

## 3. Updater on Windows
Source for everything in this section: [plugin updater docs](https://v2.tauri.app/plugin/updater/).
- Windows output is `myapp-setup.exe` plus `.sig` (NSIS), and `.msi` plus `.sig`. "It will be re-used by the updater."
- Config: `bundle.createUpdaterArtifacts: true`, `plugins.updater.pubkey`, `endpoints`. A static example is `https://github.com/user/repo/releases/latest/download/latest.json`.
- `plugins.updater.windows.installMode` options:
  - `passive`: small progress window, no interaction. It is the default and recommended.
  - `basicUi`: basic UI that needs user interaction to finish.
  - `quiet`: no feedback. It "only works in user-wide installations or when your app itself already runs with admin privileges".
- Per-user NSIS, per the [Windows installer guide](https://v2.tauri.app/distribute/windows-installer/): the default installs for the current user only, with no admin needed, into `%LOCALAPPDATA%`. `perMachine` and `both` need admin.
- Signing: set `TAURI_SIGNING_PRIVATE_KEY` (path or content) and optionally `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` in the environment. "`.env` files do *not* work!" Signing cannot be disabled.
- Windows quits the app before installing. The [JS reference](https://v2.tauri.app/reference/javascript/updater/) says `downloadAndInstall` exits the app on Windows.
- Capability: `updater:default`.

## 4. Dialog and opener
- [Dialog plugin](https://v2.tauri.app/plugin/dialog/): `open({ multiple: false, directory: true })` returns the chosen path. Permission is `dialog:allow-open`, which `dialog:default` includes (message, save, open). Android and iOS do not support the folder picker.
- [Opener plugin](https://v2.tauri.app/plugin/opener/): `openPath(path, with?)` needs `opener:allow-open-path`. The default set only has `allow-open-url`, `allow-reveal-item-in-dir` and `allow-default-urls`, so `open-path` is not included.
- Scope is a static allow list of glob `path` entries (the examples are `/path/to/file` and `$APPDATA/file`). A folder chosen at runtime is not covered by the docs.
- [inferred] A broad glob such as `**` would be needed, or open it from Rust.

## 5. withGlobalTauri
- [Config reference](https://v2.tauri.app/reference/config/): `app.withGlobalTauri` is "Whether we should inject the Tauri API on `window.__TAURI__`", default `false`.
- The dialog and opener pages say that when it is `true` you may use `window.__TAURI__.dialog` and `window.__TAURI__.opener`, with no npm import. Plugin crates must still be registered in Rust.
- Updater: [inferred] `window.__TAURI__.updater` follows the same pattern, but no fetched page shows it.

## 6. typst-as-lib
- [crates.io API](https://crates.io/api/v1/crates/typst-as-lib): latest is 0.18.0, published 2026-11-17.
- [Dependencies of 0.18.0](https://crates.io/api/v1/crates/typst-as-lib/0.18.0/dependencies): `typst ^0.15` as a normal dependency. `typst-pdf`, `typst-html` and `typst-layout` (all `^0.15`) are dev-dependencies only, so add `typst-pdf` yourself.
- [typst-pdf on crates.io](https://crates.io/api/v1/crates/typst-pdf): latest is 0.15.1 (MSRV 1.92).
- [README](https://raw.githubusercontent.com/Relacibo/typst-as-lib/main/README.md): `compile_with_input(..).output` gives a `doc`, and `typst_pdf::pdf(&doc, &options)` produces the PDF bytes. It also shows `with_world` and `typst::compile`.
