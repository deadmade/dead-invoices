// The window helpers: desktop/ui/index.html in headless Chromium, driven over --remote-debugging-pipe with real
// input, against the fake Rust side in fake-tauri.js.
import { spawn } from 'node:child_process';
import { accessSync, constants, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { after, before, test } from 'node:test';

const FAKE = readFileSync(new URL('./fake-tauri.js', import.meta.url), 'utf8');
const PAGE = new URL('../ui/index.html', import.meta.url).href;
const KEY_CODES = { Escape: 27, Enter: 13, ArrowDown: 40, ArrowUp: 38, Tab: 9, Backspace: 8 };

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const remoteText = (remote) => ('value' in remote ? String(remote.value) : (remote.description ?? remote.type));
const consoleLogs = new WeakMap(); // Win → its page's console log, for windowTest's failure message

// Calls check every 25 ms until it returns something truthy, up to 2 s; a throw counts as not yet.
async function poll(check, failure) {
  const end = Date.now() + 2000;
  for (;;) {
    let lastError;
    try {
      const result = await check();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    if (Date.now() > end) throw new Error(lastError ? `${failure()}; last error: ${lastError.message}` : failure());
    await sleep(25);
  }
}

function findBrowser() {
  for (const name of ['chromium', 'google-chrome']) {
    for (const dir of (process.env.PATH ?? '').split(delimiter)) {
      try {
        accessSync(join(dir, name), constants.X_OK);
        return join(dir, name);
      } catch {}
    }
  }
  throw new Error('no chromium or google-chrome on PATH');
}

let browser; // one per test-file process, started before its tests

function startBrowser() {
  const bin = findBrowser();
  const profile = mkdtempSync(join(tmpdir(), 'dead-invoices-ui-'));
  // As Puppeteer starts it: no keyring lookup over D-Bus, no first-run or background network work.
  const quiet = ['--password-store=basic', '--use-mock-keychain', '--no-first-run', '--disable-background-networking'];
  const args = ['--headless', '--no-sandbox', '--disable-gpu', ...quiet, '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--window-size=1280,860', 'about:blank'];
  const child = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
  const pending = new Map(); // request id → { method, resolve, reject, timer }
  const sessions = new Map(); // session id → its window's event handler
  let nextId = 1;
  let stderrTail = '';
  let gone = null; // the error every request gets once Chromium is gone

  const fail = (error) => {
    gone ??= error;
    for (const request of pending.values()) {
      clearTimeout(request.timer);
      request.reject(gone);
    }
    pending.clear();
  };
  const exited = new Promise((resolve) => child.on('exit', resolve));
  child.on('exit', (code, signal) => fail(new Error(`chromium exited (${code ?? signal}): ${stderrTail}`)));
  child.on('error', fail);
  child.stdio[3].on('error', () => {}); // a write after Chromium exited; the exit handler reports it
  child.stderr.setEncoding('utf8').on('data', (text) => {
    stderrTail = (stderrTail + text).split('\n').slice(-20).join('\n');
  });

  let buffer = '';
  child.stdio[4].setEncoding('utf8').on('data', (text) => {
    const messages = (buffer + text).split('\0');
    buffer = messages.pop();
    for (const message of messages.map((m) => JSON.parse(m))) {
      const request = pending.get(message.id);
      if (!request) {
        sessions.get(message.sessionId)?.(message.method, message.params);
        continue;
      }
      pending.delete(message.id);
      clearTimeout(request.timer);
      if (message.error) request.reject(new Error(`${request.method}: ${message.error.message}`));
      else request.resolve(message.result);
    }
  });

  function send(method, params = {}, sessionId, timeout = 5000) {
    if (gone) return Promise.reject(gone);
    const id = nextId++;
    child.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`${method} got no reply within ${timeout / 1000} s; chromium's stderr: ${stderrTail || '(empty)'}`));
      }, timeout);
      pending.set(id, { method, resolve, reject, timer });
    });
  }

  return { send, sessions, child, exited, profile };
}

// Chromium's first start on a fresh machine (a CI runner's cold disk) took 10–25 s: wait for it here, not in the first test.
before(async () => {
  browser = startBrowser();
  await browser.send('Browser.getVersion', {}, undefined, 60000);
}, { timeout: 65000 });

after(async () => {
  if (!browser) return;
  const { send, child, exited, profile } = browser;
  await send('Browser.close').catch(() => {}); // Chromium may exit before it replies
  const kill = setTimeout(() => child.kill('SIGKILL'), 5000);
  await exited;
  clearTimeout(kill);
  rmSync(profile, { recursive: true, force: true });
});

export function answersWithSettings() {
  return {
    load_settings: {
      value: {
        sender: {
          name: 'Max Mustermann',
          street: 'Musterstraße 1',
          zip_city: '12345 Musterstadt',
          phone: '0123 456789',
          email: 'max@example.com',
          tax_number: '12/345/67890',
          vat_id: '',
          bank_holder: 'Max Mustermann',
          iban: 'DE02120300000000202051',
          bic: 'BYLADEM1001',
          bank_name: 'Musterbank',
        },
        tax_mode: 'kleinunternehmer',
        payment_days: 7,
        next_invoice_number: 'RE-2026-001',
        output_folder: null,
        logo_name: null,
      },
    },
    customers: { value: [] },
    new_draft: {
      value: {
        customer: { name: '', address: '', customer_number: '' },
        invoice_number: 'RE-2026-001',
        invoice_date: '2026-12-11',
        service_from: '2026-12-11',
        service_to: '',
        lines: [],
      },
    },
    preview: { value: { computed: { lines: [], totals: [] }, errors: [], pages: [] } },
    app_info: { value: { version: '0.1.0', update_status: 'Aktuell' } },
    save_settings: { value: null },
  };
}

// systemTheme: 'light' or 'dark', the Windows setting the window starts under. beforeLoad: a script that runs on
// each new document before the page's own, after the fake (again on a reload, so guard any storage it seeds).
export async function openWindow(answers, { systemTheme, beforeLoad = '' } = {}) {
  const { send, sessions } = browser;
  const log = [];
  const pageErrors = [];
  const expectedErrors = [];

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  const loadedLoaders = new Set(); // a late load of the first about:blank must not count as the page's
  let loadSeen = () => {};
  sessions.set(sessionId, (method, params) => {
    if (method === 'Page.lifecycleEvent' && params.name === 'load') {
      loadedLoaders.add(params.loaderId);
      loadSeen();
    } else if (method === 'Runtime.consoleAPICalled') {
      const text = params.args.map(remoteText).join(' ');
      log.push(`${params.type}: ${text}`);
      if (params.type === 'error') pageErrors.push(text);
    } else if (method === 'Runtime.exceptionThrown') {
      const { exception, text } = params.exceptionDetails;
      const message = exception ? remoteText(exception) : text;
      log.push(`exception: ${message}`);
      pageErrors.push(message);
    }
  });
  await call('Page.enable');
  await call('Runtime.enable');
  await call('Page.setLifecycleEventsEnabled', { enabled: true });
  const setSystemTheme = (value) => call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] });
  if (systemTheme) await setSystemTheme(systemTheme);
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `window.__fakeAnswers = ${JSON.stringify(answers)};\n${FAKE}\n${beforeLoad}` });
  const { loaderId, errorText } = await call('Page.navigate', { url: PAGE });
  if (errorText) throw new Error(`${PAGE} did not load: ${errorText}`);
  let loadTimer;
  await new Promise((resolve, reject) => {
    loadSeen = () => loadedLoaders.has(loaderId) && resolve();
    loadSeen(); // its load may have come in with the navigate reply
    loadTimer = setTimeout(() => reject(new Error(`${PAGE} did not load within 5 s`)), 5000);
  }).finally(() => clearTimeout(loadTimer));

  const element = (selector) => `document.querySelector(${JSON.stringify(selector)})`;
  const press = async (key) => {
    const windowsVirtualKeyCode = KEY_CODES[key];
    if (windowsVirtualKeyCode === undefined) throw new Error(`key: no key code for ${key}`);
    // Enter carries its text, so it also does what its keypress does (submit a form).
    const text = key === 'Enter' ? '\r' : undefined;
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode, text });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode });
  };

  const win = {
    async read(expression) {
      const { result, exceptionDetails } = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (exceptionDetails) throw new Error(`${expression} threw: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
      return result.value;
    },
    text: (selector) => win.read(`${element(selector)}.textContent.trim()`),
    value: (selector) => win.read(`${element(selector)}.value`),

    async click(selector) {
      const { x, y } = await win.read(`(() => {
        const el = ${element(selector)};
        el.scrollIntoView({ block: 'nearest' });
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })()`);
      await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await call('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    },
    async type(selector, text) {
      await win.click(selector);
      await win.read(`${element(selector)}.select()`);
      if (text) await call('Input.insertText', { text });
      else await press('Backspace');
    },
    key: press,
    setSystemTheme,

    waitFor: (expression, what) => poll(() => win.read(expression), () => `timed out after 2 s waiting for ${what}`),
    calls: (command) => win.read(`window.__fake.calls.filter((c) => c.cmd === ${JSON.stringify(command)})`),
    waitForCall(command, match = () => true) {
      let calls = [];
      return poll(
        async () => (calls = await win.calls(command)).findLast((c) => match(c.args)),
        () => `no ${command} call matching; calls so far: ${JSON.stringify(calls.map((c) => c.args))}`,
      );
    },
    async release(command, n, answer) {
      await win.read(`{
        const held = window.__fake.held;
        const i = held.findIndex((h) => h.cmd === ${JSON.stringify(command)} && h.n === ${n});
        if (i < 0) throw new Error(${JSON.stringify(`call ${n} of ${command} is not held`)});
        const [call] = held.splice(i, 1);
        const answer = ${JSON.stringify(answer)};
        if ('error' in answer) call.reject(answer.error);
        else call.resolve(answer.value);
      }`);
    },

    expectPageError(text) {
      expectedErrors.push(text);
    },
    async close() {
      const problems = (await win.read('window.__fake.unanswered')).map((command) => `no fake answer for ${command}`);
      const seen = new Set();
      for (const error of pageErrors) {
        const expected = expectedErrors.find((text) => error.includes(text));
        if (expected === undefined) problems.push(`page error: ${error}`);
        else seen.add(expected);
      }
      for (const text of expectedErrors) if (!seen.has(text)) problems.push(`expected page error not seen: ${text}`);
      sessions.delete(sessionId);
      await send('Target.closeTarget', { targetId });
      return problems;
    },
  };
  consoleLogs.set(win, log);
  return win;
}

export function windowTest(name, answers, fn, options) {
  test(name, { timeout: 15000 }, async () => {
    const win = await openWindow(answers, options);
    let failure;
    try {
      await fn(win);
    } catch (error) {
      failure = error instanceof Error ? error : new Error(String(error));
    }
    let problems;
    try {
      problems = await win.close();
    } catch (error) {
      if (!failure) throw error;
      problems = [`close failed: ${error.message}`]; // the test's own failure comes first
    }
    if (!failure && !problems.length) return;
    failure ??= new Error('the window had problems');
    const log = consoleLogs.get(win);
    const report = [
      ...(problems.length ? ['problems:', ...problems.map((p) => `  ${p}`)] : []),
      'page console:',
      ...(log.length ? log.map((line) => `  ${line}`) : ['  (empty)']),
    ].join('\n');
    // The reporter prints the stack, which holds the message as it was thrown (read first: V8 builds it lazily).
    const { message, stack } = failure;
    failure.message = `${message.trimEnd()}\n\n${report}`;
    failure.stack = stack.replace(message, () => failure.message); // a function, so `$&` in the log stays as it is
    throw failure;
  });
}
