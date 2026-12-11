import assert from 'node:assert/strict';
import { answersWithSettings, windowTest } from './window.mjs';

const UNITS = ['Std.', 'Stück', 'Pauschal', 'km'];
const UNIT = '[data-field="lines.0.unit"]';
// The options' ids follow the shown list, so this holds while all four are shown.
const option = (unit) => `#unit-${UNITS.indexOf(unit)}`;
const shown = (win) => win.read(`[...document.querySelectorAll('#unit-list:not([hidden]) [role="option"]')].map((o) => o.textContent)`);
const focused = (win, selector) => win.read(`document.activeElement === document.querySelector(${JSON.stringify(selector)})`);
const unitSent = (win, unit) => win.waitForCall('preview', (a) => a.draft.lines[0]?.unit === unit);

windowTest('after a pick, a click into the field offers all units again', answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  await win.click(UNIT);
  assert.deepEqual(await shown(win), UNITS);
  await win.click(option('Pauschal'));
  assert.equal(await win.value(UNIT), 'Pauschal');
  await unitSent(win, 'Pauschal');
  assert.deepEqual(await shown(win), []);
  assert.equal(await focused(win, UNIT), true, 'the focus stays in the field');
  await win.key('Tab');
  await win.click(UNIT);
  assert.deepEqual(await shown(win), UNITS);
  await win.click(option('Std.'));
  assert.equal(await win.value(UNIT), 'Std.');
  await unitSent(win, 'Std.');
});

windowTest('a click into the focused field reopens the list after a pick or Escape', answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  await win.click(UNIT);
  await win.click(option('Std.'));
  assert.deepEqual(await shown(win), []);
  await win.click(UNIT);
  assert.deepEqual(await shown(win), UNITS);
  await win.key('Escape');
  assert.deepEqual(await shown(win), []);
  assert.equal(await focused(win, UNIT), true, 'the focus stays after Escape');
  await win.click(UNIT);
  assert.deepEqual(await shown(win), UNITS);
});

windowTest('typing filters, and a bare Enter keeps the text and the list', answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  await win.type(UNIT, 'k');
  assert.deepEqual(await shown(win), ['Stück', 'km']);
  await win.key('Enter');
  assert.equal(await win.value(UNIT), 'k');
  assert.deepEqual(await shown(win), ['Stück', 'km']);
});

windowTest('arrow keys wrap and Enter picks', answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  await win.type(UNIT, 'k');
  assert.deepEqual(await shown(win), ['Stück', 'km']);
  await win.key('ArrowDown');
  await win.key('ArrowDown');
  await win.key('Enter');
  assert.equal(await win.value(UNIT), 'km');
  await unitSent(win, 'km');
  await win.type(UNIT, '');
  assert.deepEqual(await shown(win), UNITS);
  // From no highlight, ArrowUp wraps to the last unit, then moves up.
  await win.key('ArrowUp');
  await win.key('ArrowUp');
  await win.key('Enter');
  assert.equal(await win.value(UNIT), 'Pauschal');
  await win.type(UNIT, '');
  for (let n = 0; n < 5; n++) await win.key('ArrowDown');
  await win.key('Enter');
  assert.equal(await win.value(UNIT), 'Std.');
});

windowTest('free text stays and a text with no match shows no list', answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  await win.type(UNIT, 'Personentage');
  await unitSent(win, 'Personentage');
  assert.deepEqual(await shown(win), []);
});

windowTest('leaving the field closes the list', answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  await win.click(UNIT);
  assert.deepEqual(await shown(win), UNITS);
  await win.key('Tab');
  assert.equal(await win.read(`document.querySelector('#unit-list').hidden`), true);
  assert.equal(await win.read(`document.querySelector(${JSON.stringify(UNIT)}).getAttribute('aria-expanded')`), 'false');
});

// A long invoice: the Einheit field of line item 13 sits just above the bottom edge of the scrolled form.
windowTest('near the bottom of a long invoice the list opens fully in view', answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  const unitField = '[data-field="lines.13.unit"]';
  for (let n = 0; n < 14; n++) await win.type(`[data-field="lines.${n}.description"]`, `Position ${n}`);
  const { gap, more } = await win.read(`{
    const form = document.querySelector('#invoice');
    const field = document.querySelector(${JSON.stringify(unitField)});
    form.scrollTop += field.getBoundingClientRect().bottom - form.getBoundingClientRect().bottom + 10;
    const gap = form.getBoundingClientRect().bottom - field.getBoundingClientRect().bottom;
    ({ gap, more: form.scrollTop + form.clientHeight < form.scrollHeight });
  }`);
  assert.ok(gap > 0 && gap < 30 && more, `setup: the field sits near the bottom edge with more to scroll (gap ${gap}, more ${more})`);
  await win.read(`document.querySelector(${JSON.stringify(unitField)}).focus({ preventScroll: true }); true`);
  assert.deepEqual(await shown(win), UNITS);
  assert.equal(
    await win.read(`{
      const list = document.querySelector('#unit-list').getBoundingClientRect();
      const box = document.querySelector('#invoice').getBoundingClientRect();
      list.top >= box.top - 1 && list.bottom <= box.bottom + 1;
    }`),
    true,
    'the list opens fully in view',
  );
});

// Picking from a filtered list that fits must not scroll the form for the full list it closes.
windowTest('a pick from a filtered list leaves the form where it was', answersWithSettings(), async (win) => {
  await win.waitForCall('preview');
  const unitField = '[data-field="lines.12.unit"]';
  for (let n = 0; n < 14; n++) await win.type(`[data-field="lines.${n}.description"]`, `Position ${n}`);
  await win.type(unitField, 'P');
  const { before, more } = await win.read(`{
    const form = document.querySelector('#invoice');
    form.scrollTop += document.querySelector(${JSON.stringify(unitField)}).getBoundingClientRect().bottom - form.getBoundingClientRect().bottom + 40;
    ({ before: form.scrollTop, more: form.scrollTop + form.clientHeight < form.scrollHeight });
  }`);
  const inView = await win.read(
    `document.querySelector('#unit-list [role="option"]').getBoundingClientRect().bottom <= document.querySelector('#invoice').getBoundingClientRect().bottom`,
  );
  assert.deepEqual([await shown(win), inView, more], [['Pauschal'], true, true], 'setup: only Pauschal is listed, in view, with more to scroll');
  await win.click('#unit-list [role="option"]');
  assert.deepEqual(
    [await win.value(unitField), await win.read(`document.querySelector('#invoice').scrollTop`)],
    ['Pauschal', before],
    'the pick lands and the form stays where it was',
  );
});
