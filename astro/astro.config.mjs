// @ts-check
import { defineConfig } from 'astro/config';

/** `astro dev` does not serve public/playground/index.html at /playground/ (the build and any static host do) */
const playgroundInDev = {
  name: 'playground-in-dev',
  /** @param {import('vite').ViteDevServer} server */
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url) req.url = req.url.replace(/^\/playground\/(?=$|\?)/, '/playground/index.html');
      next();
    });
  },
};

export default defineConfig({
  site: 'https://www.waterconnect.it',
  output: 'static',
  trailingSlash: 'always',
  // the original's whitespace between inline elements is part of its look
  compressHTML: false,
  vite: {
    plugins: [playgroundInDev],
    build: {
      // the CSS ships as written: the minifier drops vendor prefixes and rounds the colours' transparency
      cssMinify: false,
    },
  },
});
