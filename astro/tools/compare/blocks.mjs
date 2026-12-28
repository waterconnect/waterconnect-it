/* The page WITH its scripts, port against original, block by block (PIANO.md, phase 3): node blocks.mjs A
   Same scroll points, same instants of the animations, / and /it/, 1440 and 390px. Screenshots pixel by pixel */
import { browser, O, N } from './lib.mjs';
import { failed, freeze, open, same, samePicture, settle, shot } from './pages.mjs';

const upto = (process.argv[2] || 'E').toUpperCase(), only = process.argv[3];
const run = async (name, fn) => { if (only && !name.startsWith(only)) return; console.log('== ' + name); await fn(); };
const both = async fn => [await fn('O'), await fn('N')];
// the first page a new browser draws is slow (cold start), so one is thrown away
{ const p = await open('O', 'en', { upto }); await settle(p); await p.waitForTimeout(1500); await p.context().close(); }
/** scroll there and let the page's frame run */
const scroll = async (p, y, ms = 300) => { await p.evaluate(async v => { scrollTo(0, v); for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); }, y); await p.waitForTimeout(ms); };
const LANGS = ['en', 'it'], WIDTHS = [1440, 390];
const errors = (label, p) => same(label + ': console errors', [], p.bad);
const state = p => p.evaluate(() => {
  const h = document.documentElement, b = document.querySelector('.theme-toggle');
  return { cls: h.className.split(' ').filter(c => !/^(m-enter-done|mo-safe)$/.test(c)).sort().join(' '), theme: h.dataset.theme || 'dark', saved: localStorage.getItem('wc-theme'), label: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed'), meta: document.querySelector('meta[name=theme-color]').content };
});

/* pictures down the whole page */
await run('scroll', async () => {
  for (const lang of LANGS) for (const w of WIDTHS) for (const theme of ['dark', 'light']) {
    const go = async which => { const p = await open(which, lang, { w, theme, upto }); await settle(p); await p.waitForTimeout(3000); return p; };
    const at = async (p, y) => { await scroll(p, y, 700); await freeze(p); return shot(p); };
    const [po, pn] = await both(go), info = p => p.evaluate(() => [document.documentElement.scrollHeight, innerHeight]);
    const [H, vh] = await info(po); same(`${lang} ${w} ${theme}: page height`, H, (await info(pn))[0]);
    let n = 0, okay = 0;
    for (let y = 0; ; y = Math.min(H - vh, y + Math.round(vh * .8))) {
      n++;
      if (await samePicture(`${lang} ${w} ${theme} y=${y}`, await at(po, y), await at(pn, y), async k => { const p = await go(k), x = await at(p, y); await p.context().close(); return x; })) okay++;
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
      const p = await open(which, lang, { w, theme: null, upto }), log = [await state(p)]; await settle(p); await p.waitForTimeout(2600);
      for (let i = 0; i < 2; i++) { await p.click('.theme-toggle'); log.push(await state(p)); await p.waitForTimeout(600); log.push(await state(p)); }
      // half way down the page, then a reload keeps the choice
      await scroll(p, await p.evaluate(() => document.querySelector('#moduli').offsetTop)); await p.click('.theme-toggle'); await p.waitForTimeout(600); log.push(await state(p), await p.evaluate(() => Math.round(scrollY)));
      await p.reload({ waitUntil: 'load' }); log.push((await state(p)).theme, (await state(p)).label);
      errors(`${lang} ${w} ${which}`, p); await p.context().close(); return log;
    });
    same(`${lang} ${w}: states over three switches and a reload`, o, n);
    if (await samePicture(`${lang} ${w}: after the switch`, await pic('O'), await pic('N'), pic)) console.log(`     ${lang} ${w}: the picture after the switch matches`);
  }
});

await run('bar', async () => {
  for (const w of WIDTHS) {
    const [o, n] = await both(async which => {
      const p = await open(which, 'en', { w, upto }); await settle(p); const log = [];
      const foot = await p.evaluate(() => document.querySelector('footer.closing').getBoundingClientRect().top + scrollY - innerHeight * .55);
      for (const d of [-60, -2, 2, 60, -2]) { await scroll(p, foot + d); log.push([d, await p.evaluate(() => document.querySelector('header.nav').classList.contains('is-away'))]); }
      await p.context().close(); return log;
    });
    same(`${w}: hides at the footer ${JSON.stringify(n)}`, o, n);
  }
});

/* the port only: the language link (the original switched in place) */
await run('language', async () => {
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

console.log(failed() ? `\n${failed()} DIFFERENCES` : '\nALL OK'); await browser.close();
