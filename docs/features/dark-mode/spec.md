# Dark mode switch: spec

## Summary

A switch in the toolbar turns the whole window dark and back, so writing invoices late in the evening is easier on
the eyes. The window remembers the choice, and the invoice preview stays a white page, exactly like the PDF.

## Problem

The window is always bright white. Writing an invoice in the evening means staring into a white form next to a
white page. Nothing in the window reacts to Windows' dark setting either, so even a dark Windows shows a bright app.
There is no way to change this today.

## Goals

- G1 He can switch the window to a dark theme with one click whenever he likes, and back.
- G2 The window opens in the theme he chose last, without first drawing the form in the other theme.
- G3 The invoice itself looks exactly the same: the preview stays a white page and the PDF doesn't change.

## Non-goals

- The Windows title bar following the switch: it keeps following Windows' own setting.
- A dark PDF or a dark preview page.
- Switching by the time of day.
- Themes or colours beyond light and dark.
- Storing the choice with the business data in Settings or in printed invoices.

## Requirements

### P0

- **R1** One click on a switch in the toolbar turns the whole window dark, and another turns it light again.
  - Given the window is light, when he clicks the switch, then the toolbar, the form, its fields and buttons, the
    customer list, the totals, the banners, the dialogs and the scrollbars all turn dark at once.
  - Given the window is dark, when he clicks the switch, then all of them turn light again.
  - Given the switch is clicked while he is typing an invoice, then nothing he typed changes or is lost.
- **R2** The window opens in the theme he picked last.
  - Given he switched to dark and closed the app, when he opens it again, then it opens dark.
  - Given he switched to dark, when the app updates itself and restarts, then it still opens dark.
- **R3** The invoice preview stays a white page with black text, and the PDF stays as it is.
  - Given the window is dark, when the preview shows, then each page is white with the invoice in its usual
    colours, on a dark surround.
  - Given the window is dark, when he prints, then the PDF is identical to the one printed in light mode.

### P1

- **R4** Until he has used the switch, the window follows Windows' light or dark setting.
  - Given he never used the switch and Windows is set to dark, when he opens the app, then it opens dark.
  - Given he never used the switch and Windows is set to light, when he opens the app, then it opens light.
- **R5** The window's page never shows the other theme while it opens.
  - Given he chose dark, when the app opens, then the page is dark from the first time it is drawn, with no light
    frame of the form first.
- **R6** Everything stays readable in dark.
  - Given the window is dark, then normal text has a contrast of at least 4.5:1 against its background, and error
    texts, marked fields, the selected customer and the editing banner stay as easy to tell apart as in light.

### P2

- **R7** The switch shows its state with a moon or sun and says what it does, in German.
  - Given the window is light, then the switch shows a moon; given it is dark, then it shows a sun.
  - Given the window is light or dark, when he points at the switch, then a German tooltip names the theme a click
    gives, and a screen reader hears "Dunkles Design" and whether it is on.
