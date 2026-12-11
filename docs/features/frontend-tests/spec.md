# Frontend tests: spec

## Summary

One fast command runs automated tests of the invoice window in a real headless browser, with Rust faked, so the
implementer, the reviewer and CI catch a broken window before he does, without npm and without building the app.

## Problem

Bugs in the window keep reaching him that the implementer or the reviewer should have caught: the Einheit list that
offered only the unit already chosen, and the Settings tax-number rule. Nothing checks the window automatically: the
tests cover only `invoice-core`, and the window is checked by hand or by reading the code. Seeing it work takes a
debug build of about 900 MB, a virtual display and a WebDriver, so reviews skip it. Each bug fix then builds a
one-off check of its own (`desktop/ui-check/`, a tauri-driver script) that no command and no CI runs, so the next
change can break the same thing again unnoticed.

## Goals

- G1 An implementer or reviewer finds a broken window by running one command that takes seconds, with no display,
  no app build and no npm.
- G2 A fixed window bug stays fixed: its test runs on every pull request that touches code, and a failure turns the
  pull request's checks red.
- G3 Writing a test for a window behaviour is cheap enough that every window change and window bug fix comes with
  one.
- G4 The installed app is unchanged: nothing test-only ships to him, and the window's code needs no test hooks.

## Non-goals

- Running the real Rust side, the database or the real app end to end (the manual tauri-driver recipe in
  CLAUDE.md stays for that).
- Native widgets the WebView draws outside the page: a datalist's popup, the file and folder pickers, the startup
  error dialog.
- Checking how the window looks (pixels, layout, screenshots).
- Testing in WebView2 itself, or on Windows.
- Checking that the command and argument names the window sends match the Rust side, and that every Rust error text
  starts with an `APP_MESSAGES` prefix (both stay follow-ups).
- Rewriting the window's code into modules or adding a JS build step.
- Making the window tests a check GitHub enforces before merging: docs-only pull requests skip CI, and
  release-please's pull request gets no CI at all.
- Testing `invoice-core` logic again (amounts, totals, PDFs): its Rust tests cover it.

## Requirements

### P0

- **R1** One command runs every window test and says which passed and which failed.
  - Given the dev shell on the NixOS machine with no display, when the developer or an agent runs the command, then
    every test runs in headless Chromium and the command prints one line per test and exits non-zero if any failed.
  - Given a test fails, when its line is printed, then it names the test, the step that failed, what was expected
    and what the window showed.
  - Given the whole suite, when it runs on the dev machine, then it finishes in under 20 seconds.
- **R2** Each test runs the window exactly as shipped, against a fake Rust side the test controls.
  - Given a test, when it starts, then it gets a fresh window loaded from the shipped `index.html`, `main.js` and
    `style.css`, with nothing left over from another test.
  - Given a test that sets what a command answers (a reply or an error text), when the window sends that command,
    then it gets that answer.
  - Given any test, when it checks the commands, then it sees every command the window sent, in order, with its
    arguments.
  - Given the window sends a command the test gave no answer for, when the test ends, then it fails and names the
    command.
  - Given the window throws an uncaught error or logs an error the test didn't expect, when the test ends, then it
    fails and shows that error.
- **R3** A test acts on the window the way he does and checks what he would see.
  - Given a test, when it clicks, types into a field or presses a key (Escape, Enter, arrow keys), then the window
    gets real input, with the focus, blur and dialog behaviour that input has in Chromium.
  - Given a test, when it checks the window, then it can read field values, notes and error marks, which dialogs are
    open, which buttons are disabled, list rows and the text of the yes/no question.
- **R4** CI runs the window tests on every pull request and on `main`, and a failing test fails the check.
  - Given a pull request that changes the window or the tests, when CI runs, then the window tests run, and a
    failing test turns that pull request's CI red.
- **R5** The first tests pin what the window does today on start, in the line items and on Print.
  - Given no Settings are saved, when the window starts, then the Settings dialog opens and Escape doesn't close it.
  - Given Settings are saved, when the window starts, then a new Draft is loaded with one empty line item at the end.
  - Given an Einheit he picked earlier, when he comes back to the field, then all four units are offered again;
    typing filters them, arrow keys and Enter or a click pick one, Escape closes the list, and free text stays.
  - Given line items, when he moves one up or down or removes it, then the order in the form and in the next preview
    follows, and the empty line stays last.
  - Given a rejection whose text starts with an app message, when it reaches the window, then that text is shown;
    given any other text, then "Interner Fehler" is shown.
  - Given Print, when Rust answers FileExists, Invalid, NumberTaken or Printed, then he is asked before replacing,
    the fields are marked, the number field is focused with its note, or the printed note is shown, and the toolbar
    buttons are usable again afterwards.
- **R6** Implementers and reviewers are told to use the tests.
  - Given CLAUDE.md, when an agent changes the window or fixes a window bug, then it reads the command to run and
    the rule that the change comes with a test that fails without it.

### P1

- **R7** The first tests also pin History, the customer list, Settings validation and the preview order.
  - Given History entries, when he opens, copies or deletes one (and confirms or cancels the question), then the form
    or the list shows the result and an error is shown in the dialog.
  - Given known customers, when he types part of a name and uses ArrowDown, ArrowUp, Enter or Escape, or clicks an
    entry, then the highlighted entry moves, the picked customer fills name, address and number, or the list closes.
  - Given the Settings form, when required fields are empty or the payment days aren't whole days, then each is
    marked, the first is focused and nothing is saved.
  - Given two previews where the older answer comes back last, when both land, then the newer preview stays shown.
- **R8** A failing test shows the window's own console errors.
  - Given the window logs an error during a test, when the test fails, then the log is printed under the failure.

### P2

- **R9** One test or a group of tests can be run on its own.
  - Given a name or part of one, when the command gets it, then only the matching tests run.
