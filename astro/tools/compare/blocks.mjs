/* The page WITH its scripts, port against original, block by block (PIANO.md, phase 3): node blocks.mjs A
   Same scroll points, same instants of the animations, / and /it/, 1440 and 390px. Screenshots pixel by pixel */
import { browser, O, N } from './lib.mjs';
import { STATES, everything, failed, freeze, open, same, sameEverything, samePicture, settle, shot } from './pages.mjs';

const upto = (process.argv[2] || 'E').toUpperCase(), only = process.argv[3];
const run = async (name, fn) => { if (only && !name.startsWith(only)) return; console.log('== ' + name); await fn(); };
const both = async fn => [await fn('O'), await fn('N')];
// the first page a new browser draws is slow (cold start), so one is thrown away
{ const p = await open('O', 'en', { upto }); await settle(p); await p.waitForTimeout(1500); await p.context().close(); }
/** scroll there and let the page's frame run */
const scroll = async (p, y, ms = 300) => { await p.evaluate(async v => { scrollTo(0, v); for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); }, y); await p.waitForTimeout(ms); };
/** wait until the page stops: no movement for half a second (glides, snapping) */
const idle = p => p.evaluate(() => new Promise(res => { let y = scrollY, t = performance.now(); (function f(now) { if (scrollY !== y) { y = scrollY; t = now; } now - t > 500 ? res(Math.round(y)) : requestAnimationFrame(f); })(t); }));
const LANGS = ['en', 'it'], WIDTHS = [1440, 390];
const errors = (label, p) => same(label + ': console errors', [], p.bad);
const state = p => p.evaluate(() => {
  const h = document.documentElement, b = document.querySelector('.theme-toggle');
  return { cls: [...h.classList].filter(c => !/^(m-enter-done|mo-safe)$/.test(c)).sort().join(' '), theme: h.dataset.theme || 'dark', saved: localStorage.getItem('wc-theme'), label: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed'), meta: document.querySelector('meta[name=theme-color]').content };
});

/* pictures down the whole page */
await run('scroll', async () => {
  for (const lang of LANGS) for (const w of WIDTHS) for (const theme of ['dark', 'light']) {
    const go = async which => { const p = await open(which, lang, { w, theme, upto }); await settle(p); await p.waitForTimeout(3000); return p; };
    const at = async (p, y) => { await scroll(p, y, 700); p.y = await idle(p); await freeze(p); return shot(p); };
    const [po, pn] = await both(go), info = p => p.evaluate(() => [document.documentElement.scrollHeight, innerHeight]);
    const [H, vh] = await info(po); same(`${lang} ${w} ${theme}: page height`, H, (await info(pn))[0]);
    let n = 0, okay = 0;
    for (let y = 0; ; y = Math.min(H - vh, y + Math.round(vh * .8))) {
      n++;
      if (await samePicture(`${lang} ${w} ${theme} y=${y}`, await at(po, y), await at(pn, y), async k => { const p = await go(k), x = await at(p, y); await p.context().close(); return x; })) okay++;
      if (upto >= 'B') { const d = Math.abs(po.y - pn.y); if (d) same(`${lang} ${w} ${theme} y=${y}: where the page settles`, po.y, pn.y); }
      if (y >= H - vh) break;
    }
    console.log(`     ${lang} ${w} ${theme}: ${okay}/${n} scroll points match`);
    errors(`${lang} ${w} ${theme}`, pn); await po.context().close(); await pn.context().close();
  }
});

await run('theme', async () => {
  for (const lang of LANGS) for (const w of WIDTHS) {
    const pic = async which => { const p = await open(which, lang, { w, theme: null, upto }); await settle(p); await p.waitForTimeout(2600); await p.click('.theme-toggle'); await p.waitForTimeout(600); await freeze(p); const s = await shot(p); await p.context().close(); return s; };
    const [o, n] = await both(async which => {
      const p = await open(which, lang, { w, theme: null, upto });
      // three frames first: Lenis is stopped on the page's first frame, which may come before or after load, in both versions
      await p.evaluate(async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); }); const log = [await state(p)]; await settle(p); await p.waitForTimeout(2600);
      for (let i = 0; i < 2; i++) { await p.click('.theme-toggle'); log.push(await state(p)); await p.waitForTimeout(600); log.push(await state(p)); }
      // half way down the page, then a reload keeps the choice
      await scroll(p, await p.evaluate(() => document.querySelector('#moduli').offsetTop)); await p.click('.theme-toggle'); await p.waitForTimeout(600); log.push(await state(p), await p.evaluate(() => Math.round(scrollY)));
      await p.reload({ waitUntil: 'load' }); log.push((await state(p)).theme, (await state(p)).label);
      errors(`${lang} ${w} ${which}`, p); await p.context().close(); return log;
    });
    same(`${lang} ${w}: states over three switches and a reload`, o, n);
    if (!STATES && await samePicture(`${lang} ${w}: after the switch`, await pic('O'), await pic('N'), pic)) console.log(`     ${lang} ${w}: the picture after the switch matches`);
  }
});

await run('bar', async () => {
  for (const lang of LANGS) for (const w of WIDTHS) {
    const [o, n] = await both(async which => {
      const p = await open(which, lang, { w, upto }); await settle(p); const log = [];
      const foot = await p.evaluate(() => document.querySelector('footer.closing').getBoundingClientRect().top + scrollY - innerHeight * .55);
      for (const d of [-60, -2, 2, 60, -2]) { await scroll(p, foot + d); log.push([d, await p.evaluate(() => document.querySelector('header.nav').classList.contains('is-away'))]); }
      await p.context().close(); return log;
    });
    same(`${lang} ${w}: hides at the footer ${JSON.stringify(n)}`, o, n);
  }
});

/* the port only: the language link (the original switched in place) */
if (!process.env.SELF) await run('language', async () => {
  for (const w of WIDTHS) {
    const p = await open('N', 'en', { w, theme: 'light', init: () => { window.__intro = document.documentElement ? null : null; document.addEventListener('DOMContentLoaded', () => { window.__intro = !!window.wcIntroSafe; }); } });
    const now = () => p.evaluate(() => ({ path: location.pathname, lang: document.documentElement.lang, intro: window.__intro, flag: sessionStorage.getItem('wc-skip-intro'), theme: document.documentElement.dataset.theme }));
    const is = async (label, path, lang, intro) => same(`${w}: ${label}`, { path, lang, intro, flag: null, theme: 'light' }, await now());
    await is('first load, entrance', '/', 'en', true);
    await p.evaluate(() => { document.documentElement.classList.remove('intro-on'); document.querySelector('.intro')?.remove(); });
    const tap = () => w < 640 ? p.tap('.lang-toggle') : p.click('.lang-toggle');
    await Promise.all([p.waitForURL('**/it/'), tap()]); await p.waitForLoadState('load'); await is('click, no entrance', '/it/', 'it', false);
    await p.reload({ waitUntil: 'load' }); await is('reload, entrance', '/it/', 'it', true);
    await p.evaluate(() => { document.documentElement.classList.remove('intro-on'); document.querySelector('.intro')?.remove(); });
    await p.focus('.lang-toggle'); await Promise.all([p.waitForURL(u => u.pathname === '/'), p.keyboard.press('Enter')]); await p.waitForLoadState('load'); await is('Enter, no entrance', '/', 'en', false);
    await p.goto(new URL('/it/', p.url()).href, { waitUntil: 'load' }); await is('address typed, entrance', '/it/', 'it', true);
    await p.goto(new URL('/', p.url()).href, { waitUntil: 'load' });
    await p.evaluate(() => { document.documentElement.classList.remove('intro-on'); document.querySelector('.intro')?.remove(); });
    if (w > 640) for (const [name, opt] of [['Ctrl+click', { modifiers: ['Control'] }], ['Shift+click', { modifiers: ['Shift'] }], ['middle button', { button: 'middle' }]]) {
      const [q] = await Promise.all([p.context().waitForEvent('page'), p.click('.lang-toggle', opt)]); await q.waitForLoadState('load');
      const other = await q.evaluate(() => ({ path: location.pathname, intro: document.documentElement.classList.contains('intro-on') || !!window.wcIntroSafe }));
      same(`${w}: ${name}: this tab keeps no flag, the new one has the entrance`, { path: '/it/', intro: true, here: '/', flag: null }, { ...other, here: (await now()).path, flag: (await now()).flag }); await q.close();
    }
    errors(`${w}`, p); await p.context().close();
  }
});

/* the wheel's steps, the anchors, the snapping: where the page lands and how long it takes */
if (upto >= 'B') await run('glides', async () => {
  for (const [w, h, name] of [[1440, 900, 'desktop'], [1280, 620, 'short window']]) for (const lang of LANGS) {
    const [o, n] = await both(async which => {
      const p = await open(which, lang, { w, h, upto }); await settle(p); await p.waitForTimeout(2600); await p.mouse.move(w * .3, h * .5);
      const stops = [], times = [];
      const wheel = async dy => { const y0 = await p.evaluate(() => { window.__t = performance.now(); window.__e = 0; const y = scrollY; const f = () => { if (scrollY !== window.__y) { window.__y = scrollY; window.__e = performance.now(); } window.__r = requestAnimationFrame(f); }; window.__y = y; f(); return y; });
        await p.mouse.wheel(0, dy); const y = await idle(p); times.push(await p.evaluate(() => { cancelAnimationFrame(__r); return __e ? __e - __t : 0; })); stops.push(y); return y !== y0; };
      for (let i = 0; i < 3; i++) await wheel(120);
      // into, through and out of every pinned section, then back up
      const pins = upto < 'D' ? ['dashboard', 'athena'] : ['dashboard', 'athena', 'paesaggio', 'percorso'];
      for (const id of pins) { await scroll(p, await p.evaluate(i => document.getElementById(i).offsetTop - 150, id), 0); stops.push(id, await idle(p)); for (let i = 0; i < 8; i++) await wheel(120); for (let i = 0; i < 8; i++) await wheel(-120); }
      const links = {};
      for (const id of ['moduli', 'dashboard', 'athena', 'percorso', 'mercato', 'team', 'top']) { await p.click(id === 'top' ? '.nav__logo' : `.nav__links a[href="#${id}"]`); links[id] = await idle(p); }
      await scroll(p, 1000, 200); const near = await idle(p);   // the scrollbar's or a key's scroll settles on a stop
      errors(`${lang} ${w}x${h} ${which}`, p); await p.context().close(); return { stops, links, near, times };
    });
    const { times: to, ...ro } = o, { times: tn, ...rn } = n; same(`${lang} ${w}x${h} (${name}): wheel steps, anchors, settling`, ro, rn);
    const m = t => Math.round(t.reduce((a, b) => a + b, 0) / t.length); console.log(`     mean glide: original ${m(to)} ms, port ${m(tn)} ms; ${rn.stops}`);
  }
});

/* the finger: the live demos snap. Elsewhere the scroll is the browser's own and never lands twice on the same pixel (also in
   the original): not compared */
if (upto >= 'B') await run('touch', async () => {
  const [o, n] = await both(async which => {
    const p = await open(which, 'en', { w: 390, upto }); await settle(p); await p.waitForTimeout(2600); const cdp = await p.context().newCDPSession(p), log = {};
    const swipe = async (from, to) => { const pt = y => [{ x: 195, y }]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(from) });
      for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(from + (to - from) * i / 8) }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); return idle(p); };
    for (const id of ['dashboard', 'athena']) {
      await p.evaluate(i => scrollTo(0, document.getElementById(i).offsetTop), id); const list = [await idle(p)];
      for (const [a, b] of id === 'athena' ? [[600, 400], [500, 490], [600, 400], [300, 500], [600, 300]] : [[600, 400], [600, 400], [500, 490], [600, 400], [300, 500], [600, 300], [600, 300]]) list.push(await swipe(a, b)); log[id] = list;
    }
    log.sync = await p.evaluate(() => document.documentElement.className.includes('lenis')); errors(which, p); await p.context().close(); return log;
  });
  same('390: swipes in #dashboard and #athena ' + JSON.stringify(n), o, n);
});

/* the phone's menu */
if (upto >= 'B') await run('menu', async () => {
  for (const lang of LANGS) {
    const pics = {}, pic = async which => {
      const p = await open(which, lang, { w: 390, upto }); await settle(p); await p.waitForTimeout(2600); await p.tap('.nav__toggle'); await p.waitForTimeout(1500); await freeze(p); const s = await shot(p); await p.context().close(); return s; };
    const [o, n] = await both(async which => {
      const p = await open(which, lang, { w: 390, upto }), log = []; await settle(p); await p.waitForTimeout(2600);
      const st = async name => log.push([name, await p.evaluate(() => { const n = document.querySelector('header.nav'), t = n.querySelector('.nav__toggle'); return [n.classList.contains('is-open'), n.classList.contains('is-closing'), document.body.classList.contains('nav-locked'), t.getAttribute('aria-expanded'), document.documentElement.classList.contains('lenis-stopped')]; }), await p.evaluate(() => Math.round(scrollY))]);
      await st('closed'); await p.tap('.nav__toggle'); await p.waitForTimeout(400); await st('open');
      await p.tap('.theme-toggle'); await p.waitForTimeout(500); await st('theme switched, still open');
      await p.tap('.nav__toggle'); await p.waitForTimeout(60); await st('closing'); await p.waitForTimeout(500); await st('closed');
      await p.tap('.nav__toggle'); await p.waitForTimeout(400); await p.keyboard.press('Escape'); await p.waitForTimeout(200); await st('Escape');
      await p.tap('.nav__toggle'); await p.waitForTimeout(400); await p.tap('.nav__links a[href="#athena"]'); await idle(p); await st('link');
      errors(`${lang} ${which}`, p); await p.context().close(); return log;
    });
    same(`${lang}: open, theme, close, Escape, link`, o, n); if (lang === 'en') console.log('     ', JSON.stringify(n));
    if (!STATES && await samePicture(`${lang}: the open menu`, await pic('O'), await pic('N'), pic)) console.log(`     ${lang}: the open menu's picture matches`);
    if (process.env.SELF) continue;
    // the port only: the language link from the open menu
    const p = await open('N', lang, { w: 390, upto }); await settle(p); await p.waitForTimeout(600); await p.tap('.nav__toggle'); await p.waitForTimeout(400);
    await Promise.all([p.waitForURL(u => u.pathname === (lang === 'en' ? '/it/' : '/')), p.tap('.lang-toggle')]); await p.waitForLoadState('load'); await p.waitForTimeout(300);
    same(`${lang}: language link from the open menu`, [false, false, false], await p.evaluate(() => [document.documentElement.classList.contains('intro-on'), document.body.classList.contains('nav-locked'), document.querySelector('header.nav').classList.contains('is-open')])); await p.context().close();
  }
});

/* while the page glides the frames' dashboards hold still (html.wc-hold) */
if (upto >= 'B') await run('hold', async () => { for (const lang of LANGS) {
  const [o, n] = await both(async which => {
    const p = await open(which, lang, { upto }); await settle(p); await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, document.getElementById('dashboard').offsetTop)); await idle(p); await p.waitForTimeout(600);
    const held = () => p.evaluate(() => [...document.querySelectorAll('.demo iframe')].map(f => f.contentDocument.documentElement.classList.contains('wc-hold')));
    const log = [await held()]; await p.mouse.move(400, 450); await p.mouse.wheel(0, 120); await p.waitForTimeout(500); log.push(await held()); await idle(p); log.push(await held()); await p.context().close(); return log;
  });
  same(`${lang}: before, during and after a glide ` + JSON.stringify(n), o, n);
} });

/* reduced motion: nothing glides, nothing moves */
await run('reduced', async () => {
  for (const lang of LANGS) for (const w of WIDTHS) {
    const go = async which => { const p = await open(which, lang, { w, reduce: true, upto }); await p.waitForTimeout(3000); return p; };
    const at = async (p, y) => { await scroll(p, y, 500); await freeze(p); return shot(p); };
    const [po, pn] = await both(go), info = p => p.evaluate(() => [document.documentElement.className.split(' ').sort().join(' '), !!document.querySelector('.intro')?.offsetParent, document.documentElement.scrollHeight, !!window.wcGo, document.querySelectorAll('.is-on').length, document.querySelector('.hero-scene')?.getAttribute('style') || '', getComputedStyle(document.querySelector('.hero-scene__valley')).opacity]);
    same(`${lang} ${w}: state ${JSON.stringify(await info(pn))}`, await info(po), await info(pn));
    const H = await po.evaluate(() => document.documentElement.scrollHeight - innerHeight); let okay = 0, n = 0;
    for (const f of [0, .1, .25, .4, .55, .7, .85, 1]) { const y = Math.round(H * f); n++;
      if (STATES) { for (const p of [po, pn]) { await scroll(p, y, 500); await freeze(p); } sameEverything(`${lang} ${w} y=${y}`, await everything(po), await everything(pn)); okay++; continue; }
      if (await samePicture(`${lang} ${w} y=${y}`, await at(po, y), await at(pn, y), async k => { const p = await go(k), x = await at(p, y); await p.context().close(); return x; })) okay++; }
    console.log(`     ${lang} ${w}: ${okay}/${n} scroll points match`); errors(`${lang} ${w}`, pn); await po.context().close(); await pn.context().close();
  }
});

console.log(failed() ? `\n${failed()} DIFFERENCES` : '\nALL OK'); await browser.close();
