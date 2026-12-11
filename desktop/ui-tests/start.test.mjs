import assert from 'node:assert/strict';
import { answersWithSettings, windowTest } from './window.mjs';

windowTest('starts with Settings: loads a new Draft with one empty line item', answersWithSettings(), async (win) => {
  await win.waitForCall('new_draft');
  assert.equal(await win.value('#invoice-number'), 'RE-2026-001');
  assert.equal(await win.read("document.querySelectorAll('#lines tbody tr').length"), 1);
  assert.equal(await win.read("document.querySelector('#settings-dialog').open"), false);
});

windowTest('the invoice has no Leistungsdatum field', answersWithSettings(), async (win) => {
  await win.waitForCall('new_draft');
  assert.equal(await win.read("document.querySelectorAll('#invoice input[type=date]').length"), 1);
  assert.doesNotMatch(await win.text('#invoice'), /Leistungs|bis \(optional\)/);
});

windowTest('the invoice has no Kundennummer field', answersWithSettings(), async (win) => {
  await win.waitForCall('new_draft');
  assert.equal(await win.read("document.querySelectorAll('#invoice [data-field^=\"customer.\"]').length"), 2);
  assert.doesNotMatch(await win.text('#invoice'), /Kundennummer/);
});

windowTest(
  'starts without Settings: Escape after a click neither cancels nor closes the dialog',
  { ...answersWithSettings(), load_settings: { value: null } },
  async (win) => {
    await win.waitFor("document.querySelector('#settings-dialog').open", 'Settings dialog open');
    assert.equal(await win.read("document.querySelector('#s-cancel').hidden"), true);
    await win.click('#s-name');
    await win.read(
      "window.closeCount = 0; document.querySelector('#settings-dialog').addEventListener('close', () => window.closeCount++); true",
    );
    await win.key('Escape');
    assert.equal(await win.read("document.querySelector('#settings-dialog').open"), true);
    assert.equal(await win.read('window.closeCount'), 0);
    assert.deepEqual(await win.calls('new_draft'), []);
  },
);

windowTest(
  'starts without Settings: the dialog opens again when it gets closed',
  { ...answersWithSettings(), load_settings: { value: null } },
  async (win) => {
    await win.waitFor("document.querySelector('#settings-dialog').open", 'Settings dialog open');
    await win.read("document.querySelector('#settings-dialog').close(); true");
    await win.waitFor("document.querySelector('#settings-dialog').open", 'Settings dialog open again');
  },
);

windowTest(
  'an app message is shown as it is',
  { ...answersWithSettings(), new_draft: { error: 'Bitte zuerst die Einstellungen speichern.' } },
  async (win) => {
    await win.waitFor("document.querySelector('#note').textContent !== ''", 'note shown');
    assert.equal(await win.text('#note'), 'Bitte zuerst die Einstellungen speichern.');
    assert.equal(await win.read("document.querySelector('#note').classList.contains('error')"), true);
  },
);

windowTest(
  'any other rejection reads Interner Fehler',
  { ...answersWithSettings(), new_draft: { error: 'invalid type: null' } },
  async (win) => {
    win.expectPageError('invalid type: null');
    await win.waitFor("document.querySelector('#note').textContent !== ''", 'note shown');
    assert.equal(await win.text('#note'), 'Interner Fehler');
  },
);
