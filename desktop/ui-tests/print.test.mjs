import assert from 'node:assert/strict';
import { answersWithSettings, windowTest } from './window.mjs';

const BUTTONS = ['#print', '#open-history', '#new-invoice', '#open-settings', '#sender-settings'];
const PRINTED = { value: { kind: 'Printed', path: 'C:\\Rechnung RE-2026-001.pdf', opened: true } };
const FILE_EXISTS = { value: { kind: 'FileExists', path: 'C:\\R.pdf', opened: false } };

function withPrint(print_invoice) {
  return { ...answersWithSettings(), print_invoice };
}

// Fills line item 0 and waits for its preview, then clicks Drucken.
async function print(win) {
  await win.waitForCall('preview');
  await win.type('[data-field="lines.0.description"]', 'Beratung');
  await win.waitForCall('preview', (a) => a.draft.lines[0]?.description === 'Beratung');
  await win.click('#print');
}

const noteShown = (win) => win.waitFor("document.querySelector('#note').textContent !== ''", 'note shown');
const buttonsFreed = (win) => win.waitFor(`${JSON.stringify(BUTTONS)}.every((s) => !document.querySelector(s).disabled)`, 'buttons enabled');
const askOpen = (win) => win.waitFor("document.querySelector('#ask').open", 'the question open');

const printedAnswers = withPrint(PRINTED);
const nextDraft = structuredClone(printedAnswers.new_draft);
nextDraft.value.invoice_number = 'RE-2026-002';
printedAnswers.new_draft = [printedAnswers.new_draft, nextDraft];

windowTest('Printed: shows the note, loads a new Draft and frees the buttons', printedAnswers, async (win) => {
  await print(win);
  await win.waitFor("document.querySelector('#invoice-number').value === 'RE-2026-002'", 'the new Draft loaded');
  assert.equal(await win.text('#note'), 'Gedruckt: C:\\Rechnung RE-2026-001.pdf');
  assert.equal((await win.calls('new_draft')).length, 2);
  await buttonsFreed(win);
  const [{ args }] = await win.calls('print_invoice');
  const { value: draft } = answersWithSettings().new_draft;
  draft.lines = [{ description: 'Beratung', quantity: '', unit: '', unit_price: '' }];
  assert.deepEqual(args, { draft, editing: null, overwriteConfirmed: false });
});

windowTest('Printed but not opened', withPrint({ value: { ...PRINTED.value, opened: false } }), async (win) => {
  await print(win);
  await noteShown(win);
  assert.equal(await win.text('#note'), 'Gedruckt: C:\\Rechnung RE-2026-001.pdf (konnte nicht geöffnet werden)');
});

windowTest('buttons are disabled while Print runs', withPrint({ hold: true }), async (win) => {
  await print(win);
  await win.waitForCall('print_invoice');
  assert.deepEqual(await win.read(`${JSON.stringify(BUTTONS)}.filter((s) => document.querySelector(s).disabled)`), BUTTONS);
  await win.release('print_invoice', 1, PRINTED);
  await buttonsFreed(win);
});

windowTest('FileExists asks, and Ersetzen prints again with overwriteConfirmed', withPrint([FILE_EXISTS, PRINTED]), async (win) => {
  await print(win);
  await askOpen(win);
  assert.equal(await win.text('#ask-text'), 'C:\\R.pdf gibt es schon. Ersetzen?');
  assert.equal(await win.text('#ask-yes'), 'Ersetzen');
  await win.click('#ask-yes');
  await win.waitFor("document.querySelector('#note').textContent.startsWith('Gedruckt: ')", 'Printed note');
  const calls = await win.calls('print_invoice');
  assert.equal(calls.length, 2);
  assert.equal(calls[1].args.overwriteConfirmed, true);
});

windowTest('FileExists and Abbrechen prints nothing more', withPrint([FILE_EXISTS]), async (win) => {
  await print(win);
  await askOpen(win);
  await win.click('#ask-no');
  await buttonsFreed(win);
  assert.equal((await win.calls('print_invoice')).length, 1);
});

windowTest('FileExists and Escape cancels', withPrint([FILE_EXISTS]), async (win) => {
  await print(win);
  await askOpen(win);
  await win.key('Escape');
  await buttonsFreed(win);
  assert.equal((await win.calls('print_invoice')).length, 1);
});

windowTest(
  'Invalid marks the fields and focuses the first',
  withPrint({ value: { kind: 'Invalid', errors: [{ field: 'customer.name', message: 'Name fehlt' }], opened: false } }),
  async (win) => {
    await print(win);
    await win.waitFor("document.querySelector('#customer-name').classList.contains('invalid')", 'customer name marked');
    await buttonsFreed(win);
    assert.equal(await win.read('document.activeElement.id'), 'customer-name');
  },
);

windowTest(
  'NumberTaken shows the note and focuses the number',
  withPrint({ value: { kind: 'NumberTaken', invoice_number: 'RE-2026-001', opened: false } }),
  async (win) => {
    await print(win);
    await noteShown(win);
    await buttonsFreed(win);
    assert.equal(await win.text('#note'), 'Die Nummer RE-2026-001 ist schon vergeben. Bitte eine andere eingeben.');
    assert.equal(await win.read("document.querySelector('#note').classList.contains('error')"), true);
    assert.equal(await win.read('document.activeElement.id'), 'invoice-number');
  },
);

windowTest(
  'a rejected Print shows its message and frees the buttons',
  withPrint({ error: 'Die PDF konnte nicht gespeichert werden: C:\\x.pdf. Ist sie noch in einem anderen Programm geöffnet?' }),
  async (win) => {
    await print(win);
    await noteShown(win);
    assert.equal(
      await win.text('#note'),
      'Die PDF konnte nicht gespeichert werden: C:\\x.pdf. Ist sie noch in einem anderen Programm geöffnet?',
    );
    await buttonsFreed(win);
  },
);
