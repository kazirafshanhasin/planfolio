import { describe, it, expect } from 'vitest';
import { resolveVersion, levelsOf, criteriaOf, dpHours, groupNames, subjectsOf, REGISTRY } from '../../src/data/curriculum.js';

const dp = (subject, session, exam) => resolveVersion({ prog: 'DP', subject, session, exam });

describe('DP version selection', () => {
  it('mathematics: November 2028 is the last current-course session, May 2029 the first new one', () => {
    for (const s of ['Mathematics: analysis and approaches', 'Mathematics: applications and interpretation']) {
      expect(dp(s, 'May', 2028).hint).toMatch(/Current mathematics course \(last assessment November 2028\)/);
      expect(dp(s, 'November', 2028).hint).toMatch(/Current mathematics course/);
      expect(dp(s, 'May', 2029).hint).toMatch(/New .* course \(first assessment May 2029\)/);
      expect(dp(s, 'November', 2029).hint).toMatch(/New/);
    }
    expect(dp('Mathematics: analysis and approaches', 'May', 2029).hint).toMatch(/75 marks rather than 80/);
  });
  it('never applies a future syllabus to a current cohort', () => {
    expect(dp('History', 'November', 2027).hint).toMatch(/Earlier syllabus/);
    expect(dp('History', 'May', 2028).hint).toMatch(/Updated syllabus: first assessment May 2028/);
    expect(dp('Computer science', 'May', 2027).hint).toMatch(/Updated/);
    expect(dp('Computer science', 'November', 2026).hint).toMatch(/Earlier/);
  });
  it('marks courses without a known transition as provisional', () => {
    expect(dp('Chemistry', 'May', 2027).status).toBe('provisional');
  });
});

describe('MYP framework', () => {
  it('defaults to the established framework; enhanced only when the school confirms', () => {
    expect(resolveVersion({ prog: 'MYP', framework: 'Established MYP framework' }).label).toBe('Established MYP framework');
    expect(resolveVersion({ prog: 'MYP', framework: 'Enhanced framework (school confirmed)' }).status).toBe('teacher-supplied');
  });
});

describe('registry', () => {
  it('covers all eight MYP groups plus projects, and six DP groups plus the core', () => {
    expect(groupNames('MYP')).toHaveLength(9);
    expect(subjectsOf('MYP', 'Projects and interdisciplinary')).toEqual(['Interdisciplinary unit', 'Personal project', 'Community project', 'Service as action']);
    expect(groupNames('DP')).toHaveLength(7);
    expect(subjectsOf('DP', 'DP core')).toEqual(['Theory of knowledge', 'Extended essay', 'Creativity, activity, service']);
  });
  it('knows levels, criteria and hours', () => {
    expect(levelsOf('MYP', 'Mathematics', 'Mathematics')).toEqual(['Standard', 'Extended']);
    expect(levelsOf('DP', 'Language acquisition', 'Language ab initio')).toEqual(['SL']);
    expect(levelsOf('DP', 'DP core', 'Theory of knowledge')).toEqual(['Not applicable']);
    expect(criteriaOf('Sciences')[3]).toBe('Reflecting on the impacts of science');
    expect(criteriaOf('Projects and interdisciplinary')).toBeNull();
    expect(dpHours('SL', 'Biology')).toBe(150);
    expect(dpHours('HL', 'Biology')).toBe(240);
  });
  it('every source has an https URL', () => {
    expect(REGISTRY.sources.every((s) => /^https:\/\//.test(s.url))).toBe(true);
  });
});
