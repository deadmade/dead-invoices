# Changelog

## [0.5.1](https://github.com/deadmade/dead-invoices/compare/v0.5.0...v0.5.1) (2026-12-26)


### Bug Fixes

* **deps:** bump tauri from 2.13.0 to 2.13.1 ([#26](https://github.com/deadmade/dead-invoices/issues/26)) ([8527093](https://github.com/deadmade/dead-invoices/commit/8527093a8a36e62c648653a95e9b68fac3d8049c))
* **deps:** bump tauri-build from 2.8.0 to 2.8.1 ([#27](https://github.com/deadmade/dead-invoices/issues/27)) ([3898abc](https://github.com/deadmade/dead-invoices/commit/3898abccfa8f1f3ca64d3432a2baa659958b637b))

## [0.5.0](https://github.com/deadmade/dead-invoices/compare/v0.4.0...v0.5.0) (2026-12-11)


### Features

* **invoice-core:** drop the Kundennummer from the form, the stored customer and the PDF ([#23](https://github.com/deadmade/dead-invoices/issues/23)) ([288edad](https://github.com/deadmade/dead-invoices/commit/288edad0e0a547cc98697b0126dfda60cad22e6f))

## [0.4.0](https://github.com/deadmade/dead-invoices/compare/v0.3.0...v0.4.0) (2026-12-11)


### Features

* **invoice-core:** drop the Leistungsdatum from the form, the stored invoice and the PDF ([#22](https://github.com/deadmade/dead-invoices/issues/22)) ([d1e74a4](https://github.com/deadmade/dead-invoices/commit/d1e74a444837c2b61ffba35525d12f2f2f4dce17))


### Bug Fixes

* **ui:** keep the printed invoice open after Drucken instead of starting a new one ([#21](https://github.com/deadmade/dead-invoices/issues/21)) ([4e8248b](https://github.com/deadmade/dead-invoices/commit/4e8248b9b8b27028d63b63ed7abec3924649127f))
* **ui:** let a line item's Beschreibung box grow and shrink with its text ([#19](https://github.com/deadmade/dead-invoices/issues/19)) ([df696f3](https://github.com/deadmade/dead-invoices/commit/df696f3ae32face2e8b59c0004ce04834d8c6196))

## [0.3.0](https://github.com/deadmade/dead-invoices/compare/v0.2.0...v0.3.0) (2026-12-11)


### Features

* **invoice-core:** redesign the invoice as a calm DIN 5008 letter ([#17](https://github.com/deadmade/dead-invoices/issues/17)) ([a0421a4](https://github.com/deadmade/dead-invoices/commit/a0421a4d8d3cad0a385cd37316e79dfa56543e78))

## [0.2.0](https://github.com/deadmade/dead-invoices/compare/v0.1.0...v0.2.0) (2026-12-11)


### Features

* **ui:** add a dark mode switch that the window remembers ([15a1fc9](https://github.com/deadmade/dead-invoices/commit/15a1fc9710302abe0dc21dfc2a0fdf6bdcb7f63d))
* **ui:** add a dark mode switch that the window remembers ([1cd6b11](https://github.com/deadmade/dead-invoices/commit/1cd6b116a20fa2dadaaca883f07065081fa4bd1e))
* **ui:** give every window colour a light and a dark value ([6947089](https://github.com/deadmade/dead-invoices/commit/694708989ad7f5d2fe2dbd702c41e9ce87667533))
* **ui:** search the Verlauf and sort it by any column ([cc6557b](https://github.com/deadmade/dead-invoices/commit/cc6557b77a17256a43f648281d4e6f3941d268d5))
* **ui:** search the Verlauf and sort it by any column ([886a42c](https://github.com/deadmade/dead-invoices/commit/886a42c8b2ff7313e1b86a52c1d1290a3165e651))


### Bug Fixes

* **ui:** ask a Kleinunternehmer only for the Steuernummer and show the USt-IdNr only in 19 % mode ([f55a02e](https://github.com/deadmade/dead-invoices/commit/f55a02ec00fa4a3236f42af04b0aa8ff59e981ae))
* **ui:** ask a Kleinunternehmer only for the Steuernummer in Settings ([ed51244](https://github.com/deadmade/dead-invoices/commit/ed51244e06d3d2e07fa7947934a965330a53e601))
* **ui:** let a picked Einheit be changed again ([963a586](https://github.com/deadmade/dead-invoices/commit/963a586cba1d8e1847de40f28e883fb88a6179f1))
* **ui:** let a picked Einheit be changed again by replacing its datalist with an own unit list ([4643e8e](https://github.com/deadmade/dead-invoices/commit/4643e8e12d14574a04530293778960cf82186b27))

## 0.1.0 (2026-12-11)


### Features

* **desktop:** add the GitHub updater, the Windows ARM64 and x64 release workflow and the README ([24475ca](https://github.com/deadmade/dead-invoices/commit/24475ca7ebe954c998744317ccffd88e6ae500f7))
* **desktop:** add the Tauri shell with commands over the core, a Nix dev shell and Windows CI builds ([432baa1](https://github.com/deadmade/dead-invoices/commit/432baa1cffdc0afed8ef5ba1380685b8fbf2e3a7))
* **invoice-core:** add amount parsing, euro formatting and invoice number counting ([a6836c3](https://github.com/deadmade/dead-invoices/commit/a6836c3d40a1808c81740490c2b18317219e45c8))
* **invoice-core:** add the invoice model with totals for both tax modes, service dates and payment text ([9419842](https://github.com/deadmade/dead-invoices/commit/941984296c6eefc3eecf1390445223810ccaa4d5))
* **invoice-core:** add the invoice template after sample one and the Typst renderer for preview and PDF ([f1986aa](https://github.com/deadmade/dead-invoices/commit/f1986aa4bd6132640e397c222f1f018695a6871a))
* **invoice-core:** add the print steps with number, file and folder checks and the recorded snapshot ([2a32700](https://github.com/deadmade/dead-invoices/commit/2a32700e1c3a0d6982063c026c094f5a423f3b78))
* **invoice-core:** add the SQLite store for settings, printed invoices, customers and logos ([d24137a](https://github.com/deadmade/dead-invoices/commit/d24137a5dad7bc93ec4f0895587637222b806bbb))
* **invoice-core:** print the bank account holder in the invoice footer ([7510fa9](https://github.com/deadmade/dead-invoices/commit/7510fa9aa02599862b842ddf4ce4093bbcf4512a))
* **ui:** add the history list with reopen, copy and delete, and customer suggestions ([5f8f0af](https://github.com/deadmade/dead-invoices/commit/5f8f0af5163d9e65e1864fb8ab99aefb99bfd3e0))
* **ui:** add the invoice window with settings, line editing, live preview and printing ([226a477](https://github.com/deadmade/dead-invoices/commit/226a4778251d690fc3f3b3a94b1d1990982f9577))
* **ui:** pick customers from a list while typing, check logos and keep a typed number when Settings are saved ([d78736c](https://github.com/deadmade/dead-invoices/commit/d78736c3387dc1f32d60998c09fee321c8671484))


### Bug Fixes

* **desktop:** tell him when an update fails to install ([a1777d1](https://github.com/deadmade/dead-invoices/commit/a1777d19731381e674ea12bc1cbd77250de4fc19))
* **invoice-core:** report a missing output folder with its own message ([6cf9cec](https://github.com/deadmade/dead-invoices/commit/6cf9cecd16a6ce8df0c9c4d85a29908e569936f2))
* **ui:** keep Settings closed from the sender banner during Print, check the logo size before reading it and clear old picker errors ([b2b4a41](https://github.com/deadmade/dead-invoices/commit/b2b4a41e57b5f11a569773e3e541dbe19d070e8b))
* **ui:** keep the window still while a Print runs ([4555e73](https://github.com/deadmade/dead-invoices/commit/4555e730ab3211bc9e34510d3626221913e8dcae))
* **ui:** show every app message as written and only foreign errors as Interner Fehler ([c4a7873](https://github.com/deadmade/dead-invoices/commit/c4a7873aab71e9a7fbdc47995cba50e51051297a))
