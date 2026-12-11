const { invoke } = window.__TAURI__.core;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

let draft = null; // the Draft in the form
let editing = null; // number of the printed invoice being edited; null for a new invoice
let previewTimer;
let previewSent = 0;
let previewShown = 0;
let customers = []; // the name suggestions, from customers()
let shownCustomers = []; // the customers in the list under the name field
let highlighted = -1; // index in shownCustomers of the entry ArrowDown/ArrowUp marked
let dialogSettings = null; // the Settings loaded when the dialog opened
let dialogNextNumber = ''; // next_invoice_number as the dialog loaded it, before the form edits dialogSettings
let settingsRequired = false; // no Settings saved yet: the dialog can't be dismissed

// The first words of every message a command can reject with; anything else (serde, Tauri, OS) is an internal error (D29).
const APP_MESSAGES = ['Bitte ', 'Das Logo ', 'Der Speicherort ', 'Die PDF ', 'Die Rechnung ', 'Fehler in der Datenbank '];

function errorText(error) {
  const text = String(error);
  if (APP_MESSAGES.some((start) => text.startsWith(start))) return text;
  console.error(error);
  return 'Interner Fehler';
}

function showNote(text, isError = false) {
  $('#note').textContent = text;
  $('#note').classList.toggle('error', isError);
}

const showError = (error) => showNote(errorText(error), true);

// D25: the only way to ask a yes/no question.
function ask(text, yesLabel) {
  const dialog = $('#ask');
  $('#ask-text').textContent = text;
  $('#ask-yes').textContent = yesLabel;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
  });
}

// ---- The invoice form ----

const isEmptyLine = (l) => [l.description, l.quantity, l.unit, l.unit_price].every((f) => !f.trim());

function keepEmptyLineAtEnd() {
  if (draft.lines.length && isEmptyLine(draft.lines.at(-1))) return false;
  draft.lines.push({ description: '', quantity: '', unit: '', unit_price: '' });
  return true;
}

// The draft as sent to Rust: without the empty lines at the end, so the indices of the others stay.
function sentDraft() {
  const lines = draft.lines.slice();
  while (lines.length && isEmptyLine(lines.at(-1))) lines.pop();
  return { ...draft, lines };
}

function lineTools(td, i) {
  const count = draft.lines.length;
  td.replaceChildren();
  if (i === count - 1) return; // the empty line at the end has no tools
  for (const [label, title, action, disabled] of [
    ['↑', 'Nach oben', '-1', i === 0],
    ['↓', 'Nach unten', '1', i === count - 2],
    ['✕', 'Entfernen', 'remove', false],
  ]) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: label, title, disabled });
    button.dataset.action = action;
    td.append(button);
  }
}

function lineRow(line, i) {
  const tr = document.createElement('tr');
  tr.dataset.index = i;
  const cell = (el) => {
    const td = document.createElement('td');
    td.append(el, Object.assign(document.createElement('small'), { className: 'msg' }));
    tr.append(td);
    return el;
  };
  const input = (name, tag = 'input') => {
    const el = document.createElement(tag);
    el.dataset.field = `lines.${i}.${name}`;
    el.value = line[name];
    return cell(el);
  };
  input('description', 'textarea').rows = 2;
  input('quantity').inputMode = 'decimal';
  const unit = input('unit');
  for (const [name, value] of [['role', 'combobox'], ['aria-autocomplete', 'list'], ['aria-controls', 'unit-list'], ['aria-expanded', 'false']]) {
    unit.setAttribute(name, value);
  }
  input('unit_price').inputMode = 'decimal';
  cell(document.createElement('output')).className = 'total';
  const tools = document.createElement('td');
  tools.className = 'tools';
  lineTools(tools, i);
  tr.append(tools);
  return tr;
}

// Grows a Beschreibung box to its text; 'auto' first lets it shrink back to its two rows.
function fitDescription(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = `${textarea.scrollHeight + textarea.offsetHeight - textarea.clientHeight}px`;
}

const fitDescriptions = () => $$('#lines textarea').forEach(fitDescription);

function renderLines() {
  keepEmptyLineAtEnd();
  $('#lines tbody').replaceChildren(...draft.lines.map(lineRow));
  fitDescriptions();
}

function fillForm() {
  renderLines();
  for (const el of $$('#invoice input[data-field], #invoice textarea[data-field]')) {
    el.value = el.dataset.field.split('.').reduce((o, k) => o[k], draft);
  }
  $('#totals tbody').replaceChildren();
  markErrors([]);
}

function schedulePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(runPreview, 300);
}

async function runPreview() {
  const seq = ++previewSent;
  try {
    const result = await invoke('preview', { draft: sentDraft(), editing });
    if (seq < previewShown) return; // a newer preview is already shown
    previewShown = seq;
    showPreview(result);
  } catch (error) {
    if (seq >= previewShown) showError(error);
  }
}

function showPreview({ computed, errors, pages }) {
  $('#preview').innerHTML = pages.map((svg) => `<div class="page">${svg}</div>`).join('');
  // Rust skips empty lines, so the computed lines follow the non-empty ones in order.
  const rows = $('#lines tbody').rows;
  let k = 0;
  draft.lines.forEach((line, i) => {
    const total = isEmptyLine(line) ? '' : (computed.lines[k++]?.total ?? '');
    if (rows[i]) rows[i].querySelector('.total').value = total;
  });
  $('#totals tbody').replaceChildren(
    ...computed.totals.map((row) => {
      const tr = document.createElement('tr');
      tr.classList.toggle('strong', row.strong);
      for (const text of [row.label, row.amount]) tr.append(Object.assign(document.createElement('td'), { textContent: text }));
      return tr;
    }),
  );
  markErrors(errors);
}

// Marks each error's field and returns the marked elements in order.
function markErrors(errors) {
  for (const el of $$('#invoice .invalid')) el.classList.remove('invalid');
  for (const msg of $$('#invoice .msg')) msg.textContent = '';
  const sender = errors.filter((e) => e.field.startsWith('sender.'));
  $('#sender-error').hidden = !sender.length;
  $('#sender-error-text').textContent = sender.map((e) => e.message).join(' ');
  const marked = sender.length ? [$('#sender-settings')] : [];
  for (const e of errors) {
    if (e.field.startsWith('sender.')) continue;
    const el = $(`#invoice [data-field="${e.field}"]`);
    if (!el) {
      showNote(e.message, true);
      continue;
    }
    el.classList.add('invalid');
    const msg = el.parentElement.querySelector(':scope > .msg');
    msg.textContent = [msg.textContent, e.message].filter(Boolean).join(' · ');
    marked.push(el);
  }
  return marked;
}

$('#invoice').addEventListener('submit', (event) => event.preventDefault());

$('#invoice').addEventListener('input', (event) => {
  const path = event.target.dataset.field;
  if (!path || !draft) return;
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => o[k], draft)[last] = event.target.value;
  if (path === 'customer.name') showCustomerList();
  if (last === 'unit' && event.detail !== 'picked') showUnitList(event.target);
  if (keys[0] === 'lines' && last === 'description') fitDescription(event.target);
  if (keys[0] === 'lines' && keepEmptyLineAtEnd()) {
    const body = $('#lines tbody');
    body.append(lineRow(draft.lines.at(-1), draft.lines.length - 1));
    [...body.rows].forEach((tr, i) => lineTools(tr.querySelector('.tools'), i));
  }
  schedulePreview();
});

// A narrower Beschreibung column (window size, a wide total, a scrollbar) wraps its texts onto more lines.
new ResizeObserver(fitDescriptions).observe($('#lines th'));

$('#lines tbody').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const i = Number(button.closest('tr').dataset.index);
  const lines = draft.lines;
  if (button.dataset.action === 'remove') {
    lines.splice(i, 1);
  } else {
    const j = i + Number(button.dataset.action);
    [lines[i], lines[j]] = [lines[j], lines[i]];
  }
  renderLines();
  schedulePreview();
});

// ---- Unit suggestions ----

const UNITS = ['Std.', 'Stück', 'Pauschal', 'km'];
const unitList = $('#unit-list'); // held here: renderLines drops the row the list sits in
let unitField = null; // the Einheit field the list is open under
let shownUnits = [];
let highlightedUnit = -1;

// A unit already in the field shows all units, so he can change it; the WebView's datalist offered only that one.
function showUnitList(field) {
  unitField = field;
  const typed = field.value.trim().toLowerCase();
  const all = !typed || UNITS.some((u) => u.toLowerCase() === typed);
  shownUnits = all ? UNITS : UNITS.filter((u) => u.toLowerCase().includes(typed));
  unitList.replaceChildren(
    ...shownUnits.map((u, i) => {
      const option = Object.assign(document.createElement('span'), { id: `unit-${i}`, textContent: u });
      option.setAttribute('role', 'option');
      return option;
    }),
  );
  field.parentElement.append(unitList);
  unitList.hidden = !shownUnits.length;
  // Near the bottom of the scrolled form the list would open out of view; the native popup never did.
  if (!unitList.hidden) unitList.scrollIntoView({ block: 'nearest' });
  field.setAttribute('aria-expanded', String(shownUnits.length > 0));
  highlightUnit(-1);
}

function hideUnitList() {
  shownUnits = [];
  unitList.hidden = true;
  unitField?.setAttribute('aria-expanded', 'false');
  highlightUnit(-1);
}

function highlightUnit(i) {
  highlightedUnit = i;
  for (const option of unitList.children) option.setAttribute('aria-selected', String(option.id === `unit-${i}`));
  if (i < 0) unitField?.removeAttribute('aria-activedescendant');
  else unitField.setAttribute('aria-activedescendant', `unit-${i}`);
}

function pickUnit(i) {
  unitField.value = shownUnits[i];
  // The form's input handler writes the draft; 'picked' keeps it from reopening (and scrolling to) the list.
  unitField.dispatchEvent(new CustomEvent('input', { bubbles: true, detail: 'picked' }));
  hideUnitList();
}

const isUnitField = (el) => el.dataset.field?.endsWith('.unit');

$('#lines tbody').addEventListener('focusin', (event) => {
  if (isUnitField(event.target)) showUnitList(event.target);
});

$('#lines tbody').addEventListener('focusout', (event) => {
  if (isUnitField(event.target)) hideUnitList();
});

// A click into the focused field opens the list again after a pick or Escape.
$('#lines tbody').addEventListener('click', (event) => {
  if (isUnitField(event.target) && unitList.hidden) showUnitList(event.target);
});

$('#lines tbody').addEventListener('keydown', (event) => {
  if (!isUnitField(event.target) || !shownUnits.length) return;
  const count = shownUnits.length;
  if (event.key === 'ArrowDown') highlightUnit((highlightedUnit + 1) % count);
  else if (event.key === 'ArrowUp') highlightUnit(highlightedUnit <= 0 ? count - 1 : highlightedUnit - 1);
  else if (event.key === 'Escape') hideUnitList();
  else if (event.key === 'Enter' && highlightedUnit >= 0) pickUnit(highlightedUnit);
  else return;
  event.preventDefault();
});

// Keeps the focus in the unit field, so its blur doesn't hide the list before the click lands.
unitList.addEventListener('mousedown', (event) => event.preventDefault());

unitList.addEventListener('click', (event) => {
  const option = event.target.closest('[role="option"]');
  if (option) pickUnit(Number(option.id.slice('unit-'.length)));
});

$('#add-line').addEventListener('click', () => {
  // The empty line at the end is the new position.
  if (!draft) return;
  $(`#lines [data-field="lines.${draft.lines.length - 1}.description"]`).focus();
});

function setEditing(number) {
  editing = number;
  $('#editing-banner').hidden = number === null;
  $('#editing-banner').textContent = number === null ? '' : `Bearbeitung von Rechnung ${number}`;
}

function showDraft(loaded, editingNumber) {
  draft = loaded;
  setEditing(editingNumber);
  fillForm();
  clearTimeout(previewTimer);
  runPreview();
}

async function newInvoice() {
  try {
    showDraft(await invoke('new_draft'), null);
  } catch (error) {
    showError(error);
  }
}

$('#new-invoice').addEventListener('click', () => {
  showNote('');
  newInvoice();
});

// ---- Drucken ----

$('#print').addEventListener('click', async () => {
  if (!draft) return;
  // The reply decides on `editing` and the form, so nothing may load another draft meanwhile.
  const buttons = ['#print', '#open-history', '#new-invoice', '#open-settings', '#sender-settings'].map($);
  for (const b of buttons) b.disabled = true;
  showNote('');
  const sent = sentDraft();
  try {
    let reply = await invoke('print_invoice', { draft: sent, editing, overwriteConfirmed: false });
    if (reply.kind === 'FileExists') {
      if (!(await ask(`${reply.path} gibt es schon. Ersetzen?`, 'Ersetzen'))) return;
      reply = await invoke('print_invoice', { draft: sent, editing, overwriteConfirmed: true });
    }
    switch (reply.kind) {
      case 'Invalid': {
        const [first] = markErrors(reply.errors);
        (first?.matches('table') ? first.querySelector('textarea') : first)?.focus();
        break;
      }
      case 'NumberTaken':
        showNote(`Die Nummer ${reply.invoice_number} ist schon vergeben. Bitte eine andere eingeben.`, true);
        $('#invoice-number').focus();
        break;
      case 'Printed':
        showNote(`Gedruckt: ${reply.path}${reply.opened ? '' : ' (konnte nicht geöffnet werden)'}`);
        loadCustomers();
        // Rust recorded the trimmed number in place of the edited one.
        if (editing === null) await newInvoice();
        else setEditing(sent.invoice_number.trim());
        break;
    }
  } catch (error) {
    showError(error);
  } finally {
    for (const b of buttons) b.disabled = false;
  }
});

// ---- Verlauf ----

function historyRow(entry) {
  const tr = document.createElement('tr');
  tr.dataset.number = entry.invoice_number;
  for (const text of [entry.invoice_number, entry.invoice_date, entry.customer_name, entry.total]) {
    tr.append(Object.assign(document.createElement('td'), { textContent: text }));
  }
  const tools = document.createElement('td');
  tools.className = 'tools';
  for (const [label, action] of [['Öffnen', 'open'], ['Kopieren', 'copy'], ['Löschen', 'delete']]) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
    button.dataset.action = action;
    tools.append(button);
  }
  tr.append(tools);
  return tr;
}

let historyEntries = []; // as history() returned them: newest printed first
let historySort = null; // { key, dir: 1 or -1 } of the clicked column; null keeps the printed order

const collator = new Intl.Collator('de', { numeric: true, sensitivity: 'accent' });
// 10.12.2026 → 20261210, so dates compare as text; a date that isn't in that form compares as it is.
const sortableDate = (text) => text.replace(/^(\d\d)\.(\d\d)\.(\d{4})$/, '$3$2$1');
const parseAmount = (text) => Number(text.replace(/[^\d,-]/g, '').replace(',', '.')); // "1.234,50 €" → 1234.5
const COMPARE_BY_COLUMN = {
  invoice_number: (a, b) => collator.compare(a.invoice_number, b.invoice_number),
  invoice_date: (a, b) => collator.compare(sortableDate(a.invoice_date), sortableDate(b.invoice_date)),
  customer_name: (a, b) => collator.compare(a.customer_name, b.customer_name),
  total: (a, b) => parseAmount(a.total) - parseAmount(b.total),
};

function renderHistory() {
  const query = $('#history-search').value.trim().toLowerCase();
  const shown = historyEntries.filter((e) =>
    [e.invoice_number, e.invoice_date, e.customer_name, e.total].some((f) => f.toLowerCase().includes(query)),
  );
  // sort() is stable and the direction only flips the sign, so equal values keep the printed order.
  if (historySort) shown.sort((a, b) => historySort.dir * COMPARE_BY_COLUMN[historySort.key](a, b));
  $('#history-empty').hidden = historyEntries.length > 0;
  $('#history-search').hidden = !historyEntries.length;
  $('#history-no-match').hidden = !historyEntries.length || shown.length > 0;
  $('#history-list').hidden = !shown.length;
  $('#history-list tbody').replaceChildren(...shown.map(historyRow));
  for (const button of $$('#history-list thead button')) {
    const dir = historySort?.key === button.dataset.sort ? historySort.dir : 0;
    if (dir) button.parentElement.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending');
    else button.parentElement.removeAttribute('aria-sort');
    button.lastChild.textContent = dir > 0 ? ' ▲' : dir < 0 ? ' ▼' : '';
  }
}

async function showHistory() {
  try {
    historyEntries = await invoke('history');
  } catch (error) {
    $('#history-msg').textContent = errorText(error);
    // No stale rows from the last opening.
    for (const id of ['#history-empty', '#history-search', '#history-no-match', '#history-list']) $(id).hidden = true;
    return;
  }
  renderHistory();
}

$('#open-history').addEventListener('click', async () => {
  $('#history-msg').textContent = '';
  $('#history-search').value = '';
  historySort = null;
  await showHistory();
  $('#history-dialog').showModal();
});

$('#history-search').addEventListener('input', renderHistory);
// Enter would submit the dialog's form and close the Verlauf.
$('#history-search').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') event.preventDefault();
});

$('#history-list thead').addEventListener('click', (event) => {
  const key = event.target.closest('button')?.dataset.sort;
  if (!key) return;
  historySort = { key, dir: historySort?.key === key ? -historySort.dir : 1 };
  renderHistory();
});

$('#history-list tbody').addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const number = button.closest('tr').dataset.number;
  const action = button.dataset.action;
  $('#history-msg').textContent = '';
  try {
    if (action === 'delete') {
      if (!(await ask(`Rechnung ${number} aus dem Verlauf löschen? Die PDF bleibt erhalten.`, 'Löschen'))) return;
      await invoke('delete_printed_invoice', { invoiceNumber: number });
      await showHistory();
      return;
    }
    const loaded = await invoke(action === 'open' ? 'load_printed_invoice' : 'copy_printed_invoice', { invoiceNumber: number });
    $('#history-dialog').close();
    showNote('');
    showDraft(loaded, action === 'open' ? number : null);
  } catch (error) {
    $('#history-msg').textContent = errorText(error);
    await showHistory(); // the entry may be gone
  }
});

// ---- Kunden ----

async function loadCustomers() {
  try {
    customers = await invoke('customers');
  } catch (error) {
    showError(error);
  }
}

// Typing only suggests; a customer's address and number reach the draft only when he picks the entry.
function showCustomerList() {
  const typed = $('#customer-name').value.trim().toLowerCase();
  shownCustomers = draft && typed ? customers.filter((c) => c.name.toLowerCase().includes(typed)).slice(0, 8) : [];
  $('#customer-list').replaceChildren(
    ...shownCustomers.map((c, i) => {
      const option = Object.assign(document.createElement('span'), { id: `customer-${i}`, textContent: c.name });
      option.setAttribute('role', 'option');
      option.append(Object.assign(document.createElement('small'), { textContent: c.address.split('\n')[0] }));
      return option;
    }),
  );
  $('#customer-list').hidden = !shownCustomers.length;
  $('#customer-name').setAttribute('aria-expanded', String(shownCustomers.length > 0));
  highlightCustomer(-1);
}

function hideCustomerList() {
  shownCustomers = [];
  $('#customer-list').hidden = true;
  $('#customer-name').setAttribute('aria-expanded', 'false');
  highlightCustomer(-1);
}

function highlightCustomer(i) {
  highlighted = i;
  for (const option of $('#customer-list').children) option.setAttribute('aria-selected', String(option.id === `customer-${i}`));
  if (i < 0) $('#customer-name').removeAttribute('aria-activedescendant');
  else $('#customer-name').setAttribute('aria-activedescendant', `customer-${i}`);
}

// He chose the customer, so all three fields take its values, replacing what is there.
function pickCustomer(i) {
  const { name, address, customer_number } = shownCustomers[i];
  draft.customer = { name, address, customer_number };
  for (const key of ['name', 'address', 'customer_number']) $(`#invoice [data-field="customer.${key}"]`).value = draft.customer[key];
  hideCustomerList();
  schedulePreview();
}

$('#customer-name').addEventListener('focus', showCustomerList);
$('#customer-name').addEventListener('blur', hideCustomerList);

$('#customer-name').addEventListener('keydown', (event) => {
  if (!shownCustomers.length) return;
  const count = shownCustomers.length;
  if (event.key === 'ArrowDown') highlightCustomer((highlighted + 1) % count);
  else if (event.key === 'ArrowUp') highlightCustomer(highlighted <= 0 ? count - 1 : highlighted - 1);
  else if (event.key === 'Escape') hideCustomerList();
  else if (event.key === 'Enter' && highlighted >= 0) pickCustomer(highlighted);
  else return;
  event.preventDefault();
});

// Keeps the focus in the name field, so its blur doesn't hide the list before the click lands.
$('#customer-list').addEventListener('mousedown', (event) => event.preventDefault());

$('#customer-list').addEventListener('click', (event) => {
  const option = event.target.closest('[role="option"]');
  if (option) pickCustomer(Number(option.id.slice('customer-'.length)));
});

// ---- Einstellungen ----

function showFolderAndLogo() {
  $('#s-folder').value = dialogSettings.output_folder ?? 'Desktop';
  $('#s-logo').value = dialogSettings.logo_name ?? 'Kein Logo';
}

async function openSettings() {
  let loaded, info;
  try {
    [loaded, info] = await Promise.all([invoke('load_settings'), invoke('app_info')]);
  } catch (error) {
    showError(error);
    return;
  }
  settingsRequired = !loaded;
  dialogSettings = loaded ?? {
    sender: {},
    tax_mode: 'kleinunternehmer',
    payment_days: 7,
    next_invoice_number: '',
    output_folder: null,
    logo_name: null,
  };
  dialogNextNumber = dialogSettings.next_invoice_number;
  for (const el of $$('#settings-form [data-key]')) el.value = dialogSettings.sender[el.dataset.key] ?? '';
  $(`#settings-form [name="tax_mode"][value="${dialogSettings.tax_mode}"]`).checked = true;
  showVatId();
  $('#s-next-number').value = dialogSettings.next_invoice_number;
  $('#s-payment-days').value = dialogSettings.payment_days;
  showFolderAndLogo();
  $('#s-version').textContent = `Version ${info.version} · ${info.update_status}`;
  markSettings([]);
  $('#s-cancel').hidden = settingsRequired;
  $('#settings-dialog').showModal();
}

// A Kleinunternehmer needs only the Steuernummer (§ 34a UStDV); a stored USt-IdNr stays and still prints.
function showVatId() {
  $('#s-vat-id').parentElement.hidden = !$('#s-tax-vat19').checked;
}
for (const radio of $$('#settings-form [name="tax_mode"]')) radio.addEventListener('change', showVatId);

function markSettings(missing) {
  for (const el of $$('#settings-form .invalid')) el.classList.remove('invalid');
  for (const msg of $$('#settings-form .msg')) msg.textContent = '';
  for (const [id, message] of missing) {
    $(`#${id}`).classList.add('invalid');
    $(`#${id}`).parentElement.querySelector('.msg').textContent = message;
  }
  $('#settings-msg').textContent = missing.length ? 'Bitte die markierten Felder ausfüllen.' : '';
}

$('#settings-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const empty = (id) => !$(`#${id}`).value.trim();
  const missing = [
    ['s-name', 'Bitte Name eingeben'],
    ['s-street', 'Bitte Straße eingeben'],
    ['s-zip-city', 'Bitte PLZ und Ort eingeben'],
    ['s-iban', 'Bitte IBAN eingeben'],
  ].filter(([id]) => empty(id));
  const vat19 = $('#s-tax-vat19').checked;
  if (empty('s-tax-number') && (!vat19 || empty('s-vat-id'))) {
    missing.push(['s-tax-number', vat19 ? 'Bitte Steuernummer oder USt-IdNr eingeben' : 'Bitte Steuernummer eingeben']);
  }
  const days = $('#s-payment-days').value;
  if (!/^\d+$/.test(days)) missing.push(['s-payment-days', 'Bitte ganze Tage eingeben']);
  markSettings(missing);
  if (missing.length) {
    $(`#${missing[0][0]}`).focus();
    return;
  }

  const settings = dialogSettings;
  for (const el of $$('#settings-form [data-key]')) settings.sender[el.dataset.key] = el.value;
  settings.tax_mode = $('#settings-form [name="tax_mode"]:checked').value;
  settings.next_invoice_number = $('#s-next-number').value;
  settings.payment_days = Number(days);
  try {
    await invoke('save_settings', { settings });
  } catch (error) {
    $('#settings-msg').textContent = errorText(error);
    return;
  }
  settingsRequired = false;
  $('#settings-dialog').close();
  if (!draft) {
    await newInvoice();
    return;
  }
  // A number he typed stays; an untouched form takes the new next number.
  if (editing === null && draft.invoice_number === dialogNextNumber) {
    draft.invoice_number = settings.next_invoice_number;
    $('#invoice-number').value = settings.next_invoice_number;
  }
  schedulePreview();
});

$('#settings-dialog').addEventListener('cancel', (event) => {
  if (settingsRequired) event.preventDefault();
});

// Chromium (WebView2) lets a repeated Escape close a dialog despite preventDefault; open it again.
$('#settings-dialog').addEventListener('close', () => {
  if (settingsRequired) $('#settings-dialog').showModal();
});

$('#s-cancel').addEventListener('click', () => $('#settings-dialog').close());

$('#s-pick-folder').addEventListener('click', async () => {
  $('#settings-msg').textContent = '';
  try {
    dialogSettings.output_folder = (await invoke('pick_folder')) ?? dialogSettings.output_folder;
    showFolderAndLogo();
  } catch (error) {
    $('#settings-msg').textContent = errorText(error);
  }
});

$('#s-desktop').addEventListener('click', () => {
  dialogSettings.output_folder = null; // Rust treats Some("") as a missing folder
  showFolderAndLogo();
});

$('#s-pick-logo').addEventListener('click', async () => {
  $('#settings-msg').textContent = '';
  try {
    dialogSettings.logo_name = (await invoke('pick_logo')) ?? dialogSettings.logo_name;
    showFolderAndLogo();
  } catch (error) {
    $('#settings-msg').textContent = errorText(error);
  }
});

$('#s-remove-logo').addEventListener('click', () => {
  dialogSettings.logo_name = null;
  showFolderAndLogo();
});

$('#open-settings').addEventListener('click', openSettings);
$('#sender-settings').addEventListener('click', openSettings);

async function start() {
  loadCustomers();
  try {
    if (await invoke('load_settings')) await newInvoice();
    else await openSettings();
  } catch (error) {
    showError(error);
  }
}

start();
