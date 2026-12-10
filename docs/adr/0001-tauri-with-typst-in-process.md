# Tauri with Typst compiled in, shipped only for Windows

The app is a Tauri v2 window (plain HTML/JS, no framework) whose Rust side runs Typst as a library with the invoice template and fonts embedded, so one unsigned NSIS installer carries everything and the preview re-renders in process as he types. It ships only for Windows (ARM64 and x64) and updates itself from the Releases of the public GitHub repository `deadmade/dead-invoices`, which the updater can read without credentials; WebView2 is already part of Windows 11, so the installer stays small.

## Considered Options

- Typst CLI as a bundled sidecar: one extra binary per target and a process start per preview render.
- Electron with typst.ts (WebAssembly): a browser engine in every installer, and offline font loading is undocumented.
- A native Rust GUI (Slint/egui) with Velopack: clumsier editable tables, no Windows ARM64 evidence, .NET SDK in CI.

## Consequences

- Upgrading Typst means rebuilding and releasing the app; the template is written against the pinned Typst version.
- The updater's signing key pair is created once; losing the private key means existing installs can no longer update.
