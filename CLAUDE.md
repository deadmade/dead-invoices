# dead-invoices

A Windows-only (ARM64 and x64) Tauri v2 invoice app for one German small business owner. It has three parts:

- `core/`: the Rust crate `invoice-core`, with no Tauri. It holds amounts, totals, Typst rendering, the SQLite store and Print.
- `src-tauri/`: a thin shell.
- `src/`: the window, in plain HTML/JS. There is no npm.

The design lives in `docs/features/invoice-tool/` (spec.md, plan.md with decisions D1–D31), `docs/adr/` and `GLOSSARY.md`.

## Commands (the dev machine is NixOS)

- Core tests: `nix-shell --run 'cargo test -p invoice-core'`.
- The shell crate only builds inside `nix-shell` (webkit2gtk-4.1 comes from `shell.nix`): `nix-shell --run 'cargo build -p dead-invoices'`.
- The Windows installers come only from CI (`.github/workflows/ci.yml`, both targets). Releases come from `release.yml` when a `v*` tag is pushed.

## Driving the real app (no display here)

Build with `cargo tauri build --debug --no-bundle` inside `nix-shell`, using a scratch `CARGO_TARGET_DIR`, so the frontend is embedded. Run it under `xvfb-run` through `~/.cargo/bin/tauri-driver --native-driver <WebKitWebDriver>`, which listens on port 4444. WebKitWebDriver comes from `nix-shell -p webkitgtk_4_1`. Set capabilities `{"tauri:options":{"application":"<binary>"}}`.

- Always point `HOME`, `XDG_DATA_HOME` and `XDG_CONFIG_HOME` at a scratch dir. Create `Desktop/` there and write `user-dirs.dirs` with `XDG_DESKTOP_DIR="$HOME/Desktop"`. Without that file, Print can't resolve the Desktop on Linux.
- Native pickers and the startup error dialog can't be driven. Mark them not run.

## Rules and traps

- A new error text that a Tauri command can reject with must start with a prefix listed in `APP_MESSAGES` (`src/main.js`). Otherwise the window shows "Interner Fehler" instead (D29). Field errors travel in `errors` arrays and don't need a prefix.
- Never change `identifier` or `productName` in `src-tauri/tauri.conf.json` (D24). They pin his data folder and the updater's install.
- The store never recreates, truncates or migrates down his database. A garbage file or a newer `user_version` is refused and left untouched. Any new stored field needs `#[serde(default)]`.
- The Print order is fixed (`core/src/print.rs`): write the PDF first, then record it in one transaction.
- The updater's private key is `~/.tauri/dead-invoices.key`. Never read, print or commit it. Only the `.pub` file and the GitHub secrets `TAURI_SIGNING_PRIVATE_KEY`/`_PASSWORD` are used.
- His sample invoices contain personal data and stay outside the repo.
- Commit messages are one sentence and carry no co-author lines.
