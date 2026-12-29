/* What search engines and social networks read, in the built pages (astro/dist), without JavaScript: node seo.mjs
   og:image is asked for only once the build has one (PIANO.md, decision 2) */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { N, browser, root } from './lib.mjs';

const SITE = 'https://www.waterconnect.it', dist = join(root, 'astro/dist');
const PAGES = { en: '/', it: '/it/' }, LOCALE = { en: 'en_US', it: 'it_IT' };
let bad = 0; const is = (label, want, got) => { const ok = JSON.stringify(want) === JSON.stringify(got); if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${label}: ${JSON.stringify(got)}${ok ? '' : ' instead of ' + JSON.stringify(want)}`); };
const file = address => { const u = new URL(address); return u.origin === SITE && existsSync(join(dist, u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname)); };
const languages = { en: SITE + '/', it: SITE + '/it/', 'x-default': SITE + '/' };

const c = await browser.newContext({ javaScriptEnabled: false }), p = await c.newPage(), seen = {};
for (const [lang, path] of Object.entries(PAGES)) {
  await p.goto(N + path);
  const h = await p.evaluate(() => { const all = (q, a) => [...document.head.querySelectorAll(q)].map(e => e.getAttribute(a)); const meta = n => all(`meta[name="${n}"], meta[property="${n}"]`, 'content');
    return { lang: document.documentElement.lang, titles: [...document.head.querySelectorAll('title')].map(e => e.textContent), canonical: all('link[rel=canonical]', 'href'),
      alternate: [...document.head.querySelectorAll('link[rel=alternate]')].map(e => [e.hreflang, e.getAttribute('href')]), robots: meta('robots'), sitemap: all('link[rel=sitemap]', 'href'), h1: document.querySelectorAll('h1').length,
      ...Object.fromEntries(['description', 'og:type', 'og:title', 'og:description', 'og:url', 'og:locale', 'og:locale:alternate', 'og:image', 'og:image:width', 'og:image:height', 'og:image:alt', 'og:image:type', 'twitter:card'].map(n => [n, meta(n)])) }; });
  const other = lang === 'en' ? 'it' : 'en', at = SITE + path; seen[lang] = h; console.log('== ' + path);
  is('lang', lang, h.lang); is('canonical', [at], h.canonical); is('hreflang', languages, Object.fromEntries(h.alternate)); is('one hreflang each', 3, h.alternate.length);
  is('the addresses are pages of the build', true, [...h.canonical, ...h.alternate.map(a => a[1])].every(file));
  is('og:url', [at], h['og:url']); is('og:locale', [LOCALE[lang]], h['og:locale']); is('og:locale:alternate', [LOCALE[other]], h['og:locale:alternate']); is('og:type', ['website'], h['og:type']);
  is('twitter:card', ['summary_large_image'], h['twitter:card']); is('noindex', [], h.robots); is('h1', 1, h.h1); is('sitemap', ['/sitemap-index.xml'], h.sitemap);
  for (const k of ['titles', 'description', 'og:title', 'og:description']) { is(`${k}, one and not empty`, [true], h[k].map(x => x.length > 0)); console.log(`        ${h[k][0].length} characters: ${h[k][0]}`); }
  if (h['og:image'].length) { const [src] = h['og:image']; is('og:image, absolute and in the build', true, src.startsWith(SITE + '/') && file(src)); const f = readFileSync(join(dist, new URL(src).pathname));
    // a JPEG's size, from its SOF marker
    let i = 2; while (!(f[i + 1] >= 0xc0 && f[i + 1] <= 0xc2)) i += 2 + f.readUInt16BE(i + 2);
    is('og:image size', ['1200', '630', 1200, 630], [h['og:image:width'][0], h['og:image:height'][0], f.readUInt16BE(i + 7), f.readUInt16BE(i + 5)]); is('og:image:alt', true, !!h['og:image:alt'][0]); console.log(`        ${src}, ${Math.round(f.length / 1024)} kB, alt: ${h['og:image:alt'][0]}`); }
  else console.log('todo  og:image: none yet');
}
for (const k of ['titles', 'description', 'og:title', 'og:description']) is(`${k} differs between the languages`, true, seen.en[k][0] !== seen.it[k][0]);

console.log('== sitemap and robots');
const read = f => readFileSync(join(dist, f), 'utf8'), locs = x => [...x.matchAll(/<loc>([^<]+)</g)].map(m => m[1]);
const robots = read('robots.txt'), index = robots.match(/^Sitemap: (\S+)$/m)?.[1]; is('robots.txt lets everyone in', true, /^User-agent: \*\nAllow: \/\n/.test(robots) && !/Disallow/.test(robots)); is('its sitemap is in the build', true, !!index && file(index));
const maps = locs(read(new URL(index).pathname)); is('the index points into the build', true, maps.length > 0 && maps.every(file));
const urls = maps.flatMap(m => read(new URL(m).pathname).split('<url>').slice(1)); is('pages', Object.values(PAGES).map(x => SITE + x), urls.flatMap(locs));
for (const u of urls) is(`hreflang of ${locs(u)[0]}`, languages, Object.fromEntries([...u.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(m => [m[1], m[2]])));
console.log(bad ? `\n${bad} WRONG` : '\nALL OK'); await browser.close();
