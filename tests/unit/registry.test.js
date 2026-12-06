import { describe, it, expect } from 'vitest';
import { RECORDS, REGISTRY, recordFor, versionFor, resolveVersion, windows, sessionKey, usualExamYear, stampMarkdown, subjectsOf, groupNames, sourceById } from '../../src/data/curriculum.js';
import { curriculumContext } from '../../src/modules/prompts.js';

const STATUS = ['verified', 'provisional', 'teacher-supplied'];
const SESSION = /^(May|November) \d{4}$/;

describe('every curriculum record is well formed', () => {
  it('has the required fields, a known status and real sources', () => {
    expect(RECORDS.length).toBeGreaterThanOrEqual(40);
    const ids = new Set();
    for (const r of RECORDS) {
      expect(ids.has(r.id), r.id).toBe(false);
      ids.add(r.id);
      for (const k of ['id', 'programme', 'group', 'course', 'levels', 'sources', 'checked', 'resources']) expect(r[k], `${r.id}.${k}`).toBeDefined();
      expect(r.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const s of r.sources) expect(sourceById(s), `${r.id} source ${s}`).not.toBeNull();
      if (r.programme === 'DP') {
        expect(r.versions.length, r.id).toBeGreaterThan(0);
        for (const v of r.versions) {
          expect(STATUS).toContain(v.status);
          for (const k of ['firstAssessment', 'lastAssessment']) if (v[k]) expect(v[k], `${r.id} ${k}`).toMatch(SESSION);
          for (const s of v.sources) expect(sourceById(s), `${r.id} ${v.version} source ${s}`).not.toBeNull();
          if (v.topics.length) expect(['verified', 'provisional']).toContain(v.topicsStatus);
        }
      } else {
        expect(r.frameworks.map((f) => f.status)).toEqual(['verified', 'teacher-supplied']);
      }
    }
  });

  it('versions run in order and their windows never overlap', () => {
    for (const r of RECORDS.filter((x) => x.programme === 'DP')) {
      const w = windows(r);
      for (let i = 1; i < w.length; i++) {
        expect(w[i].from, `${r.id} version ${i} needs a first assessment`).not.toBeNull();
        expect(w[i - 1].to, `${r.id} versions overlap`).toBeLessThan(w[i].from);
      }
    }
  });

  it('every subject in the brief has exactly one record', () => {
    for (const prog of ['MYP', 'DP']) {
      for (const g of groupNames(prog)) {
        for (const s of subjectsOf(prog, g).filter((x) => x !== 'Other / custom')) {
          const matches = RECORDS.filter((r) => r.programme === prog && (r.course === s || (r.courses || []).includes(s)));
          expect(matches.length, `${prog} ${s}`).toBe(1);
          expect(recordFor({ prog, group: g, subject: s }), `${prog} ${s}`).not.toBeNull();
        }
      }
    }
  });

  it('stores public facts only: no long passages that could be copied guide text', () => {
    for (const r of RECORDS) {
      const texts = [r.notes, ...(r.versions || []).flatMap((v) => [v.notes, ...v.topics, ...v.assessmentObjectives]), ...(r.criteria || [])];
      for (const t of texts.filter(Boolean)) expect(t.length, `${r.id}: "${t.slice(0, 40)}"`).toBeLessThan(260);
    }
  });
});

describe('version rules', () => {
  const dp = (subject, session, exam, year) => resolveVersion({ prog: 'DP', subject, session, exam, year });
  it('maths: exact lookup picks the 2021 guide to November 2028 and the new guide from May 2029', () => {
    const r = recordFor({ prog: 'DP', subject: 'Mathematics: analysis and approaches' });
    expect(versionFor(r, { session: 'November', exam: 2028 }).version).toBe('Guide first assessed May 2021');
    expect(versionFor(r, { session: 'May', exam: 2029 }).version).toBe('Guide first assessed May 2029');
    expect(dp('Mathematics: applications and interpretation', 'May', 2029).status).toBe('verified');
  });
  it('a course first assessed in May 2029 is not offered to earlier cohorts', () => {
    const v = dp('Religion and society', 'May', 2027);
    expect(v.version).toBeNull();
    expect(v.hint).toMatch(/first assessed in May 2029/);
    expect(dp('Religion and society', 'May', 2029).version.version).toBe('Guide first assessed May 2029');
  });
  it('custom courses are teacher-supplied', () => {
    expect(dp('Marine science (school-based)', 'May', 2028).status).toBe('teacher-supplied');
    expect(resolveVersion({ prog: 'MYP', group: 'Sciences', subject: 'Environmental science', framework: 'Established MYP framework' }).status).toBe('teacher-supplied');
  });
  it('MYP projects resolve to their own record, never a subject group', () => {
    expect(recordFor({ prog: 'MYP', group: 'Projects and interdisciplinary', subject: 'Personal project' }).criteria).toEqual(['Planning', 'Applying skills', 'Reflecting']);
    expect(recordFor({ prog: 'MYP', group: 'Projects and interdisciplinary', subject: 'Service as action' }).criteria).toBeNull();
  });
  it('warns when the exam year does not fit the DP year', () => {
    const dec2026 = new Date('2026-12-06T12:00:00Z');
    expect(usualExamYear('DP 1', dec2026)).toBe(2028);
    expect(usualExamYear('DP 2', dec2026)).toBe(2027);
    expect(usualExamYear('DP 1', new Date('2027-03-01T12:00:00Z'))).toBe(2028);
    expect(usualExamYear('DP 1', new Date('2027-09-01T12:00:00Z'))).toBe(2029);
    expect(resolveVersion({ prog: 'DP', subject: 'Biology', session: 'May', exam: 2027, year: 'DP 1' }, dec2026).hint).toMatch(/usually sit May 2028/);
    expect(resolveVersion({ prog: 'DP', subject: 'Biology', session: 'May', exam: 2028, year: 'DP 1' }, dec2026).hint).not.toMatch(/usually sit/);
  });
  it('sessions sort May before November', () => {
    expect(sessionKey('May 2029')).toBeLessThan(sessionKey('November 2029'));
    expect(sessionKey('November 2028')).toBeLessThan(sessionKey('May 2029'));
  });
});

describe('stamp and prompt', () => {
  const ctx = { prog: 'DP', group: 'Mathematics', subject: 'Mathematics: analysis and approaches', year: 'DP 1', level: 'SL', session: 'May', exam: 2029 };
  it('stamps programme, subject, level, version, session, sources and date', () => {
    const s = stampMarkdown(ctx, new Date('2026-12-06T12:00:00Z'));
    expect(s).toContain('## Curriculum record');
    expect(s).toContain('| DP | Mathematics: analysis and approaches | SL | Guide first assessed May 2029 | DP 1, May 2029 | verified, checked 2026\u201112\u201105 | 2026\u201112\u201106 |');
    expect(s).toMatch(/Sources: .*https:\/\/www\.ibo\.org/);
  });
  it('flags provisional details in the stamp', () => {
    expect(stampMarkdown({ ...ctx, subject: 'Biology', exam: 2027 })).toMatch(/provisional/);
  });
  it('puts the matching record\'s facts, with their status, into the prompt', () => {
    const p = curriculumContext({ ...ctx, exam: 2028 });
    expect(p).toContain('Guide first assessed May 2021 (verified)');
    expect(p).toMatch(/Topics in this guide \(provisional: confirm .*\): Number and algebra; Functions/);
    expect(p).toMatch(/Teaching hours guidance: 150 h/);
    const p29 = curriculumContext(ctx);
    expect(p29).toContain('75 marks rather than 80');
    expect(p29).not.toContain('Number and algebra'); // the new guide's topics are not assumed
  });
  it('registry index keeps sources for every link', () => {
    for (const l of REGISTRY.links) expect(l.url || sourceById(l.source)).toBeTruthy();
  });
});
