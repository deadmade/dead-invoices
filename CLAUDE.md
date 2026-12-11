# dead-invoices

A Windows-only (ARM64 and x64) Tauri v2 invoice app for one German small business owner. It has three parts:

- `invoice-core/`: the Rust crate `invoice-core`, with no Tauri. It holds amounts, totals, Typst rendering, the SQLite store and Print.
- `desktop/`: the Tauri crate `dead-invoices`, a thin shell.
- `desktop/ui/`: the window, in plain HTML/JS. There is no npm.

Code, comments and docs are in English. The window, its error texts and the PDF stay German. The design lives in `docs/features/invoice-tool/` (spec.md, plan.md with decisions D1–D31), `docs/adr/` and `GLOSSARY.md`; those docs predate the move, so read `core/` as `invoice-core/`, `src-tauri/` as `desktop/`, `src/` as `desktop/ui/` and `shell.nix` as `flake.nix`.

## Commands (the dev machine is NixOS)

- Core tests: `nix develop -c cargo test -p invoice-core`.
- Window tests: `nix develop .#ui -c node --test 'desktop/ui-tests/*.test.mjs'` runs them in headless Chromium against a fake Rust side. Add `--test-name-pattern=<text>` to run some.
- After changing the invoice layout (`invoice-core/templates/invoice.typ`), run `bash docs/features/invoice-template-redesign/check.sh` from the root. It renders sample PDFs into `target/render-samples/check/`, checks their words, the DIN 5008 window and the colours, and writes PNGs to `png/` there for an eye check. CI doesn't run it.
- CI fails on unformatted code (Rust 2024 style, `rustfmt.toml`): run `nix develop -c cargo fmt --all` before committing.
- The desktop crate only builds inside `nix develop` (webkit2gtk-4.1 comes from `flake.nix`): `nix develop -c cargo build -p dead-invoices`. The flake only sees files git tracks.
- If a build here fails with E0063 (missing fields) on fields the source no longer has, a scratch worktree built an older commit into this tree's `CARGO_TARGET_DIR` and left stale `invoice-core` artifacts: run `nix develop -c cargo clean -p invoice-core` (stopping sccache alone doesn't clear it).
- If a build in the dev shell fails with exit 254 in a deleted temp dir, sccache's server kept an old `TMPDIR`: run `sccache --stop-server` and build again.
- Local `main` lags behind `origin/main` in these worktrees: run `git fetch` and use `origin/main` as the base for merge-bases, review diffs and the "has the base moved" check.
- The Windows installers come only from CI (`.github/workflows/ci.yml`, both targets). Releases come from `release.yml`: merging release-please's release PR tags and builds them. Never bump the version by hand.

## Driving the real app (no display here)

Build with `cargo tauri build --debug --no-bundle` inside `nix develop`, using a scratch `CARGO_TARGET_DIR`, so the frontend is embedded. Run it under `xvfb-run` through `~/.cargo/bin/tauri-driver --native-driver <WebKitWebDriver>`, which listens on port 4444. WebKitWebDriver comes from `nix shell --inputs-from . nixpkgs#webkitgtk_4_1`. Set capabilities `{"tauri:options":{"application":"<binary>"}}`.

- Always point `HOME`, `XDG_DATA_HOME` and `XDG_CONFIG_HOME` at a scratch dir. Create `Desktop/` there and write `user-dirs.dirs` with `XDG_DESKTOP_DIR="$HOME/Desktop"`. Without that file, Print can't resolve the Desktop on Linux.
- `xvfb-run` isn't in the dev shell: take it from `nix shell --inputs-from . nixpkgs#xvfb-run`. Once `HOME` points at the scratch dir, `~` does too, so call tauri-driver as `/home/t3/.cargo/bin/tauri-driver`.
- Each scratch `CARGO_TARGET_DIR` holds several GB (the debug binary alone is ~900 MB): reuse one and delete it when done. Parallel reviewer builds once filled the disk.
- Native pickers and the startup error dialog can't be driven. Mark them not run.
- WebDriver's element click does nothing on controls inside a modal `<dialog>` (Settings) under xvfb. Click them from JS (`execute/sync` with `el.click()`) instead. Sending keys there (`element/{id}/value`) does work. `docs/features/small-business-tax-id-required/check.py` is a working example; its `run-check.sh <binary> [check.py]` runs any such check (the Verlauf one is `docs/features/verlauf-search-sort/check.py`).
- Window-only behaviour is tested in `desktop/ui-tests/`, with no app build, in headless Chromium, which matches WebView2 better than WebKitGTK. Its helpers send real clicks and keys, because `dispatchEvent` never moves focus or closes a dialog. A native `<datalist>`/`<select>` popup and the pickers aren't in the DOM, so they can't be tested there.

## Rules and traps

- A new error text that a Tauri command can reject with must start with a prefix listed in `APP_MESSAGES` (`desktop/ui/main.js`). Otherwise the window shows "Interner Fehler" instead (D29). Field errors travel in `errors` arrays and don't need a prefix.
- The Verlauf and the yes/no dialog wrap their content in `<form method="dialog">`: Enter in a text field there submits the form and closes the dialog, so a new field needs a keydown guard (see `#history-search`).
- A change under `desktop/ui/` or a window bug fix comes with a test in `desktop/ui-tests/` that fails without it. Run the window tests before committing; reviewers run them too. CI's `ui` job runs them but isn't a required check, so a red `ui` must not be merged.
- A window test passes vacuously when its wait matches a state from before the action: `waitForCall` returns the newest matching call, and a 300 ms preview still pending from typing can land after a click. Wait for something only the action produces, and prove a new test by breaking the line it pins (in a scratch worktree).
- Never change `identifier` or `productName` in `desktop/tauri.conf.json` (D24). They pin his data folder and the updater's install.
- The window keeps its theme (light or dark) in the WebView2 localStorage, key `theme` (`desktop/ui/theme.js`), never in Settings or the store. `identifier` and the window's `useHttpsScheme` (`app.windows[]`, unset today) also pin that storage: changing either loses his theme.
- The store never recreates, truncates or migrates down his database. A garbage file or a newer `user_version` is refused and left untouched. Any new stored field needs `#[serde(default)]`. A renamed stored enum variant keeps its old name with `#[serde(rename)]` (see `TaxMode::SmallBusiness`, stored as `"kleinunternehmer"`).
- The Print order is fixed (`invoice-core/src/print.rs`): write the PDF first, then record it in one transaction.
- The updater's private key is `~/.tauri/dead-invoices.key`. Never read, print or commit it. Only the `.pub` file and the GitHub secrets `TAURI_SIGNING_PRIVATE_KEY`/`_PASSWORD` are used.
- The repo must stay public: `latest.json` links the installers through api.github.com, which the installed app fetches without a token.
- His sample invoices contain personal data and stay outside the repo.
- A Kleinunternehmer's invoice still needs a Steuernummer or USt-IdNr (§ 34a Satz 1 Nr. 2 UStDV). Never drop the check, even when asked to hide the fields: Settings demands the Steuernummer in that mode, and `compute` takes either one.
- Commits follow Conventional Commits (`type(scope): one sentence`, scopes `invoice-core`, `desktop`, `ui`, `nix`, `release`, `deps`) and carry no co-author lines. PRs are squash-merged with a Conventional title, which `pr-title.yml` checks.
- CI runs only on PRs and on `main`, and skips changes to docs and tooling files (`paths-ignore` in `ci.yml`). Its caches are saved only from `main`, and the release build restores them.
- CI and `release.yml` download a pinned, prebuilt tauri-cli (`TAURI_CLI_VERSION` plus one SHA-256 per target, in both files). Dependabot doesn't bump it: when the `tauri` crate moves to a new minor version, bump all three by hand. CI fails until they match.
