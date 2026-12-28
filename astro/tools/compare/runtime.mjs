/* The page WITH its scripts. Run it on both and compare the two outputs:
     node runtime.mjs O > out/O.txt; node runtime.mjs N > out/N.txt; diff out/O.txt out/N.txt
   Prints: the order the scripts run in; the state with GSAP, Lenis or Three missing; failed requests and console
   messages over a whole scroll; the words the scripts write, in both languages.
   In the port the libraries come in bundles, so what to block there depends on the file names: pass them as
   BLOCK_GSAP, BLOCK_LENIS and BLOCK_THREE (regular expressions on the address) */
import { browser as b, url } from './lib.mjs';

const which = process.argv[2] === 'N' ? 'N' : 'O';
const say = (...a) => console.log(...a);
const page = async (lang, opts = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts }); if (which === 'O') await c.addInitScript(l => localStorage.setItem('wc-lang', l), lang); return [c, await c.newPage()]; };

{ say('== order'); const [c, p] = await page('en');
  await p.addInitScript(() => {
    if (window !== top) return;
    window.__o = []; const t = n => __o.push(n + ' [' + document.readyState + ']');
    document.addEventListener('DOMContentLoaded', () => t('DOMContentLoaded'));
    for (const k of ['tasteBackgrounds', 'gsap', 'CustomEase', 'ScrollTrigger', 'Lenis', 'ScrollCraft', 'wcProject', 'wcStep']) { let v; Object.defineProperty(window, k, { configurable: true, get: () => v, set: x => { if (v === undefined) t(k); v = x; } }); }
    new MutationObserver((m, o) => { if (document.documentElement.dataset.tone) { o.disconnect(); t('system.js init'); } }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-tone'] });
  });
  await p.goto(url(which, 'en'), { waitUntil: 'load' }); await p.waitForTimeout(500); (await p.evaluate(() => __o)).forEach(x => say('  ', x)); await c.close(); }

const DEF = which === 'O' ? { gsap: 'cdnjs.*gsap', lenis: 'lenis\\.min\\.js', three: 'npm/three' } : {};
for (const lib of ['gsap', 'lenis', 'three']) {
  const re = process.env['BLOCK_' + lib.toUpperCase()] || DEF[lib]; if (!re) { say(`== without ${lib}: skipped (set BLOCK_${lib.toUpperCase()})`); continue; }
  const [c, p] = await page('en'); await p.route(new RegExp(re), r => r.abort());
  await p.goto(url(which, 'en'), { waitUntil: 'load' }); await p.waitForTimeout(700);
  say(`== without ${lib}:`, JSON.stringify(await p.evaluate(() => ({ introOn: document.documentElement.classList.contains('intro-on'), introEl: !!document.querySelector('.intro'), staticStory: document.getElementById('paesaggio').classList.contains('is-static'), lenis: document.documentElement.classList.contains('lenis'), ready: document.documentElement.dataset.ready, chart: document.querySelectorAll('.chart__col').length, dots: document.querySelectorAll('.stepdots').length })))); await c.close();
}

{ say('== a whole scroll'); const [c, p] = await page('en'), log = new Set();
  p.on('console', m => ['error', 'warning'].includes(m.type()) && log.add(m.type() + ' ' + m.text().slice(0, 200))); p.on('pageerror', e => log.add('PAGEERROR ' + e.message));
  p.on('response', r => r.status() >= 400 && log.add(r.status() + ' ' + r.url())); p.on('requestfailed', r => log.add('FAILED ' + r.url()));
  await p.goto(url(which, 'en'), { waitUntil: 'load' }); await p.waitForTimeout(9000);
  const h = await p.evaluate(() => document.documentElement.scrollHeight); say('   page height', h);
  for (let y = 0; y < h; y += 700) { await p.evaluate(v => scrollTo(0, v), y); await p.waitForTimeout(250); }
  await p.waitForTimeout(2000); [...log].forEach(x => say('  ', x)); say('   messages:', log.size); await c.close(); }

for (const lang of ['en', 'it']) { say('== words,', lang); const [c, p] = await page(lang, { reducedMotion: 'reduce' }), all = new Set();
  const take = async () => (await p.evaluate(() => { const o = []; const w = document.createTreeWalker(document.body, 4);
    for (let t = w.nextNode(); t; t = w.nextNode()) if (t.data.trim() && !t.parentElement.closest('script, style')) o.push(t.data.trim());
    document.querySelectorAll('body *').forEach(e => ['aria-label', 'alt', 'title'].forEach(k => { const v = e.getAttribute(k); if (v) o.push(`[${k}] ${v}`); })); return o; })).forEach(x => all.add(x.replace(/\u00a0/g, '<nbsp>')));
  await p.goto(url(which, lang), { waitUntil: 'load' }); await p.waitForTimeout(2500); await take();
  await p.click('.theme-toggle'); await take(); await p.focus('.chart'); await take(); await p.keyboard.press('Home'); await take();
  [...all].sort().forEach(x => say('  ', x)); await c.close(); }
await b.close();
