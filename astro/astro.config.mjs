// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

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

const site = 'https://www.waterconnect.it';

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'always',
  // the original's whitespace between inline elements is part of its look
  compressHTML: false,
  // the two pages, each with its translations; the playground is not an Astro page and stays out
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'en', locales: { en: 'en', it: 'it' } },
      serialize: (item) => ({ ...item, links: [...(item.links ?? []), { lang: 'x-default', url: `${site}/` }] }),
    }),
  ],
  vite: {
    plugins: [playgroundInDev],
    build: {
      // esbuild, not the default LightningCSS, which drops translate from a rule that also has a transform (the chart's card).
      // Safari 15 among the targets, or -webkit-backdrop-filter (the cards' glass) could go, and the media queries take a form
      // that Safari before 16.4 does not read. After a change here: tools/compare/css.mjs
      cssMinify: 'esbuild',
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari15', 'ios15'],
    },
  },
});
