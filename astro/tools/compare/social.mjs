/* The picture social networks show (og:image), taken from the hero of the build: node social.mjs <file.jpg>
   English, dark theme, 1200x630. The page is the real one, at rest, without what cannot be used in a picture (the menu, the
   button). Drawn at twice the size, then reduced. The map needs the network */
import { writeFileSync } from 'node:fs';
import { N, browser } from './lib.mjs';

const file = process.argv[2]; if (!file) throw new Error('where to? node social.mjs <file.jpg>');
const W = 1440, H = 756, c = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2400 / W }), p = await c.newPage();
// no entrance, as after the language link: the scene is already in place
await p.addInitScript(() => { if (window === top) { sessionStorage.setItem('wc-skip-intro', '1'); localStorage.setItem('wc-theme', 'dark'); } });
await p.goto(N + '/', { waitUntil: 'load' });
await p.addStyleTag({ content: `
  header.nav > :not(.nav__inner, .nav__logo), .nav__links, .nav__actions, .nav__toggle, .theme-toggle, .lang-toggle, .hero__cta { visibility: hidden !important; }
  header.nav, header.nav::before, header.nav::after { background: none !important; box-shadow: none !important; backdrop-filter: none !important; }
  .nav__logo { visibility: visible !important; transform: translateY(14px) scale(1.55); transform-origin: 0 50%; }
  .hero__head { transform: translateY(44px); }` });
await p.waitForFunction(() => document.querySelector('.hero-scene iframe').contentWindow?.wcDemo, null, { timeout: 30000 });
await p.waitForTimeout(12000);   // the map's tiles, the sensor's turn, the lines
const png = (await p.screenshot()).toString('base64');
const jpg = await p.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const k = document.createElement('canvas'); k.width = 1200; k.height = 630; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 1200, 630); return k.toDataURL('image/jpeg', .88); }, 'data:image/png;base64,' + png);
writeFileSync(file, Buffer.from(jpg.split(',')[1], 'base64')); console.log(file); await browser.close();
