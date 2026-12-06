import { describe, it, expect } from 'vitest';
import { splitSections, joinSections, replaceSection, viewFor, audiencesFor } from '../../src/lib/sections.js';
import { changeLessonDuration, changeSlidesDuration } from '../../src/lib/duration.js';
import { demoFor, runChecks, T } from '../../src/modules/index.js';

const C = { prog: 'MYP', group: 'Mathematics', subject: 'Mathematics', year: 'MYP 1', level: 'Standard', framework: 'Established MYP framework', unit: 'Fractions', topics: 'Adding fractions; ordering fractions', dur: 60, qty: 4, marks: 20, calc: 'Not permitted' };

describe('sections', () => {
  it('split and join give the original back', () => {
    for (const id of ['lesson', 'summative', 'unit', 'slides']) {
      const t = demoFor(id, C);
      expect(joinSections(splitSections(t))).toBe(t);
    }
  });
  it('replaces a section only if it is unchanged', () => {
    const t = '# T\n\n## A\none\n\n## B\ntwo\n';
    const b = splitSections(t)[2].text;
    expect(replaceSection(t, b, '## B\nnew\n')).toBe('# T\n\n## A\none\n\n## B\nnew\n');
    expect(replaceSection(t.replace('two', 'edited'), b, '## B\nnew\n')).toBeNull();
  });
});

describe('student, teacher and markscheme views', () => {
  const paper = demoFor('summative', C);
  it('the student version has no answers or blueprint', () => {
    const s = viewFor('summative', paper, 'student');
    expect(s).toContain('**Question 1.**');
    expect(s).not.toMatch(/Teacher markscheme|Blueprint|Teacher review/);
    expect(s.trimEnd().endsWith('---')).toBe(false);
  });
  it('the markscheme version has answers and no questions', () => {
    const m = viewFor('summative', paper, 'markscheme');
    expect(m).toContain('## Teacher markscheme');
    expect(m).not.toContain('**Question 1.**');
  });
  it('formative student version shows prompts only', () => {
    const f = demoFor('formative', C);
    expect(audiencesFor('formative', f)).toEqual(['teacher', 'student']);
    const s = viewFor('formative', f, 'student');
    expect(s).toContain('## Student version');
    expect(s).not.toMatch(/Expected response|misconception/i);
  });
  it('plans have a teacher view only', () => {
    expect(audiencesFor('lesson', demoFor('lesson', C))).toEqual(['teacher']);
  });
});

describe('change duration', () => {
  it('rescales every lesson to the new length exactly', () => {
    for (const m of [30, 45, 50, 75, 90, 240]) {
      const t = changeLessonDuration(demoFor('lesson', C), m);
      const res = T('lesson').checks(t, { ...C, dur: m });
      expect(res.every(([ok]) => ok)).toBe(true);
      expect(t).toContain(`### Timing (${m} minutes)`);
    }
  });
  it('rescales slide times to the new length exactly', () => {
    const t = changeSlidesDuration(demoFor('slides', { ...C, qty: 10 }), 45);
    expect(runChecks('slides', t, { ...C, dur: 45 }).every(([ok]) => ok)).toBe(true);
  });
});
