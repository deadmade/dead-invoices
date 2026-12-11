import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

test('click focuses its target and cannot reach past an open modal', async () => {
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

// A fixture test outside the glob, run by its own node --test: its fn passes, so only the window's problems can fail it.
test('windowTest fails on the window\'s problems and prints the page console', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dead-invoices-fixture-'));
  try {
    const fixture = join(dir, 'fixture.mjs');
    writeFileSync(
      fixture,
      `import { answersWithSettings, windowTest } from ${JSON.stringify(new URL('./window.mjs', import.meta.url).href)};
windowTest('no answer for customers', { ...answersWithSettings(), customers: undefined }, async (win) => {
  await win.waitFor("document.querySelector('#note').textContent === 'Interner Fehler'", 'the note');
});
`,
    );
    // The parent's NODE_TEST_CONTEXT would make the child report in the parent's wire format.
    const run = spawnSync(process.execPath, ['--test', fixture], { encoding: 'utf8', env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
    const output = run.stdout + run.stderr;
    assert.notEqual(run.status, 0, output);
    assert.match(output, /^\s*no fake answer for customers$/m);
    assert.match(output, /page error: no fake answer for customers/);
    assert.match(output, /page console:/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
