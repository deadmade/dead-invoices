# A suggestion list offers only the value already picked, so it can't be changed

- **Seen:** 2026-12-11, the Einheit field of an invoice line in the window (WebView2): after picking "Pauschal", its dropdown listed only "Pauschal".
- **Cause:** the field was a native `<datalist>` (`desktop/ui/index.html`, wired in `lineRow`). Chromium, and so WebView2, lists only the options that contain the field's current text, so a full unit matches only itself. Specified browser behaviour, not a bug upstream will change.
- **Fix:** an own listbox `#unit-list` under the focused field, like the customer picker (`showUnitList`/`pickUnit` in `desktop/ui/main.js`): all units when the field is empty or holds exactly a unit, filtered while typing, scrolled into view in the scrolled form, and a pick marks its input event (`detail: 'picked'`) so the handler doesn't reopen the list. Run: `docs/features/einheit-dropdown-reselect/`.
- **Spot it next time:** any `<datalist>` on a field that keeps its value has this; the popup isn't in the DOM, so no check sees it. Use an own listbox, and check it with real input in a Chromium preview (CLAUDE.md, "Driving the real app").
