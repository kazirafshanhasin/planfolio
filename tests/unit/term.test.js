import { describe, it, expect } from 'vitest';
import { lessonDays, buildCalendar, validateTerm, fmtDate } from '../../src/lib/term.js';

const weekday = (iso) => new Date(`${iso}T00:00:00Z`).getUTCDay();
const FRACTIONS = { start: '2027-01-10', end: '2027-04-01', week: 'sun-thu', perWeek: 4, hours: 40, topics: ['A', 'B', 'C', 'D'] };

describe('lesson days', () => {
  it('spreads lessons over the school week, skipping the middle day for four', () => {
    expect(lessonDays('mon-fri', 4)).toEqual([1, 2, 4, 5]);
    expect(lessonDays('sun-thu', 4)).toEqual([0, 1, 3, 4]);
    expect(lessonDays('mon-fri', 5)).toEqual([1, 2, 3, 4, 5]);
  });
  it('gives double lessons when there are more than five a week', () => {
    const d = lessonDays('mon-fri', 7);
    expect(d).toHaveLength(7);
    for (const day of [1, 2, 3, 4, 5]) expect(d).toContain(day);
  });
});

describe('term calendar', () => {
  it('lays out the 12-week Fractions term', () => {
    const c = buildCalendar(FRACTIONS);
    expect(c.lessons).toHaveLength(48);
    expect(c.weeks).toBe(12);
    expect(c.minutes).toBe(50);
    expect(c.totalMinutes).toBe(2400);
    expect(c.lessons[0].date).toBe('2027-01-10');
    expect(c.lessons.at(-1).summative).toBe(true);
    expect(c.lessons.filter((l) => l.summative)).toHaveLength(1);
    expect(c.lessons.filter((l) => l.formative).map((l) => [l.n, l.formative, l.topic])).toEqual([[12, 1, 'A'], [24, 2, 'B'], [36, 3, 'C']]);
    expect(c.lessons.map((l) => l.topic).join('')).toBe('A'.repeat(12) + 'B'.repeat(12) + 'C'.repeat(12) + 'D'.repeat(12));
    expect(c.lessons.every((l) => [0, 1, 3, 4].includes(weekday(l.date)))).toBe(true);
  });

  it('partial weeks: starts on the next teaching day and stops at the end date', () => {
    const c = buildCalendar({ ...FRACTIONS, start: '2027-01-15', end: '2027-01-25' }); // Friday to Monday
    expect(c.lessons[0].date).toBe('2027-01-17');
    expect(c.lessons.at(-1).date <= '2027-01-25').toBe(true);
    expect(c.lessons.at(-1).date).toBe('2027-01-25');
  });

  it('crosses year end with every date on a school day, in order', () => {
    const c = buildCalendar({ ...FRACTIONS, start: '2026-12-20', end: '2027-01-14', week: 'mon-fri', perWeek: 5 });
    expect(c.lessons.every((l) => weekday(l.date) >= 1 && weekday(l.date) <= 5)).toBe(true);
    for (let i = 1; i < c.lessons.length; i++) expect(c.lessons[i].date > c.lessons[i - 1].date).toBe(true);
    expect(c.lessons.map((l) => l.date)).toContain('2027-01-01');
  });

  it('more topics than lessons merges topics and never leaves a lesson empty', () => {
    const c = buildCalendar({ ...FRACTIONS, start: '2027-01-10', end: '2027-01-14', perWeek: 3, topics: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'] });
    expect(c.lessons).toHaveLength(3);
    expect(c.lessons.map((l) => l.topic)).toEqual(['T1 and T2', 'T3 and T4', 'T5 and T6']);
  });

  it('one-week term: a summative and no formative', () => {
    const c = buildCalendar({ ...FRACTIONS, start: '2027-01-10', end: '2027-01-14' });
    expect(c.lessons.filter((l) => l.formative)).toHaveLength(0);
    expect(c.lessons.at(-1).summative).toBe(true);
  });

  it('single topic: one formative at the midpoint', () => {
    const c = buildCalendar({ ...FRACTIONS, end: '2027-03-04', topics: ['Only'] }); // 8 weeks, 32 lessons
    expect(c.lessons).toHaveLength(32);
    expect(c.lessons.filter((l) => l.formative).map((l) => l.n)).toEqual([16]);
  });

  it('lesson length: worked out to the nearest 5 minutes, at least 15, or set by the teacher', () => {
    expect(buildCalendar({ ...FRACTIONS, minutes: 45 }).minutes).toBe(45);
    const c47 = buildCalendar({ ...FRACTIONS, end: '2027-03-31' }); // 47 lessons
    expect(c47.lessons).toHaveLength(47);
    expect(c47.minutes).toBe(50);
    expect(c47.totalMinutes).toBe(2350);
    expect(buildCalendar({ ...FRACTIONS, hours: 1 }).minutes).toBe(15);
  });
});

describe('validating a term', () => {
  it('refuses impossible terms in plain words', () => {
    expect(validateTerm(FRACTIONS)).toBeNull();
    expect(validateTerm({ ...FRACTIONS, end: '2027-01-01' })).toBe('The term ends before it starts.');
    expect(validateTerm({ ...FRACTIONS, start: '2027-01-15', end: '2027-01-16' })).toBe('No teaching days fall between these dates.');
    expect(validateTerm({ ...FRACTIONS, hours: 0 })).toBe('Enter the total teaching hours.');
    expect(validateTerm({ ...FRACTIONS, perWeek: 11 })).toBe('Lessons per week must be between 1 and 10.');
    expect(validateTerm({ ...FRACTIONS, start: '' })).toBe("Enter the term's start and end dates.");
  });
});

describe('dates', () => {
  it('formats dates in British English, whatever the time zone', () => {
    expect(fmtDate('2027-03-03', 'short')).toBe('Wed 03 Mar');
    expect(fmtDate('2027-03-03', 'long')).toBe('Wednesday 3 March 2027');
  });
});
