import assert from 'node:assert/strict';
import { answersWithSettings, windowTest } from './window.mjs';

const EMPTY_PREVIEW = { value: { computed: { lines: [], totals: [] }, errors: [], pages: [] } };
const descriptions = (win) => win.read("[...document.querySelectorAll('#lines textarea')].map((t) => t.value)");
const withTotal = (label) => ({
  value: { computed: { lines: [{ total: '' }], totals: [{ label, amount: '1,00 €', strong: true }] }, errors: [], pages: [] },
});

windowTest('typing into the empty line item adds a new empty one after it', answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  await win.type('[data-field="lines.0.description"]', 'Beratung');
  assert.equal(await win.read("document.querySelectorAll('#lines tbody tr').length"), 2);
  assert.deepEqual(
    await win.read("[...document.querySelectorAll('#lines tbody tr')[1].querySelectorAll('[data-field]')].map((e) => e.value)"),
    ['', '', '', ''],
  );
  // The trailing empty line item isn't sent.
  await win.waitForCall('preview', (a) => a.draft.lines.length === 1 && a.draft.lines[0].description === 'Beratung');
});

windowTest('moving a line item down and up reorders the form and the preview', answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  await win.type('[data-field="lines.0.description"]', 'A');
  await win.type('[data-field="lines.1.description"]', 'B');
  await win.type('[data-field="lines.2.description"]', 'C');
  // Typing only ever sends A, A,B and A,B,C, so neither order below can match an earlier preview.
  await win.click('#lines tr[data-index="0"] button[data-action="1"]');
  assert.deepEqual(await descriptions(win), ['B', 'A', 'C', '']);
  await win.waitForCall('preview', (a) => a.draft.lines.map((l) => l.description).join() === 'B,A,C');
  assert.equal(await win.read(`document.querySelector('#lines tr[data-index="0"] button[data-action="-1"]').disabled`), true);
  assert.equal(await win.read(`document.querySelector('#lines tr[data-index="2"] button[data-action="1"]').disabled`), true);
  await win.click('#lines tr[data-index="2"] button[data-action="-1"]');
  assert.deepEqual(await descriptions(win), ['B', 'C', 'A', '']);
  await win.waitForCall('preview', (a) => a.draft.lines.map((l) => l.description).join() === 'B,C,A');
});

windowTest('removing a line item drops it and keeps the empty one last', answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  await win.type('[data-field="lines.0.description"]', 'A');
  await win.type('[data-field="lines.1.description"]', 'B');
  await win.waitForCall('preview', (a) => a.draft.lines.map((l) => l.description).join() === 'A,B'); // typing's own preview is out
  await win.click('#lines tr[data-index="0"] button[data-action="remove"]');
  assert.deepEqual(await descriptions(win), ['B', '']);
  await win.waitForCall('preview', (a) => a.draft.lines.map((l) => l.description).join() === 'B');
});

windowTest(
  'the preview shows line totals and totals rows',
  {
    ...answersWithSettings(),
    preview: [
      EMPTY_PREVIEW,
      {
        value: {
          computed: { lines: [{ total: '120,00 €' }], totals: [{ label: 'Gesamt', amount: '120,00 €', strong: true }] },
          errors: [],
          pages: [],
        },
      },
    ],
  },
  async (win) => {
    await win.waitForCall('preview');
    await win.type('[data-field="lines.0.description"]', 'Beratung');
    await win.waitForCall('preview', (a) => a.draft.lines[0]?.description === 'Beratung');
    await win.waitFor(
      `document.querySelector('#lines tr[data-index="0"] .total').value === '120,00 €'`,
      'line item 0 total',
    );
    assert.deepEqual(
      await win.read("[...document.querySelectorAll('#totals tr.strong')].map((tr) => [...tr.cells].map((td) => td.textContent))"),
      [['Gesamt', '120,00 €']],
    );
  },
);

windowTest(
  'preview errors mark their fields and sender errors show the banner',
  {
    ...answersWithSettings(),
    preview: {
      value: {
        computed: { lines: [], totals: [] },
        errors: [
          { field: 'lines.0.quantity', message: 'Menge fehlt' },
          { field: 'sender.iban', message: 'IBAN fehlt' },
        ],
        pages: [],
      },
    },
  },
  async (win) => {
    await win.waitFor("document.querySelector('#sender-error').checkVisibility()", 'sender error banner visible');
    assert.equal(await win.text('#sender-error-text'), 'IBAN fehlt');
    const quantity = `document.querySelector('[data-field="lines.0.quantity"]')`;
    assert.equal(await win.read(`${quantity}.classList.contains('invalid')`), true);
    assert.equal(await win.read(`${quantity}.parentElement.querySelector('.msg').textContent`), 'Menge fehlt');
  },
);

windowTest(
  'a newer preview stays when an older answer lands last',
  { ...answersWithSettings(), preview: [EMPTY_PREVIEW, { hold: true }, { hold: true }] },
  async (win) => {
    await win.waitForCall('preview');
    await win.type('[data-field="lines.0.description"]', 'A');
    await win.waitForCall('preview', (a) => a.draft.lines[0]?.description === 'A');
    await win.type('[data-field="lines.0.description"]', 'AB');
    await win.waitForCall('preview', (a) => a.draft.lines[0]?.description === 'AB');
    await win.release('preview', 3, withTotal('Neu'));
    await win.waitFor("document.querySelector('#totals td')?.textContent === 'Neu'", 'the newer preview shown');
    await win.release('preview', 2, withTotal('Alt'));
    assert.equal(await win.read("document.querySelector('#totals td').textContent"), 'Neu');
  },
);
