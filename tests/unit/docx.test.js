// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { makeDocx } from '../../src/services/docx.js';
import { demoFor } from '../../src/modules/index.js';
import { fitLogo, defaultPaper, getExportOpts, setExportOpts } from '../../src/services/exportOptions.js';

// A real 2x1 PNG, enough for Word to embed and for the package to stay valid.
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGP4z8DwHwQZGBgYAPnHB/kUn8HhAAAAAElFTkSuQmCC'), (c) => c.charCodeAt(0));
const parts = async (text, opts) => unzipSync(new Uint8Array(await makeDocx(text, 'MYP · Mathematics · MYP 1', { asBuffer: true, ...opts })));
const xml = (files, re) => Object.entries(files).filter(([n]) => re.test(n)).map(([, d]) => strFromU8(d)).join('\n');

const C = { prog: 'DP', group: 'Mathematics', subject: 'Mathematics: analysis and approaches', year: 'DP 1', level: 'SL', session: 'May', exam: 2027, unit: 'Differentiation', topics: 'The power rule; tangents', dur: 60, qty: 4, marks: 20, calc: 'Not permitted', lang: 'English' };

describe('DOCX export', () => {
  it('is a valid Word package with Arial in every run and page numbers', async () => {
    const text = demoFor('summative', C);
    const buf = await makeDocx(text, 'DP · Mathematics AA · May 2027', { asBuffer: true });
    const files = unzipSync(new Uint8Array(buf));
    expect(Object.keys(files)).toEqual(expect.arrayContaining(['[Content_Types].xml', 'word/document.xml', 'word/styles.xml', 'word/numbering.xml']));
    const parser = new DOMParser();
    for (const [name, data] of Object.entries(files)) {
      if (!name.endsWith('.xml') && !name.endsWith('.rels')) continue;
      const xml = parser.parseFromString(strFromU8(data), 'application/xml');
      expect(xml.getElementsByTagName('parsererror').length, name).toBe(0);
    }
    const doc = strFromU8(files['word/document.xml']);
    const runs = doc.match(/<w:r>[\s\S]*?<\/w:r>/g) || [];
    expect(runs.length).toBeGreaterThan(50);
    for (const r of runs.filter((x) => x.includes('<w:t'))) expect(r).toMatch(/<w:rFonts w:ascii="Arial" w:cs="Arial" w:eastAsia="Arial" w:hAnsi="Arial"\/>/);
    expect(doc).toContain('<w:tbl>');
    expect(doc).toContain('Teacher markscheme');
    expect(doc).toContain('not affiliated with or endorsed by the International Baccalaureate Organization');
    expect(doc).not.toMatch(/\\frac|\$/); // formulas written as text, not raw LaTeX
    const footer = Object.entries(files).find(([n]) => /word\/footer\d*\.xml/.test(n));
    const ft = strFromU8(footer[1]);
    expect(ft).toMatch(/PAGE/);
    expect(ft).toMatch(/NUMPAGES/);
    for (const r of (ft.match(/<w:r>[\s\S]*?<\/w:r>/g) || []).filter((x) => x.includes('<w:t'))) expect(r).toContain('w:ascii="Arial"');
    expect(strFromU8(files['word/styles.xml'])).toContain('w:ascii="Arial"');
  });

  it('has no header and no images unless the teacher asks for logos', async () => {
    const f = await parts('# Plan\n\nText.');
    expect(Object.keys(f).some((n) => n.startsWith('word/media/'))).toBe(false);
    expect(xml(f, /word\/header\d*\.xml/)).toBe('');
  });

  it('puts the school logo and name on the left and the Planfolio logo on the right of the header', async () => {
    const f = await parts('# Plan\n\nText.', { schoolName: 'Dhaka International School', schoolLogo: { data: PNG, w: 400, h: 100 }, planfolioLogo: { data: Uint8Array.from([...PNG, 0]), w: 840, h: 192 } });
    expect(Object.keys(f).filter((n) => n.startsWith('word/media/')).length).toBe(2);
    const h = xml(f, /word\/header\d*\.xml/);
    expect(h).toContain('Dhaka International School');
    expect((h.match(/<w:tc>/g) || []).length).toBe(3); // logo | name | Planfolio logo
    expect(h).toMatch(/<w:vAlign w:val="center"\/>/);
    const school = h.indexOf('School logo'), name = h.indexOf('Dhaka International School'), pf = h.indexOf('descr="Planfolio"');
    expect(school).toBeGreaterThan(-1);
    expect(pf).toBeGreaterThan(name);
    for (const r of (h.match(/<w:r>[\s\S]*?<\/w:r>/g) || []).filter((x) => x.includes('<w:t'))) expect(r).toContain('w:ascii="Arial"');
    // 400 x 100 at 36 px tall is 144 px wide: 1371600 x 342900 EMU.
    expect(h).toContain('cx="1371600" cy="342900"');
  });

  it('sets A4 or US Letter, portrait or landscape', async () => {
    const page = (f) => xml(f, /word\/document\.xml/).match(/<w:pgSz[^>]*>/)[0];
    expect(page(await parts('Text.'))).toMatch(/w:w="11906" w:h="16838"/);
    expect(page(await parts('Text.', { paper: 'Letter' }))).toMatch(/w:w="12240" w:h="15840"/);
    const land = page(await parts('Text.', { paper: 'A4', orientation: 'landscape' }));
    expect(land).toMatch(/w:w="16838" w:h="11906"/);
    expect(land).toContain('w:orient="landscape"');
  });

  it('restarts numbering for each numbered list', async () => {
    const f = await parts('1. One\n2. Two\n\nBetween.\n\n1. Again');
    const ids = [...xml(f, /word\/document\.xml/).matchAll(/<w:numId w:val="(\d+)"\/>/g)].map((m) => m[1]);
    expect(ids.length).toBe(3);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[2]).not.toBe(ids[0]);
  });
});

describe('export settings', () => {
  it('keeps logos in proportion within the header limits', () => {
    expect(fitLogo(840, 192, 22, 120)).toEqual({ width: 96, height: 22 });
    expect(fitLogo(1000, 100, 36, 180)).toEqual({ width: 180, height: 18 });
  });
  it('defaults to Letter only where Letter is the local paper', () => {
    expect(defaultPaper('en-US')).toBe('Letter');
    expect(defaultPaper('en-GB')).toBe('A4');
    expect(defaultPaper('bn-BD')).toBe('A4');
  });
  it('has the Planfolio logo off until the teacher turns it on, and stores no key', () => {
    localStorage.clear();
    expect(getExportOpts().planfolioLogo).toBe(false);
    setExportOpts({ planfolioLogo: true, schoolName: 'Test School', apiKey: 'AIzaSyFAKE' });
    expect(getExportOpts()).toMatchObject({ planfolioLogo: true, schoolName: 'Test School' });
    expect(JSON.stringify(getExportOpts())).not.toContain('AIza');
    expect(localStorage.getItem('pf-export')).not.toContain('AIza');
  });
});
