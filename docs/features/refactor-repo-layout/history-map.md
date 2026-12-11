# History map

On 2026-12-11 every commit subject on `main` was reworded to Conventional Commits (`git filter-branch --msg-filter`;
trees, bodies, authors and dates unchanged), so every SHA changed. The earlier run's docs (`docs/features/invoice-tool/`,
`docs/audits/`) cite the old SHAs; this table maps them. Oldest first.

| old | new | new subject |
| --- | --- | --- |
| `75ce756` | `9a96283` | docs: add the README, icon, glossary and design documents |
| `31a78cd` | `a6836c3` | feat(invoice-core): add amount parsing, euro formatting and invoice number counting |
| `66a101c` | `9419842` | feat(invoice-core): add the invoice model with totals for both tax modes, service dates and payment text |
| `213af0f` | `f1986aa` | feat(invoice-core): add the invoice template after sample one and the Typst renderer for preview and PDF |
| `7116161` | `7510fa9` | feat(invoice-core): print the bank account holder in the invoice footer |
| `895781f` | `d24137a` | feat(invoice-core): add the SQLite store for settings, printed invoices, customers and logos |
| `9a054b1` | `2a32700` | feat(invoice-core): add the print steps with number, file and folder checks and the recorded snapshot |
| `a0dab0e` | `6cf9cec` | fix(invoice-core): report a missing output folder with its own message |
| `d732e2c` | `432baa1` | feat(desktop): add the Tauri shell with commands over the core, a Nix dev shell and Windows CI builds |
| `d3331df` | `226a477` | feat(ui): add the invoice window with settings, line editing, live preview and printing |
| `068fcfc` | `c4a7873` | fix(ui): show every app message as written and only foreign errors as Interner Fehler |
| `53e91cb` | `5f8f0af` | feat(ui): add the history list with reopen, copy and delete, and customer suggestions |
| `15c3a2c` | `4555e73` | fix(ui): keep the window still while a Print runs |
| `d8e648f` | `24475ca` | feat(desktop): add the GitHub updater, the Windows ARM64 and x64 release workflow and the README |
| `c780f2d` | `a1777d1` | fix(desktop): tell him when an update fails to install |
| `3bd6375` | `d78736c` | feat(ui): pick customers from a list while typing, check logos and keep a typed number when Settings are saved |
| `00191e2` | `b2b4a41` | fix(ui): keep Settings closed from the sender banner during Print, check the logo size before reading it and clear old picker errors |
| `3476a2c` | `3976589` | test(invoice-core): pin the untested amount, logo, date and sort cases, tidy names and dead code, and add Draft and Settings snapshot to the glossary |
| `b9c59cf` | `8bad80b` | docs: add CLAUDE.md with the commands, the headless app recipe and the traps |
| `a5cb976` | `66dc90e` | docs: record the invoice-tool run, its final review and the branch review |
| `7d80de4` | `d1f2c63` | docs: mark the invoice-tool run done with its PR handed over |
| `db79f66` | `107d1d5` | chore: merge pull request #1 from deadmade/invoice-tool |
| `61b28dc` | `9b0d09c` | ci: add Dependabot updates and the repo layout refactor plan |
| `919c3ad` | `61171f8` | chore: merge pull request #2 from deadmade/invoice-tool |
| `3156a49` | `5b3c046` | ci(deps): bump actions/upload-artifact from 4 to 7 |
| `80f34c3` | `132b0ea` | chore: merge pull request #5 from deadmade/dependabot/github_actions/actions/upload-artifact-7 |
| `6a11e13` | `44638c5` | ci(deps): bump actions/checkout from 4 to 7 |
| `7649c9a` | `6e5e747` | chore: merge pull request #4 from deadmade/dependabot/github_actions/actions/checkout-7 |
| `115fb02` | `f55634d` | ci(deps): bump tauri-apps/tauri-action from 0 to 1 |
| `b39489e` | `bd9dfd8` | chore: merge pull request #3 from deadmade/dependabot/github_actions/tauri-apps/tauri-action-1 |
