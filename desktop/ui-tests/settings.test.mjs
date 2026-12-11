import assert from 'node:assert/strict';
import { answersWithSettings, windowTest } from './window.mjs';

const withoutSettingsAnswers = { ...answersWithSettings(), load_settings: { value: null } };

const settingsOpen = (win) => win.waitFor("document.querySelector('#settings-dialog').open", 'Settings open');
const settingsClosed = (win) => win.waitFor("!document.querySelector('#settings-dialog').open", 'Settings closed');
const vatIdHidden = (win) => win.read("document.querySelector('#s-vat-id').parentElement.hidden");

async function openFromToolbar(win) {
  await win.waitForCall('preview');
  await win.click('#open-settings');
  await settingsOpen(win);
}

// Clicks Speichern and returns the marked fields with their messages, once the form shows its note.
async function saveMarked(win) {
  await win.click('#s-save');
  await win.waitFor("document.querySelector('#settings-msg').textContent === 'Bitte die markierten Felder ausfüllen.'", 'the fields marked');
  return win.read("[...document.querySelectorAll('#settings-form .invalid')].map((el) => [el.id, el.parentElement.querySelector('.msg').textContent])");
}

windowTest('empty required fields are marked and the first is focused', withoutSettingsAnswers, async (win) => {
  await settingsOpen(win);
  assert.deepEqual(await saveMarked(win), [
    ['s-name', 'Bitte Name eingeben'],
    ['s-street', 'Bitte Straße eingeben'],
    ['s-zip-city', 'Bitte PLZ und Ort eingeben'],
    ['s-iban', 'Bitte IBAN eingeben'],
    ['s-tax-number', 'Bitte Steuernummer eingeben'],
  ]);
  assert.equal(await win.read('document.activeElement.id'), 's-name');
  assert.deepEqual(await win.calls('save_settings'), []);
});

// A stored USt-IdNr doesn't count for a Kleinunternehmer.
const smallBusinessAnswers = answersWithSettings();
Object.assign(smallBusinessAnswers.load_settings.value.sender, { tax_number: '', vat_id: 'DE123456789' });

windowTest('a Kleinunternehmer is asked only for the Steuernummer', smallBusinessAnswers, async (win) => {
  await openFromToolbar(win);
  assert.equal(await win.read("document.querySelector('#s-tax-small-business').checked"), true);
  assert.equal(await vatIdHidden(win), true);
  assert.deepEqual(await saveMarked(win), [['s-tax-number', 'Bitte Steuernummer eingeben']]);
  assert.deepEqual(await win.calls('save_settings'), []);
});

windowTest('with 19 % either tax number is enough', answersWithSettings(), async (win) => {
  await openFromToolbar(win);
  assert.equal(await vatIdHidden(win), true);
  await win.click('#s-tax-vat19');
  assert.equal(await vatIdHidden(win), false);
  await win.type('#s-tax-number', '');
  assert.deepEqual(await saveMarked(win), [['s-tax-number', 'Bitte Steuernummer oder USt-IdNr eingeben']]);
  await win.type('#s-vat-id', 'DE123456789');
  await win.click('#s-save');
  const { args } = await win.waitForCall('save_settings');
  assert.deepEqual([args.settings.tax_mode, args.settings.sender.tax_number, args.settings.sender.vat_id], ['vat19', '', 'DE123456789']);
  await settingsClosed(win);
});

windowTest('payment days must be whole days', answersWithSettings(), async (win) => {
  await openFromToolbar(win);
  await win.type('#s-payment-days', '7.5');
  assert.deepEqual(await saveMarked(win), [['s-payment-days', 'Bitte ganze Tage eingeben']]);
  assert.deepEqual(await win.calls('save_settings'), []);
});

windowTest('first save closes the dialog and loads a new Draft', withoutSettingsAnswers, async (win) => {
  await settingsOpen(win);
  const typed = { name: 'Erika Muster', street: 'Hauptstr. 1', zip_city: '12345 Berlin', iban: 'DE02120300000000202051', tax_number: '12/345/67890' };
  for (const [id, text] of [['#s-name', typed.name], ['#s-street', typed.street], ['#s-zip-city', typed.zip_city], ['#s-iban', typed.iban], ['#s-tax-number', typed.tax_number]]) {
    await win.type(id, text);
  }
  await win.click('#s-save');
  await win.waitForCall('new_draft');
  const [{ args }] = await win.calls('save_settings');
  assert.deepEqual(args, {
    settings: {
      sender: { phone: '', email: '', bank_holder: '', bic: '', bank_name: '', vat_id: '', ...typed },
      tax_mode: 'kleinunternehmer',
      payment_days: 7,
      next_invoice_number: '',
      output_folder: null,
      logo_name: null,
    },
  });
  assert.equal(await win.read("document.querySelector('#settings-dialog').open"), false);
});

windowTest(
  'a rejected save keeps the dialog open with the message',
  { ...answersWithSettings(), save_settings: { error: 'Fehler in der Datenbank C:\\Users\\x\\invoices.db: disk I/O error' } },
  async (win) => {
    await openFromToolbar(win);
    await win.click('#s-save');
    await win.waitFor("document.querySelector('#settings-msg').textContent !== ''", 'the message shown');
    assert.equal(await win.text('#settings-msg'), 'Fehler in der Datenbank C:\\Users\\x\\invoices.db: disk I/O error');
    assert.equal(await win.read("document.querySelector('#settings-dialog').open"), true);
  },
);

windowTest('an untouched invoice number takes the new next number; a typed one stays', answersWithSettings(), async (win) => {
  await openFromToolbar(win);
  await win.type('#s-next-number', 'RE-2026-010');
  await win.click('#s-save');
  await win.waitFor("document.querySelector('#invoice-number').value === 'RE-2026-010'", 'the new next number in the form');
  await win.waitForCall('preview', (a) => a.draft.invoice_number === 'RE-2026-010');
  await win.type('#invoice-number', 'RE-2026-050');
  await win.click('#open-settings');
  await settingsOpen(win);
  await win.type('#s-next-number', 'RE-2026-020');
  await win.click('#s-save');
  await win.waitForCall('save_settings', (a) => a.settings.next_invoice_number === 'RE-2026-020');
  await settingsClosed(win);
  assert.equal(await win.value('#invoice-number'), 'RE-2026-050');
});

windowTest('Abbrechen closes the optional dialog', answersWithSettings(), async (win) => {
  await openFromToolbar(win);
  assert.equal(await win.read("document.querySelector('#s-cancel').hidden"), false);
  await win.click('#s-cancel');
  await settingsClosed(win);
  assert.deepEqual(await win.calls('save_settings'), []);
});
