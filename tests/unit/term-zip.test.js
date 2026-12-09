// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { termZip, termFiles, zipName } from '../../src/term/zip.js';
import { newTerm } from '../../src/term/jobs.js';
import { runQueue } from '../../src/term/queue.js';
import { BRIEF } from './fixtures/term.js';

let term, files;
const xml = (name) => strFromU8(unzipSync(files[name])['word/document.xml']);
const unz = (name) => unzipSync(files[name]);

beforeAll(async () => {
  term = newTerm(BRIEF);
  await runQueue(term, { mode: 'demo' });
  term.docs.find((d) => d.id === 'lesson-48').status = 'waiting'; // one lesson not drafted yet
  term.docs.find((d) => d.id === 'lesson-48').text = '';
  const zip = await termZip(term, { paper: 'A4' });
  files = unzipSync(zip);
});

describe('download everything', () => {
  it('names the ZIP after the unit', () => {
    expect(zipName(term)).toBe('Fractions term set.zip');
  });

  it('holds the unit planner, the lesson plans, each formative and the summative', () => {
    expect(Object.keys(files).sort()).toEqual(['01 Unit planner.docx', '02 Lesson plans.docx', '03 Formative 1.docx', '03 Formative 2.docx', '03 Formative 3.docx', '04 Summative.docx']);
  });

  it('sets the unit planner landscape and the lesson plans portrait', () => {
    expect(xml('01 Unit planner.docx')).toMatch(/<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"\/>/);
    expect(xml('02 Lesson plans.docx')).toMatch(/<w:pgSz w:w="11906" w:h="16838" w:orient="portrait"\/>/);
  });

  it('puts one lesson per page, all 48, and marks one not drafted yet', () => {
    const d = xml('02 Lesson plans.docx');
    expect((d.match(/<w:br w:type="page"\/>/g) || []).length).toBe(47);
    expect(d).toContain('Lesson 47 · Wednesday 31 March 2027');
    expect(d).toContain('Lesson 48: not drafted yet');
  });

  it('gives the student paper first, then the markscheme on a new page', () => {
    const d = xml('04 Summative.docx');
    const paper = d.indexOf('Question 1.'), brk = d.indexOf('<w:br w:type="page"/>', paper), ms = d.indexOf('Teacher markscheme');
    expect(paper).toBeGreaterThan(-1);
    expect(brk).toBeGreaterThan(paper);
    expect(ms).toBeGreaterThan(brk);
    const f = xml('03 Formative 1.docx');
    expect(f.indexOf('Student version')).toBeLessThan(f.indexOf('Expected response'));
  });

  it('uses Arial in every run, keeps the disclaimer and the curriculum record, and never holds a key', () => {
    for (const name of Object.keys(files)) {
      const d = xml(name);
      for (const r of (d.match(/<w:r>[\s\S]*?<\/w:r>/g) || []).filter((x) => x.includes('<w:t'))) expect(r, name).toContain('w:ascii="Arial"');
      expect(d, name).toContain('not affiliated with or endorsed by the International Baccalaureate Organization');
      expect(d, name).toContain('Curriculum record');
      for (const [, bytes] of Object.entries(unz(name))) expect(strFromU8(bytes), name).not.toMatch(/AIza/);
    }
  });

  it('lists the files it will make', () => {
    expect(termFiles(term).map((f) => [f.name, f.orientation])).toEqual([
      ['01 Unit planner.docx', 'landscape'], ['02 Lesson plans.docx', 'portrait'],
      ['03 Formative 1.docx', 'portrait'], ['03 Formative 2.docx', 'portrait'], ['03 Formative 3.docx', 'portrait'], ['04 Summative.docx', 'portrait'],
    ]);
  });
});
