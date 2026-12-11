# Writes <out>/check.html: the real window (index.html, style.css, theme.js if the tree has it, and main.js from
# desktop/ui) in one page with window.__TAURI__ stubbed, plus assert.js and assert-theme.js beside it.
# Usage: python3 build.py <out> [<repo tree, default: this repo>]
import pathlib
import shutil
import sys

here = pathlib.Path(__file__).resolve().parent
out = pathlib.Path(sys.argv[1])
tree = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else here.parent.parent
ui = tree / 'desktop/ui'
html = (ui / 'index.html').read_text()
css = (ui / 'style.css').read_text()
js = (ui / 'main.js').read_text()
assert '</script' not in js
stub = """
window.__TAURI__ = { core: { invoke: async (cmd) => ({
  load_settings: {}, customers: [], app_info: {},
  new_draft: { customer: { name: '', address: '', customer_number: '' }, invoice_number: '2026-001',
               invoice_date: '11.12.2026', service_from: '', service_to: '', lines: [] },
  preview: { computed: { lines: [], totals: [] }, errors: [], pages: [] },
})[cmd] } };
"""
# Harness-only probes: A runs first and collects errors (?nostorage makes localStorage throw); B records the theme
# that theme.js set before the stylesheet and the body exist.
probe_a = """
window.__check = { errors: [], themeAtHead: null };
addEventListener('error', (e) => __check.errors.push(String(e.message)));
addEventListener('unhandledrejection', (e) => __check.errors.push(String(e.reason)));
if (location.search.includes('nostorage')) {
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('nostorage'); } });
}
"""
probe_b = '__check.themeAtHead = document.documentElement.dataset.theme ?? null;'
# Opened as check.html#check (assert.js) or check.html#theme (assert-theme.js), the page runs that check itself and
# puts the result in the title and the console.
run = """
{ // a block, so the harness declares no global name next to main.js's
  const checks = { '#check': 'assert.js', '#theme': 'assert-theme.js' };
  if (checks[location.hash]) {
    fetch(checks[location.hash], { cache: 'no-store' }).then((r) => r.text()).then((t) => (0, eval)(t))
      .catch((error) => `FAIL\\nthe check threw: ${error}`)
      .then((result) => { document.title = result.split('\\n')[0]; console.log(result); });
  }
}
"""
tags = ['<head>', '<link rel="stylesheet" href="style.css">', '<script src="main.js" defer></script>', '</body>']
for tag in tags:
    assert tag in html, tag
html = html.replace('<head>', f'<head><script>{probe_a}</script>', 1)
if (ui / 'theme.js').exists():
    theme = (ui / 'theme.js').read_text()
    assert '</script' not in theme
    assert '<script src="theme.js"></script>' in html
    # R5: theme.js must run before the stylesheet, or the window paints in the other theme first.
    assert html.index('<script src="theme.js"></script>') < html.index('<link rel="stylesheet" href="style.css">')
    html = html.replace('<script src="theme.js"></script>', f'<script>{theme}</script><script>{probe_b}</script>')
html = html.replace('<link rel="stylesheet" href="style.css">', f'<style>{css}</style>')
html = html.replace('<script src="main.js" defer></script>', '')
html = html.replace('</body>', f'<script>{stub}</script><script>{js}</script><script>{run}</script></body>')
out.mkdir(parents=True, exist_ok=True)
(out / 'check.html').write_text(html)
shutil.copy(here / 'assert.js', out / 'assert.js')
shutil.copy(here / 'assert-theme.js', out / 'assert-theme.js')
