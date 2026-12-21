// The Resource Hub registry and its logic: validation, safe links, programme-aware filters, ranking and recommendations.
import { describe, it, expect } from 'vitest';
import registry from '../../resources/registry.json';
import {
  ALL, ACTIVE, LIBRARY, CATEGORIES, OBJECTIVES, MODULE_OBJECTIVE, ACCESS, PENDING_COUNT,
  validateRegistry, safeUrl, urlOf, normaliseResource, applies, matches, searchResources, scoreResource, recommend,
  filterOptions, tidyFilters, categoryCounts, categoriesFor, fallbackFor, topicHits, sourceLabel, providerName, libraryText, resourceById,
} from '../../src/data/resources.js';
import { APP } from '../../src/config.js';

const clone = () => JSON.parse(JSON.stringify(registry));
const res = (over = {}) => normaliseResource({
  id: 'x', title: 'X', description: 'x', provider: 'ib', sourceType: 'official', categories: ['curriculum'],
  access: 'open', verification: 'verified', lastVerified: '2026-12-01', active: true, source: 'D1', ...over,
});

describe('the shipped registry', () => {
  it('passes validation with no problems', () => {
    expect(validateRegistry(registry)).toEqual([]);
  });

  it('has the twenty categories, unique ids and teacher-friendly labels', () => {
    expect(CATEGORIES).toHaveLength(20);
    expect(new Set(CATEGORIES.map((c) => c.id)).size).toBe(20);
    for (const c of CATEGORIES) expect(c.label).toMatch(/^[A-Z]/);
  });

  it('shows only verified, active resources; pending and rejected stay out', () => {
    expect(ACTIVE.length).toBeGreaterThan(40);
    expect(ACTIVE.every((r) => r.active && r.verification === 'verified' && r.lastVerified)).toBe(true);
    expect(PENDING_COUNT).toBe(ALL.filter((r) => !r.active).length);
    expect(PENDING_COUNT).toBeGreaterThan(0);
    for (const r of ALL.filter((x) => !x.active)) expect(resourceById(r.id)).toBeNull();
  });

  it('every active external link is a safe https address; every original has its library file', () => {
    for (const r of ACTIVE) {
      if (r.internal) {
        expect(r.sourceType).toBe('planfolio_original');
        expect(libraryText(r).length, r.id).toBeGreaterThan(200);
        expect(urlOf(r)).toBeNull();
      } else {
        expect(urlOf(r), r.id).toMatch(/^https:\/\//);
      }
    }
  });

  it('original resources are labelled drafts and never claim to be IB material', () => {
    for (const r of ACTIVE.filter((x) => x.sourceType === 'planfolio_original')) {
      expect(r.authoring).toBe('ai-drafted');
      expect(libraryText(r)).toMatch(/teacher review/i);
      expect(libraryText(r)).not.toMatch(/official IB (paper|examination)|© International Baccalaureate/i);
    }
  });

  it('no library file is orphaned', () => {
    const used = new Set(ALL.map((r) => r.internal).filter(Boolean));
    expect(Object.keys(LIBRARY).filter((f) => !used.has(f))).toEqual([]);
  });

  it('the rejected independent repository is not in the shipped registry at all', () => {
    expect(JSON.stringify(registry)).not.toMatch(/pirate/i);
  });

  it('labels come from config, so a rebrand changes the original label', () => {
    expect(sourceLabel('planfolio_original')).toBe(`${APP.name} Original`);
    expect(sourceLabel('official')).toBe('Official Source');
    expect(sourceLabel('reviewed_external')).toBe('Reviewed External Provider');
    expect(ACCESS.subscription_required).toBe('Subscription Required');
    expect(ACCESS.account_required).toBe('School Account Required');
    expect(providerName(ACTIVE.find((r) => r.internal))).toBe(APP.name);
  });
});

describe('validation catches bad entries', () => {
  const errorsWith = (change) => { const r = clone(); change(r); return validateRegistry(r).join('\n'); };

  it('duplicate ids and titles', () => {
    expect(errorsWith((r) => r.resources.push({ ...r.resources[0] }))).toMatch(/duplicate id/);
    expect(errorsWith((r) => r.resources.push({ ...r.resources[0], id: 'copy-of-first' }))).toMatch(/same title/);
  });
  it('the same address twice in the same category', () => {
    expect(errorsWith((r) => r.resources.push({ ...r.resources.find((x) => x.id === 'desmos-graphing'), id: 'desmos-again', title: 'Desmos again' }))).toMatch(/duplicates desmos-graphing/);
  });
  it('unknown categories, subjects, groups, years, levels, criteria and tools', () => {
    const e = errorsWith((r) => Object.assign(r.resources[0], { categories: ['nope'], subjects: ['Astrology'], subjectGroups: ['Cooking'], years: ['MYP 9'], levels: ['XL'], criteria: ['E'], modules: ['essay'] }));
    for (const m of ['unknown category nope', 'unknown subject Astrology', 'unknown subject group Cooking', 'unknown year MYP 9', 'unknown level XL', 'unknown criterion E', 'unknown planning tool essay']) expect(e).toContain(m);
  });
  it('active resources must be verified and dated; dates may not be invented in the future', () => {
    expect(errorsWith((r) => Object.assign(r.resources[0], { verification: 'pending' }))).toMatch(/only verified resources can be active/);
    expect(errorsWith((r) => Object.assign(r.resources[0], { lastVerified: null }))).toMatch(/need a lastVerified date/);
    expect(errorsWith((r) => Object.assign(r.resources[0], { lastVerified: '2099-01-01' }))).toMatch(/after the registry's checked date/);
  });
  it('unsafe or missing links, and originals outside the library', () => {
    const ext = (r) => r.resources.find((x) => x.id === 'desmos-graphing');
    expect(errorsWith((r) => { ext(r).url = 'javascript:alert(1)'; })).toMatch(/not a safe https address/);
    expect(errorsWith((r) => { ext(r).url = 'http://www.desmos.com/'; })).toMatch(/not a safe https address/);
    expect(errorsWith((r) => { ext(r).url = null; })).toMatch(/exactly one of url, source or internal/);
    expect(errorsWith((r) => { r.resources[0].internal = 'missing-file'; })).toMatch(/is missing/);
    expect(errorsWith((r) => { const o = r.resources[0]; o.url = 'https://example.org/'; delete o.internal; })).toMatch(/must be hosted in the library/);
    expect(errorsWith((r) => { ext(r).source = 'Z99'; delete ext(r).url; })).toMatch(/unknown curriculum source Z99/);
  });
  it('sourceType must match the provider', () => {
    expect(errorsWith((r) => { r.resources.find((x) => x.id === 'desmos-graphing').sourceType = 'official'; })).toMatch(/differs from its provider/);
  });
});

describe('safe links', () => {
  it('allows plain https pages', () => {
    expect(safeUrl('https://www.ibo.org/programmes/')).toBe('https://www.ibo.org/programmes/');
  });
  it.each([
    ['javascript:alert(1)'], ['data:text/html,<b>x</b>'], ['http://www.ibo.org/'], ['ftp://files.example.org/a'],
    ['https://user:pass@example.org/'], ['https://192.168.0.1/'], ['https://localhost/'], ['https://example.org:8443/'],
    ['https://example.org/setup.exe'], ['https://example.org/install.sh'], ['https://exa mple.org/'], [''], [null], ['//example.org/'],
  ])('rejects %s', (u) => expect(safeUrl(u)).toBeNull());
  it.each([
    ['https://dl.pirateib.sh/'], ['https://dl.pirateib.su/papers'], ['https://dl.ibdocs.re/'], ['https://IBDOCS.RE/'], ['https://pirateib.su/'],
  ])('never links to a site that shares unauthorised copies: %s', (u) => expect(safeUrl(u)).toBeNull());
  it('blocks only those sites, not names that merely contain them', () => {
    expect(safeUrl('https://ibdocs.re.example.org/')).toBe('https://ibdocs.re.example.org/');
    expect(safeUrl('https://notpirateib.su/')).toBe('https://notpirateib.su/');
  });
  it('the registry refuses an entry or provider on a blocked site', () => {
    const r = JSON.parse(JSON.stringify(registry));
    const ext = r.resources.find((x) => x.id === 'desmos-graphing');
    ext.url = 'https://dl.ibdocs.re/';
    r.providers.find((x) => x.id === 'desmos').homepage = 'https://dl.pirateib.su/';
    const errs = validateRegistry(r).join('\n');
    expect(errs).toMatch(/desmos-graphing: url is on a blocked site/);
    expect(errs).toMatch(/provider desmos: homepage is on a blocked site/);
  });
});

describe('programme-aware filters', () => {
  it('MYP shows criteria and MYP categories, never SL/HL or DP core categories', () => {
    const o = filterOptions({ prog: 'MYP', group: 'Mathematics', subject: 'Mathematics' });
    expect(o.criteria.map((c) => c.id)).toEqual(['A', 'B', 'C', 'D']);
    expect(o.criteria[0].title).toBe('Knowing and understanding');
    expect(o.levels).toEqual(['Standard', 'Extended']);
    expect(o.categories.map((c) => c.id)).toContain('personal-project');
    expect(o.categories.map((c) => c.id)).not.toContain('tok');
  });
  it('DP shows SL and HL only for courses that have both, never MYP criteria', () => {
    expect(filterOptions({ prog: 'DP', group: 'Mathematics', subject: 'Mathematics: analysis and approaches' }).levels).toEqual(['SL', 'HL']);
    expect(filterOptions({ prog: 'DP', group: 'DP core', subject: 'Extended essay' }).levels).toEqual([]);
    expect(filterOptions({ prog: 'DP', group: 'Studies in language and literature', subject: 'Literature and performance' }).levels).toEqual([]);
    const o = filterOptions({ prog: 'DP', group: 'Mathematics' });
    expect(o.criteria).toEqual([]);
    expect(o.categories.map((c) => c.id)).toEqual(expect.arrayContaining(['tok', 'cas', 'ee', 'ia']));
    expect(o.categories.map((c) => c.id)).not.toContain('personal-project');
  });
  it('subjects follow the group; a subject from another group is dropped', () => {
    expect(filterOptions({ prog: 'DP' }).subjects).toEqual([]);
    expect(filterOptions({ prog: 'DP', group: 'Mathematics' }).subjects).toEqual(['Mathematics: analysis and approaches', 'Mathematics: applications and interpretation']);
    expect(tidyFilters({ prog: 'DP', group: 'Sciences', subject: 'Mathematics: analysis and approaches' }).subject).toBe('');
  });
  it('a programme switch drops values that no longer make sense', () => {
    const t = tidyFilters({ prog: 'MYP', group: 'DP core', subject: 'Extended essay', year: 'DP 2', level: 'HL', category: 'tok', criteria: ['A'] });
    expect(t).toMatchObject({ prog: 'MYP', group: '', subject: '', year: '', level: '', category: '', criteria: [] });
  });
  it('hides the language and paper filters while the registry offers no choice', () => {
    const o = filterOptions({ prog: 'DP' });
    expect(o.languages).toEqual([]);
    expect(o.papers).toBe(false);
  });
});

describe('matching', () => {
  it('general resources apply everywhere; subject resources only to their subject', () => {
    const general = res();
    const physics = res({ programmes: ['DP'], subjectGroups: ['Sciences'], subjects: ['Physics'] });
    expect(applies(general, { prog: 'MYP', group: 'Arts' })).toBe(true);
    expect(applies(physics, { prog: 'DP', group: 'Sciences', subject: 'Physics' })).toBe(true);
    expect(applies(physics, { prog: 'DP', group: 'Sciences', subject: 'Biology' })).toBe(false);
    expect(applies(physics, { prog: 'MYP' })).toBe(false);
  });
  it('a resource whose syllabus has ended is never shown for a later exam session', () => {
    const old = res({ programmes: ['DP'], lastAssessment: 'November 2028' });
    expect(applies(old, { prog: 'DP', session: 'November', exam: 2028 })).toBe(true);
    expect(applies(old, { prog: 'DP', session: 'May', exam: 2029 })).toBe(false);
  });
  it('a next-syllabus resource is shown lower, with the reason', () => {
    const next = res({ programmes: ['DP'], firstAssessment: 'May 2029' });
    const before = scoreResource(next, { prog: 'DP', session: 'May', exam: 2027 });
    const after = scoreResource(next, { prog: 'DP', session: 'May', exam: 2029 });
    expect(before.score).toBeLessThan(after.score);
    expect(before.why).toContain('For the course first assessed May 2029');
    expect(after.why).toContain('Matches the syllabus for May 2029');
  });
  it('SL-only and HL filters', () => {
    const hl = res({ programmes: ['DP'], levels: ['HL'] });
    expect(applies(hl, { prog: 'DP', level: 'SL' })).toBe(false);
    expect(applies(hl, { prog: 'DP', level: 'HL' })).toBe(true);
    expect(applies(hl, { prog: 'DP', level: 'Not applicable' })).toBe(true);
  });
  it('the search box needs every word, across title, provider, topics and category names', () => {
    const r = ACTIVE.find((x) => x.id === 'desmos-graphing');
    expect(matches(r, { q: 'desmos graphing' })).toBe(true);
    expect(matches(r, { q: 'integration' })).toBe(true);
    expect(matches(r, { q: 'interactive teaching' })).toBe(true);
    expect(matches(r, { q: 'desmos chemistry' })).toBe(false);
  });
  it('topics match on word stems', () => {
    const r = ACTIVE.find((x) => x.id === 'pf-dp-aa-integration-practice');
    expect(topicHits(r, 'Integration: area under a curve')).toEqual(expect.arrayContaining(['integration', 'area under a curve']));
    expect(topicHits(r, 'Trigonometric identities')).toEqual([]);
  });
});

const ids = (xs) => xs.map((x) => x.r.id);
const ctx = (o) => ({ prog: 'MYP', group: '', subject: '', year: '', level: '', unit: '', topics: '', ...o });

describe('recommendations for the scenarios in the brief', () => {
  it('MYP 3 mathematics, criteria A and C summative', () => {
    const recs = recommend(ctx({ prog: 'MYP', group: 'Mathematics', subject: 'Mathematics', year: 'MYP 3', level: 'Standard', criteria: ['A', 'C'], unit: 'Linear equations' }), { module: 'summative' });
    expect(ids(recs)[0]).toBe('pf-myp-maths-criteria-ac');
    expect(ids(recs)).toEqual(expect.arrayContaining(['ib-myp-maths-brief']));
    expect(recs[0].why).toEqual(expect.arrayContaining(['Made for MYP Mathematics', 'Fits MYP 3', 'Supports criterion A and C']));
    expect(recs.every((x) => !x.r.programmes.includes('DP'))).toBe(true);
  });

  it('DP mathematics AA HL, integration lesson', () => {
    const recs = recommend(ctx({ prog: 'DP', group: 'Mathematics', subject: 'Mathematics: analysis and approaches', year: 'DP 1', level: 'HL', session: 'May', exam: 2027, unit: 'Integration', topics: 'Antiderivatives; definite integrals; area under a curve' }), { module: 'lesson', limit: 6 });
    expect(ids(recs)).toEqual(expect.arrayContaining(['pf-dp-integration-lesson', 'pf-dp-aa-integration-practice', 'desmos-graphing']));
    expect(recs.find((x) => x.r.id === 'pf-dp-integration-lesson').why).toEqual(expect.arrayContaining([expect.stringMatching(/^Matches your topic: /), 'Suggested for lesson plans']));
    // AI-only and 2029 resources never outrank today's AA resources for a May 2027 class.
    expect(ids(recs)).not.toContain('ib-dp-ai-2029');
  });

  it('DP physics mock examination', () => {
    const recs = recommend(ctx({ prog: 'DP', group: 'Sciences', subject: 'Physics', year: 'DP 2', level: 'SL', session: 'May', exam: 2027, unit: 'Mock examination' }), { module: 'summative', limit: 6 });
    // Official assessment guidance first, the original mock planner right beside it.
    expect(recs[0].r.sourceType).toBe('official');
    expect(ids(recs).slice(0, 2)).toContain('pf-dp-mock-exam-planner');
    expect(ids(recs)).toEqual(expect.arrayContaining(['ib-dp-understanding-assessment', 'ib-prc-assessment']));
    expect(recs.some((x) => x.r.sourceType === 'official')).toBe(true);
    expect(ids(recs)).not.toContain('pf-dp-aa-integration-practice');
  });

  it('DP extended essay: published guidance and integrity, no ready-made essays', () => {
    const recs = recommend(ctx({ prog: 'DP', group: 'DP core', subject: 'Extended essay', year: 'DP 1', level: 'Not applicable', unit: 'Extended essay supervision' }), { module: 'unit', limit: 6 });
    expect(ids(recs)[0]).toBe('pf-dp-ee-supervision-log');
    expect(ids(recs)).toEqual(expect.arrayContaining(['ib-academic-integrity']));
    expect(libraryText(resourceById('pf-dp-ee-supervision-log'))).toMatch(/never write/i);
  });

  it('MYP personal project: the published framework and a supervision template', () => {
    const recs = recommend(ctx({ prog: 'MYP', group: 'Projects and interdisciplinary', subject: 'Personal project', year: 'MYP 5', level: 'Not applicable', unit: 'Personal project' }), { module: 'unit' });
    expect(ids(recs).slice(0, 2).sort()).toEqual(['ib-myp-personal-project', 'pf-myp-personal-project-planner']);
  });

  it('every reason list is non-empty and recommendations are deterministic', () => {
    const c = ctx({ prog: 'DP', group: 'The arts', subject: 'Film', year: 'DP 1', level: 'SL' });
    const a = recommend(c, { module: 'annual', limit: 10 }), b = recommend(c, { module: 'annual', limit: 10 });
    expect(ids(a)).toEqual(ids(b));
    for (const x of a) expect(x.why.length).toBeGreaterThan(0);
  });

  it('official sources come first when relevance is equal', () => {
    const o = res({ id: 'o', title: 'B official' });
    const e = res({ id: 'e', title: 'A external', provider: 'desmos', sourceType: 'reviewed_external', source: null, url: 'https://www.desmos.com/' });
    const out = searchResources({ prog: 'MYP' }, [e, o]);
    expect(out.map((x) => x.r.id)).toEqual(['o', 'e']);
  });

  it('a custom course with nothing specific still gets only relevant suggestions, or none', () => {
    const recs = recommend(ctx({ prog: 'DP', group: 'Language acquisition', subject: 'Classical languages' }), { module: 'worksheet' });
    for (const x of recs) expect(x.score).toBeGreaterThanOrEqual(20);
  });

  it('each planning tool implies an objective that exists', () => {
    for (const o of Object.values(MODULE_OBJECTIVE)) expect(OBJECTIVES.map((x) => x.id)).toContain(o);
  });
});

describe('empty states', () => {
  it('categories without approved content are reported as empty, with a route and official fallbacks', () => {
    const counts = categoryCounts('MYP');
    expect(Object.keys(counts)).toHaveLength(categoriesFor('MYP').length);
    const empty = Object.entries(counts).filter(([, n]) => n === 0).map(([id]) => id);
    for (const id of empty) expect(CATEGORIES.find((c) => c.id === id).route.length).toBeGreaterThan(10);
    expect(fallbackFor('MYP').map((r) => r.id)).toEqual(['ib-myp-curriculum', 'ib-myp-teacher-resources', 'ib-prc-guides']);
    expect(fallbackFor('DP').every((r) => r.sourceType === 'official')).toBe(true);
  });
  it('an impossible search returns nothing rather than a placeholder', () => {
    expect(searchResources({ prog: 'DP', q: 'zzzz-no-such-thing' })).toEqual([]);
  });
});

describe('original resources work with the generators', () => {
  it('the practice set parses as a paper whose markscheme matches question by question', async () => {
    const { paperQuestions, markschemeRows } = await import('../../src/modules/shared.js');
    const text = libraryText(resourceById('pf-dp-aa-integration-practice'));
    const qs = paperQuestions(text);
    expect(qs.map((q) => q.n)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10(a)', '10(b)']);
    expect(qs.reduce((a, q) => a + q.m, 0)).toBe(39);
    const ms = markschemeRows(text);
    expect(ms.map((r) => r.n)).toEqual(qs.map((q) => q.n));
    expect(ms.map((r) => r.m)).toEqual(qs.map((q) => q.m));
  });
  it('every generator a resource offers is a real planning tool', () => {
    for (const r of ACTIVE.filter((x) => x.generator)) expect(MODULE_OBJECTIVE[r.generator], r.id).toBeDefined();
  });
});
