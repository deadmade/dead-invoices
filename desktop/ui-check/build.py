# Writes <out>/check.html: the real window (index.html, style.css and main.js from desktop/ui) in one page with
# window.__TAURI__ stubbed, plus assert.js beside it. Usage: python3 build.py <out> [<repo tree, default: this repo>]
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
# Opened as check.html#check, the page runs assert.js itself and puts the result in the title and the console.
run = """
if (location.hash === '#check') {
  fetch('assert.js', { cache: 'no-store' }).then((r) => r.text()).then((t) => (0, eval)(t))
    .catch((error) => `FAIL\\nthe check threw: ${error}`)
    .then((result) => { document.title = result.split('\\n')[0]; console.log(result); });
}
"""
html = html.replace('<link rel="stylesheet" href="style.css">', f'<style>{css}</style>')
html = html.replace('<script src="main.js" defer></script>', '')
html = html.replace('</body>', f'<script>{stub}</script><script>{js}</script><script>{run}</script></body>')
out.mkdir(parents=True, exist_ok=True)
(out / 'check.html').write_text(html)
shutil.copy(here / 'assert.js', out / 'assert.js')
