import assert from 'node:assert/strict';
import { answersWithSettings, windowTest } from './window.mjs';

// Newest first, as Rust returns them; only RE-2026-002 holds "002", and by Nummer RE-2026-001 comes first. As text
// 01.12. comes before 02.11. and "1.234,50" before "160,00", so a Datum or Betrag sort by text gets them wrong.
const ENTRIES = [
  { invoice_number: 'RE-2026-002', invoice_date: '01.12.2026', customer_name: 'Müller GmbH', total: '160,00 €' },
  { invoice_number: 'RE-2026-001', invoice_date: '02.11.2026', customer_name: 'Braun', total: '1.234,50 €' },
];
const PRINTED_DRAFT = {
  customer: { name: 'Müller GmbH', address: 'Hauptstr. 1\n12345 Berlin', customer_number: 'K-1' },
  invoice_number: 'RE-2026-002',
  invoice_date: '2026-12-01',
  service_from: '2026-12-01',
  service_to: '',
  lines: [{ description: 'Beratung', quantity: '2', unit: 'Std.', unit_price: '80,00' }],
};

function withHistory(more) {
  return { ...answersWithSettings(), history: { value: ENTRIES }, ...more };
}

async function openHistory(win) {
  await win.waitForCall('preview');
  await win.click('#open-history');
  await win.waitFor("document.querySelector('#history-dialog').open", 'the Verlauf open');
}

const action = (number, name) => `#history-list tr[data-number="${number}"] button[data-action="${name}"]`;
const numbers = (win) => win.read("[...document.querySelectorAll('#history-list tbody tr')].map((tr) => tr.dataset.number)");
const hidden = (win, selector) => win.read(`document.querySelector(${JSON.stringify(selector)}).hidden`);
const historyClosed = (win) => win.waitFor("!document.querySelector('#history-dialog').open", 'the Verlauf closed');

windowTest('opens with its entries, or says there are none', withHistory({ history: [{ value: ENTRIES }, { value: [] }] }), async (win) => {
  await openHistory(win);
  assert.deepEqual(
    await win.read("[...document.querySelectorAll('#history-list tbody tr')].map((tr) => [...tr.cells].slice(0, 4).map((td) => td.textContent))"),
    ENTRIES.map((e) => [e.invoice_number, e.invoice_date, e.customer_name, e.total]),
  );
  assert.equal(await hidden(win, '#history-empty'), true);
  await win.click('#history-close');
  await historyClosed(win);
  await openHistory(win);
  assert.equal(await hidden(win, '#history-empty'), false);
  assert.equal(await hidden(win, '#history-list'), true);
});

windowTest('Öffnen loads the Printed invoice for editing', withHistory({ load_printed_invoice: { value: PRINTED_DRAFT } }), async (win) => {
  await openHistory(win);
  await win.click(action('RE-2026-002', 'open'));
  const { args } = await win.waitForCall('load_printed_invoice');
  assert.deepEqual(args, { invoiceNumber: 'RE-2026-002' });
  await historyClosed(win);
  assert.equal(await hidden(win, '#editing-banner'), false);
  assert.equal(await win.text('#editing-banner'), 'Bearbeitung von Rechnung RE-2026-002');
  await win.waitForCall('preview', (a) => a.editing === 'RE-2026-002');
});

windowTest(
  'Kopieren loads a copy as a new invoice',
  withHistory({ copy_printed_invoice: { value: { ...PRINTED_DRAFT, invoice_number: 'RE-2026-003', invoice_date: '2026-12-11' } } }),
  async (win) => {
    await openHistory(win);
    await win.click(action('RE-2026-002', 'copy'));
    assert.deepEqual((await win.waitForCall('copy_printed_invoice')).args, { invoiceNumber: 'RE-2026-002' });
    const { args } = await win.waitForCall('preview', (a) => a.draft.invoice_number === 'RE-2026-003');
    assert.equal(args.editing, null);
    assert.equal(await hidden(win, '#editing-banner'), true);
    assert.equal(await win.read("document.querySelector('#history-dialog').open"), false);
  },
);

windowTest(
  'Löschen asks, then deletes and reloads the list',
  withHistory({ history: [{ value: ENTRIES }, { value: [ENTRIES[0]] }], delete_printed_invoice: { value: null } }),
  async (win) => {
    const askOpen = () => win.waitFor("document.querySelector('#ask').open", 'the question open');
    await openHistory(win);
    await win.click(action('RE-2026-001', 'delete'));
    await askOpen();
    assert.equal(await win.text('#ask-text'), 'Rechnung RE-2026-001 aus dem Verlauf löschen? Die PDF bleibt erhalten.');
    await win.click('#ask-no');
    await win.waitFor("!document.querySelector('#ask').open", 'the question closed');
    // Asked again: a delete after Abbrechen would show as a second call below.
    await win.click(action('RE-2026-001', 'delete'));
    await askOpen();
    await win.click('#ask-yes');
    await win.waitFor("document.querySelectorAll('#history-list tbody tr').length === 1", 'the list reloaded');
    assert.deepEqual(await numbers(win), ['RE-2026-002']);
    assert.deepEqual(
      (await win.calls('delete_printed_invoice')).map((c) => c.args),
      [{ invoiceNumber: 'RE-2026-001' }],
    );
    assert.equal((await win.calls('history')).length, 2);
  },
);

windowTest(
  'an error shows in the dialog and reloads the list',
  withHistory({ load_printed_invoice: { error: 'Die Rechnung RE-2026-002 gibt es nicht mehr.' } }),
  async (win) => {
    await openHistory(win);
    await win.click(action('RE-2026-002', 'open'));
    await win.waitFor("document.querySelector('#history-msg').textContent !== ''", 'the message shown');
    assert.equal(await win.text('#history-msg'), 'Die Rechnung RE-2026-002 gibt es nicht mehr.');
    assert.equal((await win.calls('history')).length, 2);
    assert.equal(await win.read("document.querySelector('#history-dialog').open"), true);
  },
);

windowTest(
  'a failed reload shows the message and none of the last rows',
  withHistory({ history: [{ value: ENTRIES }, { error: 'Fehler in der Datenbank X' }] }),
  async (win) => {
    await openHistory(win);
    await win.click('#history-close');
    await historyClosed(win);
    await openHistory(win);
    assert.equal(await win.text('#history-msg'), 'Fehler in der Datenbank X');
    assert.deepEqual(
      await win.read("['#history-empty', '#history-search', '#history-no-match', '#history-list'].map((s) => document.querySelector(s).hidden)"),
      [true, true, true, true],
    );
  },
);

windowTest('the search filters on every column, no match says so, and reopening clears it', withHistory(), async (win) => {
  await openHistory(win);
  for (const [query, shown] of [['002', ['RE-2026-002']], ['02.11', ['RE-2026-001']], ['müller', ['RE-2026-002']], ['1.234', ['RE-2026-001']]]) {
    await win.type('#history-search', query);
    assert.deepEqual(await numbers(win), shown, `search ${query}`);
  }
  await win.type('#history-search', 'zzz');
  assert.equal(await hidden(win, '#history-no-match'), false);
  assert.equal(await hidden(win, '#history-list'), true);
  await win.type('#history-search', '');
  assert.deepEqual(await numbers(win), ['RE-2026-002', 'RE-2026-001']);
  await win.type('#history-search', 'müller');
  await win.click('#history-close');
  await historyClosed(win);
  await openHistory(win);
  assert.equal(await win.value('#history-search'), '');
  assert.deepEqual(await numbers(win), ['RE-2026-002', 'RE-2026-001']);
});

windowTest('Enter in the search field keeps the Verlauf open', withHistory(), async (win) => {
  await openHistory(win);
  await win.click('#history-search');
  await win.key('Enter');
  assert.equal(await win.read("document.querySelector('#history-dialog').open"), true);
});

windowTest('a column click sorts ascending, a second click descending', withHistory(), async (win) => {
  const column = '#history-list thead button[data-sort="invoice_number"]';
  const sortState = () => win.read(`{
    const button = document.querySelector(${JSON.stringify(column)});
    [button.parentElement.getAttribute('aria-sort'), button.textContent.trim().at(-1)];
  }`);
  await openHistory(win);
  await win.click(column);
  assert.deepEqual(await numbers(win), ['RE-2026-001', 'RE-2026-002']);
  assert.deepEqual(await sortState(), ['ascending', '▲']);
  await win.click(column);
  assert.deepEqual(await numbers(win), ['RE-2026-002', 'RE-2026-001']);
  assert.deepEqual(await sortState(), ['descending', '▼']);
});

windowTest('Datum and Betrag sort by date and amount, not by text', withHistory(), async (win) => {
  const column = (key) => `#history-list thead button[data-sort="${key}"]`;
  await openHistory(win);
  await win.click(column('invoice_date'));
  assert.deepEqual(await numbers(win), ['RE-2026-001', 'RE-2026-002'], 'Datum ascending');
  await win.click(column('total'));
  assert.deepEqual(await numbers(win), ['RE-2026-002', 'RE-2026-001'], 'Betrag ascending');
  await win.click(column('total'));
  assert.deepEqual(await numbers(win), ['RE-2026-001', 'RE-2026-002'], 'Betrag descending');
});
