import { describe, it, expect } from 'vitest';
import { newTerm, jobsFor, demoText, promptFor, splitLessons, withStamp } from '../../src/term/jobs.js';
import { runChecks } from '../../src/modules/index.js';

export const BRIEF = {
  prog: 'MYP', group: 'Mathematics', subject: 'Mathematics', year: 'MYP 1', level: 'Standard', framework: 'Established MYP framework',
  session: 'May', exam: 2027, unit: 'Fractions', topics: 'Equivalent fractions; comparing and ordering; adding and subtracting; fractions in context',
  lang: 'English', calc: 'Not permitted', marks: 30, start: '2027-01-10', end: '2027-04-01', week: 'sun-thu', perWeek: 4, hours: 40, classSize: 24,
};
const doc = (t, id) => t.docs.find((d) => d.id === id);

describe('a new term', () => {
  it('has one document per unit planner, lesson, formative and summative', () => {
    const t = newTerm(BRIEF);
    expect(t.docs.filter((d) => d.kind === 'unit')).toHaveLength(1);
    expect(t.docs.filter((d) => d.kind === 'lesson')).toHaveLength(48);
    expect(t.docs.filter((d) => d.kind === 'formative')).toHaveLength(3);
    expect(t.docs.filter((d) => d.kind === 'summative')).toHaveLength(1);
    expect(doc(t, 'lesson-31').date).toBe('2027-03-03');
    expect(doc(t, 'unit').title).toBe('Unit planner: Fractions');
    expect(doc(t, 'lesson-31').title).toBe('Lesson 31 · Wed 03 Mar: adding and subtracting');
    expect(doc(t, 'formative-1').title).toBe('Formative 1: Equivalent fractions');
    expect(doc(t, 'summative').title).toBe('Summative assessment: Fractions');
    expect(t.docs.every((d) => d.status === 'waiting' && d.text === '' && d.edited === false)).toBe(true);
    expect(t.status).toBe('drafting');
  });
});

describe('jobs', () => {
  it('batches lessons six at a time and skips finished or edited documents', () => {
    const t = newTerm(BRIEF);
    expect(jobsFor(t)).toHaveLength(13);
    expect(jobsFor(t)[1].docIds).toEqual(['lesson-1', 'lesson-2', 'lesson-3', 'lesson-4', 'lesson-5', 'lesson-6']);
    for (let i = 1; i <= 6; i++) doc(t, `lesson-${i}`).status = 'done';
    expect(jobsFor(t)).toHaveLength(12);
    Object.assign(doc(t, 'summative'), { status: 'waiting', edited: true });
    expect(jobsFor(t).some((j) => j.docIds.includes('summative'))).toBe(false);
  });
});

describe('demo drafts', () => {
  const t = newTerm(BRIEF);
  it('a lesson is dated, timed to the calendar and passes its checks', () => {
    const d = doc(t, 'lesson-31');
    const text = demoText(t, d);
    expect(text.startsWith('## Lesson 31 · Wednesday 3 March 2027: adding and subtracting')).toBe(true);
    expect(text).toContain('Timing (50 minutes)');
    expect(runChecks('lesson', text, d.ctx).filter(([ok]) => !ok)).toEqual([]);
  });
  it('the lesson that holds a formative says so', () => {
    expect(demoText(t, doc(t, 'lesson-12'))).toContain('### Formative check');
  });
  it('the summative has a markscheme and the right marks', () => {
    const d = doc(t, 'summative');
    const text = demoText(t, d);
    expect(text).toContain('## Teacher markscheme');
    expect(runChecks('summative', text, d.ctx).filter(([ok]) => !ok)).toEqual([]);
  });
  it('the unit planner carries the term calendar and the class size', () => {
    const text = demoText(t, doc(t, 'unit'));
    expect(text).toContain('## Term calendar');
    const rows = text.split('## Term calendar')[1].split('\n').filter((l) => /^\| \d+ \|/.test(l));
    expect(rows).toHaveLength(12);
    expect(text).toContain('Class size: 24 students');
  });
});

describe('Gemini prompts', () => {
  it('a lesson batch lists each lesson with its date, topic and length, and builds on the unit planner', () => {
    const t = newTerm(BRIEF);
    Object.assign(doc(t, 'unit'), { status: 'done', text: '# Unit planner: Fractions\nUNIT-TEXT' });
    const job = jobsFor(t).find((j) => j.kind === 'lesson');
    const { system, user } = promptFor(t, job);
    expect(user).toContain('## Lesson 1 · Sunday 10 January 2027: Equivalent fractions');
    expect(user).toContain('## Lesson 6 · Monday 18 January 2027: Equivalent fractions');
    expect(user).toContain('exactly 50 minutes');
    expect(user).toContain('"classSize": 24');
    expect(user).toContain('UNIT-TEXT');
    expect(`${system}${user}`).not.toMatch(/AIza/);
  });
  it('splits a reply into lessons by heading', () => {
    const m = splitLessons('## Lesson 7 · x\nA\n## Lesson 8 · y\nB');
    expect([...m.keys()]).toEqual([7, 8]);
    expect(m.get(7)).toBe('## Lesson 7 · x\nA');
    expect(m.get(8)).toBe('## Lesson 8 · y\nB');
  });
  it('adds the curriculum stamp once', () => {
    const t = newTerm(BRIEF);
    const once = withStamp('## Lesson 1 · x\nA', doc(t, 'lesson-1').ctx);
    expect(once.match(/## Curriculum record/g)).toHaveLength(1);
    expect(withStamp(once, doc(t, 'lesson-1').ctx)).toBe(once);
  });
});
