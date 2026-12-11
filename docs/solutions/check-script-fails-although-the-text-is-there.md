# A shell check reports FAIL although the PDF holds the text

- **Seen:** 2026-12-11, `docs/features/invoice-template-redesign/check.sh` on the new template: `FAIL long has 'Seite 1 von 2'` and both logo letterhead checks failed, though `pdftotext` showed the text and the coordinates were in range.
- **Cause:** the script runs under `set -o pipefail`. `pdftotext … | grep -q` and an awk rule that calls `exit` on the first match close the pipe while `pdftotext` is still writing, so it dies of SIGPIPE (exit 141) and the whole pipeline fails. The earlier the match, the likelier the failure; a `! has …` check flips the other way and reads a present word as absent.
- **Fix:** make the reader consume all input: `grep -F -- "$2" >/dev/null` instead of `grep -q`, and an awk flag set on the first match instead of `exit` (commit 5094974).
- **Spot it next time:** in any script with `pipefail`, never end a pipeline with `grep -q`, `head` or an early awk `exit`. Prove a new check both ways: it must pass on the good output and fail on a mutated one.
