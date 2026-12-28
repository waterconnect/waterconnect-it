/* The page WITHOUT its scripts (head scripts apart), port against original, in both languages:
   1. the whole DOM: tags, attributes, texts, no-break spaces   2. every text of the IT array, on /it/ without JavaScript
   3. full-page screenshots at 1440, 768 and 390px, dark and light, pixel by pixel (kept in out/)
   Usage: node static.mjs [--no-shots] */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { N, O, browser as b, out, root, url } from './lib.mjs';

const src = readFileSync(join(root, 'index.html'), 'utf8');
const at = src.indexOf('\n<body>\n') + 7; let k = 0;
// the original keeps only its translation script (the first of the body), with the one selector that never matched fixed
const orig = (src.slice(0, at) + src.slice(at).replace(/<script[\s\S]*?<\/script>/g, m => k++ === 0 ? m : ''))
  .replace("'#problema .section-head p'", "'.problem__head p'");
const arr = src.slice(src.indexOf('var IT = [') + 9, src.indexOf('];\n  var root') + 1);
// the port loses its page scripts: modules anywhere, and every script in the body
const strip = html => { const i = html.indexOf('<body'); return html.slice(0, i).replace(/<script type="module"[\s\S]*?<\/script>/g, '') + html.slice(i).replace(/<script[\s\S]*?<\/script>/g, ''); };

async function open(which, lang, w = 1440, h = 900, theme = 'dark', js = true) {
  const c = await b.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: js }), p = await c.newPage(); p.bad = [];
  p.on('response', r => { if (r.status() >= 400) p.bad.push(r.status() + ' ' + r.url()); });
  p.on('pageerror', e => p.bad.push(e.message)); p.on('console', m => m.type() === 'error' && p.bad.push(m.text()));
  if (js) await p.addInitScript(([t, l]) => { localStorage.setItem('wc-theme', t); if (l) localStorage.setItem('wc-lang', l); }, [theme, which === 'O' ? lang : null]);
  await p.route('**/playground/**', r => r.fulfill({ contentType: 'text/html', body: '' }));
  const u = url(which, lang), html = which === 'O' ? orig : strip(await (await fetch(u)).text());
  if (js) await p.route(u, r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
  await p.goto(u, { waitUntil: 'load' }); return [c, p];
}
const tree = p => p.evaluate(() => {
  const o = [], col = s => s.replace(/[ \t\n\r]+/g, ' '), nb = s => s.replace(/\u00a0/g, '<nbsp>');
  const path = s => s.replace(/(^|, )(?=(img|playground)\/)/g, '$1/');
  (function walk(n) { for (const c of n.childNodes) {
    if (c.nodeType === 3) { const t = col(c.data); if (t !== ' ' || !['BODY', 'MAIN'].includes(n.nodeName)) o.push('T ' + nb(JSON.stringify(t))); }
    if (c.nodeType === 1 && c.nodeName !== 'SCRIPT') { o.push(c.nodeName + ' ' + [...c.attributes].map(a => a.name + '=' + nb(/^(src|srcset|href|data-src)$/.test(a.name) ? path(a.value) : a.value)).sort().join(' | ')); walk(c); }
  } })(document.body);
  return o;
});

for (const lang of ['en', 'it']) {
  const [c1, p1] = await open('O', lang), [c2, p2] = await open('N', lang), a = await tree(p1), c = await tree(p2);
  console.log(`== DOM ${lang}: ${a.length} nodes in the original, ${c.length} in the port`);
  a.forEach((x, i) => { if (x !== c[i]) console.log('  -', x.slice(0, 300), '\n  +', (c[i] || '').slice(0, 300)); });
  await c1.close(); await c2.close();
}
{
  const [c, p] = await open('N', 'it', 1440, 900, 'dark', false);
  const r = await p.evaluate(a => { let n = 0; const bad = [];
    for (const [sel, which, what, v] of (0, eval)(a)) {
      let els = [...document.querySelectorAll(sel === '#problema .section-head p' ? '.problem__head p' : sel)]; if (which !== 'all') els = els.slice(which, which + 1);
      const vs = Array.isArray(v) ? v : [v]; if (els.length !== vs.length) bad.push(sel + ' count');
      vs.forEach((x, i) => { n++; const g = els[i] && (what === 'html' ? els[i].innerHTML : els[i].getAttribute(what)); if (g !== x) bad.push([sel, x, g].join(' | ')); });
    } return { n, bad }; }, '(' + arr + ')');
  console.log(`== IT array: ${r.n} texts looked up on /it/ without JavaScript, wrong:`, r.bad); await c.close();
}
const shot = async (which, lang, w, h, th) => {
  const [c, p] = await open(which, lang, w, h, th);
  await p.evaluate(async () => { document.documentElement.classList.remove('intro-on'); document.querySelectorAll('img').forEach(i => i.loading = 'eager'); await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); });
  await p.waitForTimeout(2800); await p.evaluate(() => document.getAnimations().forEach(a => a.cancel()));
  const png = PNG.sync.read(await p.screenshot({ fullPage: true, path: join(out, `${lang}-${w}-${th}-${which}.png`) })), bad = p.bad;
  await c.close(); return { png, bad };
};
const diff = (A, C) => {
  if (A.height !== C.height) return { n: -1, text: `HEIGHT ${A.height} / ${C.height}` };
  let n = 0, max = 0, y0 = Infinity, y1 = 0;
  for (let i = 0; i < A.data.length; i += 4) { const m = Math.max(Math.abs(A.data[i] - C.data[i]), Math.abs(A.data[i + 1] - C.data[i + 1]), Math.abs(A.data[i + 2] - C.data[i + 2])); if (m) { n++; max = Math.max(max, m); const y = Math.floor(i / 4 / A.width); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  return { n, text: `different pixels ${n}, max delta ${max}/255` + (n ? ` rows ${y0}-${y1}` : '') };
};
if (!process.argv.includes('--no-shots')) {
  // the first page a new browser draws can differ by itself (cold start), so one is thrown away
  await shot('O', 'en', 1440, 900, 'dark');
  for (const lang of ['en', 'it']) for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]]) for (const th of ['dark', 'light']) {
    const a = await shot('O', lang, w, h, th), c = await shot('N', lang, w, h, th), d = diff(a.png, c.png);
    console.log(lang, w, th, d.text, 'errors', c.bad);
    // a difference counts only if the original does not differ from itself in the same way
    if (d.n) console.log('   again, original/original:', diff(a.png, (await shot('O', lang, w, h, th)).png).text, '| original/port:', diff(a.png, (await shot('N', lang, w, h, th)).png).text);
  }
}
await b.close();
