/* Shared by static.mjs and runtime.mjs: serves the original (the repo's root) and the port (astro/dist), opens Chromium */
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
export const root = join(here, '../../..');
export const out = join(here, 'out');
mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.glb': 'model/gltf-binary', '.xml': 'application/xml' };
// a page of the original served with other contents (null: as it is), without intercepting the browser's requests
const instead = {};
export const serveInstead = (path, html) => { instead[path] = html; };
export const serve = dir => new Promise(res => {
  const s = createServer((q, r) => {
    if (dir === root && instead[q.url]) { r.writeHead(200, { 'content-type': TYPES['.html'] }).end(instead[q.url]); return; }
    let f = join(dir, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }).end(readFileSync(f));
  }).listen(0, '127.0.0.1', () => { s.unref(); res(`http://127.0.0.1:${s.address().port}`); });
});
export const O = await serve(root);
// N_URL: the port served by something else (astro preview)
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
export const launch = more => chromium.launch({ executablePath: chrome(), args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-checker-imaging', '--run-all-compositor-stages-before-draw', '--disable-gpu-rasterization', '--disable-partial-raster'], ...more });
export const browser = await launch();

/** the page's address: which = 'O' (original) or 'N' (port) */
export const url = (which, lang) => which === 'O' ? O + '/' : N + (lang === 'it' ? '/it/' : '/');

/** two screenshots (pngjs), pixel by pixel: n = how many differ, -1 = another height */
export const diff = (A, C) => {
  if (A.height !== C.height) return { n: -1, max: 255, text: `HEIGHT ${A.height} / ${C.height}` };
  let n = 0, max = 0, y0 = Infinity, y1 = 0;
  for (let i = 0; i < A.data.length; i += 4) { const m = Math.max(Math.abs(A.data[i] - C.data[i]), Math.abs(A.data[i + 1] - C.data[i + 1]), Math.abs(A.data[i + 2] - C.data[i + 2])); if (m) { n++; max = Math.max(max, m); const y = Math.floor(i / 4 / A.width); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  return { n, max, text: `different pixels ${n}, max delta ${max}/255` + (n ? ` rows ${y0}-${y1}` : '') };
};
