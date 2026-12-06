import { defineConfig } from 'vite';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { APP } from './src/config.js';

// pdf.js needs its standard-font and character-map data to read text from some PDFs.
// They are copied from the pinned pdfjs-dist package into the site (never fetched from a CDN)
// and loaded by the pdf.js worker only when a teacher uploads a PDF.
const PDF_DIRS = ['standard_fonts', 'cmaps'];
const pdfRoot = resolve('node_modules/pdfjs-dist');
const pdfAssets = {
  name: 'planfolio-pdfjs-assets',
  generateBundle() {
    for (const dir of PDF_DIRS) {
      for (const f of readdirSync(join(pdfRoot, dir))) {
        this.emitFile({ type: 'asset', fileName: `pdfjs/${dir}/${f}`, source: readFileSync(join(pdfRoot, dir, f)) });
      }
    }
  },
  configureServer(server) {
    server.middlewares.use('/planfolio/pdfjs/', (req, res, next) => {
      const [dir, file] = decodeURIComponent(req.url.split('?')[0]).replace(/^\//, '').split('/');
      const path = join(pdfRoot, dir || '', file || '');
      if (!PDF_DIRS.includes(dir) || !file || file.includes('..') || !existsSync(path)) return next();
      res.end(readFileSync(path));
    });
  },
};

// Content Security Policy, added to the built index.html only.
// The dev server injects <style> tags for hot reload, which a strict policy would block.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "connect-src https://generativelanguage.googleapis.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

const cspPlugin = {
  name: 'planfolio-csp',
  apply: 'build',
  transformIndexHtml(html) {
    return html.replace(
      '<meta charset="utf-8">',
      `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${CSP}">`,
    );
  },
};

// Branding: the site name and description come from src/config.js. index.html writes %APP_NAME% and
// %APP_DESCRIPTION%; the web app manifest is generated from the same values.
const BASE = '/planfolio/';
const manifest = () => JSON.stringify({
  name: APP.name,
  short_name: APP.name,
  description: APP.description,
  start_url: BASE,
  scope: BASE,
  display: 'standalone',
  background_color: '#fafafa',
  theme_color: '#fafafa',
  icons: [
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
  ],
}, null, 2);
const brandPlugin = {
  name: 'planfolio-brand',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replaceAll('%APP_NAME%', APP.name).replaceAll('%APP_DESCRIPTION%', APP.description),
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'site.webmanifest', source: manifest() });
  },
  configureServer(server) {
    server.middlewares.use(`${BASE}site.webmanifest`, (req, res) => {
      res.setHeader('Content-Type', 'application/manifest+json');
      res.end(manifest());
    });
  },
};

export default defineConfig({
  base: BASE,
  plugins: [brandPlugin, cspPlugin, pdfAssets],
  build: {
    target: 'es2022',
    // Emit every asset (KaTeX fonts included) as a file so the CSP never needs data: fonts.
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1500,
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.js'],
  },
});
