import assert from 'node:assert/strict';
import { answersWithSettings, windowTest } from './window.mjs';

const LIGHT_BG = 'rgb(255, 255, 255)';
const DARK_BG = 'rgb(30, 31, 34)';
const SWITCH = {
  light: { glyph: '☾', title: 'Dunkles Design', pressed: 'false', label: 'Dunkles Design' },
  dark: { glyph: '☀', title: 'Helles Design', pressed: 'true', label: 'Dunkles Design' },
};
const OTHER = { light: 'dark', dark: 'light' };

// Records the theme when the page is parsed, before its deferred main.js and DOMContentLoaded: theme.js must have set
// it by then, or the window draws the other theme first (R5).
const WHEN_PARSED = `document.addEventListener('readystatechange', () => {
  window.__themeWhenParsed ??= document.documentElement.dataset.theme ?? null;
}, { once: true });`;
// The window starts with this stored in localStorage (null: nothing stored).
const stored = (value) => ({
  beforeLoad: `${value === null ? "localStorage.removeItem('theme')" : `localStorage.setItem('theme', ${JSON.stringify(value)})`};\n${WHEN_PARSED}`,
});

const theme = (win) => win.read('document.documentElement.dataset.theme ?? null');
const storedTheme = (win) => win.read("localStorage.getItem('theme')");
const computed = (win, selector, property) => win.read(`getComputedStyle(document.querySelector(${JSON.stringify(selector)})).${property}`);
const switchState = (win) =>
  win.read(`(() => {
    const b = document.querySelector('#toggle-theme');
    return { glyph: b.textContent, title: b.title, pressed: b.getAttribute('aria-pressed'), label: b.getAttribute('aria-label') };
  })()`);

// The window looks like `look` all over: its background and its switch.
async function assertShows(win, look) {
  assert.equal(await computed(win, 'body', 'backgroundColor'), look === 'dark' ? DARK_BG : LIGHT_BG);
  assert.deepEqual(await switchState(win), SWITCH[look]);
}

const started = (win) => win.waitFor("document.querySelector('#invoice-number').value === 'RE-2026-001'", 'main.js started');

async function clickSwitch(win, expected) {
  await win.click('#toggle-theme');
  await win.waitFor(`document.documentElement.dataset.theme === ${JSON.stringify(expected)}`, `the window ${expected}`);
}

for (const system of ['light', 'dark']) {
  windowTest(`with nothing stored the window follows a ${system} Windows`, answersWithSettings(), async (win) => {
    await started(win);
    assert.equal(await theme(win), null);
    await assertShows(win, system);
  }, { systemTheme: system, ...stored(null) });

  const other = OTHER[system];
  windowTest(`on a ${system} Windows a click turns the window ${other} and back, stores it and keeps the typing`, answersWithSettings(), async (win) => {
    await started(win);
    await win.type('#customer-name', 'Muster');
    await clickSwitch(win, other);
    await assertShows(win, other);
    assert.equal(await storedTheme(win), other);
    assert.equal(await win.value('#customer-name'), 'Muster');
    await clickSwitch(win, system);
    await assertShows(win, system);
    assert.equal(await storedTheme(win), system);
    assert.equal(await win.value('#customer-name'), 'Muster');
  }, { systemTheme: system, ...stored(null) });

  windowTest(`a stored ${other} theme opens ${other} on a ${system} Windows, before the page is drawn`, answersWithSettings(), async (win) => {
    await started(win);
    assert.equal(await win.read('window.__themeWhenParsed'), other);
    assert.equal(await theme(win), other);
    await assertShows(win, other);
  }, { systemTheme: system, ...stored(other) });

  windowTest(`a stored value other than light or dark is ignored on a ${system} Windows`, answersWithSettings(), async (win) => {
    await started(win);
    assert.equal(await win.read('window.__themeWhenParsed'), null);
    assert.equal(await theme(win), null);
    await assertShows(win, system);
  }, { systemTheme: system, ...stored('blue') });
}

windowTest('theme.js loads blocking in <head>, before the stylesheet', answersWithSettings(), async (win) => {
  await started(win);
  const head = await win.read(`[...document.head.children].map((el) => el.matches('script')
    ? \`script \${el.getAttribute('src')}\${el.defer ? ' defer' : ''}\${el.async ? ' async' : ''}\`
    : el.matches('link[rel=stylesheet]') ? 'stylesheet' : null).filter(Boolean)`);
  assert.deepEqual(head.slice(0, 2), ['script theme.js', 'stylesheet']);
});

// The preview answers with one page, so the white page is the window's own, not one the test adds.
const withPage = answersWithSettings();
withPage.preview.value.pages = ['<svg xmlns="http://www.w3.org/2000/svg" width="100" height="140"></svg>'];

windowTest('dark turns every surface dark and keeps the preview page white', withPage, async (win) => {
  await started(win);
  await win.waitFor("document.querySelector('#preview svg')", 'the preview page');
  const colours = (selector) => Promise.all([computed(win, selector, 'backgroundColor'), computed(win, selector, 'color')]);
  const light = { button: await colours('#new-invoice'), input: await colours('#customer-name'), banner: await colours('#sender-error') };

  await clickSwitch(win, 'dark');
  assert.equal(await win.read('getComputedStyle(document.documentElement).colorScheme'), 'dark', 'native controls and scrollbars');
  assert.equal(await computed(win, 'body', 'backgroundColor'), DARK_BG);
  assert.equal(await computed(win, '#preview', 'backgroundColor'), 'rgb(58, 59, 62)');
  assert.deepEqual([await computed(win, '#customer-list', 'backgroundColor'), await computed(win, '#unit-list', 'backgroundColor')], [DARK_BG, DARK_BG]);
  assert.equal(await computed(win, '#preview svg', 'backgroundColor'), LIGHT_BG);
  const button = await colours('#new-invoice');
  const input = await colours('#customer-name');
  assert.deepEqual([button[0] !== light.button[0], button[1] !== light.button[1]], [true, true], 'button background and text');
  assert.deepEqual([input[0] !== light.input[0], input[1] !== light.input[1]], [true, true], 'field background and text');
  assert.notEqual((await colours('#sender-error'))[1], light.banner[1], 'banner text');

  await win.click('#open-settings');
  await win.waitFor("document.querySelector('#settings-dialog').open", 'Settings open');
  assert.equal(await computed(win, '#settings-dialog', 'backgroundColor'), DARK_BG);
  assert.notEqual(await computed(win, '#settings-dialog', 'color'), 'rgb(0, 0, 0)');
}, { systemTheme: 'light', ...stored('light') });

windowTest('until he uses the switch, the window follows Windows changing; after it, not', answersWithSettings(), async (win) => {
  await started(win);
  await win.setSystemTheme('dark');
  await win.waitFor("document.querySelector('#toggle-theme').textContent === '☀'", 'the switch to follow Windows');
  await assertShows(win, 'dark');
  await clickSwitch(win, 'light');
  // Listeners run in the order their lists were made, so this one runs after theme.js's.
  await win.read("window.__changes = 0; matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.__changes++)");
  await win.setSystemTheme('light');
  await win.waitFor('window.__changes === 1', 'Windows to turn light');
  await win.setSystemTheme('dark');
  await win.waitFor('window.__changes === 2', 'Windows to turn dark again');
  assert.equal(await theme(win), 'light');
  await assertShows(win, 'light');
}, { systemTheme: 'light', ...stored(null) });

// localStorage throws on read and write, as it can in a locked-down WebView2: the switch still works, without errors.
const noStorage = `localStorage.setItem('theme', 'dark');
window.__realStorage = localStorage;
Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('storage is off', 'SecurityError'); } });
${WHEN_PARSED}`;

windowTest('without storage the switch still works, silently', answersWithSettings(), async (win) => {
  await started(win);
  // A dark theme is stored, but theme.js can't read it.
  assert.equal(await win.read("window.__realStorage.getItem('theme')"), 'dark');
  assert.equal(await win.read('window.__themeWhenParsed'), null);
  await assertShows(win, 'light');
  await clickSwitch(win, 'dark');
  await assertShows(win, 'dark');
  await clickSwitch(win, 'light');
  await assertShows(win, 'light');
}, { systemTheme: 'light', beforeLoad: noStorage });
