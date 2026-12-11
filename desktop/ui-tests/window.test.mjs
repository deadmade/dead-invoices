import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answersWithSettings, openWindow } from './window.mjs';

const THROW_BOOM = "setTimeout(() => { throw new Error('boom') }); 1";

test('reports a command with no answer', async () => {
  const win = await openWindow({ ...answersWithSettings(), customers: undefined });
  await win.waitForCall('new_draft');
  const problems = await win.close();
  assert.ok(problems.includes('no fake answer for customers'), problems.join('\n'));
});

test('reports an unexpected page error, and an expected one that never came', async () => {
  let win = await openWindow(answersWithSettings());
  await win.read(THROW_BOOM);
  await win.read('new Promise((r) => setTimeout(r, 10))');
  assert.match((await win.close()).join('\n'), /page error: .*boom/);

  win = await openWindow(answersWithSettings());
  win.expectPageError('boom');
  await win.read(THROW_BOOM);
  await win.read('new Promise((r) => setTimeout(r, 10))');
  assert.doesNotMatch((await win.close()).join('\n'), /boom/);

  win = await openWindow(answersWithSettings());
  win.expectPageError('never');
  assert.deepEqual(await win.close(), ['expected page error not seen: never']);
});

test('type replaces and clears the text and fires input', async () => {
  const answers = answersWithSettings();
  answers.new_draft.value.customer.address = 'Altstr. 9';
  const win = await openWindow(answers);
  await win.waitForCall('preview');
  await win.type('#customer-address', 'A');
  await win.type('#customer-address', 'Hauptstr. 1');
  assert.equal(await win.value('#customer-address'), 'Hauptstr. 1');
  await win.waitForCall('preview', (a) => a.draft.customer.address === 'Hauptstr. 1');
  await win.type('#customer-address', '');
  assert.equal(await win.value('#customer-address'), '');
  await win.waitForCall('preview', (a) => a.draft.customer.address === '');
  assert.deepEqual(await win.close(), []);
});

test('click does what a real click does', async () => {
  const win = await openWindow({ ...answersWithSettings(), load_settings: { value: null } });
  await win.waitFor("document.querySelector('#settings-dialog').open", 'Settings dialog open');
  await win.click('#new-invoice');
  assert.deepEqual(await win.calls('new_draft'), []);
  await win.read("document.querySelector('#s-street').focus(); true");
  await win.click('#s-name');
  assert.equal(await win.read('document.activeElement.id'), 's-name');
  assert.deepEqual(await win.close(), []);
});

test('release answers a held call by its number', async () => {
  const answers = answersWithSettings();
  answers.preview = [{ hold: true }, answers.preview];
  const win = await openWindow(answers);
  await win.waitForCall('preview');
  await win.release('preview', 1, { error: 'Bitte X' });
  await win.waitFor("document.querySelector('#note').textContent !== ''", 'note shown');
  assert.equal(await win.text('#note'), 'Bitte X');
  assert.deepEqual(await win.close(), []);
});
