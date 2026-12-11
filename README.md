<img src="assets/icon.svg" width="64" height="64" alt="">

# dead-invoices

A small Windows program for writing invoices. You enter the sender, bank details and tax mode once in the Settings
(**Einstellungen**). For each invoice you enter the customer, the date and the line items, and the finished page shows
up on the right straight away. **Drucken** (Print) saves the invoice as a PDF (`Rechnung <Nummer>.pdf`) on the Desktop
or in the chosen folder, opens it and keeps it in the **Verlauf** (history). There you can search the list, sort it by
number, date, customer or amount, and reopen any invoice, copy it as a template or delete it. As a small business
(Kleinunternehmer), the § 19 UStG note is printed on the invoice automatically; otherwise 19 % VAT is shown.

The program needs no internet. It only asks GitHub at start whether there is a new version.

The program, the invoices and its messages are in German; this README is in English.

## Installing

Download the matching installer from [Releases](https://github.com/deadmade/dead-invoices/releases/latest):

| Your PC | File |
| --- | --- |
| ARM (e.g. Snapdragon / Copilot+ PC) | `dead-invoices_<version>_arm64-setup.exe` |
| Intel or AMD (x64) | `dead-invoices_<version>_x64-setup.exe` |

Which PC you have is shown under Settings → System → About → System type ("ARM-based processor" or "x64-based
processor"; on a German Windows: Einstellungen → System → Info → Systemtyp).

The program is not signed by Microsoft. When you first start the installer, Windows therefore shows "Windows protected
your PC" (SmartScreen). Click **More info** and then **Run anyway**. Installing needs no administrator rights.

**Smart App Control:** if Windows blocks the program completely and there is no "Run anyway" button, Smart App Control is
on. Its state is under Windows Security → App & browser control → Smart App Control (`On`, `Evaluation` or `Off`). With
`On` the program cannot be installed. Smart App Control can be turned off, but **that cannot be undone without resetting
Windows**. In `Evaluation`, Windows may turn it on by itself later; then the same applies.

## Where the data lives, and backups

Settings, logo and history live in one single file:

```
%APPDATA%\io.github.deadmade.dead-invoices\dead-invoices.db
```

(Paste the path into Explorer's address bar.) The PDFs stay wherever they were printed.

**Backup:** close the program and copy this one file, e.g. to a USB stick. To restore, close the program and copy the
file back to the same place.

## Uninstalling

Windows Settings → Apps → Installed apps → dead-invoices → Uninstall. The uninstaller offers the checkbox **"Delete the
application data"** ("Lösche die Anwendungsdaten"). **Leave it unchecked**, or the settings and history are gone. The
PDFs are kept either way.

## Updates

Updates arrive by themselves: at start the program checks for a new version and asks "Version X ist verfügbar. Jetzt
installieren?" (Version X is available. Install now?). **Installieren** downloads it, installs it with a small progress
bar and restarts the program. **Später** (Later) asks again at the next start. Settings and history are kept.

At the bottom of the Settings you see the installed version and the result of the check, e.g.
`Version 0.1.0 · Aktuell (geprüft 09:15)` (up to date, checked at 09:15). Without internet it says
`Nicht geprüft: keine Verbindung` (not checked: no connection); the program works anyway.

## For developers

### Developing

Everything runs in the Nix dev shell from `flake.nix`:

```sh
nix develop
cargo tauri dev               # start the program
cargo test -p invoice-core    # the invoice logic's tests
cargo fmt --all               # CI rejects unformatted code
```

The repository has three parts:

- `invoice-core/`: the crate `invoice-core`, without Tauri and testable on any machine. It holds the invoice logic, the
  PDF rendering (Typst) and the database.
- `desktop/`: the Tauri app, the crate `dead-invoices`.
- `desktop/ui/`: the window, in plain HTML, JS and CSS, with no build step.

### Commits and pull requests

Commit messages and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org/):
`type(scope): one sentence`, e.g. `fix(ui): keep the total visible`. Scopes are `invoice-core`, `desktop`, `ui`
(`desktop/ui/`), `nix`, `release` and `deps`. Pull requests are squash-merged, so the PR title becomes the commit on
`main`; the `PR title` workflow checks it. Dependabot's PRs are titled `fix(deps): …` (crates) and `ci(deps): …`
(actions).

### Releasing

Releases come from [release-please](https://github.com/googleapis/release-please); the version is never bumped by hand.

1. On every push to `main`, release-please keeps a release PR (`chore(main): release <version>`) up to date: `feat`
   raises the minor version, `fix`, `perf` and `revert` the patch version (before 1.0 a breaking change also raises only
   the minor version), and `CHANGELOG.md` lists the changes. `docs`, `ci`, `refactor`, `test`, `build`, `chore` and
   `style` appear in no release.
2. Merging that PR tags `v<version>` and opens a draft release. The same `Release` workflow then builds the ARM64 and the
   x64 installer one after the other and uploads them with their signatures (`.sig`) and the update file `latest.json`.
3. The release is published only when `latest.json` covers both Windows versions with the right version, every download
   in it resolves, and no newer release is already published. If anything fails, only a draft remains, which no
   installed program sees.

Things to know:

- The very first release PR must propose `0.1.0`.
- Release PRs get no CI run and no title check, because release-please opens them with `GITHUB_TOKEN`. Don't make
  those checks required.
- A transient build failure: "Re-run failed jobs". But if the failed job is `release-please` itself, a re-run finds no
  new release and builds nothing. In that case, and after merging a fix to the workflow, run the `Release` workflow by
  hand with the tag (e.g. `v0.1.0`). It rebuilds that draft from the tagged source. A fix to the source needs a new
  release; delete the abandoned draft but keep its tag, because release-please finds the last release by that tag (without
  it, the next release PR starts over and lists the whole history again). A manual run cancelled by a newer push has to
  be started again.
  Never use "Re-run all jobs": release-please would find no new release and skip the build.
- The repository setting "Allow GitHub Actions to create and approve pull requests" (Settings → Actions → General) must
  be on, or release-please cannot open its PR.
- The repository must stay public: the download links in `latest.json` point at GitHub's API, and the installed program
  fetches them without a token.

### The signing key

Updates are signed with a key of our own; the program only installs updates with a matching signature. The public key
is in `desktop/tauri.conf.json` (`plugins.updater.pubkey`). The private key lives in `~/.tauri/dead-invoices.key`, and
it and its password are in the repository secrets `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.
It never goes into the repository.

**If the private key or its password is lost, installed programs get no more updates.** Then a new key is needed, and
every new version has to be installed by hand once on every PC. Whoever has the key and write access to the releases can
push updates to every installed program. So keep the key file and the password safe in a second place.
