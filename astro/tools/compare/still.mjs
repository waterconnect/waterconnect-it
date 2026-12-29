/* Only the points where intro.mjs and blocks.mjs differed by more than 2/255 (PIANO.md, phase 3), with the sensors standing
   still: node still.mjs [part of a case's name]. The original is taken three times first, against itself, then the port twice.
   A picture passes if no channel is further than 2/255 from one of the original's and positions, texts and states are the same */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { browser, diff, out } from './lib.mjs';
import { freeze, library, open, settle, shot } from './pages.mjs';

const only = process.argv[2], LIMIT = 2;
{ const p = await open('O', 'en', {}); await p.waitForTimeout(3000); await p.context().close(); }   // cold start

const HOLD = () => { if (window !== top) return; const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => ms === 15000 && window.__hold ? 0 : st(f, ms, ...a); };
/** every sensor on screen is drawn and its picture has not changed for 1.2 s */
const still = p => p.evaluate(() => new Promise((res, rej) => { const t0 = performance.now(); let was = '', since = t0;
  (function f() { const now = performance.now(), list = [...document.querySelectorAll('canvas.dev3d')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.bottom > 0 && b.top < innerHeight; });
    const is = list.map(e => { if (!e.classList.contains('is-ready')) return 'no' + now; const d = new Uint32Array(e.getContext('2d').getImageData(0, 0, e.width, e.height).data.buffer); let h = 2166136261; for (const v of d) h = Math.imul(h ^ v, 16777619); return h; }).join() + '|' + scrollY;
    if (is !== was) { was = is; since = now; } if (now - since > 1200) return res(Math.round(now - t0)); if (now - t0 > 25000) return rej(new Error('never still')); setTimeout(f, 100); })(); }));
/** what is on screen: where, its words, its look; and the sensors' points */
const state = p => p.evaluate(() => { const r = v => Math.round(v * 100) / 100, h = document.documentElement;
  const els = [...document.querySelectorAll('body *')].filter(e => !e.closest('script,style')).map(e => [e, e.getBoundingClientRect()]).filter(([, b]) => b.width && b.bottom > 0 && b.top < innerHeight);
  return { page: [r(scrollY), h.scrollHeight, h.lang, h.dataset.theme || 'dark', h.className.split(' ').filter(c => !/^(m-enter-done|mo-safe)$/.test(c)).sort().join(' ')],
    els: els.map(([e, b]) => { const s = getComputedStyle(e); return [e.tagName + '.' + (e.getAttribute('class') || ''), r(b.x), r(b.y), r(b.width), r(b.height), s.opacity, s.color, [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join('')].join(' '); }).filter(x => !/lang-toggle/.test(x)),
    sensors: [...document.querySelectorAll('canvas.dev3d')].map(e => ['led', 'antenna', 'bracket', 'base'].map(k => { const q = window.wcProject?.(e, k); return q && [r(q.x), r(q.y)]; }).join()) }; });
const look = async (p, ms) => { await p.waitForTimeout(200); await freeze(p, ms); const pic = await shot(p); return { pic, st: await state(p) }; };

const held = async (k, lang, opt) => { const p = await open(k, lang, { ...opt, init: `(() => { window.__hold = true })();(${HOLD})()` });
  await p.evaluate(async () => { window.__tl = gsap.globalTimeline.getChildren(false, false, true).find(t => t.labels.fly); __tl.pause(0); await document.fonts.ready; await Promise.all([...document.querySelectorAll('.hero-scene img, .nav img')].map(i => i.decode().catch(() => {}))); });
  await p.waitForTimeout(3000); return p; };
const handOver = p => p.evaluate(async () => { __tl.progress(1); await Promise.resolve(); await new Promise(r => queueMicrotask(r));
  window.__scene = gsap.globalTimeline.getChildren(false, false, true).find(t => t.getChildren().some(c => c.targets && c.targets().some(e => e.classList?.contains('hero-scene__valley')))); __scene.delay(0).pause(0); });
const T = [0, .2, .5, .79, .85, 1, 1.2, 1.5, 1.8, 2, 2.2, 2.35, 2.5, 2.8, 3.2, 3.39, 3.6, 3.9, 4.2, 4.6, 5.19, 5.3, 5.45, 5.6];

const cases = [];
for (const [lib, w] of [['gsap', 1440], ['gsap', 390], ['customease', 1440], ['customease', 390], ['lenis', 390]]) cases.push([`missing ${lib} ${w}`, ['hero'], async k => {
  const p = await open(k, 'en', { w, block: await library(k, lib) }); await p.waitForTimeout(lib === 'lenis' ? 11000 : 3500); await still(p); return [p, [await look(p, 100000)]]; }]);
cases.push(['resize', ['1100x800', '800x1000'], async k => { const p = await held(k, 'en', {}), list = []; await handOver(p); await p.evaluate(() => void __scene.progress(1)); await p.waitForFunction(() => document.querySelector('.hero-scene__screen.is-live'));
  for (const [width, height] of [[1100, 800], [800, 1000]]) { await p.setViewportSize({ width, height }); await p.waitForTimeout(900); await still(p); list.push(await look(p, 100000)); } return [p, list]; }]);
for (const w of [1440, 390]) cases.push([`switches ${w}`, ['while the scene comes in', 'and back, after it'], async k => { const p = await held(k, 'en', { w }), list = []; await handOver(p); await p.evaluate(() => void __scene.time(.6));
  await p.click('.theme-toggle', { force: true }); await p.waitForTimeout(1200); await still(p); list.push(await look(p, 100000)); await p.evaluate(() => void __scene.progress(1)); await p.click('.theme-toggle'); await p.waitForTimeout(1200); await still(p); list.push(await look(p, 100000)); return [p, list]; }]);
for (const [lang, w, theme, at] of [['en', 1440, 'light', 5.6], ['it', 1440, 'dark', 5.6], ['en', 390, 'light', 3.6]]) cases.push([`instants ${lang} ${w} ${theme}`, [at + 's'], async k => { const p = await held(k, lang, { w, theme });
  for (const t of T.filter(t => t < at)) { await p.evaluate(t => void __tl.time(t), t); await freeze(p); await shot(p); } await p.evaluate(t => void __tl.time(t), at); return [p, [await look(p, 1000)]]; }]);
for (const [w, theme, step, ys] of [[1440, 'dark', 720, [1440]], [1440, 'light', 720, [1440, 10800]], [390, 'dark', 675, [2025]]]) cases.push([`scroll en ${w} ${theme}`, ys.map(y => 'y=' + y), async k => { const p = await open(k, 'en', { w, theme }), list = []; await settle(p); await p.waitForTimeout(3000);
  for (let y = 0; y <= ys.at(-1); y += step) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(700); await still(p); if (ys.includes(y)) list.push(await look(p, 1000)); } return [p, list]; }]);

const box = (A, C) => { let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0, over = 0; for (let i = 0; i < A.data.length; i += 4) { const m = Math.max(...[0, 1, 2].map(c => Math.abs(A.data[i + c] - C.data[i + c]))); if (m > LIMIT) { over++; const x = i / 4 % A.width, y = Math.floor(i / 4 / A.width); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } return over ? `${over} pixels over ${LIMIT}/255 in x ${x0}-${x1}, y ${y0}-${y1}` : ''; };
const words = (a, c) => { const d = []; for (const k of Object.keys(a)) { const n = a[k].map((x, i) => x === c[k][i] ? 0 : `${x} -> ${c[k][i]}`).filter(Boolean); if (n.length || a[k].length !== c[k].length) d.push(`${k}: ${n.length} differ, ${n.slice(0, 3).join(' ; ')}`); } return d.join(' | '); };
let open_ = 0;
for (const [name, points, take] of cases) { if (only && !name.includes(only)) continue; const t0 = Date.now(), runs = { O: [], N: [] };
  try {
    for (const [k, n] of [['O', 3], ['N', 2]]) for (let i = 0; i < n; i++) { const [p, list] = await take(k); if (k === 'N' && p.bad.some(x => !/ERR_FAILED/.test(x))) console.log('     errors: ' + p.bad); await p.context().close(); runs[k].push(list); }
    points.forEach((pt, i) => { const o = runs.O.map(r => r[i]), n = runs.N.map(r => r[i]), self = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => diff(o[a].pic, o[b].pic)).sort((a, b) => b.max - a.max)[0];
      const near = n.map(x => o.map((y, j) => ({ ...diff(y.pic, x.pic), j })).sort((a, b) => a.max - b.max || a.n - b.n)[0]), w = near[0].max >= near[1].max ? 0 : 1, st = n.map(x => o.map(y => words(y.st, x.st)).sort((a, b) => a.length - b.length)[0]).find(Boolean) || '';
      const ownSt = words(o[0].st, o[1].st) || words(o[0].st, o[2].st), ok = near[w].max <= LIMIT && !st; if (!ok) open_++;
      console.log(`${ok ? 'ok   ' : 'OPEN '}${name} ${pt}\n     original/itself: ${self.text}; port/nearest original: ${near.map(d => d.text).join(' || ')} ${box(o[near[w].j].pic, n[w].pic)}\n     states: ${st || 'the same'}${ownSt ? ' (the original from itself: ' + ownSt + ')' : ''}`);
      if (!ok) for (const [k, x] of [['O', o[near[w].j]], ['N', n[w]]]) writeFileSync(join(out, `still-${(name + ' ' + pt).replace(/[^\w.]+/g, '-')}-${k}.png`), PNG.sync.write(x.pic)); });
  } catch (e) { open_++; console.log(`OPEN ${name}: ${e.message.split('\n')[0]}`); }
  console.log(`     (${Math.round((Date.now() - t0) / 1000)} s)`); }
console.log(open_ ? `\n${open_} OPEN` : '\nALL OK'); await browser.close();
