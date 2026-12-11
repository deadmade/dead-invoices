import assert from 'node:assert/strict';
import { answersWithSettings, windowTest } from './window.mjs';

const EMPTY_PREVIEW = answersWithSettings().preview;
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

// Rust skips the cleared line item, so its two computed lines belong to A and C.
windowTest(
  'a cleared line item between two others shows no total, and the next one gets its own',
  {
    ...answersWithSettings(),
    preview: { value: { computed: { lines: [{ total: '10,00 €' }, { total: '30,00 €' }], totals: [] }, errors: [], pages: [] } },
  },
  async (win) => {
    await win.waitForCall('preview');
    await win.type('[data-field="lines.0.description"]', 'A');
    await win.type('[data-field="lines.1.description"]', 'B');
    await win.type('[data-field="lines.2.description"]', 'C');
    await win.waitForCall('preview', (a) => a.draft.lines.map((l) => l.description).join() === 'A,B,C');
    await win.type('[data-field="lines.1.description"]', '');
    await win.waitForCall('preview', (a) => a.draft.lines.map((l) => l.description).join() === 'A,,C');
    await win.waitFor(
      `[...document.querySelectorAll('#lines .total')].map((o) => o.value).join('|') === '10,00 €||30,00 €|'`,
      'the totals of A and C',
    );
  },
);

windowTest(
  'the preview shows its pages, line totals and totals rows',
  {
    ...answersWithSettings(),
    preview: [
      EMPTY_PREVIEW,
      {
        value: {
          computed: { lines: [{ total: '120,00 €' }], totals: [{ label: 'Gesamt', amount: '120,00 €', strong: true }] },
          errors: [],
          pages: ['<svg id="page-1"></svg>', '<svg id="page-2"></svg>'],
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
    assert.deepEqual(await win.read("[...document.querySelectorAll('#preview .page > svg')].map((svg) => svg.id)"), ['page-1', 'page-2']);
  },
);

windowTest(
  'preview errors mark their fields, one with no field shows as a note, and sender errors show the banner',
  {
    ...answersWithSettings(),
    preview: {
      value: {
        computed: { lines: [], totals: [] },
        errors: [
          { field: 'lines.0.quantity', message: 'Menge fehlt' },
          { field: 'lines.0.quantity', message: 'Menge zu groß' },
          { field: 'lines.9.unit_price', message: 'Preis fehlt' }, // a line item the form doesn't have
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
    assert.equal(await win.read(`${quantity}.parentElement.querySelector('.msg').textContent`), 'Menge fehlt · Menge zu groß');
    assert.equal(await win.text('#note'), 'Preis fehlt');
    assert.equal(await win.read("document.querySelector('#note').classList.contains('error')"), true);
  },
);

windowTest(
  'a newer preview stays when an older answer or error lands last',
  { ...answersWithSettings(), preview: [EMPTY_PREVIEW, { hold: true }, { hold: true }, { hold: true }] },
  async (win) => {
    await win.waitForCall('preview');
    for (const text of ['A', 'AB', 'ABC']) {
      await win.type('[data-field="lines.0.description"]', text);
      await win.waitForCall('preview', (a) => a.draft.lines[0]?.description === text);
    }
    await win.release('preview', 4, withTotal('Neu'));
    await win.waitFor("document.querySelector('#totals td')?.textContent === 'Neu'", 'the newer preview shown');
    await win.release('preview', 2, withTotal('Alt'));
    await win.release('preview', 3, { error: 'Bitte X' });
    assert.equal(await win.read("document.querySelector('#totals td').textContent"), 'Neu');
    assert.equal(await win.text('#note'), '');
  },
);

const LONG_DESCRIPTION =
  'Zeile 1\nZeile 2\nZeile 3\nZeile 4\nZeile 5\nEin langer Satz, der in der schmalen Spalte mehrmals umbricht und so noch mehr Zeilen braucht.';
const box = (i) => `document.querySelector('[data-field="lines.${i}.description"]')`;
const showsAll = (win, i) => win.read(`${box(i)}.scrollHeight <= ${box(i)}.clientHeight`);
const withLines = (...descriptions) => {
  const answers = answersWithSettings();
  answers.new_draft.value.lines = descriptions.map((description) => ({ description, quantity: '1', unit: 'Std.', unit_price: '80,00' }));
  return answers;
};

windowTest("a line item's Beschreibung grows with its text and shrinks back", answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  const empty = await win.read(`${box(0)}.clientHeight`);
  await win.type('[data-field="lines.0.description"]', LONG_DESCRIPTION);
  assert.equal(await showsAll(win, 0), true);
  await win.type('[data-field="lines.0.description"]', 'A');
  assert.equal(await win.read(`${box(0)}.clientHeight`), empty);
});

windowTest("a loaded line item's Beschreibung shows its whole text", withLines(LONG_DESCRIPTION), async (win) => {
  await win.waitForCall('preview');
  assert.equal(await showsAll(win, 0), true);
});

windowTest("a moved line item's Beschreibung still shows its whole text", withLines(LONG_DESCRIPTION, 'B'), async (win) => {
  await win.waitForCall('preview');
  await win.click('#lines tr[data-index="0"] button[data-action="1"]');
  await win.waitFor(`${box(1)}.value.startsWith('Zeile 1')`, 'the long line item moved down');
  assert.equal(await showsAll(win, 1), true);
});

// A wide total widens the Gesamt column and so narrows the Beschreibung column, with no window resize.
windowTest(
  "a line item's Beschreibung refits when its column gets narrower",
  {
    ...answersWithSettings(),
    preview: { value: { computed: { lines: [{ total: '12.345.678,00 €' }], totals: [] }, errors: [], pages: [] } },
  },
  async (win) => {
    await win.waitForCall('preview');
    // Many short words fill every line, so a narrower column must wrap them onto more lines.
    await win.type('[data-field="lines.0.description"]', 'ab '.repeat(100));
    await win.waitFor(`document.querySelector('#lines tr[data-index="0"] .total').value === '12.345.678,00 €'`, 'the wide total');
    await win.waitFor(`${box(0)}.scrollHeight <= ${box(0)}.clientHeight`, 'line item 0 refitted to its narrower column');
  },
);
