/* The page WITH its scripts, opened the same way in both versions, for blocks.mjs and behaviour.mjs.
   The original is cut to the blocks already ported (upto), so the two are always comparable */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { browser as b, diff, out, root, url } from './lib.mjs';

const src = readFileSync(join(root, 'index.html'), 'utf8');
const cut = (s, from, to) => { const i = s.indexOf(from), j = s.indexOf(to, i); if (i < 0 || j < 0) throw new Error('not found: ' + (i < 0 ? from : to)); return s.slice(0, i) + s.slice(j); };
/** the original with the blocks up to A, B, C or E; its one selector that never matched is fixed (PIANO.md, decision 3) */
export function original(upto = 'E') {
  let s = src.replace("'#problema .section-head p'", "'.problem__head p'");
  if (upto < 'D') {
    s = cut(s, '  // the market chart, built', '  if (window.ScrollCraft)');
    s = cut(s, '  var html = document.documentElement, reduce', '});\n</script>\n<script type="module" src="js/devices3d.js">');
  }
  if (upto < 'E') s = s.replace('<script type="module" src="js/devices3d.js"></script>\n', '');
  if (upto < 'C') s = cut(s, '<script>\n/* the entrance, one GSAP timeline', '<!-- GSAP + ScrollTrigger');
  if (upto < 'B') {
    s = s.replace(/<script (defer )?src="(https:|assets\/scrollcraft)[^>]*><\/script>\n/g, '').replace(/<script type="module" src="assets[^>]*><\/script>\n/g, '');
    s = cut(s, '  // smooth scrolling (wheel and trackpad', "  // the menu's closing animation");
    s = s.replace('  if (window.ScrollCraft) ScrollCraft.mount(document);\n', '');
  }
  return s;
}

/* the frames' dashboard is random and loads a map: a still page takes its place, which answers like it and notes the calls */
const STUB = `<!doctype html><html><body style="margin:0;height:100vh;background:linear-gradient(135deg,#123,#24aacc)"><script>
window.calls=[];window.wcDemo={show:function(k){calls.push('show '+k)},pause:function(o){calls.push('pause '+!!o)}};parent.postMessage({wcDemo:'ready'},location.origin)</script></body></html>`;

/* SELF=1: the original takes the port's place too, so a check can be tried on the original against itself */
const T0 = new Date('2026-01-01T10:00:00Z').getTime();
/** a page opened with clock: stopped at the same instant in every version, then moved on frame by frame (16 ms), so two
    versions can be compared half way through a glide; every: after so many, a real frame and what it brings
    (scroll events, then the observers' notices). CSS transitions and animations are not on this clock: see freeze */
export const stopClock = async p => { await p.clock.pauseAt(T0 + 60000); await frames(p, 40); };
export const frames = (p, n, every = 1) => p.evaluate(async ([n, every]) => { for (let i = 1; i <= n; i++) { await __pwClock.controller.runFor(16); if (i % every === 0) await new Promise(r => __raf(() => __st(r, 0))); } }, [n, every]);

/** where a page opened with go: false is (SELF counted in) */
export const address = (as, lang) => url(as === 'N' && process.env.SELF ? 'O' : as, lang);

/** opts: w, theme (null = the visitor never chose), reduce, stub (false = the real playground), upto, block (regexp of addresses to refuse), init */
export async function open(as, lang, { w = 1440, h, theme = 'dark', reduce = false, stub = true, upto = 'E', block, init, go = true, clock = false } = {}) {
  const which = as === 'N' && process.env.SELF ? 'O' : as;
  const phone = w < 640;
  const c = await b.newContext({ viewport: { width: w, height: h || (phone ? 844 : 900) }, isMobile: phone, hasTouch: phone, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const p = await c.newPage(); p.bad = [];
  p.on('console', m => m.type() === 'error' && p.bad.push(m.text().slice(0, 200))); p.on('pageerror', e => p.bad.push('PAGEERROR ' + e.message));
  p.on('response', r => r.status() >= 400 && p.bad.push(r.status() + ' ' + r.url()));
  // only the first time in this tab, so what the page itself saves afterwards stays
  await c.addInitScript(([t, l]) => { if (window !== top || sessionStorage.getItem('cmp')) return; sessionStorage.setItem('cmp', '1'); if (t) localStorage.setItem('wc-theme', t); if (l) localStorage.setItem('wc-lang', l); }, [theme, which === 'O' ? lang : null]);
  // the page on a clock of ours (see frames): install keeps the browser's own frames, to wait for real drawing
  if (clock) { await p.addInitScript(() => { window.__raf = requestAnimationFrame.bind(window); window.__st = setTimeout.bind(window); }); await p.clock.install({ time: T0 }); }
  if (init) await p.addInitScript(init);
  if (stub) await c.route(u => u.pathname.startsWith('/playground/') && u.searchParams.has('embed'), r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: STUB }));
  if (which === 'O') await c.route(u => u.href === url('O'), r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: original(upto) }));
  if (block) await c.route(block, r => r.abort());
  if (go) await p.goto(url(which, lang), { waitUntil: 'load' });
  return p;
}

/** no entrance, every picture and font in */
export const settle = async p => {
  await p.evaluate(async () => {
    document.documentElement.classList.remove('intro-on'); document.querySelector('.intro')?.remove();
    document.querySelectorAll('img').forEach(i => i.loading = 'eager'); await document.fonts.ready;
    await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
  });
};
/** CSS animations held at the same instant, transitions done */
export const freeze = (p, ms = 1000) => p.evaluate(ms => document.getAnimations().forEach(a => { try { if (a instanceof CSSTransition) a.finish(); else { a.pause(); a.currentTime = ms; } } catch {} }), ms);
export const shot = async (p, name) => PNG.sync.read(await p.screenshot(name ? { path: join(out, name + '.png') } : {}));

/** STATES=1: no pictures, only states, texts and places (they take most of the time, and the sensors make them vary) */
export const STATES = !!process.env.STATES;
/** every element of the page, but the frames' and the canvases' insides: classes, text of its own, place, what the CSS and the
    scripts give it now. Left out: what differs on purpose (the language link; the theme's label, already compared by itself) */
export const everything = p => p.evaluate(() => [...document.body.querySelectorAll('*')].filter(e => !e.matches('script, .lang-toggle, .lang-toggle *') && !e.closest('.intro')).map(e => {
  const s = getComputedStyle(e), r = e.getBoundingClientRect(), n = v => Math.round(v * 10) / 10;
  return [e.nodeName, e.getAttribute('class'), [...e.childNodes].filter(c => c.nodeType === 3).map(c => c.data.replace(/\s+/g, ' ').trim()).join(''), n(r.x), n(r.y), n(r.width), n(r.height), s.opacity, s.visibility, s.transform, s.color, s.backgroundColor].join(' '); }));
/** the same list in both versions: says the first elements that differ */
export const sameEverything = (label, o, n) => { const d = o.map((x, i) => x === n[i] ? null : [x, n[i]]).filter(Boolean); if (!d.length && o.length === n.length) return same(`${label}: ${n.length} elements`, 1, 1); same(`${label}: ${d.length} of ${o.length} elements differ, the first`, d[0]?.[0] ?? o.length, d[0]?.[1] ?? n.length); };

let bad = 0;
export const failed = () => bad;
/** a check: same value in both versions (or a plain true) */
export function same(label, o, n) {
  const a = JSON.stringify(o), c = JSON.stringify(n), ok = a === c; if (!ok) bad++;
  console.log((ok ? 'ok   ' : 'DIFF ') + label + (ok ? '' : `\n     original ${a}\n     port     ${c}`));
}
/** pictures of the two versions. A difference is random only if the original also differs from itself, on the same rows
    and by at least as much (PIANO.md); again(which) takes a new picture, on a new page */
export async function samePicture(label, a, c, again) {
  const d = diff(a, c); if (!d.n) return true;
  const os = [a], ns = [c]; let self = { n: 0, text: '' };
  for (let i = 0; i < 10; i++) {
    os.push(await again('O')); ns.push(await again('N'));
    for (const x of os) for (const y of os) { const e = diff(x, y); if (e.n > self.n) self = e; }
    if (self.n >= d.n && ns.some(x => os.some(y => !diff(x, y).n))) break;
  }
  const match = ns.some(x => os.some(y => !diff(x, y).n)), random = match && self.n >= d.n;
  if (!random) bad++;
  console.log(`${random ? 'rand ' : 'DIFF '}${label}: ${d.text} | original/original: ${self.text || 'never differs'} | ${match ? 'some pairs match' : 'no pair matches'}`);
  return random;
}

/** the address (regexp) of a library's file: from the CDN in the original; in the port, the bundle that puts it on window */
export async function library(as, name) {
  const which = as === 'N' && process.env.SELF ? 'O' : as;
  if (which === 'O') return { gsap: /cdnjs.*gsap\.min/, customease: /cdnjs.*CustomEase/, scrolltrigger: /cdnjs.*ScrollTrigger/, lenis: /lenis\.min\.js/, three: /npm\/three/ }[name];
  const u = url('N'), html = await (await fetch(u)).text(), sign = { gsap: /assign\(window,\{gsap/, customease: /assign\(window,\{CustomEase/, scrolltrigger: /assign\(window,\{ScrollTrigger/, lenis: /assign\(window,\{Lenis/, three: /WebGLRenderer/ }[name];
  for (const [, f] of html.matchAll(/<script type="module" src="(\/_astro\/[^"]+)"/g)) if (sign.test(await (await fetch(new URL(f, u))).text())) return new RegExp(f.replace(/[.\/]/g, '\\$&'));
  throw new Error(name + ' not found in the port');
}

/** a whole sequence of pictures of each version, taken by itself (two pages open at once draw differently, whichever they are).
    Where the first two differ, the sequence is taken again, up to 5 times each: random only if the port's picture is also
    one of the original's, and the original's are not all the same. With noise (the pinned
    sections), as in samePicture, also if none of the port's is further from the original's than those are from each other in
    this sequence, and at least one is the same as one of the original's, wherever the original repeats itself more often than not (the
    story's drawing varies by 1/255 on some pixels, never the same ones: SELF=1 shows it) */
export async function sameSequence(label, names, take, { noise = false } = {}) {
  if (STATES) return;
  const o = [await take('O')], n = [await take('N')], differ = names.map((_, i) => i).filter(i => diff(o[0][i], n[0][i]).n);
  const eq = (x, y) => !diff(x, y).n, one = i => n.every(x => o.some(y => eq(x[i], y[i]))) && o.some(y => !eq(y[i], o[0][i]));
  const far = (x, i) => o.map(y => diff(x[i], y[i])).filter(d => d.n >= 0).sort((a, b) => a.n - b.n)[0] || { n: Infinity, max: 255 };
  // how much the original varies from itself, over the whole sequence: the noise is the same all along it
  const own = () => { const all = names.flatMap((_, i) => o.flatMap((x, a) => o.slice(a + 1).map(y => diff(x[i], y[i])))); return [Math.max(0, ...all.map(d => d.n)), Math.max(0, ...all.map(d => d.max))]; };
  const near = i => { const [n0, m0] = self; const repeats = o.some(x => o.filter(y => eq(x[i], y[i])).length > o.length / 2); return n0 > 0 && (!repeats || n.some(x => o.some(y => eq(x[i], y[i])))) && n.every(x => { const d = far(x, i); return d.n <= n0 && d.max <= m0; }); };
  const worst = i => n.map(x => far(x, i)).reduce((a, d) => ({ n: Math.max(a.n, d.n), max: Math.max(a.max, d.max) }));
  const random = i => one(i) || noise && near(i);
  let self = [0, 0]; for (let k = 0; k < 4 && !differ.every(random); k++) { o.push(await take('O')); n.push(await take('N')); self = own(); }
  for (const i of differ) { const ok = random(i); if (!ok) bad++;
    console.log(`${ok ? 'rand ' : 'DIFF '}${label} ${names[i]}: ${diff(o[0][i], n[0][i]).text} | same as the first original: ${o.filter(y => eq(y[i], o[0][i])).length}/${o.length} originals, ${n.filter(y => eq(y[i], o[0][i])).length}/${n.length} ports${noise ? `; the ports are at most ${worst(i).n} pixels, ${worst(i).max}/255 from an original` : ''}`); }
  console.log(`     ${label}: ${names.length - differ.length}/${names.length} pictures match at once${differ.length ? `, ${differ.filter(random).length} more vary in the original too (at most ${self[0]} pixels, ${self[1]}/255)` : ''}`);
}
