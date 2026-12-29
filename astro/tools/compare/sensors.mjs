/* The 3D sensors, port against original (PIANO.md, phase 3, block E): node sensors.mjs [check]
   SELF=1: the original against itself. The page runs on a clock of ours (pages.mjs), so a turn is compared frame by frame.
   Position and rotation are read from the page's own window.wcProject: four points of the housing, not on one plane, on the
   canvas. The canvases are compared too, on their own pixels (fingerprint of getImageData) */
import { launch, browser, serveInstead } from './lib.mjs';
import { address, failed, frames, freeze, library, open, original, same, sameSequence, settle, shot, stopClock } from './pages.mjs';

const only = process.argv.slice(2).find(a => !a.startsWith('--'));
const run = async (name, fn) => { if (only && name !== only) return; const t = Date.now(); console.log('== ' + name); await fn(); console.log(`   (${Math.round((Date.now() - t) / 1000)} s)`); };
const pair = fn => Promise.all([fn('O'), fn('N')]), both = async fn => [await fn('O'), await fn('N')];
const ALL = [0, 1, 2, 3, 4];   // hero, Poseidon, Echo, Hygea, roadmap
{ const p = await open('O', 'en', {}); await p.waitForTimeout(4000); await p.context().close(); }   // cold start, and the CDN's three in memory

/* noted in the page: WebGL contexts asked for, errors and warnings; pointer events carry our clock's time, because the
   sensor's spin comes from their timeStamp */
const INIT = () => { if (window !== top) return;
  // the antenna's waves and the scan (4 s and more, not on our clock) are held as they start, so a picture always has them
  document.addEventListener('animationrun', e => { if (window.__hold3d && e.target.closest('.hud')) e.target.getAnimations().forEach(a => { a.pause(); a.currentTime = 1000; }); });
  window.__gl = []; const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (window.__noGL && /webgl/.test(t)) { __gl.push(null); return null; } const c = get.call(this, t, ...a); if (/webgl/.test(t) && !__gl.includes(c)) __gl.push(c); return c; };
  Object.defineProperty(PointerEvent.prototype, 'timeStamp', { get() { return performance.now(); } });
  const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => window.__noSnap && (ms === 140 || ms === 160) ? 0 : st(f, ms, ...a);
  window.__said = []; const w = console.warn; console.warn = (...a) => { __said.push(a.map(x => x?.message || x?.type || String(x)).join(' ')); w.apply(console, a); }; };
/** loaded: wait for the models in reach of these canvases; the entrance is taken away with settle, unless keep */
const ready = async (which, lang, { wait = [0], keep = false, still = true, ...opt } = {}) => {
  // keep: the clock stands still from the start and the entrance is walked through; otherwise a minute on, all is done
  const p = await open(which, lang, { clock: true, init: INIT, ...opt, go: !keep });
  if (keep) { await p.clock.pauseAt(new Date('2026-01-01T10:00:05Z').getTime()); await p.goto(address(which, lang), { waitUntil: 'load' }); await frames(p, 60); } else { await stopClock(p); await settle(p); }
  if (wait.length) await loaded(p, wait); if (still) await frames(p, 200, 4); return p; };
const loaded = (p, list) => p.evaluate(async list => { const c = document.querySelectorAll('canvas.dev3d'), t = Date.now(); for (let k = 0; k < 1500 && !list.every(i => window.wcProject?.(c[i], 'led')); k++) await new Promise(r => __st(r, 20)); if (!list.every(i => window.wcProject?.(c[i], 'led'))) throw new Error('the models never came'); }, list);

/** one look at the sensors: where four points of each are, their state and their picture */
const look = (p, list = ALL, pixels = true) => p.evaluate(([list, pixels]) => { const c = [...document.querySelectorAll('canvas.dev3d')], r = v => Math.round(v * 100) / 100;
  return list.map(i => { const e = c[i], b = e.getBoundingClientRect(); let print = null;
    if (pixels && e.width && e.height) { const d = new Uint32Array(e.getContext('2d').getImageData(0, 0, e.width, e.height).data.buffer); let h = 2166136261, full = 0; for (const v of d) { h = Math.imul(h ^ v, 16777619); if (v) full++; } print = [h >>> 0, full]; }
    return { model: e.dataset.model, at: ['led', 'antenna', 'bracket', 'base'].map(k => { const q = window.wcProject?.(e, k); return q && [r(q.x), r(q.y), q.front]; }), box: [r(b.left), r(b.top + scrollY), r(b.width), r(b.height), e.width, e.height], cls: e.className, turn: (e.wcTurn || []).map(r), led: r(e.wcLed || 0), print }; }); }, [list, pixels]);
const report = (label, names, o, n) => { const i = o.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(n[i]));
  if (i < 0 && o.length === n.length) { same(label, 1, 1); return; }
  const j = o[i].findIndex((x, j) => JSON.stringify(x) !== JSON.stringify(n[i][j])), k = Object.keys(o[i][j]).filter(k => JSON.stringify(o[i][j][k]) !== JSON.stringify(n[i]?.[j]?.[k])); same(`${label}: at ${names[i]}, ${o[i][j].model} (view ${j})`, k.map(k => [k, o[i][j][k]]), k.map(k => [k, n[i]?.[j]?.[k]])); };
// the observers' notices (a sensor came on screen) are in before our clock moves
const put = async (p, y, n = 90) => { await p.evaluate(y => { window.__noSnap = true; scrollTo(0, y); return new Promise(r => __raf(() => __raf(() => __st(r, 80)))); }, y); await frames(p, 3); await frames(p, n, 6); };
const top = (p, q) => p.evaluate(q => document.querySelector(q).getBoundingClientRect().top + scrollY, q);
const errors = (label, p) => same(label + ': console errors', [], p.bad);

/* the turn-in, once: the hero's as the entrance hands over, the cards' and (none) the roadmap's as they come on screen */
await run('entrance', async () => {
  for (const lang of ['en', 'it']) for (const w of [1440, 390]) { const names = [];
    const [o, n] = await pair(async which => { const p = await ready(which, lang, { w, keep: true, still: false }), list = [], see = async (name, l) => { list.push(await look(p, l)); which === 'O' && names.push(name); };
      await frames(p, 20); await see('behind the entrance', [0]); await settle(p);
      for (let i = 0; i < 40; i++) { await frames(p, 4); await see(`hero, frame ${4 * i + 4}`, [0]); }
      await put(p, await top(p, '#moduli'), 1); await loaded(p, [1, 2, 3]); for (let i = 0; i < 40; i++) { await frames(p, 4); await see(`cards, frame ${4 * i + 4}`, [1, 2, 3]); }
      await put(p, 0); await put(p, await top(p, '#moduli'), 6); await see('cards again', [1, 2, 3]);
      await put(p, await top(p, '#percorso'), 1); await loaded(p, [4]); for (let i = 0; i < 20; i++) { await frames(p, 4); await see(`roadmap, frame ${4 * i + 4}`, [4]); }
      if (which === 'N') errors(`${lang} ${w}`, p); await p.context().close(); return list; });
    report(`${lang} ${w}: ${names.length} looks`, names, o, n); const turns = n.slice(1, 41).map(x => x[0].at[0]?.[0]); console.log(`     hero's LED, x on the canvas: ${turns.filter((_, i) => i % 6 === 0).join(', ')}`); }
});

/* the roadmap: the same scroll points, down and up, then the glides frame by frame: turn, LED, waves, scan, ring */
const road = p => p.evaluate(() => { const h = document.querySelector('.hud'), b = document.querySelector('.orbit__bead'); return { model: 'hud', at: h.querySelector('.hud__waves').style.transform, box: h.getAttribute('style'), cls: h.className, turn: b.getAttribute('style'), code: document.querySelector('.orbit__code').textContent, lit: document.querySelectorAll('.orbit__arc.is-lit').length }; });
await run('roadmap', async () => {
  for (const [lang, w, h] of [['en', 1440, 900], ['it', 1440, 900], ['en', 390, 844], ['en', 820, 1180], ['en', 1280, 620]]) { const names = [];
    const [o, n] = await pair(async which => { const p = await ready(which, lang, { w, h }), list = [], see = async name => { list.push([...await look(p, [4]), await road(p)]); which === 'O' && names.push(name); };
      const y = await top(p, '#percorso'), span = await p.evaluate(() => document.getElementById('percorso').offsetHeight - innerHeight); await put(p, y); await loaded(p, [4]); await frames(p, 90, 6);
      const F = Array.from({ length: 24 }, (_, i) => -.05 + i * .05); for (const f of [...F, ...F.filter((_, i) => i % 2).reverse()]) { await put(p, y + span * f); await see(`${f.toFixed(2)} of the pin`); }
      await p.evaluate(() => { window.__noSnap = false; }); await put(p, y); await p.evaluate(() => { window.__noSnap = false; }); await p.mouse.move(w * .25, h * .5);
      if (w > 640) for (const dy of [100, 100, 100, 100, -100, -100]) { await p.mouse.wheel(0, dy); await p.waitForTimeout(60); for (let i = 0; i < 22; i++) { await frames(p, 4); await see(`a wheel step of ${dy}, frame ${4 * i + 4}`); } }
      if (which === 'N') errors(`${lang} ${w}`, p); await p.context().close(); return list; });
    report(`${lang} ${w}x${h}: ${names.length} looks`, names, o, n); console.log('     turn at the stops: ' + [3, 9, 15, 21].map(i => names[i] + ' ' + n[i][0].turn).join('; ')); }
});

/* turned by hand: the mouse (sideways and up and down), a flick that spins on, held still before letting go, the keys; then
   the way back to its pose. A finger turns it sideways; an upright swipe scrolls the page */
await run('hand', async () => {
  for (const reduce of [false, true]) { const names = [];
    const [o, n] = await pair(async which => { const p = await ready(which, 'en', { reduce }), list = [], see = async (name, i) => { list.push(await look(p, [i])); which === 'O' && names.push(name); };
      const follow = async (name, i) => { for (let k = 0; k < 45; k++) { await frames(p, 6); await see(`${name}, frame ${6 * k + 6} after`, i); } };
      for (const [name, i, q] of [['hero', 0, '#top'], ['Echo card', 2, '#moduli'], ['roadmap', 4, '#percorso']]) {
        await put(p, i ? await top(p, q) : 0); await loaded(p, [i]); await frames(p, 200, 4);
        const b = await p.evaluate(i => { const r = document.querySelectorAll('canvas.dev3d')[i].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, i), [x, y] = b;
        const drag = async (dx, dy, hold) => { await p.mouse.move(x, y); await p.mouse.down(); for (let k = 1; k <= 8; k++) { await p.mouse.move(x + dx * k / 8, y + dy * k / 8); await p.waitForTimeout(20); await frames(p, 1); } await see(`${name} dragged ${dx}, ${dy}`, i); if (hold) await frames(p, 10); await p.mouse.up(); await p.waitForTimeout(30); };
        await drag(90, 40, true); await follow(`${name} held, let go`, i); await drag(-140, -30, false); await follow(`${name} flicked`, i);
        if (i) { await p.evaluate(i => document.querySelectorAll('canvas.dev3d')[i].focus({ preventScroll: true }), i); for (const k of ['ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowDown']) { await p.keyboard.press(k); await frames(p, 2); await see(`${name} ${k}`, i); } await follow(`${name} keys`, i); } }
      if (which === 'N') errors('1440', p); await p.context().close(); return list; });
    report(`1440 mouse and keys${reduce ? ', reduced motion' : ''}: ${names.length} looks`, names, o, n); }
  const [o, n] = await both(async which => { const p = await open(which, 'en', { w: 390, init: INIT }); await settle(p); await p.waitForTimeout(2500); const cdp = await p.context().newCDPSession(p), log = [];
    await p.evaluate(() => { const c = document.querySelectorAll('canvas.dev3d')[2]; scrollTo(0, c.getBoundingClientRect().top + scrollY - 300); }); await p.waitForTimeout(5000);
    const spot = () => p.evaluate(() => { const c = document.querySelectorAll('canvas.dev3d')[2], r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }), rest = async () => (await look(p, [2]))[0].at;
    // where it comes to rest, however slow the machine
    const calm = async () => { let end = await rest(); for (let k = 0; k < 60; k++) { await p.waitForTimeout(500); const e = await rest(), done = JSON.stringify(e) === JSON.stringify(end); end = e; if (done) break; } return end; };
    const finger = async (dx, dy) => { const [x, y] = await spot(), a = await calm(), y0 = await p.evaluate(() => scrollY), send = (type, k) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: k == null ? [] : [{ x: x + dx * k / 8, y: y + dy * k / 8 }] });
      await send('touchStart', 0); for (let k = 1; k <= 8; k++) { await send('touchMove', k); await p.waitForTimeout(20); } const mid = await rest(); await send('touchEnd'); await p.waitForTimeout(2500); const end = await calm(); const y1 = await p.evaluate(() => scrollY); return { turned: Math.abs(mid[0][0] - a[0][0]) > 3, scrolled: Math.abs(y1 - y0) > 40, backInPose: end.every((q, i) => Math.abs(q[0] - a[i][0]) < .5 && Math.abs(q[1] - a[i][1]) < .5) }; };
    log.push(['sideways', await finger(100, 0)], ['upright', await finger(0, -150)]); await p.context().close(); return log; });
  same('390 finger ' + JSON.stringify(n), o, n);
});

/* one WebGL context; each model asked for once, from the right place in both languages */
await run('files', async () => {
  for (const lang of ['en', 'it']) { const [o, n] = await both(async which => { const p = await open(which, lang, { init: INIT, go: false }), got = []; p.on('response', r => /\.glb/.test(r.url()) && got.push(new URL(r.url()).pathname + ' ' + r.status())); await p.goto(address(which, lang), { waitUntil: 'load' }); await settle(p);
      const h = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < h; y += 600) { await p.evaluate(v => scrollTo(0, v), y); await p.waitForTimeout(500); } await p.waitForTimeout(1500);
      const r = { got: got.sort(), contexts: await p.evaluate(() => __gl.filter(Boolean).length), drawn: await p.evaluate(() => document.querySelectorAll('.dev3d.is-ready').length), said: await p.evaluate(() => __said), bad: p.bad }; await p.context().close(); return r; });
    same(`${lang}: ${JSON.stringify(n)}`, o, n); }
});

/* no WebGL, a model that does not load (refused, missing, broken), three itself missing, the context lost: the page as the original's */
await run('without', async () => {
  const page = p => p.evaluate(() => ({ drawn: [...document.querySelectorAll('.dev3d')].map(e => e.classList.contains('is-ready')).join(), opacity: [...document.querySelectorAll('.dev3d')].map(e => getComputedStyle(e).opacity).join(), size: [...document.querySelectorAll('.dev3d')].map(e => e.width + 'x' + e.height).join(), api: [typeof window.wcProject, typeof window.wcTurn, typeof window.wcRedraw].join(), said: __said.map(x => x.replace(/https?:\/\/[^/ ]+/g, '')), ready: document.documentElement.dataset.ready, lenis: document.documentElement.classList.contains('lenis'), dots: document.querySelectorAll('.stepdots').length, chart: document.querySelectorAll('.chart__col').length }));
  // clocked: on our clock, so the sensors that do draw are at the same point of their turn; what cannot load has had its time
  const walk = async (p, clocked = true) => { const log = [], seen = [], wait = async n => clocked ? frames(p, n, 4) : p.waitForTimeout(n * 16); if (clocked) await stopClock(p); await settle(p); await wait(250);
    for (const q of ['#top', '#moduli', '#percorso']) { const y = await top(p, q); if (clocked) await put(p, y); else await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(3000); await wait(250); log.push([q, await page(p)]); for (let i = 0; i < 2; i++) { await freeze(p); await p.waitForTimeout(120); } seen.push(await shot(p)); }
    await p.evaluate(() => { window.__noSnap = false; document.querySelectorAll('#percorso [data-go]')[2].click(); }); await wait(200); log.push(['a stage picked', await road(p), await p.evaluate(() => Math.round(scrollY))]);
    log.push([...new Set(p.bad.map(x => x.replace(/https?:\/\/[^/ ]+/g, '')))]); return [log, seen]; };   // each once: three is several files in the original, one in the port
  const model = /echo\.glb/, every = /\.glb/;
  const cases = { 'no WebGL (getContext gives null)': { init: `window.__noGL = true;(${INIT})()` }, 'one model refused': { block: model }, 'one model missing (404)': { answer: [model, { status: 404, body: '' }] }, 'one model broken': { answer: [model, { status: 200, contentType: 'model/gltf-binary', body: 'not a model' }] }, 'no model at all': { block: every }, 'three missing': { lib: 'three' } };
  for (const [name, c] of Object.entries(cases)) for (const w of name.startsWith('no WebGL') ? [1440, 390] : [1440]) { const st = {};
    await sameSequence(`${w} ${name}`, ['hero', 'cards', 'roadmap'], async which => { const p = await open(which, 'en', { w, clock: true, init: c.init || INIT, block: c.lib ? await library(which, c.lib) : c.block, go: false }); if (c.answer) await p.context().route(c.answer[0], r => r.fulfill(c.answer[1])); await p.goto(address(which, 'en'), { waitUntil: 'load' }); const [log, seen] = await walk(p); st[which] = log; await p.context().close(); return seen; }, { noise: true });
    same(`${w} ${name}: ${JSON.stringify(st.N[1][1])}`, st.O, st.N); if (st.N.at(-1).length) console.log('     console: ' + JSON.stringify(st.N.at(-1))); }
  // a browser that has no WebGL at all
  const [o, n] = await both(async which => { const b = await launch({ args: ['--disable-3d-apis'] }), p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.bad = []; p.on('pageerror', e => p.bad.push('PAGEERROR ' + e.message)); serveInstead('/', which === 'O' || process.env.SELF ? original() : null);
    await p.addInitScript(INIT); await p.goto(address(which, 'en'), { waitUntil: 'load' }); const [log] = await walk(p, false); await b.close(); return log; });
  same(`a browser without WebGL: ${JSON.stringify(n[1][1])}`, o, n); serveInstead('/', null);
  const [lo, ln] = await both(async which => { const p = await open(which, 'en', { init: INIT }); await settle(p); await p.waitForTimeout(3000); await p.evaluate(() => __gl.find(Boolean).getExtension('WEBGL_lose_context').loseContext()); await p.waitForTimeout(500); await p.evaluate(() => scrollTo(0, document.querySelector('#moduli').offsetTop)); await p.waitForTimeout(2500); const r = [await page(p), p.bad]; await p.context().close(); return r; });
  same(`the context lost: ${JSON.stringify(ln[0].said)}`, lo, ln);
});

/* the window and the theme change, half way through the roadmap */
await run('changes', async () => { const names = [];
  const [o, n] = await pair(async which => { const p = await ready(which, 'en', {}), list = [], see = async name => { list.push([...await look(p), await road(p)]); which === 'O' && names.push(name); };
    const go = async f => { const y = await top(p, '#percorso'), span = await p.evaluate(() => document.getElementById('percorso').offsetHeight - innerHeight); await put(p, y + span * f); await loaded(p, [4]); await frames(p, 60, 6); };
    await go(.5); await see('.5 of the roadmap');
    for (const [width, height] of [[1100, 800], [800, 1000], [390, 844], [1920, 1080], [1440, 900]]) { await p.setViewportSize({ width, height }); await p.waitForTimeout(300); await frames(p, 60, 2); await see(`${width}x${height}, where it was`); await go(.5); await see(`${width}x${height}`); }
    await p.evaluate(() => document.querySelector('.theme-toggle').click()); await frames(p, 40); await see('theme switched'); if (which === 'N') errors('1440', p); await p.context().close(); return list; });
  report(`${names.length} looks`, names, o, n);
});

/* pictures of the three places, both languages and themes: whole screens, so the glow, ring and shadows around them too */
await run('pictures', async () => {
  for (const lang of ['en', 'it']) for (const w of [1440, 390]) for (const theme of ['dark', 'light']) {
    await sameSequence(`${lang} ${w} ${theme}`, ['hero', 'cards', 'roadmap .1', 'roadmap .4', 'roadmap .55', 'roadmap .7', 'roadmap 1'], async which => { const p = await ready(which, lang, { w, theme }), pics = [], pic = async () => { for (let i = 0; i < 2; i++) { await freeze(p); await p.waitForTimeout(100); } pics.push(await shot(p)); };
      // the hero's dashboard has come on (it loads in its own time)
      await p.evaluate(async () => { window.__hold3d = true; for (let k = 0; k < 500 && !document.querySelector('.hero-scene__screen.is-live'); k++) await new Promise(r => __st(r, 20)); }); await frames(p, 30);
      await pic(); await put(p, await top(p, '#moduli')); await loaded(p, [1, 2, 3]); await frames(p, 250, 4); await pic(); const y = await top(p, '#percorso'), span = await p.evaluate(() => document.getElementById('percorso').offsetHeight - innerHeight); await put(p, y); await loaded(p, [4]);
      for (const f of [.1, .4, .55, .7, 1]) { await put(p, y + span * f); await pic(); } if (which === 'N') errors(`${lang} ${w} ${theme}`, p); await p.context().close(); return pics; }, { noise: true }); }
});

console.log(failed() ? `\n${failed()} DIFFERENCES` : '\nALL OK'); await browser.close();
