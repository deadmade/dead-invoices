import assert from 'node:assert/strict';
import { answersWithSettings, windowTest } from './window.mjs';

const CUSTOMERS = [
  { name: 'Müller GmbH', address: 'Hauptstr. 1\n12345 Berlin', customer_number: 'K-1' },
  { name: 'Meyer AG', address: 'Ringstr. 5\n50667 Köln', customer_number: 'K-2' },
  { name: 'Braun', address: 'Am Markt 3\n80331 München', customer_number: 'K-3' },
];
const answers = { ...answersWithSettings(), customers: { value: CUSTOMERS } };

// Types "m" into the name field, which lists Müller GmbH and Meyer AG.
async function typeM(win) {
  await win.waitForCall('preview');
  await win.type('#customer-name', 'm');
}

const listHidden = (win) => win.read("document.querySelector('#customer-list').hidden");
const activeOption = (win) => win.read("document.querySelector('#customer-name').getAttribute('aria-activedescendant')");
const fields = (win) => win.read("['#customer-name', '#customer-address', '#customer-number'].map((s) => document.querySelector(s).value)");
const customerSent = (win, customer) => win.waitForCall('preview', (a) => a.draft.customer.name === customer.name);

windowTest('typing part of a name lists the matching customers', answers, async (win) => {
  await typeM(win);
  assert.deepEqual(
    await win.read("[...document.querySelectorAll('#customer-list:not([hidden]) [role=\"option\"]')].map((o) => [o.firstChild.textContent, o.querySelector('small').textContent])"),
    [
      ['Müller GmbH', 'Hauptstr. 1'],
      ['Meyer AG', 'Ringstr. 5'],
    ],
  );
  assert.equal(await win.read("document.querySelector('#customer-name').getAttribute('aria-expanded')"), 'true');
});

// Three entries, so a step up and a step down land on different ones.
windowTest('ArrowDown and ArrowUp move the highlight and wrap', answers, async (win) => {
  await win.waitForCall('preview');
  await win.type('#customer-name', 'r');
  assert.equal(await win.read("document.querySelectorAll('#customer-list:not([hidden]) [role=\"option\"]').length"), 3);
  await win.key('ArrowDown');
  await win.key('ArrowDown');
  await win.key('ArrowUp');
  assert.equal(await activeOption(win), 'customer-0');
  await win.key('ArrowUp');
  assert.equal(await activeOption(win), 'customer-2');
});

windowTest('Enter picks the highlighted customer into all three fields', answers, async (win) => {
  await typeM(win);
  await win.key('ArrowDown');
  await win.key('Enter');
  assert.deepEqual(await fields(win), ['Müller GmbH', 'Hauptstr. 1\n12345 Berlin', 'K-1']);
  assert.equal(await listHidden(win), true);
  const { args } = await customerSent(win, CUSTOMERS[0]);
  assert.deepEqual(args.draft.customer, CUSTOMERS[0]);
});

windowTest('Escape closes the list and keeps the text', answers, async (win) => {
  await typeM(win);
  assert.equal(await listHidden(win), false);
  await win.key('Escape');
  assert.equal(await listHidden(win), true);
  assert.equal(await win.value('#customer-name'), 'm');
});

// A real mouse: the list's mousedown keeps the focus in the field, so its blur doesn't hide the list first.
windowTest('a click on an entry picks it', answers, async (win) => {
  await typeM(win);
  await win.click('#customer-1');
  assert.deepEqual(await fields(win), ['Meyer AG', 'Ringstr. 5\n50667 Köln', 'K-2']);
  const { args } = await customerSent(win, CUSTOMERS[1]);
  assert.deepEqual(args.draft.customer, CUSTOMERS[1]);
});

windowTest('leaving the field hides the list', answers, async (win) => {
  await typeM(win);
  assert.equal(await listHidden(win), false);
  await win.key('Tab');
  assert.equal(await listHidden(win), true);
});

windowTest(
  'the list shows at most eight customers',
  {
    ...answersWithSettings(),
    customers: { value: Array.from({ length: 9 }, (_, i) => ({ name: `Kunde ${i + 1}`, address: 'Am Markt 3\n80331 München', customer_number: `K-${i + 1}` })) },
  },
  async (win) => {
    await win.waitForCall('preview');
    await win.type('#customer-name', 'kunde');
    assert.deepEqual(
      await win.read("[...document.querySelectorAll('#customer-list:not([hidden]) [role=\"option\"]')].map((o) => o.firstChild.textContent)"),
      ['Kunde 1', 'Kunde 2', 'Kunde 3', 'Kunde 4', 'Kunde 5', 'Kunde 6', 'Kunde 7', 'Kunde 8'],
    );
  },
);
