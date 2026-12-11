# Changelog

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
