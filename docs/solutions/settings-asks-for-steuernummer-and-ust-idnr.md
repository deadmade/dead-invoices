# Settings asks for both Steuernummer and USt-IdNr (Kleinunternehmer)

- **Seen:** 2026-12-11, in the Settings dialog of 0.1.0. With both numbers empty, Save marked both fields red with
  "Bitte Steuernummer oder USt-IdNr eingeben" and said "Bitte die markierten Felder ausfüllen.". That read as "both
  are required" to a Kleinunternehmer.
- **Cause:** the either-or check in `desktop/ui/main.js` pushed both field ids into `missing`, so `markSettings`
  marked both. The rule was right: § 34a Satz 1 Nr. 2 UStDV requires a Steuernummer or USt-IdNr (or
  Kleinunternehmer-ID) on a Kleinunternehmer's invoice too. Only the way it was presented was wrong.
- **Fix:** both fields now sit under "Umsatzsteuer". A Kleinunternehmer sees and needs only the Steuernummer, and 19 %
  shows both and takes either. Only one field gets marked. Run: `docs/features/small-business-tax-id-required/`.
- **Spot it next time:** an either-or rule should mark one field, with a message that says either one is enough.
  `docs/features/small-business-tax-id-required/check.py` asserts which fields are marked in each mode.
