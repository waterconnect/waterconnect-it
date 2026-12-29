/* The pinned sections, their steps and the chart, port against original (PIANO.md, phase 3, blocks D and E):
     node sections.mjs [check] [--upto=D]        SELF=1 node sections.mjs …  (the original against itself)
   AT=it-390-dark: one page only, for the pictures
   The page runs on a clock of ours, frame by frame, so both versions are looked at on the same frame of a glide */
import { browser } from './lib.mjs';
import { STATES, failed, frames, freeze, library, open, same, samePicture, sameSequence, settle, shot, stopClock } from './pages.mjs';

const only = process.argv.slice(2).find(a => !a.startsWith('--')), upto = (process.argv.find(a => a.startsWith('--upto=')) || '--upto=E').slice(7);
const run = async (name, fn) => { if (only && name !== only) return; const t = Date.now(); console.log('== ' + name); await fn(); console.log(`   (${Math.round((Date.now() - t) / 1000)} s)`); };
const both = async fn => [await fn('O'), await fn('N')];
// side by side where no picture is taken: the clock is ours, so the load changes nothing
const pair = fn => Promise.all([fn('O'), fn('N')]);
const LANGS = ['en', 'it'], WIDTHS = [1440, 390], PINS = ['dashboard', 'athena', 'paesaggio', 'percorso'];
{ const p = await open('O', 'en', { upto }); await settle(p); await p.waitForTimeout(1500); await p.context().close(); }   // cold start

/* the page's own snapping timers (140 and 160 ms) can be held, to stand still at any point of a pin */
const INIT = () => { if (window !== top) return;
  // the antenna's waves and the scan (4 s and more, not on our clock) are held as they start, so a picture always has them
  document.addEventListener('animationrun', e => { if (window.__hold3d && e.target.closest('.hud')) e.target.getAnimations().forEach(a => { a.pause(); a.currentTime = 1000; }); });
  const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => window.__noSnap && (ms === 140 || ms === 160) ? 0 : st(f, ms, ...a); };
// rest: for the pictures the page is left alone for 7 s. The browser draws the story's layers in one of a few ways, 1/255 apart, and
// which one depends on how long the page has been open: at 2.5 s the original gave one, at 7 s always the other
const ready = async (which, lang, { rest = 2500, ...opt } = {}) => { const p = await open(which, lang, { upto, clock: true, init: INIT, ...opt }); await settle(p); await p.waitForTimeout(rest); await stopClock(p);
  // which call reaches the frames first while the page is still loading is a race, in the original too: noted from here on
  await p.evaluate(() => document.querySelectorAll('iframe').forEach(f => f.contentWindow.calls?.splice(0))); return p; };

/** everything the scroll drives, as numbers and classes */
const state = p => p.evaluate(() => {
  const r = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v, $ = q => document.querySelector(q), all = q => [...document.querySelectorAll(q)];
  const on = (q, c) => all(q).map((e, i) => e.classList.contains(c) ? i : -1).filter(i => i >= 0).join();
  const css = e => { const s = getComputedStyle(e); return [s.opacity, s.transform, s.getPropertyValue('--g'), e.style.backgroundPosition].join(' ').replace(/-?\d+\.\d+(e-?\d+)?/g, n => r(+n)); };
  const land = $('.device-stage .dev3d'), hud = $('.hud'), orbit = $('.orbit');
  return {
    y: Math.round(scrollY), doodles: $('.doodles').style.transform, bar: $('header.nav').className,
    demo: ['dashboard', 'athena'].map(id => [on(`#${id} .demo__steps > li`, 'is-on'), on(`#${id} .mock__phone img`, 'is-on'), on(`#${id} .stepdots button`, 'is-on'), $(`#${id} iframe`).style.transform, $(`#${id} iframe`).contentWindow.calls?.join()]),
    story: [on('.story__steps > li', 'is-on'), on('#paesaggio .stepdots button', 'is-on'), $('#paesaggio').dataset.snap, $('#paesaggio').className, all('.story__steps > li.is-on :is(.story__tag, h3, p)').map(e => e.style.opacity + e.style.transform).join('|')],
    scene: all('.story__scene, .story__scene :is(.story__screen, .story__view-olympus, .story__layer, .story__shine, .story__sensor, .story__ping)').map(css),
    road: [on('.steps > li', 'is-on'), on('.steps > li', 'is-cur'), on('#percorso .stepdots button', 'is-on'), $('#percorso').dataset.snap, $('.orbit__code').textContent, $('.orbit__code').className, on('.orbit__arc', 'is-lit'), $('.orbit__bead').style.getPropertyValue('--turn'), hud.className, hud.getAttribute('style'), hud.querySelector('.hud__waves').style.transform, (land.wcTurn || []).map(r), r(land.wcLed), getComputedStyle(land.closest('.device-stage')).display],
    chart: [$('.chart').className, all('.chart__col').length, $('.chart').style.cssText],
  };
});
/** the first thing that differs, to read the report at a glance */
const sames = (label, points, o, n) => { const i = o.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(n[i])); if (i < 0 && o.length === n.length) return same(label, 1, 1);
  const a = o[i] || {}, c = n[i] || {}, k = Object.keys(a).find(k => JSON.stringify(a[k]) !== JSON.stringify(c[k])); same(`${label}: at ${points[i]}, ${k}`, a[k], c[k]); };
const errors = (label, p) => same(label + ': console errors', [], p.bad);
/* before a picture. Held twice: a CSS transition that ends can start another (the step's card opens, then its words) */
const still = async p => { for (let i = 0; i < 2; i++) { await freeze(p); await p.waitForTimeout(150); } };
/* the story's scene is out of sight while the page gets to the point of a picture, and drawn only then: the browser keeps
   layers and pictures at the resolution they had when first drawn, while they grow, so the same instant looks sharper or
   softer from one load to the next, in the original too. What moves is compared as values, in points and motion */
const unseen = async (p, go) => { await p.evaluate(() => { window.__hold3d = true; }); const show = v => p.evaluate(v => { document.querySelector('.story__scene').style.display = v; }, v); await show('none'); await go(); await show(''); await p.waitForTimeout(100); };
const pin = (p, id) => p.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.top + scrollY, r.height - innerHeight]; }, id);
const put = async (p, y, n = 80) => { await p.evaluate(y => { window.__noSnap = true; scrollTo(0, y); }, y); await frames(p, 2); await frames(p, n, 8); };   // 1.3 s: longer than the scrub (.4 s), the words coming in (.6 s) and the LED's flare (1.1 s)

/* standing still at every twentieth of every pin, going down and coming back up: classes, styles, the sensor's turn */
await run('points', async () => {
  for (const lang of LANGS) for (const [w, h] of [[1440, 900], [390, 844], [820, 1180], [1280, 620]]) {
    if (lang === 'it' && w !== 1440 && w !== 390) continue;
    const points = [];
    const [o, n] = await pair(async which => { const p = await ready(which, lang, { w, h }), list = [], ys = [];
      for (const id of PINS) { const [top, span] = await pin(p, id); for (let i = -1; i <= 21; i++) ys.push([`${id} ${(i / 20).toFixed(2)}`, top + span * i / 20]); }
      const [top] = await pin(p, 'mercato'); ys.push(['chart in', top - 200], ['page end', 1e6]);
      for (const [name, y] of [...ys, ...ys.filter((_, i) => i % 2).reverse()]) { await put(p, y); (which === 'O') && points.push(name); list.push(await state(p)); }
      if (which === 'N') errors(`${lang} ${w}`, p); await p.context().close(); return list; });
    sames(`${lang} ${w}x${h}: ${points.length} points, down and up`, points, o, n);
  }
});

/* the same, drawn: half way through the acts too */
await run('pictures', async () => {
  const AT = { dashboard: [0, .5, .667], athena: [.5], paesaggio: [0, .1, .2, .3, .5, .56, .7, .77, .95, 1], percorso: [.02, .25, .4, .55, .7, 1] };
  const names = PINS.flatMap(id => AT[id].map(f => `#${id} ${f}`));
  for (const lang of LANGS) for (const w of WIDTHS) for (const theme of ['dark', 'light']) if (!process.env.AT || process.env.AT === `${lang}-${w}-${theme}`) await sameSequence(`${lang} ${w} ${theme}`, names, async which => {
    const p = await ready(which, lang, { w, theme, rest: 7000 }), pics = [];
    for (const id of PINS) for (const f of AT[id]) { const [top, span] = await pin(p, id); await unseen(p, () => put(p, top + span * f)); await still(p); pics.push(await shot(p)); }
    if (which === 'N') errors(`${lang} ${w} ${theme}`, p); await p.context().close(); return pics; }, { noise: true });
});

/* on the move, frame by frame: slow and fast wheels, both ways, a trackpad's fading swipe, turning back half way, the
   menu's links into and past the pins, one link while the page is still going to another */
await run('motion', async () => {
  for (const lang of LANGS) for (const [w, h] of [[1440, 900], [1280, 620]]) {
    const points = [], settled = {};
    const [o, n] = await pair(async which => { const p = await ready(which, lang, { w, h }), list = []; settled[which] = {}; await p.mouse.move(w * .25, h * .5);
      const real = () => p.evaluate(() => new Promise(r => __raf(() => __raf(() => r()))));
      const wheel = async dy => { await p.mouse.wheel(0, dy); await real(); };
      const watch = async (name, total, act) => { for (let i = 0; i < total; i += 4) { if (act) await act(i); await frames(p, 4); (which === 'O') && points.push(`${name}, frame ${i + 4}`); list.push(await state(p)); } settled[which][name] = list.at(-1).y; };
      const rest = () => frames(p, 90);
      for (const id of PINS) {
        await p.evaluate(() => { window.__noSnap = false; }); const [top] = await pin(p, id); await p.evaluate(y => scrollTo(0, y), top); await rest();
        const steps = id === 'paesaggio' ? 6 : id === 'athena' ? 3 : 4;
        for (let i = 0; i < steps; i++) await watch(`${id}: slow step ${i + 1} down`, 88, k => k ? 0 : wheel(100));
        for (let i = 0; i < steps; i++) await watch(`${id}: slow step ${i + 1} up`, 88, k => k ? 0 : wheel(-100));
        await p.evaluate(y => scrollTo(0, y), top); await rest();
        await watch(`${id}: a mouse wheel spun fast down`, 260, k => k < 200 ? wheel(240) : 0);
        await watch(`${id}: and up`, 260, k => k < 200 ? wheel(-240) : 0);
        await p.evaluate(y => scrollTo(0, y), top); await rest();
        await watch(`${id}: a trackpad's swipe`, 160, k => k < 120 ? wheel(Math.round(90 * Math.pow(.88, k / 4)) + 1) : 0);
        await watch(`${id}: turned back half way`, 240, k => k === 0 ? wheel(100) : k === 20 ? wheel(-100) : k === 120 ? wheel(-100) : 0);
      }
      if (w > 1024) { const click = id => p.evaluate(id => document.querySelector(id === 'top' ? '.nav__logo' : `.nav__links a[href="#${id}"]`).click(), id);
        for (const id of ['percorso', 'mercato', 'dashboard', 'team', 'athena', 'top', 'mercato', 'percorso', 'moduli']) await watch(`link to ${id}`, 120, k => k ? 0 : click(id));
        await watch('link to team, then to dashboard on the way', 200, k => k === 0 ? click('team') : k === 40 ? click('dashboard') : 0);
        await watch('link to percorso, the wheel on the way', 200, k => k === 0 ? click('percorso') : k === 40 ? wheel(100) : 0); }
      if (which === 'N') errors(`${lang} ${w}x${h}`, p); await p.context().close(); return list; });
    sames(`${lang} ${w}x${h}: ${points.length} frames on the move`, points, o, n); if (lang === 'en') console.log('     stops: ' + Object.entries(settled.N).map(([k, v]) => k + ' ' + v).join('; '));
  }
});

/* pictures on the move: the same frames of a glide, stopped (run it with nothing else on the machine: under load the CSS
   transitions, which are not on our clock, end up elsewhere) */
await run('moving', async () => {
  const names = [...PINS.flatMap(id => [`#${id} first step`, `#${id} second step`, `#${id} back up`]), ...['percorso', 'dashboard', 'top'].map(x => 'link to ' + x)];
  for (const [lang, theme] of [['en', 'dark'], ['it', 'light']]) await sameSequence(`${lang} ${theme}`, names, async which => {
    const p = await ready(which, lang, { theme, rest: 7000 }), pics = [], pic = async () => { await still(p); pics.push(await shot(p)); }; await p.mouse.move(360, 450);
    for (const id of PINS) { const [top] = await pin(p, id); await p.evaluate(y => scrollTo(0, y), top); await frames(p, 90);
      for (const dy of [100, 100, -100]) { await unseen(p, async () => { await p.mouse.wheel(0, dy); await p.waitForTimeout(60); await frames(p, 32); }); await pic(); await frames(p, 60); } }
    for (const id of ['percorso', 'dashboard', 'top']) { await p.evaluate(id => document.querySelector(id === 'top' ? '.nav__logo' : `.nav__links a[href="#${id}"]`).click(), id); await unseen(p, () => frames(p, 40)); await pic(); await frames(p, 60); }
    if (which === 'N') errors(`${lang} ${theme}`, p); await p.context().close(); return pics; }, { noise: true });
});

/* a step picked with the pointer or the keys, and the dots under it */
await run('steps', async () => {
  for (const lang of LANGS) for (const [w, h] of [[1440, 900], [390, 844], [820, 1180]]) for (const reduce of [false, true]) {
    if (reduce && lang === 'it') continue;
    const points = [], names = {};
    const [o, n] = await pair(async which => { const p = await ready(which, lang, { w, h, reduce }), list = [];
      names[which] = await p.evaluate(() => [...document.querySelectorAll('.stepdots')].map(d => [d.previousElementSibling.className, getComputedStyle(d).display, [...d.children].map(b => b.getAttribute('aria-label'))]));
      const look = async name => { await frames(p, 24); (which === 'O') && points.push(name + ', on the way'); list.push(await state(p)); await frames(p, 110); (which === 'O') && points.push(name); list.push(await state(p)); };
      for (const id of PINS) { const [top] = await pin(p, id); await p.evaluate(y => scrollTo(0, y), top); await frames(p, 60);
        const count = await p.evaluate(id => document.querySelectorAll(`#${id} [data-go]`).length, id);
        const act = (sel, i, how) => p.evaluate(([id, sel, i, how]) => { const e = document.querySelectorAll(`#${id} ${sel}`)[i]; if (how === 'click') e.click(); else { e.focus({ preventScroll: true }); e.dispatchEvent(new KeyboardEvent('keydown', { key: how, bubbles: true, cancelable: true })); } }, [id, sel, i, how]);
        for (const [sel, i, how] of [['[data-go]', count - 1, 'click'], ['[data-go]', 1, 'Enter'], ['[data-go]', 2, ' '], ['.stepdots button', 0, 'click'], ['.stepdots button', count - 1, 'click']]) { await act(sel, i, how); await look(`${id}: ${how} on ${sel} ${i + 1}`); } }
      // really pressed: Tab to a step, Enter; a click where the step is drawn
      await p.evaluate(() => { const l = document.querySelector('#dashboard [data-go]'); scrollTo(0, document.getElementById('dashboard').offsetTop); l.focus({ preventScroll: true }); }); await frames(p, 60); await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await look('Tab and Enter');
      if (w > 1024) { const b = await p.locator('#dashboard [data-go]').nth(2).boundingBox(); await p.mouse.click(b.x + 30, b.y + b.height / 2); await look('a real click'); }
      else { const b = await p.locator('#dashboard .stepdots button').nth(2).boundingBox(); if (b && w < 640) { await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await look('a real tap on a dot'); } }
      if (which === 'N') errors(`${lang} ${w}`, p); await p.context().close(); return list; });
    const label = `${lang} ${w}${reduce ? ' reduced motion' : ''}`; sames(`${label}: ${points.length} looks`, points, o, n); same(`${label}: the dots' names`, names.O, names.N); if (w === 390 && !reduce) console.log('     ', JSON.stringify(names.N.map(x => x[2])));
  }
});

/* the finger in every pinned section (the browser moves the page, so real time) */
await run('touch', async () => {
  for (const lang of LANGS) {
    const [o, n] = await both(async which => { const p = await open(which, lang, { w: 390, upto }); await settle(p); await p.waitForTimeout(2600); const cdp = await p.context().newCDPSession(p), log = {};
      const idle = () => p.evaluate(() => new Promise(res => { let y = scrollY, t = performance.now(); (function f(now) { if (scrollY !== y) { y = scrollY; t = now; } now - t > 500 ? res(Math.round(y)) : requestAnimationFrame(f); })(t); }));
      const send = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y == null ? [] : [{ x: 195, y }] });
      const swipe = async (a, b, ms) => { await send('touchStart', a); for (let i = 1; i <= 8; i++) { await send('touchMove', a + (b - a) * i / 8); await p.waitForTimeout(ms); } await send('touchEnd'); const y = await idle(); return [y, (await state(p)).road.slice(0, 7), (await state(p)).story[0], (await state(p)).demo.map(d => d[0])]; };
      for (const id of PINS) { await p.evaluate(i => scrollTo(0, document.getElementById(i).offsetTop), id); await idle(); const steps = id === 'paesaggio' ? 5 : id === 'athena' ? 2 : 3; log[id] = [];
        for (let i = 0; i < steps; i++) log[id].push(await swipe(600, 400, 16)); log[id].push(await swipe(500, 490, 16)); for (let i = 0; i < steps; i++) log[id].push(await swipe(400, i % 2 ? 460 : 700, i % 2 ? 40 : 8)); }
      errors(which, p); await p.context().close(); return log; });
    for (const id of PINS) same(`${lang} 390 #${id}: swipes land on ${n[id].map(x => x[0])}`, o[id], n[id]);
  }
});

/* the real dashboards: every step's view and lit panels, on the laptop; at rest while off screen */
await run('demo', async () => {
  for (const [lang, w] of [['en', 1440], ['it', 390], ['it', 1440], ['en', 390]]) { const [o, n] = await both(async which => {
    const p = await open(which, lang, { w, upto, stub: false }); await settle(p); const log = [];
    await p.evaluate(() => scrollTo(0, document.getElementById('dashboard').offsetTop)); await p.waitForFunction(() => ['dashboard', 'athena'].every(i => document.querySelector(`#${i} iframe`).contentWindow.wcDemo), null, { timeout: 30000 }); await p.waitForTimeout(4000);
    const look = (id, i) => p.evaluate(([id, i]) => { const f = document.querySelector(`#${id} iframe`).contentWindow, d = f.document; return [id, i, f.location.hash, [...d.querySelectorAll('.wc-focus')].map(e => e.id || e.className.replace(/ ?wc-focus/, '')).join('|'), d.querySelector('#app').classList.contains('wc-focusing'), ['dashboard', 'athena'].map(k => !!document.querySelector(`#${k} iframe`).contentWindow.__wcOff), document.querySelector(`#${id} .mock__phone img.is-on`)?.dataset.demo]; }, [id, i]);
    for (const id of ['dashboard', 'athena']) { const [top, span] = await pin(p, id), stops = await p.evaluate(id => document.getElementById(id).dataset.snap.split(',').map(Number), id);
      for (const i of [...stops.keys(), ...[...stops.keys()].reverse().slice(1)]) { await p.evaluate(y => scrollTo(0, y), top + span * stops[i]); await p.waitForTimeout(1500); log.push(await look(id, i)); } }
    const saved = () => p.evaluate(() => ['dashboard', 'athena'].map(k => document.querySelector(`#${k} iframe`).contentWindow.__olympus.S.saved));
    for (const id of ['mercato', 'dashboard']) { await p.evaluate(i => scrollTo(0, document.getElementById(i).offsetTop), id); await p.waitForTimeout(1500); const a = await saved(); await p.waitForTimeout(4000); const b = await saved(); log.push([id, 'data moves', a.map((x, i) => x !== b[i])]); }
    log.push(p.bad); await p.context().close(); return log; });
    same(`${lang} ${w}: ${JSON.stringify(n)}`, o, n); }
});

/* the chart: growing and dropping back, picked with the mouse, the finger and the keys; the card and the live region.
   In Italian the original writes "$61,7 mld", the port "61,7 mld $" (PIANO.md, decision 11): that alone is evened out */
await run('chart', async () => {
  const even = s => s.replace(/\$([\d,]+) mld/g, '$1\u00a0mld\u00a0$');
  for (const lang of LANGS) for (const w of WIDTHS) for (const reduce of [false, true]) {
    if (reduce && lang === 'it') continue;
    const [o, n] = await both(async which => { const p = await ready(which, lang, { w, reduce }), log = [];
      const look = async name => log.push([name, await p.evaluate(() => { const f = document.querySelector('.chart'), t = f.querySelector('.chart__tip'); return [f.className, f.querySelector('.chart__unit').textContent, t.className, t.innerHTML.replace(/&nbsp;/g, '\u00a0'), f.querySelector('.chart__live').textContent, [...f.querySelectorAll('.is-on')].map(e => e.className + e.textContent).join('|'), f.getAttribute('aria-label'), f.querySelector('.chart__live').getAttribute('aria-live'), document.activeElement === f]; }), await p.evaluate(() => { const t = document.querySelector('.chart__tip').style; return [t.left, t.top]; })]);
      const [top] = await pin(p, 'mercato'), box = async () => p.locator('.chart__plot').boundingBox();
      await look('at first'); const H = w < 640 ? 844 : 900, ct = await p.evaluate(() => document.querySelector('.chart').getBoundingClientRect().top + scrollY);
      for (const [name, y] of [['just out', ct - H - 40], ['just in', ct - H + 40], ['whole', top], ['past it', ct + 1500], ['back', top]]) { await put(p, y); await look(name); }
      await p.locator('.chart').scrollIntoViewIfNeeded(); await frames(p, 30); await p.evaluate(() => document.getAnimations().forEach(a => { if (a instanceof CSSTransition) a.finish(); }));
      let b = await box(); const X = i => b.x + b.width * (i + .5) / 11, Y = b.y + b.height * .6;
      if (w > 640) { for (const i of [0, 5, 10]) { await p.mouse.move(X(i), Y); await frames(p, 2); await look('mouse on ' + i); } await p.mouse.move(X(5), b.y - 200); await frames(p, 2); await look('mouse out'); }
      else { for (const i of [0, 6]) { await p.touchscreen.tap(X(i), Y); await frames(p, 2); await look('tap on ' + i); } const e = await p.locator('#mercato-h').boundingBox(); if (e && e.y > 60) { await p.touchscreen.tap(e.x + 20, e.y + 10); await frames(p, 2); await look('tap outside'); } }
      await p.evaluate(() => { document.activeElement.blur(); document.querySelector('.chart').focus({ preventScroll: true }); }); await look('focus');
      for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowLeft', 'Home', 'ArrowLeft', 'ArrowRight', 'End', 'Escape', 'ArrowRight', 'Escape', 'ArrowLeft']) { await p.keyboard.press(k); await look(k); }
      await p.evaluate(() => document.activeElement.blur()); await look('blur'); if (which === 'N') errors(`${lang} ${w}`, p); await p.context().close(); return log; });
    const raw = JSON.stringify(n), O = JSON.parse(even(JSON.stringify(o))), label = `${lang} ${w}${reduce ? ' reduced motion' : ''}`;
    // where the card stands depends on its width, so on the amount's form: only in Italian, and only by a few pixels
    if (lang === 'en') same(`${label}: ${n.length} looks`, O, n); else { same(`${label}: ${n.length} looks`, O.map(x => x.slice(0, 2)), JSON.parse(even(raw)).map(x => x.slice(0, 2)));
      const off = Math.max(...O.map((x, i) => Math.max(Math.abs(parseFloat(x[2][0] || 0) - parseFloat(n[i][2][0] || 0)), Math.abs(parseFloat(x[2][1] || 0) - parseFloat(n[i][2][1] || 0))))); console.log(`     the card stands at most ${off.toFixed(1)} px away`); }
    if (lang === 'it' && !process.env.SELF) same(`${label}: the amounts read "61,7 mld $" and no English is left`, [true, false, false], [raw.includes('>61,7\u00a0mld\u00a0$<'), /\$\d/.test(raw), /base year|year before|USD Billion|\d\.\d%/.test(raw)]);
    if (w === 1440 && !reduce) console.log('     ', n.find(x => x[0] === 'End')[1][3], '|', n.find(x => x[0] === 'End')[1][4], '|', n.find(x => x[0] === 'Home')[1][4]);
  }
  if (!STATES) for (const w of WIDTHS) for (const theme of ['dark', 'light']) { const pic = async k => { const p = await ready(k, 'en', { w, theme }); await p.locator('.chart').scrollIntoViewIfNeeded(); await put(p, (await pin(p, 'mercato'))[0]); await p.evaluate(() => document.querySelector('.chart').focus({ preventScroll: true })); await p.keyboard.press('ArrowLeft'); await frames(p, 5); await still(p); const s = await shot(p); await p.context().close(); return s; };
    if (await samePicture(`${w} ${theme}: a picked year`, await pic('O'), await pic('N'), pic)) console.log(`     ${w} ${theme}: the picture of a picked year matches`); }
});

/* the theme switched while the page glides, down and up, and by the menu's link: nothing stops, every frame the same; then
   pictures, one of them half way */
await run('theme', async () => {
  const look = async p => ({ ...await state(p), theme: await p.evaluate(() => [document.documentElement.dataset.theme || 'dark', document.documentElement.classList.contains('theme-anim'), document.querySelector('.theme-toggle').getAttribute('aria-label'), document.querySelector('meta[name=theme-color]').content]) });
  const flip = p => p.evaluate(() => document.querySelector('.theme-toggle').click());
  for (const lang of LANGS) { const points = [], [o, n] = await pair(async which => { const p = await ready(which, lang), list = []; await p.mouse.move(360, 450);
      const glide = async (name, act) => { await act(); await p.waitForTimeout(60); for (let i = 0; i < 100; i += 4) { if (i === 20) await flip(p); await frames(p, 4); (which === 'O') && points.push(`${name}, frame ${i + 4}`); list.push(await look(p)); } };
      for (const id of PINS) { const [top] = await pin(p, id); await p.evaluate(y => scrollTo(0, y), top); await frames(p, 90); await glide(`${id} down`, () => p.mouse.wheel(0, 100)); await glide(`${id} up`, () => p.mouse.wheel(0, -100)); }
      await glide('link to mercato', () => p.evaluate(() => document.querySelector('.nav__links a[href="#mercato"]').click())); if (which === 'N') errors(lang, p); await p.context().close(); return list; });
    sames(`${lang}: ${points.length} frames, the theme switched on the way`, points, o, n); }
  await sameSequence('theme switched', PINS.flatMap(id => [`#${id}, half way`, `#${id}, landed`]), async which => { const p = await ready(which, 'en', { rest: 7000 }), pics = []; await p.mouse.move(360, 450);
    for (const id of PINS) { const [top] = await pin(p, id); await p.evaluate(y => scrollTo(0, y), top); await frames(p, 90); await unseen(p, async () => { await p.mouse.wheel(0, 100); await p.waitForTimeout(60); await frames(p, 16); await flip(p); await frames(p, 12); }); await still(p); pics.push(await shot(p)); await unseen(p, () => frames(p, 80)); await still(p); pics.push(await shot(p)); }
    await p.context().close(); return pics; }, { noise: true });
});

/* the window resized inside every pin: straight after, then once the page has been scrolled again */
await run('resize', async () => {
  const sizes = [[1100, 800], [800, 1000], [390, 844], [1920, 1080], [1440, 900]], points = [];
  const go = async (which, see) => { const p = await ready(which, 'en', { rest: 7000 }); for (const id of PINS) { const at = async f => { const [top, span] = await pin(p, id); await unseen(p, () => put(p, top + span * f)); }; await at(.5);
      for (const [width, height] of sizes) { await p.setViewportSize({ width, height }); await p.waitForTimeout(400); await frames(p, 40); await see(p, `${id} ${width}x${height}, straight after`); await at(.5); await see(p, `${id} ${width}x${height}, scrolled again`, true); } } if (which === 'N') errors('resize', p); await p.context().close(); };
  const [o, n] = await pair(async which => { const list = []; await go(which, async (p, name) => { (which === 'O') && points.push(name); list.push([await state(p), await p.evaluate(() => document.documentElement.scrollHeight)].reduce((a, h) => ({ ...a, h }))); }); return list; });
  sames(`${points.length} looks`, points, o, n);
  await sameSequence('resized', points.filter(x => /again/.test(x)), async which => { const pics = []; await go(which, async (p, name, pic) => { if (pic) { await still(p); pics.push(await shot(p)); } }); return pics; }, { noise: true });
});

/* a library that does not load: the finished valley, still; steps, roadmap and chart all the same */
await run('missing', async () => {
  for (const lib of ['gsap', 'scrolltrigger', 'lenis']) for (const w of WIDTHS) {
    const points = [], [o, n] = await pair(async which => { const p = await ready(which, 'en', { w, block: await library(which, lib) }), list = [];
      for (const id of PINS) { const [top, span] = await pin(p, id); for (const f of [0, .3, .62, 1]) { await put(p, top + span * f); (which === 'O') && points.push(`${id} ${f}`); list.push(await state(p)); } }
      await p.evaluate(() => { window.__noSnap = false; document.querySelectorAll('#percorso [data-go]')[2].click(); }); await p.waitForTimeout(1200); await frames(p, 120); (which === 'O') && points.push('a step picked'); list.push(await state(p));
      list.push({ errors: p.bad.filter(x => !/Failed to load resource|ERR_FAILED/.test(x)) }); (which === 'O') && points.push('errors'); await p.context().close(); return list; });
    sames(`${w} without ${lib}: story "${n[0].story[3]}", errors ${JSON.stringify(n.at(-1).errors)}`, points, o, n);
    await sameSequence(`${w} without ${lib}`, ['the story, half way'], async k => { const p = await ready(k, 'en', { w, rest: 7000, block: await library(k, lib) }), [top, span] = await pin(p, 'paesaggio'); await unseen(p, () => put(p, top + span * .5)); await still(p); const s = await shot(p); await p.context().close(); return [s]; }, { noise: true });
  }
});

console.log(failed() ? `\n${failed()} DIFFERENCES` : '\nALL OK'); await browser.close();
