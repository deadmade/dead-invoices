---
flow: fix
phase: done
now: Done: PR handed over for worktree-small-business-tax-id-required.
---

# Small business tax ID required: flow

## Request

"Hey, why do I need Steuernummer and UST-ID when im a Kleinunternehmer"

## Artifacts

- § 34a UStDV (current text): https://www.gesetze-im-internet.de/ustdv_1980/__34a.html
- Regression check: [check.py](check.py), run by [run-check.sh](run-check.sh) `<debug binary>`
- Spec R1 and decision D26: `docs/features/invoice-tool/spec.md:42`, `docs/features/invoice-tool/plan.md:192`

## Gates

- Gate 1, cause approved: 2026-12-11
- Gate 2, review-code: report: 2026-12-11

## Skipped

- interrogate (review-code): offered, declined by the user 2026-12-11. Accepted at Decide.
- docs and risk lenses (review-code): not applicable (no doc in scope names the fields; no interface, config,
  migration or hot path). Accepted at Decide.
- Windows WebView2 rendering and real pointer clicks inside the dialog: not checked (WebKitGTK under xvfb, JS
  clicks). Accepted at Decide.

## Grounding

- Settings dialog: `desktop/ui/main.js:473-475` refuses to save only when **both** Steuernummer and USt-IdNr are
  empty, and then marks **both** fields red with "Bitte Steuernummer oder USt-IdNr eingeben".
- Print: `invoice-core/src/invoice.rs:315` reports `sender.tax_number` only when both are empty.
- The rule is deliberate: spec R1 ("Steuernummer or USt-IdNr (at least one)") and D26, from plan review round 2.

## Findings

- Measured: `nix develop -c cargo test -p invoice-core --test invoice` passes 12/12; the test snapshot has a
  Steuernummer and an empty USt-IdNr (`invoice-core/tests/invoice.rs:59`), and it computes without errors. One number is enough.
- Verified (§ 34a Satz 1 Nr. 2 UStDV, fetched 2026-12-11): a Kleinunternehmer's invoice must carry the Steuernummer
  **or** the USt-IdNr **or** the Kleinunternehmer-Identifikationsnummer.
- Reproduction (the user's screenshot, 2026-12-11, kept outside the repo because it holds personal data): Settings
  saved with Kleinunternehmer selected and both numbers empty. Both Steuernummer and USt-IdNr turn red with
  "Bitte Steuernummer oder USt-IdNr eingeben", and the summary says "Bitte die markierten Felder ausfüllen.".
- Cause (verified, `desktop/ui/main.js:473-475` + `:461`): the either-or check pushes **both** field ids into
  `missing`, so `markSettings` marks both and the summary asks to fill "the marked fields", which reads as both
  being required. The rule itself is correct, and it is enforced the same way in `invoice-core/src/invoice.rs:315`.
- The Kleinunternehmer-Identifikationsnummer isn't offered as a third option (§ 34a Nr. 2).

## Options

### Fix

Picked: move Steuernummer and USt-IdNr into the Umsatzsteuer section. With Kleinunternehmer selected only
Steuernummer shows and is required; with 19 % the USt-IdNr shows too and either one is enough. Only Steuernummer is
marked when the rule fails. Core stays as it is (it still requires either one, the § 34a minimum). The user first
asked to hide both outside 19 %, then picked this after being told § 34a Nr. 2 requires a number on Kleinunternehmer
invoices too.

Blast radius: only the Settings dialog's validation in `desktop/ui/main.js` (`markSettings` and the submit handler).
Core, store and PDF are untouched. The repo has no JS test harness (no npm), so the regression check is a WebDriver
run of the real app (CLAUDE.md, "Driving the real app"): save Settings with both numbers empty, then read which
fields are `.invalid` and their messages.

1. (Recommended) Mark only the Steuernummer field, with "Bitte Steuernummer oder USt-IdNr eingeben (eine genügt)".
   Files: `desktop/ui/main.js`.
2. Keep both marked, and change the text to "Eine genügt: Steuernummer oder USt-IdNr". Files: `desktop/ui/main.js`.
3. Option 1, plus a label that names the Kleinunternehmer-ID as accepted in the USt-IdNr field and on the PDF.
   Files: `desktop/ui/index.html`, `desktop/ui/main.js`, `invoice-core/templates/invoice.typ`, a render test.

Regression check (agreed 2026-12-11, replaces a test: no JS harness): `check.py` in this folder drives the real app
over WebDriver and asserts that in Kleinunternehmer mode only Steuernummer is marked and USt-IdNr is hidden, that
USt-IdNr shows in 19 % mode, and that in 19 % a USt-IdNr alone saves. Task 1 Files: `desktop/ui/index.html`,
`desktop/ui/main.js`, `desktop/ui/style.css` (deviation, decided), plus `check.py`.

## Plan review

## Tasks

Task 1: base 8aaf98f (origin/main), untracked at start: docs/features/small-business-tax-id-required/flow.md. Files
clean: `desktop/ui/index.html`, `desktop/ui/main.js`, `desktop/ui/style.css` (decided deviation), and the check
(`check.py` with its runner `run-check.sh`) in this folder.

- Red (measured, unfixed build of 8aaf98f): `run-check.sh <binary>` exit 1. Kleinunternehmer marks
  `['s-tax-number', 's-vat-id']` with "Bitte Steuernummer oder USt-IdNr eingeben" and shows USt-IdNr; 19 % marks both. The
  first run failed for a broken check, not the bug: WebKitWebDriver's element click does nothing inside the modal
  `<dialog>` (no field was marked), so `click` now uses JS `.click()`, which reproduced the screenshot exactly.
- Green (measured, with the fix): the same check, 8/8 PASS, exit 0. Screenshots of both modes looked right (scratchpad only).
- Full suite (measured, tree 8aaf98f + the uncommitted fix): `nix develop -c cargo test -p invoice-core` 35/35 pass
  (0+12+10+4+9); `nix develop -c sh -c 'cd desktop && cargo tauri build --debug --no-bundle'` exit 0; no Rust changed, so
  `cargo fmt` has nothing to check.
- Proof (Phase 5, fresh general-purpose agent on sonnet via workflow wf_4c1d0846-c6a, measured by it): scratch worktree of
  `git stash create` ef3c24a + the run folder. With the fix: `run-check.sh` exit 0, 8/8 PASS. After
  `git checkout 8aaf98f -- desktop/ui/index.html desktop/ui/main.js desktop/ui/style.css` and a rebuild: exit 1,
  4 FAIL (both fields marked in both modes, "oder USt-IdNr" message in Kleinunternehmer mode, USt-IdNr shown), both
  builds clean, so the failure is the bug. Scratch worktree removed (checked: `git worktree list`).

Fix 1: base 24aec1e (`git stash create`), untracked at start: the run folder and the audit file. Files clean:
`docs/features/invoice-tool/spec.md`, `docs/features/invoice-tool/plan.md`.
Fix 2: base 24aec1e, same untracked. Files clean: `check.py`. Red (measured): with the old condition put back in
`main.js:481` and rebuilt, the new case FAILs (`got [[], False]`: Settings saved with only a hidden USt-IdNr), exit 1;
condition restored (`git diff --stat desktop/` unchanged at +18 −4), rebuilt: 9/9 PASS, exit 0.
Fix 3: base 24aec1e, same untracked. Files clean: `run-check.sh` (trap guarded by `[ -n "$driver" ]`, `driver=` set first).
Fix 4: base 24aec1e, same untracked. Files clean: `run-check.sh` (refuses a busy :4444; requires `kill -0 "$driver"`). Measured:
with a dummy HTTP server on 127.0.0.1:4444, `run-check.sh` prints "Port 4444 already has a WebDriver; stop it first." and exits 1.

## Rulings

- 2026-12-11, Task 1: the worktree is the native tool's `.claude/worktrees/small-business-tax-id-required` on branch
  `worktree-small-business-tax-id-required`, cut from origin/main (8aaf98f, includes release 0.1.0) rather than local main (bd9dfd8,
  behind) — the user picked "worktree from main" — if wrong, the branch misses nothing local main has. — confirmed
- 2026-12-11, Task 1: `.claude/worktrees/` added to `.git/info/exclude` (local, not committed) so the main
  checkout doesn't list the worktree as untracked — costs nothing if wrong. — confirmed
- 2026-12-11, Task 1: a USt-IdNr already stored stays stored while its field is hidden in Kleinunternehmer mode and
  still prints on the PDF (the template prints a non-empty `vat_id`) — clearing it would destroy his data — if wrong,
  a Kleinunternehmer sees a number on the PDF he can't see in Settings until he switches to 19 %. — confirmed
- 2026-12-11, Task 1: the check clicks from JS (`el.click()`), since WebKitWebDriver's element click does nothing
  inside the modal `<dialog>` (measured) — if wrong, the check skips real pointer hit-testing on the dialog buttons. — confirmed
- 2026-12-11, review: `cargo fmt --check` is treated as not a check on this base (no rustfmt.toml, CI step or
  CLAUDE.md rule on origin/main; no `.rs` changed) — if wrong, nothing here changes Rust formatting anyway. — confirmed

## Parking lot

- `.gitignore`: add `.claude/worktrees/` (Claude Code's native worktree folder), so the main checkout never lists a
  worktree as untracked; only `.git/info/exclude` on this machine covers it now (/learn). — follow-up
- flows `fix` conductor (skill fix): its Worktree step says a new worktree is cut from HEAD, but Claude Code's
  EnterWorktree cuts from `origin/<default>` by default, and its worktree guard refuses `git -C`/`cd` into the main
  checkout and compound git commands; the step should say both (/learn). — follow-up
- `desktop/ui/main.js`: after a failed save, switching the tax mode keeps the old field message (e.g. "Bitte
  Steuernummer eingeben" in 19 % mode) until the next save. — follow-up

## Deviations

### style.css needs a `label[hidden]` rule

Status: decided 2026-12-11: option 1, add `label[hidden] { display: none; }`; `desktop/ui/style.css` joins Task 1's Files. Confirmed at Decide 2026-12-11.

`desktop/ui/style.css:105` sets `label { display: block }`, which overrides the `hidden` attribute, so hiding the
USt-IdNr label needs a rule the gate's Files (index.html, main.js) didn't list. Options: (1, recommended) add
`label[hidden] { display: none; }` to style.css, the pattern `.banner[hidden]` and `#customer-list[hidden]` already
use; (2) set `style.display` from main.js, which no other code here does.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| Kleinunternehmer sees and is asked only for the Steuernummer | Task 1 | `desktop/ui/main.js:456` (showVatId), `desktop/ui/main.js:480`, `desktop/ui/style.css:110` | check.py "Kleinunternehmer: …" (3 asserts) |
| 19 %: USt-IdNr shows, either number is enough, only one field marked | Task 1 | `desktop/ui/main.js:459`, `desktop/ui/main.js:480` | check.py "19 %: …" (4 asserts) |
| Both numbers live under Umsatzsteuer | Task 1 | `desktop/ui/index.html:141` | screenshots only (layout, not asserted) |

## Review

- Audit: [2026-12-11-review-worktree-small-business-tax-id-required.md](../../audits/2026-12-11-review-worktree-small-business-tax-id-required.md)
- Verdict: 1 to fix before merge (4 findings: 1 fix before merge, 3 worth doing; 2 settled, 2 dropped).
- Picks: 1, 2, 3, 4 (Gate 2). Fixed all four. Fix 1 failed its first fix check (plan.md:866 still stated the old
  rule) and passed the second; 2–4 passed the first (fresh agents, workflows wf_fe33d8e4-c69 and wf_9ef21fc2-397).
- Checks after the fixes (measured, 8aaf98f + uncommitted tree): core 35/35, desktop build exit 0, `run-check.sh` 9/9
  PASS. `cargo fmt --all --check` exit 1 on 113 untouched `.rs` diffs: not a check on this base (no rustfmt.toml, no
  fmt in ci.yml or CLAUDE.md on main), pre-existing.

## Learned

- `CLAUDE.md` § Driving the real app: WebDriver's element click does nothing inside a modal `<dialog>` under xvfb;
  click from JS (cost a wrong first red run).
- `CLAUDE.md` § Rules and traps: a Kleinunternehmer's invoice still needs a Steuernummer or USt-IdNr (§ 34a UStDV);
  never drop the check (the user first asked to hide both fields).
- `docs/solutions/settings-asks-for-steuernummer-and-ust-idnr.md`: the root cause note.

## Run verdict

Worked as a whole: yes; clean: no (review fix 1 failed its first fix check: plan.md:866 still stated the old rule;
pre-existing: `cargo fmt --check` red on 113 untouched `.rs` files, not a check on this base). By Decide's rules,
2026-12-11.
