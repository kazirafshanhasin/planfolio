import { describe, it, expect } from 'vitest';
import { T, runChecks, demoFor, latexErrors } from '../../src/modules/index.js';
import { paperQuestions, markschemeRows } from '../../src/modules/shared.js';

const MYP = { prog: 'MYP', group: 'Mathematics', subject: 'Mathematics', year: 'MYP 1', level: 'Standard', framework: 'Established MYP framework', unit: 'Fractions', topics: 'Equivalent fractions; adding fractions', dur: 60, qty: 5, marks: 30, calc: 'Not permitted', lang: 'English' };
const DP = { ...MYP, prog: 'DP', subject: 'Mathematics: analysis and approaches', year: 'DP 1', level: 'SL', session: 'May', exam: 2027, unit: 'Differentiation', topics: 'The power rule; tangents; stationary points' };

describe('lesson minutes', () => {
  it('passes when phases total the lesson length and flags when they do not', () => {
    const ok = '## Lesson 1: X\n| Time | Phase |\n| --- | --- |\n| 10 min | a |\n| 50 min | b |\n';
    expect(T('lesson').checks(ok, { dur: 60 })).toEqual([[true, 'Lesson 1 · 60 of 60 min']]);
    expect(T('lesson').checks(ok.replace('50 min', '45 min'), { dur: 60 })[0][0]).toBe(false);
  });
});

describe('marks', () => {
  it('counts only the student paper, not the markscheme', () => {
    const t = '**Question 1.** a [4 marks]\n**Question 2.** b [6 marks]\n## Teacher markscheme\n| Question | Answer | Marks |\n| --- | --- | --- |\n| 1 | x [9 marks] | 4 |';
    expect(T('summative').checks(t, { marks: 10 })[0]).toEqual([true, 'Marks · 10 of 10']);
    expect(T('summative').checks(t, { marks: 12 })[0][0]).toBe(false);
  });
});

describe('markscheme matching', () => {
  const paper = { title: 'Summative: X', text: '**Question 1.** a **[3 marks]**\n\n2. b [5 marks]\n\n**Question 3.** c **[2 marks]**\n## Teacher markscheme\n' };
  it('reads question numbers and marks from a paper', () => {
    expect(paperQuestions(paper.text)).toEqual([{ n: '1', q: 'a', m: 3 }, { n: '2', q: 'b', m: 5 }, { n: '3', q: 'c', m: 2 }]);
  });
  it('matches question by question', () => {
    const good = '## Markscheme\n| Question | Answer | Marks | Guidance |\n| --- | --- | --- | --- |\n| 1 | a | 3 | g |\n| 2 | b | 5 | g |\n| 3 | c | 2 | g |\n\n**Total: 10 marks**';
    expect(markschemeRows(good)).toEqual([{ n: '1', m: 3 }, { n: '2', m: 5 }, { n: '3', m: 2 }]);
    expect(T('markscheme').checks(good, {}, paper).every(([ok]) => ok)).toBe(true);
    const bad = good.replace('| 2 | b | 5 |', '| 2 | b | 4 |').replace('Total: 10', 'Total: 9');
    const res = T('markscheme').checks(bad, {}, paper);
    expect(res.find(([, m]) => m.startsWith('Paper match'))).toEqual([false, 'Paper match · 2 of 3 questions, check question 2']);
  });
  it('matches question parts such as 2(a) and 2(b)', () => {
    const p2 = { title: 'P', text: '**Question 1.** Find x. [2 marks]\n\n**Question 2.** A curve has equation y = x^2.\n(a) Find dy/dx. [2 marks]\n(b) Find the gradient at x = 3. [3 marks]\n' };
    expect(paperQuestions(p2.text).map((q) => q.n)).toEqual(['1', '2(a)', '2(b)']);
    const ms = '## Markscheme\n| Question | Answer | Marks |\n| --- | --- | --- |\n| 1 | x = 2 | 2 |\n| 2 (a) | 2x | 2 |\n| **2b** | 6 | 3 |\n| Total | | 7 |\n\n**Total: 7 marks**';
    expect(markschemeRows(ms)).toEqual([{ n: '1', m: 2 }, { n: '2(a)', m: 2 }, { n: '2(b)', m: 3 }]);
    expect(T('markscheme').checks(ms, {}, p2).every(([ok]) => ok)).toBe(true);
    const wrong = ms.replace('| 2 (a) | 2x | 2 |', '| 2 (a) | 2x | 3 |');
    expect(T('markscheme').checks(wrong, {}, p2).find(([, m]) => m.startsWith('Paper match'))[1]).toBe('Paper match · 2 of 3 questions, check question 2(a)');
  });
  it('the demo markscheme built from the demo paper matches exactly', () => {
    const p = demoFor('summative', { ...DP, qty: 8, marks: 50 });
    const parent = { tool: 'summative', title: 'Summative: Differentiation', text: p };
    const ms = demoFor('markscheme', DP, parent);
    expect(runChecks('markscheme', ms, DP, parent).every(([ok]) => ok)).toBe(true);
  });
});

describe('every demo passes its own checks', () => {
  const ids = ['annual', 'unit', 'lesson', 'formative', 'summative', 'markscheme', 'worksheet', 'differentiate', 'homework', 'slides'];
  for (const c of [MYP, { ...DP, lpw: 2 }]) {
    for (const id of ids) {
      it(`${c.prog} ${id}`, () => {
        const ctx = { ...c, qty: T(id).def > 12 && id !== 'annual' ? 6 : T(id).def };
        const text = demoFor(id, ctx, null);
        const res = runChecks(id, text, ctx, null);
        expect(res.filter(([ok]) => !ok)).toEqual([]);
      });
    }
  }
});

describe('programme fields are never mixed', () => {
  it('flags MYP fields in a DP unit plan', () => {
    const t = demoFor('unit', DP) + '\n| Global context | Identities |';
    expect(runChecks('unit', t, DP).some(([ok, m]) => !ok && /MYP fields/.test(m))).toBe(true);
  });
});

describe('LaTeX', () => {
  it('finds formulas that do not parse', () => {
    expect(latexErrors('Good $\\frac{1}{2}$ and bad $\\frac{1}{$').bad.length).toBe(1);
    expect(latexErrors('Costs $5 and $10 today').total).toBe(0);
  });
});

describe('acceptance scenarios in demo mode', () => {
  it('DP AA SL: calculator and non-calculator papers differ, total 50 marks, with matching markschemes', () => {
    for (const calc of ['Not permitted', 'Permitted (GDC)']) {
      const c = { ...DP, qty: 10, marks: 50, calc };
      const paper = demoFor('summative', c);
      expect(paper).toContain(calc === 'Not permitted' ? '(non-calculator)' : '(calculator)');
      expect(/graphic display calculator/.test(paper)).toBe(calc !== 'Not permitted');
      expect(runChecks('summative', paper, c).every(([ok]) => ok)).toBe(true);
      const parent = { tool: 'summative', title: 'Summative', text: paper };
      const ms = demoFor('markscheme', c, parent);
      expect(runChecks('markscheme', ms, c, parent).every(([ok]) => ok)).toBe(true);
      expect(ms).not.toMatch(/Teacher to add the model answer/); // every answer computed
    }
  });
  it('DP Chemistry HL lessons include a practical and lab safety', () => {
    const c = { ...DP, group: 'Sciences', subject: 'Chemistry', level: 'HL', unit: 'Energetics', topics: 'Enthalpy changes; calorimetry', qty: 3 };
    const t = demoFor('lesson', c);
    expect(t).toMatch(/### Safety/);
    expect(runChecks('lesson', t, c).every(([ok]) => ok)).toBe(true);
    expect(T('lesson').checks(t.replace(/### Safety[\s\S]*?(?=### Differentiation)/g, ''), c).some(([ok, m]) => !ok && /Lab safety/.test(m))).toBe(true);
  });
  it('DP Business and Economics assessments use an original case with computed answers', () => {
    for (const subject of ['Business management', 'Economics']) {
      const c = { ...DP, group: 'Individuals and societies', subject, unit: 'Case study', topics: 'Stakeholders; finance', qty: 5, marks: 20 };
      const t = demoFor('summative', c);
      expect(t).toMatch(/## Source material/);
      expect(t).toMatch(/Original case written for classroom use/);
      expect(runChecks('summative', t, c).every(([ok]) => ok)).toBe(true);
    }
    const e = demoFor('summative', { ...DP, group: 'Individuals and societies', subject: 'Economics', unit: 'Elasticity', topics: 'PED', qty: 3, marks: 6 });
    expect(e).toMatch(/PED = -0\.6/);
    expect(e).toMatch(/change = \+2040 taka/);
  });
  it('coursework gets supervision guidance, never a paper', () => {
    for (const subject of ['Extended essay', 'Theory of knowledge']) {
      const c = { ...DP, group: 'DP core', subject, level: 'Not applicable', unit: 'Supervision', topics: 'Research question' };
      for (const tool of ['summative', 'markscheme']) {
        const t = demoFor(tool, c);
        expect(t).toMatch(/## Milestones/);
        expect(t).not.toMatch(/\[\d+ marks\]/);
        expect(runChecks(tool, t, c).every(([ok]) => ok)).toBe(true);
      }
    }
  });
  it('MYP interdisciplinary units name the subject groups and use interdisciplinary criteria', () => {
    const c = { ...MYP, group: 'Projects and interdisciplinary', subject: 'Interdisciplinary unit', unit: 'Designing a water filter', topics: 'Sciences; Mathematics; Design', qty: 6 };
    const t = demoFor('unit', c);
    expect(t).toMatch(/\| Subject groups \| Sciences; Mathematics; Design \|/);
    expect(t).toMatch(/interdisciplinary criteria/);
    expect(runChecks('unit', t, c).every(([ok]) => ok)).toBe(true);
  });
});
