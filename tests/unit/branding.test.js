// @vitest-environment jsdom
// Acceptance Test 10 (branding): every brand element lives in one place, so replacing it there
// changes the interface and the document templates together.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';

const files = (dir, re) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? files(p, re) : re.test(n) ? [p] : [];
});
/** Source without comments, so notes about the brand don't count. */
const code = (p) => readFileSync(p, 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/^\s*\/\/.*$/gm, '')
  .replace(/([;,{}()])\s*\/\/.*$/gm, '$1');

const SRC = [...files('src', /\.(js|css)$/), 'index.html'];

describe('branding lives in one place', () => {
  it('the site name is written only in src/config.js (and the fixed backup format name)', () => {
    const hits = SRC.filter((p) => p !== join('src', 'config.js'))
      .flatMap((p) => code(p).split('\n').map((l, i) => [p, i + 1, l]))
      .filter(([, , l]) => /Planfolio/.test(l))
      .filter(([p, , l]) => !(p.endsWith(join('services', 'storage.js')) && /const BACKUP_APP = 'Planfolio';/.test(l)));
    expect(hits.map(([p, n, l]) => `${p}:${n} ${l.trim()}`)).toEqual([]);
  });

  it('brand and programme colours are defined only in tokens.css', () => {
    for (const hex of ['#f26b1d', '#38bdf8', '#3a8a6c', '#2e7558']) {
      const where = SRC.filter((p) => code(p).toLowerCase().includes(hex));
      expect(where, hex).toEqual([join('src', 'styles', 'tokens.css')]);
    }
  });

  it('the font is named only in tokens.css (interface and print) and config.js (Word)', () => {
    const where = SRC.filter((p) => /Arial/.test(code(p)));
    expect(where.sort()).toEqual([join('src', 'config.js'), join('src', 'styles', 'tokens.css')].sort());
  });

  it('the logo green is the brand colour, defined once', () => {
    const tokens = code(join('src', 'styles', 'tokens.css'));
    expect(tokens).toMatch(/--brand:\s*#3a8a6c;/i);
    expect(tokens.match(/#3a8a6c/gi)).toHaveLength(1);
  });

  it('the retired DP navy and teal are gone', () => {
    expect(SRC.filter((p) => /#1f3a68|#0f7c80|dp-navy|dp-teal/i.test(code(p)))).toEqual([]);
  });

  it('config.js builds the disclaimer and donation text from the name', () => {
    const cfg = code(join('src', 'config.js'));
    expect(cfg.match(/Planfolio/g)).toHaveLength(1); // name: 'Planfolio'
    expect(cfg).toMatch(/`\$\{APP\.name\} is an independent planning tool/);
  });

  it('the shell takes its name from config at build time', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('<title>%APP_NAME%</title>');
    expect(html).toMatch(/alt="%APP_NAME%"/);
    expect(readFileSync('vite.config.js', 'utf8')).toMatch(/replaceAll\('%APP_NAME%', APP\.name\)/);
  });
});

describe('a rebrand reaches the Word template', () => {
  it('uses the configured name and font in every run, the footer and the file properties', async () => {
    vi.resetModules();
    vi.doMock('../../src/config.js', async (orig) => {
      const real = await orig();
      // As if config.js said name: 'Lessonbook', font: 'Verdana': the disclaimer is built from APP.name there.
      return { ...real, APP: { ...real.APP, name: 'Lessonbook', font: 'Verdana' }, DISCLAIMER: real.DISCLAIMER.replaceAll(real.APP.name, 'Lessonbook') };
    });
    const { makeDocx } = await import('../../src/services/docx.js');
    const buf = await makeDocx('# Plan\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n- item', 'meta', { asBuffer: true, planfolioLogo: { data: new Uint8Array([137, 80, 78, 71]), w: 840, h: 192 } });
    const f = unzipSync(new Uint8Array(buf));
    const all = Object.entries(f).filter(([n]) => /\.xml$/.test(n)).map(([, d]) => strFromU8(d)).join('\n');
    expect(all).toContain('Lessonbook · independent');
    expect(all).toContain('<dc:creator>Lessonbook</dc:creator>');
    expect(all).toContain('descr="Lessonbook"');
    expect(all).not.toMatch(/Planfolio/);
    // The library's stock Office theme names fallback fonts for other scripts; every Planfolio part must not.
    const ours = Object.entries(f).filter(([n]) => /\.xml$/.test(n) && !/theme/.test(n)).map(([, d]) => strFromU8(d)).join('\n');
    expect(ours).not.toMatch(/Arial/);
    for (const r of (strFromU8(f['word/document.xml']).match(/<w:r>[\s\S]*?<\/w:r>/g) || []).filter((x) => x.includes('<w:t'))) {
      expect(r).toContain('w:ascii="Verdana"');
    }
    vi.doUnmock('../../src/config.js');
    vi.resetModules();
  });
});

describe('colour contrast (WCAG AA, 4.5:1 for text)', () => {
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const tokens = readFileSync(join('src', 'styles', 'tokens.css'), 'utf8');
  /** [light, dark] values of a token written as light-dark(a, b), or [a, a]. */
  const tok = (name) => {
    const m = tokens.match(new RegExp(`--${name}:\\s*([^;]+);`));
    const v = m[1].trim();
    const ld = v.match(/light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/i);
    return ld ? [ld[1], ld[2]] : [v, v];
  };
  const [cardL, cardD] = tok('card');
  it('white button text on the deeper green', () => expect(ratio('#ffffff', tok('brand-strong')[0])).toBeGreaterThanOrEqual(4.5));
  it('dark text on the MYP and DP banners', () => {
    expect(ratio('#171717', tok('myp')[0])).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#171717', tok('dp')[0])).toBeGreaterThanOrEqual(4.5);
  });
  it('programme and link text on cards and tints, light and dark', () => {
    for (const name of ['myp-text', 'dp-text', 'brand-text']) {
      expect(ratio(tok(name)[0], cardL), name).toBeGreaterThanOrEqual(4.5);
      expect(ratio(tok(name)[1], cardD), name).toBeGreaterThanOrEqual(4.5);
    }
    expect(ratio(tok('myp-text')[0], tok('myp-tint')[0])).toBeGreaterThanOrEqual(4.5);
    expect(ratio(tok('dp-text')[0], tok('dp-tint')[0])).toBeGreaterThanOrEqual(4.5);
    expect(ratio(tok('myp-text')[1], tok('myp-tint')[1])).toBeGreaterThanOrEqual(4.5);
    expect(ratio(tok('dp-text')[1], tok('dp-tint')[1])).toBeGreaterThanOrEqual(4.5);
  });
});
