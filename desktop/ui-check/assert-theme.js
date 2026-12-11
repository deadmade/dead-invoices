(async () => {
  const fails = [];
  const systemDark = matchMedia('(prefers-color-scheme: dark)').matches;
  const appearance = `(${systemDark ? 'dark' : 'light'} appearance)`;
  const eq = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const DARK_BG = 'rgb(30, 31, 34)';
  // The window runs in a same-origin iframe, so the localStorage it writes is this page's and survives its reloads.
  const frame = document.createElement('iframe');
  frame.style.cssText = 'width: 1000px; height: 700px';
  const w = () => frame.contentWindow;
  const $ = (sel) => w().document.querySelector(sel);
  const style = (sel) => w().getComputedStyle($(sel));
  const shown = () => (style('body').backgroundColor === DARK_BG ? 'dark' : 'light');
  const load = async (url, name) => {
    const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }));
    if (frame.isConnected) w().location.replace(url); else { frame.src = url; document.body.append(frame); }
    await loaded;
    for (let i = 0; i < 40 && $('#invoice-number').value !== '2026-001'; i++) await new Promise((r) => setTimeout(r, 50));
    eq(`${name}: main.js ran`, $('#invoice-number').value, '2026-001');
    eq(`${name}: no errors`, w().__check.errors, []);
  };
  const toggle = () => $('#toggle-theme').click();
  const switchShows = (name, theme) => {
    const dark = theme === 'dark';
    eq(`${name}: switch glyph`, $('#toggle-theme').textContent, dark ? '☀' : '☾');
    eq(`${name}: switch title`, $('#toggle-theme').title, dark ? 'Helles Design' : 'Dunkles Design');
    eq(`${name}: switch aria-pressed`, $('#toggle-theme').getAttribute('aria-pressed'), String(dark));
  };
  const colours = (sel) => [style(sel).backgroundColor, style(sel).color];
  try {
    localStorage.removeItem('theme');

    // 1. Nothing stored: the window follows the system (R4).
    await load('check.html', 'first load');
    eq('first load: no data-theme', $('html').dataset.theme, undefined);
    eq('first load: follows the system', shown(), systemDark ? 'dark' : 'light');
    switchShows('first load', shown());
    if (systemDark) toggle(); // the controls' light colours, for assertion 3
    const light = { button: colours('#new-invoice'), input: colours('input') };

    // 2. A click flips the theme, stores it and keeps what he typed (R1, R7).
    const name = $('#customer-name');
    name.value = 'Muster';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    const before = shown();
    toggle();
    const after = before === 'dark' ? 'light' : 'dark';
    eq('click: data-theme', $('html').dataset.theme, after);
    eq('click: stored', localStorage.getItem('theme'), after);
    eq('click: window', shown(), after);
    switchShows('click', after);
    eq('click: typed text kept', name.value, 'Muster');

    // 3. Dark: every surface (R1, R3).
    for (let i = 0; i < 2 && $('html').dataset.theme !== 'dark'; i++) toggle();
    eq('dark: body', style('body').backgroundColor, DARK_BG);
    eq('dark: preview surround', style('#preview').backgroundColor, 'rgb(58, 59, 62)');
    eq('dark: customer and unit lists', [style('#customer-list').backgroundColor, style('#unit-list').backgroundColor], [DARK_BG, DARK_BG]);
    // Read in the same tick: main.js's preview timer replaces #preview's content.
    $('#preview').insertAdjacentHTML('beforeend', '<div class="page"><svg width="10" height="10"></svg></div>');
    eq('dark: preview page stays white', w().getComputedStyle($('#preview svg')).backgroundColor, 'rgb(255, 255, 255)');
    $('#settings-dialog').showModal();
    eq('dark: dialog background', style('#settings-dialog').backgroundColor, DARK_BG);
    eq('dark: dialog text not black', style('#settings-dialog').color !== 'rgb(0, 0, 0)', true);
    $('#settings-dialog').close();
    const button = colours('#new-invoice');
    const input = colours('input');
    eq('dark: button background and text differ from light', [button[0] !== light.button[0], button[1] !== light.button[1]], [true, true]);
    eq('dark: input background and text differ from light', [input[0] !== light.input[0], input[1] !== light.input[1]], [true, true]);

    // 4. A reload keeps the stored theme, dark and light, set before the stylesheet and the body (R2, R5).
    await load('check.html', 'reload');
    eq('reload: theme set in <head>', w().__check.themeAtHead, 'dark');
    switchShows('reload', 'dark');
    localStorage.setItem('theme', 'light');
    await load('check.html', 'reload light');
    eq('reload light: theme set in <head>', w().__check.themeAtHead, 'light');
    eq('reload light: window', shown(), 'light');
    switchShows('reload light', 'light');

    // 5. A stored value other than light or dark is no choice.
    localStorage.setItem('theme', 'blue');
    await load('check.html', 'garbage');
    eq('garbage: theme in <head>', w().__check.themeAtHead, null);
    eq('garbage: no data-theme', $('html').dataset.theme, undefined);

    // 6. localStorage throws on read and write: the switch still works, silently (D6).
    localStorage.setItem('theme', 'dark');
    await load('check.html?nostorage', 'no storage');
    eq('no storage: theme in <head>', w().__check.themeAtHead, null);
    const unstored = shown();
    toggle();
    eq('no storage: click flips', $('html').dataset.theme, unstored === 'dark' ? 'light' : 'dark');
    eq('no storage: write failed', localStorage.getItem('theme'), 'dark');
    eq('no storage: no errors', w().__check.errors, []);
  } catch (error) {
    fails.push(`the check threw: ${error}`);
  } finally {
    frame.remove();
    localStorage.removeItem('theme');
  }
  return fails.length ? `FAIL ${appearance}\n${fails.join('\n')}` : `PASS ${appearance}`;
})();
