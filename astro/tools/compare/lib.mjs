/* Shared by css.mjs, seo.mjs and social.mjs: serves the build (astro/dist), opens Chromium.
   The scripts that compared the port with the original page are on the branch old-version */
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
export const root = join(here, '../../..');

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.glb': 'model/gltf-binary', '.xml': 'application/xml' };
export const serve = dir => new Promise(res => {
  const s = createServer((q, r) => {
    let f = join(dir, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }).end(readFileSync(f));
  }).listen(0, '127.0.0.1', () => { s.unref(); res(`http://127.0.0.1:${s.address().port}`); });
});
// N_URL: the site served by something else (astro preview)
export const N = process.env.N_URL?.replace(/\/$/, '') || await serve(join(root, 'astro/dist'));

function chrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = join(homedir(), '.cache/ms-playwright');
  const dir = existsSync(base) && readdirSync(base).filter(d => /^chromium-\d+$/.test(d)).sort().pop();
  if (!dir) throw new Error('No Chromium: set CHROME_PATH');
  return join(base, dir, 'chrome-linux64/chrome');
}
// software WebGL, or the 3D sensors and the playground's map do not draw; the rest keeps the rendering repeatable (pages
// drawn on the GPU, or with pictures still being decoded, differ from themselves by a few pixels)
export const browser = await chromium.launch({ executablePath: chrome(), args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-checker-imaging', '--run-all-compositor-stages-before-draw', '--disable-gpu-rasterization', '--disable-partial-raster'] });
