// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { makeDocx } from '../../src/services/docx.js';
import { demoFor } from '../../src/modules/index.js';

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
});
