/* The minified CSS against the CSS as written: node css.mjs <a build made with cssMinify: false> [<the minified build>] [--text: only 1 and 2]
   1. the text, for the browsers that are not here: no vendor prefix lost, media queries still min-width / max-width (Safari
      before 16.4 does not know the shorter form)
   2. every declaration of every rule, whatever state it is for (hover, open, shown): selector by selector, the last value
      given. LightningCSS drops translate where the same rule has a transform (Dec 2026): seen here and in 3
   3. the pages, scripts and all, under reduced motion: every property of every element, ::before and ::after, as Chromium
      computes them, at 1440, 768 and 390px, dark and light, / and /it/. A colour may move by 1/255, its transparency by .005 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { browser, root, serve } from './lib.mjs';

const dirs = [process.argv[2], process.argv[3] || join(root, 'astro/dist')].map(d => resolve(d)), at = await Promise.all(dirs.map(serve)); let bad = 0;
const css = (d, name) => { const f = readdirSync(join(d, '_astro')).filter(f => f.startsWith(name + '.') && f.endsWith('.css')); if (f.length !== 1) throw new Error(`${name}: ${f.length} files in ${d}`); return readFileSync(join(d, '_astro', f[0]), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); };
const count = (s, re) => { const n = {}; for (const [m] of s.matchAll(re)) n[m] = (n[m] || 0) + 1; return n; };
for (const name of ['base', 'page']) {
  const [a, c] = dirs.map(d => css(d, name)), P = /(?<![\w-])-(?:webkit|moz|ms)-[\w-]+(?=\s*:)|::?-(?:webkit|moz|ms)-[\w-]+/g, pa = count(a, P), pc = count(c, P), lost = Object.keys(pa).filter(k => (pc[k] || 0) < pa[k]);
  bad += lost.length; console.log(`== ${name}.css: ${a.length} → ${c.length} characters\n${lost.length ? 'WRONG prefixes lost: ' + lost : 'ok    prefixes all kept'}: ${Object.keys({ ...pa, ...pc }).map(k => `${k} ${pa[k] || 0}→${pc[k] || 0}`).join(', ')}`);
  const short = s => [...s.matchAll(/@media[^{]*/g)].filter(m => /[<>]/.test(m[0])).length, n = short(c) - short(a); if (n > 0) bad++;
  console.log(n > 0 ? `WRONG ${n} media queries in the shorter form` : 'ok    media queries in the same form');
}

/* the ways a minifier writes the same value: brackets round a product, x/25 for x*0.04, no 0% and 100% at a gradient's ends, no
   blur of 0 in a shadow, no second 0 in translate(). Part 3 checks what the browser makes of them */
const SAME = `window.sameValue = v => v.replace(/(gradient\\((?:[^,()]+, ?)?(?:rgba?\\([^)]*\\)|<[^>]*>)) 0%/g, '$1').replace(/ 100%\\)/g, ')').replace(/\\/ ?(25|2)\\b/g, (_, n) => '*' + 1 / n).replace(/, ?0\\)/g, ')').replace(/(?<= |^|,)0(?:px)?(?= )/g, '').replace(/[\\s()]/g, '')`;
{
  const p = await browser.newPage(); await p.addInitScript(SAME); await p.goto('about:blank');
  for (const name of ['base', 'page']) {
    const r = await p.evaluate(([A, C]) => {
      const probe = document.createElement('i'); document.body.append(probe);
      const parts = x => { const o = []; let d = 0, b = ''; for (const c of x) { if (/[([]/.test(c)) d++; if (/[)\]]/.test(c)) d--; if (c === ',' && !d) { o.push(b); b = ''; } else b += c; } return [...o, b].map(y => y.replace(/["']/g, '').replace(/\s+/g, ' ').replace(/\s*([>+~,()])\s*/g, '$1').trim().toLowerCase()); };
      const num = v => v.replace(/\s+/g, ' ').replace(/(-?[\d.]+)ms\b/g, (_, n) => n / 1000 + 's').replace(/-?\d*\.?\d+/g, n => String(+n)).replace(/\s*([,()/*])\s*/g, '$1').trim();
      const k = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const col = v => v.replace(/#[0-9a-f]{3,8}\b|rgba?\([^()]*\)|\b(?:white|black|transparent)\b/gi, x => { probe.style.color = ''; probe.style.color = x; const n = (getComputedStyle(probe).color.match(/[\d.]+/g) || []).map(Number); return `<${n.slice(0, 3)},${Math.round((n[3] ?? 1) * 255 / 2)}>`; });
      const real = (n, v) => sameValue(raw(n, v)), raw = (n, v) => { if (n.startsWith('--') || /var\(/.test(v)) return num(col(v)); probe.style.cssText = 'position:absolute'; probe.style.setProperty(n, v); return num(col(getComputedStyle(probe).getPropertyValue(n))); };
      const map = s => { const h = new CSSStyleSheet(), m = new Map(); h.replaceSync(s); (function walk(rules, at) { for (const r of rules) { const here = r.selectorText ?? r.keyText, st = r.style, ctx = r.media ? '@' + r.media.mediaText : r.name ?? r.constructor.name;
        if (st) for (const x of here ? parts(here) : [r.constructor.name]) for (const n of st) m.set(`${at} { ${x} } ${n}`, st.getPropertyValue(n) + (st.getPropertyPriority(n) && ' !important')); if (r.cssRules?.length) walk(r.cssRules, st ? at : at + ' ' + num(ctx)); } })(h.cssRules, ''); return m; };
      const a = map(A), c = map(C), out = []; for (const key of new Set([...a.keys(), ...c.keys()])) { const x = a.get(key), y = c.get(key); if (x === y || key.includes('--lightningcss')) continue; const n = key.slice(key.lastIndexOf('} ') + 2); if (x == null || y == null || /!/.test(x) !== /!/.test(y) || real(n, x.replace(' !important', '')) !== real(n, y.replace(' !important', ''))) out.push([key, x, y]); }
      return { n: a.size, out }; }, dirs.map(d => css(d, name)));
    bad += r.out.length; console.log(`${r.out.length ? 'WRONG' : 'ok   '} ${name}.css: ${r.n} declarations, ${r.out.length} differ`); r.out.slice(0, 40).forEach(x => console.log('     ', x.map(v => String(v).replace(/\s+/g, ' ').slice(0, 200)).join(' | ')));
  }
  await p.close();
}

const read = async (base, path, w, theme) => {
  const c = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : w === 768 ? 1024 : 900 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.bad = [];
  p.on('console', m => m.type() === 'error' && p.bad.push(m.text())); p.on('pageerror', e => p.bad.push(e.message));
  await p.addInitScript(SAME); await p.addInitScript(t => localStorage.setItem('wc-theme', t), theme); await p.route('**/playground/**', r => r.fulfill({ contentType: 'text/html', body: '' }));
  await p.goto(base + path, { waitUntil: 'load' }); await p.evaluate(async () => { await document.fonts.ready; document.querySelectorAll('img').forEach(i => i.loading = 'eager'); await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); });
  await p.waitForTimeout(3000); await p.evaluate(() => document.getAnimations().forEach(a => { try { a instanceof CSSTransition ? a.finish() : a.cancel(); } catch {} }));
  const r = await p.evaluate(() => { const o = [['html attributes', [...document.documentElement.attributes].map(a => a.name + '=' + (a.name === 'class' ? [...document.documentElement.classList].sort().join(' ') : a.value)).sort().join(' ')]];
    // the numbers of a custom property, however they are written: 180ms and .18s, #fff and rgb(255 255 255), 0.5 and .5
    const k = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), hex = x => x.replace('#', '').length < 5 ? [...x.slice(1)].map(c => c + c).join('') : x.slice(1);
    const own = v => v.replace(/\s+/g, ' ').replace(/#[0-9a-f]{3,8}\b/gi, x => { const h = hex(x).match(/../g).map(y => parseInt(y, 16)); return `rgb(${h[0]} ${h[1]} ${h[2]} / ${((h[3] ?? 255) / 255).toFixed(3)})`; }).replace(/rgb\((\d+) (\d+) (\d+)\)/g, 'rgb($1 $2 $3 / 1.000)').replace(/\btransparent\b/g, 'rgb(0 0 0 / 0.000)').replace(/(-?[\d.]+)ms\b/g, (_, n) => n / 1000 + 's').replace(/-?\d*\.?\d+/g, n => String(+n)).replace(/\bto right\b/g, '90deg').replace(/\bto bottom\b/g, '180deg').replace(/\s+/g, ' ').replace(/\s*([,()/])\s*/g, '$1').trim();
    const names = new Set(); for (const s of document.styleSheets) (function walk(rules) { for (const r of rules) { if (r.style) for (const n of r.style) if (n.startsWith('--')) names.add(n); if (r.cssRules) walk(r.cssRules); } })(s.cssRules);
    for (const e of document.querySelectorAll('*')) for (const q of [null, '::before', '::after']) { if (e.closest('head, script')) continue; const s = getComputedStyle(e, q); if (q && s.content === 'none') continue;
      const b = e.getBoundingClientRect(), v = q ? {} : { place: [b.x, b.y + scrollY, b.width, b.height].map(x => Math.round(x * 100) / 100).join(' ') }; for (const n of s) if (!n.startsWith('--')) v[n] = s.getPropertyValue(n).replaceAll(location.origin, '').replace(/^0px 0px$/, '0% 0%'); if (/gradient/.test(v['background-image'])) v['background-image'] = sameValue(v['background-image']); if (!q) for (const n of names) v[n] = sameValue(own(s.getPropertyValue(n))); o.push([e.nodeName + '.' + (e.getAttribute('class') || '') + (q || ''), v]); }
    return o; });
  await c.close(); return { r, bad: p.bad };
};
const nums = /-?\d*\.?\d+(?:e-?\d+)?/g, near = (x, y) => { if (x.replace(nums, '#') !== y.replace(nums, '#') || !/rgb|color\(/.test(x)) return false; const a = x.match(nums), b = y.match(nums); return a.every((v, i) => Math.abs(v - b[i]) <= (Math.abs(v) > 1 ? 1 : .005)); };
if (!process.argv.includes('--text')) for (const path of ['/', '/it/']) for (const w of [1440, 768, 390]) for (const theme of ['dark', 'light']) {
  const [a, c] = [await read(at[0], path, w, theme), await read(at[1], path, w, theme)], diffs = {}; let n = 0, rounded = 0, autos = 0;
  if (a.r.length !== c.r.length) { bad++; console.log('WRONG', a.r.length, c.r.length, 'elements'); }
  a.r.forEach(([name, v], i) => { const z = c.r[i]?.[1]; if (typeof v === 'string') { if (v !== z) diffs[name] = [1, v, z]; return; }
    // the minifier's own variables (--lightningcss-light, -dark) are not in the CSS as written
    for (const k of new Set([...Object.keys(v), ...Object.keys(z || {})])) { if (k.startsWith('--lightningcss-')) continue; n++; const x = v[k] ?? '', y = z?.[k] ?? ''; if (x === y) continue; if (near(x, y)) { rounded++; continue; }
      // an automatic margin is read as 0 or as what it comes to, by chance, in the same build too: what counts is where the element is
      if (k.startsWith('margin') && v.place === z?.place) { autos++; continue; } (diffs[k] ??= [0, name, x, y])[0]++; } });
  const list = Object.entries(diffs); bad += list.length + c.bad.length; console.log(`${list.length ? 'WRONG' : 'ok   '} ${path} ${w} ${theme}: ${a.r.length} elements, ${n} values, ${rounded} colours rounded, ${autos} automatic margins read otherwise with the element in the same place, ${list.length} properties differ; errors ${JSON.stringify(c.bad)}`); list.slice(0, 15).forEach(([k, d]) => console.log('     ', k, d.map(x => String(x).slice(0, 220)).join(' | ')));
}
console.log(bad ? `\n${bad} WRONG` : '\nALL OK'); await browser.close();
