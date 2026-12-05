import { defineConfig } from 'vite';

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

export default defineConfig({
  base: '/planfolio/',
  plugins: [cspPlugin],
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
