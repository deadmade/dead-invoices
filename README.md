<img src="assets/icon.svg" width="64" height="64" alt="">

# dead-invoices

Ein kleines Windows-Programm zum Schreiben von Rechnungen. Absender, Bankverbindung und Steuerart trägst du einmal in den
Einstellungen ein. Für jede Rechnung gibst du Kunde, Datum und Positionen ein und siehst rechts sofort die fertige Seite.
**Drucken** legt die Rechnung als PDF (`Rechnung <Nummer>.pdf`) auf dem Desktop oder im gewählten Ordner ab, öffnet sie
und merkt sie sich im **Verlauf**. Dort kannst du jede Rechnung wieder öffnen, als Vorlage kopieren oder löschen. Als
Kleinunternehmer steht der Hinweis nach § 19 UStG automatisch auf der Rechnung, sonst werden 19 % Umsatzsteuer
ausgewiesen.

Das Programm braucht kein Internet. Es fragt nur beim Start bei GitHub nach, ob es eine neue Version gibt.

## Installieren

Lade unter [Releases](https://github.com/deadmade/dead-invoices/releases/latest) das passende Installationsprogramm:

| Dein PC | Datei |
| --- | --- |
| ARM (z. B. Snapdragon / Copilot+ PC) | `dead-invoices_<Version>_arm64-setup.exe` |
| Intel oder AMD (x64) | `dead-invoices_<Version>_x64-setup.exe` |

Welcher PC du hast, steht unter Einstellungen → System → Info → Systemtyp („ARM-basierter Prozessor“ oder
„x64-basierter Prozessor“).

Das Programm ist nicht von Microsoft signiert. Beim ersten Start des Installationsprogramms zeigt Windows deshalb
„Der Computer wurde durch Windows geschützt“ (SmartScreen). Klicke auf **Weitere Informationen** und dann auf
**Trotzdem ausführen**. Die Installation braucht keine Administratorrechte.

**Smart App Control:** Wenn Windows das Programm ganz blockiert und es keinen Knopf „Trotzdem ausführen“ gibt, ist Smart
App Control eingeschaltet. Den Zustand siehst du unter Windows-Sicherheit → App- & Browsersteuerung → Smart App Control
(`Ein`, `Evaluierung` oder `Aus`). Bei `Ein` lässt sich das Programm nicht installieren. Man kann Smart App Control
ausschalten, aber **das lässt sich ohne Zurücksetzen von Windows nicht mehr rückgängig machen**. Im Zustand
`Evaluierung` kann Windows es später von selbst einschalten; dann gilt dasselbe.

## Wo die Daten liegen und Sicherung

Einstellungen, Logo und Verlauf liegen in einer einzigen Datei:

```
%APPDATA%\io.github.deadmade.dead-invoices\dead-invoices.db
```

(Den Pfad in die Adresszeile des Explorers einfügen.) Die PDFs liegen dort, wo sie gedruckt wurden.

**Sicherung:** Programm schließen und diese eine Datei kopieren, z. B. auf einen USB-Stick. Zum Wiederherstellen das
Programm schließen und die Datei zurück an dieselbe Stelle kopieren.

## Deinstallieren

Windows-Einstellungen → Apps → Installierte Apps → dead-invoices → Deinstallieren. Das Deinstallationsprogramm bietet
das Kästchen **„Lösche die Anwendungsdaten“** an. **Lass es leer**, sonst sind Einstellungen und Verlauf weg. Die PDFs
bleiben in beiden Fällen erhalten.

## Updates

Updates kommen von selbst: Beim Start schaut das Programm nach, ob es eine neue Version gibt, und fragt
„Version X ist verfügbar. Jetzt installieren?“. **Installieren** lädt sie herunter, installiert sie mit einem kleinen
Fortschrittsbalken und startet das Programm neu. **Später** fragt beim nächsten Start wieder. Einstellungen und Verlauf
bleiben erhalten.

Ganz unten in den Einstellungen steht die installierte Version und das Ergebnis der Prüfung, z. B.
`Version 0.1.0 · Aktuell (geprüft 09:15)`. Ohne Internet steht dort `Nicht geprüft: keine Verbindung`; das Programm
funktioniert trotzdem.

## Für Entwickler

### Entwickeln

Alles läuft in der Nix-Shell aus `shell.nix`:

```sh
nix-shell
cargo tauri dev               # das Programm starten
cargo test -p invoice-core    # die Tests der Rechnungslogik
```

Die Rechnungslogik, die PDF-Erzeugung und die Datenbank liegen in `core/` (ohne Tauri, auf jedem Rechner testbar), die
Oberfläche in `src/`, das Tauri-Programm in `src-tauri/`.

### Veröffentlichen

1. `version` in `src-tauri/tauri.conf.json` erhöhen (z. B. `0.1.1`), committen und pushen.
2. Tag setzen und pushen:
   ```sh
   git tag v0.1.1
   git push origin v0.1.1
   ```

Der Workflow `.github/workflows/release.yml` prüft, dass Tag und `version` übereinstimmen, legt ein Release als Entwurf
an, baut nacheinander die Installationsprogramme für ARM64 und x64 und lädt sie mit ihren Signaturen (`.sig`) und der
Update-Datei `latest.json` hoch. Erst wenn `latest.json` beide Windows-Versionen enthält, wird das Release
veröffentlicht. Geht etwas schief, bleibt nur ein Entwurf, den kein installiertes Programm sieht.

### Der Signaturschlüssel

Updates sind mit einem eigenen Schlüssel signiert; das Programm installiert nur Updates mit passender Signatur. Der
öffentliche Schlüssel steht in `src-tauri/tauri.conf.json` (`plugins.updater.pubkey`). Der private Schlüssel liegt in
`~/.tauri/dead-invoices.key` und mit seinem Passwort in den Repository-Secrets `TAURI_SIGNING_PRIVATE_KEY` und
`TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. Er gehört nie ins Repository.

**Geht der private Schlüssel oder sein Passwort verloren, bekommen die installierten Programme keine Updates mehr.**
Dann braucht es einen neuen Schlüssel, und jede neue Version muss auf jedem PC einmal von Hand installiert werden.
Wer den Schlüssel und Schreibzugriff auf die Releases hat, kann allen installierten Programmen Updates unterschieben.
Also: Schlüsseldatei und Passwort sicher an einem zweiten Ort aufbewahren.
