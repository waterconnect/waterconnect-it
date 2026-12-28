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
const serve = dir => new Promise(res => {
  const s = createServer((q, r) => {
    let f = join(dir, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }).end(readFileSync(f));
  }).listen(0, '127.0.0.1', () => { s.unref(); res(`http://127.0.0.1:${s.address().port}`); });
});
export const O = await serve(root);
export const N = await serve(join(root, 'astro/dist'));

function chrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = join(homedir(), '.cache/ms-playwright');
  const dir = existsSync(base) && readdirSync(base).filter(d => /^chromium-\d+$/.test(d)).sort().pop();
  if (!dir) throw new Error('No Chromium: set CHROME_PATH');
  return join(base, dir, 'chrome-linux64/chrome');
}
// software WebGL, or the 3D sensors and the playground's map do not draw
export const browser = await chromium.launch({ executablePath: chrome(), args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });

/** the page's address: which = 'O' (original) or 'N' (port) */
export const url = (which, lang) => which === 'O' ? O + '/' : N + (lang === 'it' ? '/it/' : '/');
