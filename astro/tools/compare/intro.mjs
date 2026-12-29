/* The entrance and the hero, port against original (PIANO.md, phase 3, block C): node intro.mjs [check] [--upto=C]
   The entrance is one GSAP timeline: it is paused and set to the same instants in both versions */
import { browser, launch, serveInstead, url } from './lib.mjs';
import { failed, freeze, library, open, original, same, samePicture, sameSequence, shot } from './pages.mjs';

const only = process.argv.slice(2).find(a => !a.startsWith('--')), upto = (process.argv.find(a => a.startsWith('--upto=')) || '--upto=E').slice(7);
const run = async (name, fn) => { if (only && name !== only) return; console.log('== ' + name); await fn(); };
const both = async fn => [await fn('O'), await fn('N')];
const LANGS = ['en', 'it'], WIDTHS = [1440, 390];
{ const p = await open('O', 'en', { upto }); await p.waitForTimeout(3000); await p.context().close(); }   // cold start

/* in both versions: the 15s backstop never fires while the timeline is held, and what the page does is noted with its time */
const INIT = () => { if (window !== top) return;
  const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => ms === 15000 && window.__hold ? 0 : st(f, ms, ...a);
  window.__log = {}; const note = k => { if (!(k in __log)) __log[k] = Math.round(performance.now()); };
  // (the drop's start is the timeline's own zero: the original's is already running at the first look)
  document.addEventListener('DOMContentLoaded', () => { if (!document.querySelector('.hero-scene')) return; const h = document.documentElement, seen = () => {
    if (window.__tl === undefined && window.gsap) { const t = gsap.globalTimeline.getChildren(false, false, true).find(t => t.labels.fly); if (t) window.__tl = t; }
    if (!h.classList.contains('intro-on')) note('handed over'); if (!document.querySelector('.intro')) note('entrance removed');
    if (document.querySelector('.hero-scene iframe').src) note('frame loads'); if (document.querySelector('.hero-scene__screen.is-live')) note('frame live'); if (document.querySelector('.hero__flow.is-play')) note('wave');
    if (h.classList.contains('intro-on') && window.__tl && __tl.time() > 0 && !('drop falls' in __log)) __log['drop falls'] = Math.round(performance.now() - __tl.time() * 1000); requestAnimationFrame(seen); }; seen(); }); };
const HOLD = () => { window.__hold = true; };
const held = async (which, lang, opt) => {
  const p = await open(which, lang, { ...opt, upto, init: `(${HOLD})();(${INIT})()` });
  await p.evaluate(async () => { window.__tl = gsap.globalTimeline.getChildren(false, false, true).find(t => t.labels.fly); __tl.pause(0); await document.fonts.ready; await Promise.all([...document.querySelectorAll('.hero-scene img, .nav img')].map(i => i.decode().catch(() => {}))); });
  await p.waitForTimeout(3000); return p;
};
/** the hero scene's timeline, as soon as the entrance hands over: paused */
const handOver = p => p.evaluate(async () => { __tl.progress(1); await Promise.resolve(); await new Promise(r => queueMicrotask(r));
  window.__scene = gsap.globalTimeline.getChildren(false, false, true).find(t => t.getChildren().some(c => c.targets && c.targets().some(e => e.classList?.contains('hero-scene__valley')))); __scene.delay(0).pause(0); });

await run('instants', async () => {
  const T = [0, .2, .5, .79, .85, 1, 1.2, 1.5, 1.8, 2, 2.2, 2.35, 2.5, 2.8, 3.2, 3.39, 3.6, 3.9, 4.2, 4.6, 5.19, 5.3, 5.45, 5.6, 5.8, 5.98];
  for (const lang of LANGS) for (const w of WIDTHS) for (const theme of ['dark', 'light']) {
    if (lang === 'it' && theme === 'light') continue;
    const S = [0, .1, .3, .5, .7, .9, 1.1, 1.3, 1.6], W = [0, 200, 600, 1000, 1600, 2400, 3500, 5000, 7000], bad = [];
    const take = async which => { const p = await held(which, lang, { w, theme }), pics = [];
      for (const t of T) { await p.evaluate(t => void __tl.time(t), t); await freeze(p); pics.push(await shot(p, process.env.KEEP && which === 'N' && lang === 'en' ? `intro-${w}-${theme}-${t}` : '')); }
      // then the hero scene coming in, and the wave
      await handOver(p); await p.waitForTimeout(2600);
      for (const t of S) { await p.evaluate(t => void __scene.time(t), t); await freeze(p, 100000); pics.push(await shot(p)); }
      for (const ms of W) { await freeze(p, ms); pics.push(await shot(p)); }
      if (which === 'N') bad.push(...p.bad); await p.context().close(); return pics; };
    await sameSequence(`${lang} ${w} ${theme}`, [...T.map(t => `entrance ${t}s`), ...S.map(t => `scene ${t}s`), ...W.map(t => `wave ${t}ms`)], take);
    same(`${lang} ${w} ${theme}: console errors`, [], bad);
  }
});

/* left alone: what happens and when, in ms from the first frame of the drop */
await run('timing', async () => {
  for (const w of WIDTHS) for (const [name, act] of [['left alone', null], ['a click at 1s', p => w < 640 ? p.tap('.intro') : p.mouse.click(300, 300)], ['a key at 1s', p => p.keyboard.press('a')]]) {
    const med = {};
    for (const k of ['O', 'N']) { const runs = [];
      for (let i = 0; i < 3; i++) { const p = await open(k, i % 2 ? 'it' : 'en', { w, upto, init: INIT }); if (act) { await p.waitForFunction(() => window.__tl && __tl.time() >= 1); await act(p); }
        await p.waitForFunction(() => __log['frame live'] && __log.wave, null, { timeout: 25000 }); const l = await p.evaluate(() => __log); runs.push(Object.fromEntries(Object.entries(l).map(([n, v]) => [n, v - l['drop falls']])));
        if (k === 'N') same(`${w} ${name}: console errors`, [], p.bad); await p.context().close(); }
      med[k] = Object.fromEntries(Object.keys(runs[0]).map(n => [n, runs.map(r => r[n]).sort((a, b) => a - b)[1]])); }
    same(`${w} ${name}: same events in the same order`, Object.entries(med.O).sort((a, b) => a[1] - b[1]).map(e => e[0]), Object.entries(med.N).sort((a, b) => a[1] - b[1]).map(e => e[0]));
    console.log(`     median of 3, ms: original ${JSON.stringify(med.O)}\n                      port     ${JSON.stringify(med.N)}`);
  }
});

/* a library that does not load */
await run('missing', async () => {
  for (const lib of ['gsap', 'customease', 'scrolltrigger', 'lenis']) for (const w of WIDTHS) {
    const st = {};
    await sameSequence(`${w} without ${lib}`, ['the hero'], async which => {
      const p = await open(which, 'en', { w, upto, block: await library(which, lib), init: INIT }); await p.waitForTimeout(lib === 'gsap' || lib === 'customease' ? 3500 : 11000);
      st[which] = await p.evaluate(() => ({ introOn: document.documentElement.classList.contains('intro-on'), intro: !!document.querySelector('.intro'), lenis: document.documentElement.classList.contains('lenis'), live: document.querySelector('.hero-scene__screen').classList.contains('is-live'), wave: document.querySelector('.hero__flow').classList.contains('is-play'), scene: ['valley', 'dash', 'device', 'phone'].map(c => getComputedStyle(document.querySelector('.hero-scene__' + c)).opacity).join(), gsap: !!window.gsap, story: document.getElementById('paesaggio').classList.contains('is-static') }));
      await freeze(p, 100000); const pic = await shot(p); await p.evaluate(() => scrollTo(0, 1500)); await p.waitForTimeout(1500); st[which].scrolls = await p.evaluate(() => Math.round(scrollY)); st[which].errors = p.bad.filter(x => !/Failed to load resource|ERR_FAILED/.test(x)); await p.context().close(); return [pic]; });
    same(`${w} without ${lib}: ${JSON.stringify(st.N)}`, st.O, st.N);
  }
});

/* the window changes size, during the entrance and after it */
await run('resize', async () => {
  const sizes = [[1100, 800], [800, 1000], [390, 844], [1920, 1080], [1440, 900]];
  for (const t of [1.5, 3.2, 5.4]) await sameSequence(`entrance at ${t}s, window`, sizes, async k => {
    const p = await held(k, 'en', {}), list = []; await p.evaluate(t => void __tl.time(t), t);
    for (const [width, height] of sizes) { await p.setViewportSize({ width, height }); await p.waitForTimeout(500); await freeze(p); list.push(await shot(p)); } await p.context().close(); return list; });
  const scale = { O: [], N: [] };
  await sameSequence('hero, window', sizes, async k => { const p = await held(k, 'en', {}), pics = []; scale[k] = []; await handOver(p); await p.evaluate(() => void __scene.progress(1)); await p.waitForFunction(() => document.querySelector('.hero-scene__screen.is-live'));
    for (const [width, height] of sizes) { await p.setViewportSize({ width, height }); await p.waitForTimeout(900); await freeze(p, 100000); pics.push(await shot(p)); scale[k].push(await p.evaluate(() => document.querySelector('.hero-scene iframe').style.transform)); } await p.context().close(); return pics; });
  same('hero: the live frame\'s scale at every size ' + scale.N, scale.O, scale.N);
});

/* the hero's live dashboard: a stand-in that notes the calls, then the real one */
await run('demo', async () => {
  for (const w of WIDTHS) {
    const [o, n] = await both(async which => {
      const p = await open(which, 'en', { w, upto, init: INIT }); await p.waitForFunction(() => __log['frame live'], null, { timeout: 25000 }); await p.waitForTimeout(500); const log = [], calls = () => p.evaluate(() => document.querySelector('.hero-scene iframe').contentWindow.calls.splice(0).join());
      log.push(['ready', await calls()]); for (const y of [2500, 0, 2500, 0]) { await p.evaluate(v => scrollTo(0, v), y); await p.waitForTimeout(1200); log.push([y, await calls()]); }
      log.push(await p.evaluate(() => document.querySelector('.hero-scene iframe').getAttribute('src').replace(/^\//, ''))); await p.context().close(); return log; });
    same(`${w}: calls to the frame ${JSON.stringify(n)}`, o, n);
  }
  const [o, n] = await both(async which => {
    const p = await open(which, 'en', { upto, stub: false, init: INIT }); await p.waitForFunction(() => __log['frame live'], null, { timeout: 30000 }); await p.waitForTimeout(2500);
    const f = () => p.evaluate(() => { const w = document.querySelector('.hero-scene iframe').contentWindow; return { off: !!w.__wcOff, saved: w.__olympus.S.saved, api: typeof w.wcDemo.show, view: w.location.hash }; });
    const moves = async ms => { const a = await f(); await p.waitForTimeout(ms); const b = await f(); return { off: b.off, dataMoves: b.saved !== a.saved, api: b.api, view: b.view }; };
    const log = [await moves(4000)]; await shot(p, `hero-live-${which}`);
    // the wheel over the dashboard moves the page
    const box = await p.locator('.hero-scene__screen').boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.wheel(0, 300); await p.waitForTimeout(1500); log.push(await p.evaluate(() => scrollY > 100));
    await p.evaluate(() => scrollTo(0, 2700)); await p.waitForTimeout(1500); log.push(await moves(4000)); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500); log.push(await moves(4000));
    log.push(p.bad); await p.context().close(); return log; });
  same('the real one: on screen, wheel over it, off screen, back: ' + JSON.stringify(n), o, n);
});

/* Back: from the browser's memory (bfcache) and with a fresh load. A browser of its own, because Playwright turns the
   memory off and intercepted requests rule it out */
await run('back', async () => {
  for (const memory of [true, false]) for (const from of ['playground', 'language']) {
    const go = async which => {
      const b = await launch(memory ? { ignoreDefaultArgs: ['--disable-back-forward-cache'] } : {}), c = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await c.newPage(), bad = [];
      p.on('pageerror', e => bad.push(e.message)); serveInstead('/', which === 'O' ? original(upto) : null);
      await p.addInitScript(INIT); await p.addInitScript(() => addEventListener('pageshow', e => { window.__shown = (window.__shown || []).concat(e.persisted); }));
      await p.goto(url(which, 'en'), { waitUntil: 'load' }); await p.waitForFunction(() => __log['frame live'], null, { timeout: 30000 }); await p.waitForTimeout(800); await p.evaluate(() => scrollTo(0, 1500)); await p.waitForTimeout(1200);
      await p.evaluate(() => { window.__mark = 'left'; const f = document.querySelector('.hero__flow'); window.__plays = 0; new MutationObserver(m => m.forEach(x => { if (!/is-play/.test(x.oldValue) && f.classList.contains('is-play')) __plays++; })).observe(f, { attributes: true, attributeFilter: ['class'], attributeOldValue: true }); });
      if (from === 'playground') await p.evaluate(() => document.querySelector('.nav__link--demo').click()); else await p.evaluate(() => document.querySelector('.lang-toggle').click());
      await p.waitForURL(from === 'playground' ? '**/playground/' : '**/it/'); await p.waitForTimeout(1500); await p.goBack({ waitUntil: 'commit' }); await p.waitForTimeout(1500);
      const s = await p.evaluate(() => ({ path: location.pathname, fromMemory: (window.__shown || []).includes(true), samePage: window.__mark === 'left', entrance: document.documentElement.classList.contains('intro-on'), y: Math.round(scrollY), wave: window.__mark ? __plays > 0 : null, flag: sessionStorage.getItem('wc-skip-intro'), lang: document.documentElement.lang }));
      serveInstead('/', null); await b.close(); return { ...s, bad };
    };
    const n = await go('N'), label = `${memory ? 'memory on' : 'memory off'}, back from the ${from === 'playground' ? 'playground' : 'other language'}: ${JSON.stringify(n)}`;
    if (from === 'playground') same(label, await go('O'), n); else same(label, { ...n, path: '/', y: 0, entrance: !n.fromMemory, flag: null, lang: 'en', bad: [] }, n);
  }
});

/* the theme changes right after the entrance and while the scene comes in; the language link with the real entrance */
await run('switches', async () => {
  for (const w of WIDTHS) {
    const go = async which => { const p = await held(which, 'en', { w }); await handOver(p); await p.evaluate(() => void __scene.time(.6)); await p.click('.theme-toggle', { force: true }); await p.waitForTimeout(1200); await freeze(p, 100000); const a = await shot(p); await p.evaluate(() => void __scene.progress(1)); await p.click('.theme-toggle'); await p.waitForTimeout(1200); await freeze(p, 100000); const b = await shot(p); await p.context().close(); return [a, b]; };
await sameSequence(`${w}: theme switched`, ['while the scene comes in', 'and back, after it'], go);
    const p = await open('N', 'en', { w, upto, init: INIT }); await p.waitForFunction(() => __log['entrance removed'], null, { timeout: 20000 }); same(`${w}: first load: the entrance plays`, true, await p.evaluate(() => 'drop falls' in __log));
    await Promise.all([p.waitForURL('**/it/'), w < 640 ? p.tap('.lang-toggle') : p.click('.lang-toggle')]); await p.waitForFunction(() => window.__log && __log['frame live'] && __log.wave, null, { timeout: 15000 }); await p.waitForTimeout(1500);
    same(`${w}: language: no entrance, the scene in place, the frame live, the wave played`, { entrance: false, lang: 'it', scene: '1,1,1,1', y: 0, bad: [] }, { ...(await p.evaluate(() => ({ entrance: 'drop falls' in __log || !!document.querySelector('.intro'), lang: document.documentElement.lang, scene: ['valley', 'dash', 'device', 'phone'].map(c => getComputedStyle(document.querySelector('.hero-scene__' + c)).opacity).join(), y: scrollY }))), bad: p.bad });
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1500); same(`${w}: reload: the entrance plays again`, true, await p.evaluate(() => document.documentElement.classList.contains('intro-on'))); await p.context().close();
  }
});

/* the port only: after the language link the hero's scene is there from the first frame and never moves, however late the
   scripts come; the live dashboard starts all the same. Every frame is looked at, from the first */
await run('language', async () => {
  const REC = () => { if (window !== top) return; window.__f = []; window.__ok = 0; const css = (q, k) => { const e = document.querySelector(q); return e ? getComputedStyle(e)[k] : null; };
    (function f() { if (document.querySelector('.hero-scene__valley')) { __ok++;
      const s = { scene: ['valley', 'dash', 'device', 'phone'].map(c => css('.hero-scene__' + c, 'opacity') + ' ' + css('.hero-scene__' + c, 'transform')).join(), title: css('#hero-h', 'opacity'), lead: css('.hero__lead', 'opacity'), lines: css('.hero__lines path', 'strokeDashoffset'), intro: document.documentElement.classList.contains('intro-on') }, l = __f.at(-1);
      if (!l || JSON.stringify(l.s) !== JSON.stringify(s)) __f.push({ t: Math.round(performance.now()), s }); }
      requestAnimationFrame(f); })(); };
  const STILL = ['valley', 'dash', 'device', 'phone'].map(() => '1 none').join();
  for (const reduce of [false, true]) for (const from of LANGS) for (const w of WIDTHS) for (const ms of [0, 400, 1500]) {
    const to = from === 'en' ? 'it' : 'en', name = `${from} to ${to}, ${w}, scripts ${ms} ms late${reduce ? ', reduced motion' : ''}`, p = await open('N', from, { w, reduce, init: REC });
    await p.waitForTimeout(500); await p.evaluate(() => { document.documentElement.classList.remove('intro-on'); document.querySelector('.intro')?.remove(); });
    // every script but the head's
    await p.context().route(u => /\.js$/.test(u.pathname) && !u.pathname.includes('backgrounds'), async r => { await new Promise(s => setTimeout(s, ms)); await r.continue(); });
    const path = to === 'it' ? '/it/' : '/', tap = w < 640 ? p.tap('.lang-toggle') : p.click('.lang-toggle'); await Promise.all([p.waitForURL(u => u.pathname === path), tap]);
    const live = await p.waitForFunction(() => document.querySelector('.hero-scene__screen.is-live'), null, { timeout: 15000 }).then(() => true, () => false); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => ({ f: __f, n: __ok, paint: Math.round(performance.getEntriesByName('first-paint')[0]?.startTime), ready: !!window.gsap && document.documentElement.dataset.ready }));
    const scenes = [...new Set(r.f.map(x => x.s.scene))];
    same(`${name}: the scene still in all ${r.n} frames, the frame live, no entrance`, { scenes: [STILL], live: true, intro: false, ready: '1', bad: [] }, { scenes, live, intro: r.f.some(x => x.s.intro), ready: r.ready, bad: p.bad });
    const track = k => r.f.filter((x, i) => !i || x.s[k] !== r.f[i - 1].s[k]).map(x => x.t + ':' + x.s[k]), short = a => a.length > 5 ? [...a.slice(0, 3), '...', a.at(-1)] : a;
    if (from === 'en') console.log(`     first paint ${r.paint} ms; title ${short(track('title'))}; lead ${short(track('lead'))}; wave's lines ${short(track('lines'))}`);
    // the scene comes in as always on a reload
    if (!reduce && ms === 0) { await p.context().unrouteAll(); await p.reload({ waitUntil: 'load' }); same(`${name}: a reload has the entrance and the scene waiting behind it`, [true, false, '0'], await p.evaluate(() => [document.documentElement.classList.contains('intro-on'), !!window.wcIntroSkipped, getComputedStyle(document.querySelector('.hero-scene__valley')).opacity])); }
    await p.context().close();
  }
});

console.log(failed() ? `\n${failed()} DIFFERENCES` : '\nALL OK'); await browser.close();
