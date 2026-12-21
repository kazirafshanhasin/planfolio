// Resource Hub data: the registry (resources/registry.json) and the original library (resources/library/*.md),
// bundled at build time. Everything here is pure: the taxonomy, schema validation, safe links, programme-aware
// filters, deterministic ranking with reasons, and recommendations for a planning context. No network, no AI.
import registry from '../../resources/registry.json';
import { groupNames, subjectsOf, yearsOf, levelsOf, sourceById, sessionKey, recordFor } from './curriculum.js';
import { APP } from '../config.js';

/** Original resource bodies, by file name without .md. Kept apart from the metadata. */
export const LIBRARY = Object.fromEntries(
  Object.entries(import.meta.glob('../../resources/library/*.md', { eager: true, query: '?raw', import: 'default' }))
    .map(([path, text]) => [path.split('/').pop().replace(/\.md$/, ''), text]),
);

// ---------- taxonomy ----------
/**
 * The twenty categories, in teacher-friendly words. `programmes` limits a category to MYP or DP; `route` is
 * what the empty state suggests when nothing approved is listed yet.
 */
export const CATEGORIES = [
  { id: 'curriculum', label: 'Curriculum and syllabus', route: 'Start from the official curriculum pages for your programme.' },
  { id: 'guides', label: 'Subject guides and briefs', route: 'Full subject guides are in the Programme Resource Centre with your school login; public briefs are on ibo.org.' },
  { id: 'teacher-support', label: 'Teacher support materials', route: 'Teacher support material is published to IB World Schools in the Programme Resource Centre.' },
  { id: 'past-exams', label: 'Past examination resources', route: 'Past papers are sold by the IB store; your school may also have Questionbank. MYP has on-screen examinations in MYP 5 only, and most MYP assessment is school-based.' },
  { id: 'specimen', label: 'Specimen and sample papers', route: 'Specimen papers for new guides are published to schools in the Programme Resource Centre.' },
  { id: 'question-banks', label: 'Question banks and practice', route: 'Write original practice with the worksheet or homework tools.' },
  { id: 'worksheets', label: 'Worksheets', route: 'Make a worksheet for your topic with the worksheet tool.' },
  { id: 'textbooks', label: 'Textbooks', route: 'Ask your department which textbooks the school has licensed.' },
  { id: 'revision-notes', label: 'Revision notes', route: 'Make retrieval homework with the homework tool.' },
  { id: 'grade-boundaries', label: 'Grade boundaries', route: 'Grade boundaries for each session are published to schools in the Programme Resource Centre.' },
  { id: 'subject-reports', label: 'Subject reports', route: 'Subject reports for each session are published to schools in the Programme Resource Centre.' },
  { id: 'exemplars', label: 'Assessment exemplars and templates', route: 'Marked examples are in your subject\'s teacher support material in the Programme Resource Centre.' },
  { id: 'ia', label: 'Internal assessment', programmes: ['DP'], route: 'Take the task and criteria from your subject guide in the Programme Resource Centre.' },
  { id: 'ee', label: 'Extended essay', programmes: ['DP'], route: 'The extended essay guide is in the Programme Resource Centre.' },
  { id: 'tok', label: 'Theory of knowledge', programmes: ['DP'], route: 'The theory of knowledge guide is in the Programme Resource Centre.' },
  { id: 'cas', label: 'CAS', programmes: ['DP'], route: 'The CAS guide is in the Programme Resource Centre.' },
  { id: 'personal-project', label: 'MYP personal project', programmes: ['MYP'], route: 'The project guide is in the Programme Resource Centre.' },
  { id: 'interdisciplinary', label: 'Interdisciplinary learning', programmes: ['MYP'], route: 'Interdisciplinary teaching guidance is in the Programme Resource Centre.' },
  { id: 'interactive', label: 'Interactive teaching tools', route: 'Plan an activity with the lesson planner.' },
  { id: 'professional-development', label: 'Professional development', route: 'The IB lists free professional learning on ibo.org.' },
];
export const categoryById = (id) => CATEGORIES.find((c) => c.id === id) || null;
export const categoriesFor = (prog) => CATEGORIES.filter((c) => !c.programmes || !prog || c.programmes.includes(prog));

/** What the teacher is trying to do. Each objective favours some categories and planning tools. */
export const OBJECTIVES = [
  { id: 'explore', label: 'Explore resources', categories: [], modules: [] },
  { id: 'plan-unit', label: 'Plan a unit', categories: ['curriculum', 'guides', 'teacher-support', 'interdisciplinary', 'personal-project', 'ee', 'ia'], modules: ['unit', 'annual'] },
  { id: 'prepare-lesson', label: 'Prepare a lesson', categories: ['interactive', 'worksheets', 'revision-notes', 'textbooks'], modules: ['lesson', 'slides', 'differentiate'] },
  { id: 'create-assessment', label: 'Create an assessment', categories: ['exemplars', 'specimen', 'past-exams', 'question-banks', 'subject-reports', 'ia'], modules: ['formative', 'summative', 'markscheme'] },
  { id: 'practice', label: 'Make practice material', categories: ['worksheets', 'question-banks', 'revision-notes', 'interactive'], modules: ['worksheet', 'homework'] },
  { id: 'exam-prep', label: 'Prepare for exams', categories: ['past-exams', 'specimen', 'question-banks', 'grade-boundaries', 'subject-reports', 'revision-notes'], modules: ['summative', 'markscheme'] },
  { id: 'research', label: 'Research the curriculum', categories: ['curriculum', 'guides', 'teacher-support', 'professional-development'], modules: ['annual'] },
];
export const objectiveById = (id) => OBJECTIVES.find((o) => o.id === id) || OBJECTIVES[0];

/** The objective each planning tool implies, so a teacher never has to say it twice. */
export const MODULE_OBJECTIVE = {
  annual: 'research', unit: 'plan-unit', lesson: 'prepare-lesson', slides: 'prepare-lesson', differentiate: 'prepare-lesson',
  formative: 'create-assessment', summative: 'create-assessment', markscheme: 'create-assessment', worksheet: 'practice', homework: 'practice',
};
export const MODULE_IDS = Object.keys(MODULE_OBJECTIVE);

export const SOURCE_TYPES = ['official', 'planfolio_original', 'reviewed_external'];
export const sourceLabel = (t) => ({ planfolio_original: `${APP.name} Original`, official: 'Official Source', reviewed_external: 'Reviewed External Provider' })[t] || 'Unknown source';
export const ACCESS = {
  open: 'Open Access',
  free_account: 'Free Account',
  account_required: 'School Account Required',
  subscription_required: 'Subscription Required',
  purchase: 'Purchase Required',
  unknown: 'Access Not Reviewed',
};
const VERIFICATION = ['verified', 'pending', 'rejected'];
const LEVELS = ['SL', 'HL', 'Standard', 'Extended'];
const CRITERIA = ['A', 'B', 'C', 'D'];
const SESSION = /^(May|November) \d{4}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ARRAYS = ['categories', 'programmes', 'subjectGroups', 'subjects', 'years', 'levels', 'criteria', 'topics', 'modules', 'tags'];

// ---------- safe links ----------
/**
 * Sites known to share copies of IB or publisher material without permission. Never linked, whatever an entry says;
 * subdomains are blocked too. Review decisions are in resources/REVIEW_LOG.md.
 */
export const BLOCKED_HOSTS = ['pirateib.sh', 'pirateib.su', 'ibdocs.re'];
export const isBlockedHost = (host) => BLOCKED_HOSTS.some((b) => host === b || host.endsWith(`.${b}`));

const EXECUTABLE = /\.(exe|msi|bat|cmd|com|sh|ps1|apk|dmg|pkg|jar|scr|vbs|js|mjs|hta|iso)$/i;

/**
 * The address to open, or null when it is not a plain HTTPS web page. Rejects other schemes (javascript:, data:,
 * http:), embedded credentials, raw IP addresses, single-label hosts such as localhost, and executable downloads.
 */
export function safeUrl(u) {
  if (typeof u !== 'string' || !u || u.length > 2048 || /\s/.test(u)) return null;
  let p;
  try { p = new URL(u); } catch { return null; }
  if (p.protocol !== 'https:' || p.username || p.password || p.port) return null;
  const host = p.hostname;
  if (!host.includes('.') || /^[\d.]+$/.test(host) || host.startsWith('[') || !/^[a-z0-9.-]+$/i.test(host)) return null;
  if (EXECUTABLE.test(p.pathname)) return null;
  if (isBlockedHost(host.toLowerCase())) return null;
  return p.href;
}

/** Fill defaults so every resource has every field. */
export function normaliseResource(r) {
  const out = { ...r };
  for (const k of ARRAYS) out[k] = Array.isArray(r[k]) ? r[k] : [];
  for (const k of ['url', 'source', 'internal', 'generator', 'firstAssessment', 'lastAssessment', 'examSession', 'paperNumber', 'lastVerified', 'authoring']) out[k] = r[k] ?? null;
  out.examYear = r.examYear ?? null;
  out.language = r.language || 'English';
  out.licence = r.licence || '';
  out.checkNote = r.checkNote || '';
  out.active = r.active === true;
  return out;
}

const PROVIDERS = new Map(registry.providers.map((p) => [p.id, p]));
export const providerName = (r) => (r.provider === 'planfolio' ? APP.name : PROVIDERS.get(r.provider)?.name || r.provider);

/** Where an external resource opens: its own address, or the curriculum source it points to. */
export function urlOf(r) {
  if (r.internal) return null;
  return safeUrl(r.url || sourceById(r.source)?.url || '');
}
export const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

// ---------- validation ----------
const allGroups = () => new Set([...groupNames('MYP'), ...groupNames('DP')]);
const allSubjects = () => new Set(['MYP', 'DP'].flatMap((p) => groupNames(p).flatMap((g) => subjectsOf(p, g))));
const allYears = () => new Set([...yearsOf('MYP'), ...yearsOf('DP')]);

/**
 * Every problem with a registry, as plain sentences. An empty list means the registry is safe to ship.
 * Checks the shape, enums, curriculum identifiers, links, library files, verification rules and duplicates.
 */
export function validateRegistry(reg, { library = LIBRARY, source = sourceById } = {}) {
  const errs = [];
  if (!reg || reg.schema !== 1) errs.push('schema must be 1');
  if (!ISO_DATE.test(reg?.checked || '')) errs.push('checked must be a YYYY-MM-DD date');
  const providers = new Map();
  for (const p of reg?.providers || []) {
    if (providers.has(p.id)) errs.push(`provider ${p.id}: duplicate id`);
    providers.set(p.id, p);
    if (!SOURCE_TYPES.includes(p.sourceType)) errs.push(`provider ${p.id}: unknown sourceType ${p.sourceType}`);
    if (p.homepage != null && isBlockedHost(hostOf(p.homepage).toLowerCase())) errs.push(`provider ${p.id}: homepage is on a blocked site`);
    else if (p.homepage != null && !safeUrl(p.homepage)) errs.push(`provider ${p.id}: homepage is not a safe https address`);
  }
  const groups = allGroups(), subjects = allSubjects(), years = allYears();
  const ids = new Set(), titles = new Map(), links = [], files = new Set();
  for (const raw of reg?.resources || []) {
    const r = normaliseResource(raw);
    const at = `resource ${r.id || '(no id)'}`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(r.id || '')) errs.push(`${at}: id must be lowercase words joined by hyphens`);
    if (ids.has(r.id)) errs.push(`${at}: duplicate id`);
    ids.add(r.id);
    for (const k of ['title', 'description']) if (typeof r[k] !== 'string' || !r[k].trim()) errs.push(`${at}: ${k} is required`);
    const t = String(r.title).trim().toLowerCase();
    if (titles.has(t)) errs.push(`${at}: same title as ${titles.get(t)}`);
    titles.set(t, r.id);
    const prov = providers.get(r.provider);
    if (!prov) errs.push(`${at}: unknown provider ${r.provider}`);
    if (!SOURCE_TYPES.includes(r.sourceType)) errs.push(`${at}: unknown sourceType ${r.sourceType}`);
    else if (prov && prov.sourceType !== r.sourceType) errs.push(`${at}: sourceType differs from its provider's`);
    if (!r.categories.length) errs.push(`${at}: needs at least one category`);
    for (const c of r.categories) if (!categoryById(c)) errs.push(`${at}: unknown category ${c}`);
    for (const p of r.programmes) if (!['MYP', 'DP'].includes(p)) errs.push(`${at}: unknown programme ${p}`);
    for (const g of r.subjectGroups) if (!groups.has(g)) errs.push(`${at}: unknown subject group ${g}`);
    for (const s of r.subjects) if (!subjects.has(s)) errs.push(`${at}: unknown subject ${s}`);
    for (const y of r.years) if (!years.has(y)) errs.push(`${at}: unknown year ${y}`);
    for (const l of r.levels) if (!LEVELS.includes(l)) errs.push(`${at}: unknown level ${l}`);
    for (const c of r.criteria) if (!CRITERIA.includes(c)) errs.push(`${at}: unknown criterion ${c}`);
    for (const m of r.modules) if (!MODULE_IDS.includes(m)) errs.push(`${at}: unknown planning tool ${m}`);
    if (r.generator && !MODULE_IDS.includes(r.generator)) errs.push(`${at}: unknown generator ${r.generator}`);
    if (!ACCESS[r.access]) errs.push(`${at}: unknown access ${r.access}`);
    if (!VERIFICATION.includes(r.verification)) errs.push(`${at}: unknown verification ${r.verification}`);
    for (const k of ['firstAssessment', 'lastAssessment']) if (r[k] && !SESSION.test(r[k])) errs.push(`${at}: ${k} must look like "May 2029"`);
    if (r.lastVerified && !ISO_DATE.test(r.lastVerified)) errs.push(`${at}: lastVerified must be a YYYY-MM-DD date`);
    if (r.lastVerified && reg.checked && r.lastVerified > reg.checked) errs.push(`${at}: lastVerified is after the registry's checked date`);

    const targets = ['url', 'source', 'internal'].filter((k) => r[k]);
    if (targets.length !== 1) errs.push(`${at}: needs exactly one of url, source or internal`);
    if (r.internal) {
      if (r.sourceType !== 'planfolio_original') errs.push(`${at}: only original resources can be hosted`);
      if (!library[r.internal]) errs.push(`${at}: library file resources/library/${r.internal}.md is missing`);
      if (files.has(r.internal)) errs.push(`${at}: library file ${r.internal} is used twice`);
      files.add(r.internal);
    } else if (r.sourceType === 'planfolio_original') errs.push(`${at}: original resources must be hosted in the library`);
    if (r.source && !source(r.source)) errs.push(`${at}: unknown curriculum source ${r.source}`);
    if (r.url && isBlockedHost(hostOf(r.url).toLowerCase())) errs.push(`${at}: url is on a blocked site that shares unauthorised copies`);
    else if (r.url && !safeUrl(r.url)) errs.push(`${at}: url is not a safe https address`);
    if (r.source && source(r.source) && !safeUrl(source(r.source).url)) errs.push(`${at}: curriculum source ${r.source} is not a safe https address`);

    if (r.active) {
      if (r.verification !== 'verified') errs.push(`${at}: only verified resources can be active`);
      if (!r.lastVerified) errs.push(`${at}: active resources need a lastVerified date`);
      const u = r.internal ? null : safeUrl(r.url || source(r.source)?.url || '');
      if (u) {
        const clash = links.find((x) => x.u === u && x.cats.some((c) => r.categories.includes(c)));
        if (clash) errs.push(`${at}: duplicates ${clash.id} (same address and category)`);
        links.push({ u, id: r.id, cats: r.categories });
      }
    }
  }
  return errs;
}

// ---------- the registry the app uses ----------
export const ALL = registry.resources.map(normaliseResource);
/** Only verified, active resources ever reach the interface. Pending and rejected ones stay in the file for review. */
export const ACTIVE = ALL.filter((r) => r.active && r.verification === 'verified');
export const PENDING_COUNT = ALL.filter((r) => !r.active).length;
export const RESOURCES_CHECKED = registry.checked;
export const resourceById = (id) => ACTIVE.find((r) => r.id === id) || null;
export const libraryText = (r) => (r?.internal ? LIBRARY[r.internal] || '' : '');

// ---------- matching ----------
const STOP = new Set(['and', 'the', 'for', 'with', 'from', 'into', 'about', 'under', 'over', 'your', 'this', 'that', 'unit', 'topic', 'lesson']);
const words = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 3 && !STOP.has(w));
/** Crude stem: long words share their first six letters ("integration", "integrals"). */
const stem = (w) => (w.length >= 6 ? w.slice(0, 6) : w);
const stems = (s) => new Set(words(s).map(stem));

/** Resource topics and tags that the teacher's unit and topics mention. */
export function topicHits(r, text) {
  const have = stems(text);
  if (!have.size) return [];
  return [...new Set([...r.topics, ...r.tags])].filter((t) => {
    const ws = words(t);
    return ws.length && ws.every((w) => have.has(stem(w)));
  });
}

const ctxSession = (c) => (c?.prog === 'DP' && c.exam ? Number(c.exam) * 2 + (c.session === 'November' ? 1 : 0) : null);
const hasLevel = (c) => LEVELS.includes(c?.level);

/**
 * Does a resource apply to this context? General resources (no programme, subject or year listed) apply everywhere;
 * a resource listing subjects applies only to those. A resource whose syllabus ended before the class's exam session
 * is left out, so a past guide is never recommended.
 */
export function applies(r, c = {}) {
  if (c.prog && r.programmes.length && !r.programmes.includes(c.prog)) return false;
  if (c.group && r.subjectGroups.length && !r.subjectGroups.includes(c.group)) return false;
  if (c.subject && r.subjects.length && !r.subjects.includes(c.subject)) return false;
  if (c.year && r.years.length && !r.years.includes(c.year)) return false;
  if (hasLevel(c) && r.levels.length && !r.levels.includes(c.level)) return false;
  const k = ctxSession(c);
  if (k !== null && r.lastAssessment && k > sessionKey(r.lastAssessment)) return false;
  return true;
}

/** Search words that all appear somewhere in the resource's text. */
export function searchHit(r, q) {
  const terms = words(q);
  if (!terms.length) return true;
  const hay = stems([r.title, r.description, providerName(r), r.topics.join(' '), r.tags.join(' '), r.subjects.join(' '), r.subjectGroups.join(' '), r.categories.map((c) => categoryById(c)?.label).join(' ')].join(' '));
  return terms.every((t) => hay.has(stem(t)));
}

/** Hub filters on top of applies(): category, source, access, language, criteria and the search box. */
export function matches(r, f = {}) {
  if (!applies(r, f)) return false;
  if (f.category && !r.categories.includes(f.category)) return false;
  if (f.source && r.sourceType !== f.source) return false;
  if (f.access && r.access !== f.access) return false;
  if (f.language && r.language !== f.language) return false;
  if (f.criteria?.length && r.criteria.length && !f.criteria.some((x) => r.criteria.includes(x))) return false;
  if (f.q && !searchHit(r, f.q)) return false;
  return true;
}

const SOURCE_RANK = { official: 0, planfolio_original: 1, reviewed_external: 2 };
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] || '');
const MODULE_NAMES = { annual: 'annual plans', unit: 'unit plans', lesson: 'lesson plans', formative: 'formative assessments', summative: 'summative assessments', markscheme: 'markschemes', worksheet: 'worksheets', differentiate: 'differentiated tasks', homework: 'homework', slides: 'teaching slides' };

/**
 * Score one resource for a context, with the reasons a teacher sees. Deterministic: the same context always gives
 * the same order. Specific matches (subject, criteria, topic, the tool in use) count most; then the objective;
 * official sources come before others when relevance is equal.
 */
export function scoreResource(r, c = {}) {
  let score = 0;
  const why = [];
  const add = (n, reason) => { score += n; if (reason) why.push(reason); };

  if (c.subject && r.subjects.includes(c.subject)) add(40, `Made for ${c.prog ? `${c.prog} ` : ''}${c.subject}`);
  else if (c.group && r.subjectGroups.includes(c.group)) add(20, `For ${c.prog ? `${c.prog} ` : ''}${c.group.toLowerCase()}`);
  if (c.prog && r.programmes.includes(c.prog)) add(10, r.subjects.includes(c.subject) || r.subjectGroups.includes(c.group) ? null : `${c.prog} resource`);
  else if (!r.programmes.length) add(2, null);
  if (c.year && r.years.includes(c.year)) add(8, `Fits ${c.year}`);
  if (hasLevel(c) && r.levels.includes(c.level)) add(6, r.levels.length === 1 ? `${c.level} only` : `Covers ${c.level}`);
  const crit = (c.criteria || []).filter((x) => r.criteria.includes(x));
  if (crit.length) add(12, `Supports criterion ${list(crit)}`);
  const hits = topicHits(r, `${c.unit || ''} ${c.topics || ''}`);
  if (hits.length) add(Math.min(30, hits.length * 10), `Matches your topic: ${hits.slice(0, 2).join(', ')}`);
  if (c.module && r.modules.includes(c.module)) add(15, `Suggested for ${MODULE_NAMES[c.module]}`);
  const obj = objectiveById(c.objective || MODULE_OBJECTIVE[c.module]);
  const cats = r.categories.filter((x) => obj.categories.includes(x));
  if (cats.length) add(10, `Useful to ${obj.label.toLowerCase()}`);
  const k = ctxSession(c);
  if (k !== null && r.firstAssessment) {
    if (k < sessionKey(r.firstAssessment)) add(-15, `For the course first assessed ${r.firstAssessment}`);
    else add(5, `Matches the syllabus for ${c.session} ${c.exam}`);
  }
  add({ official: 6, planfolio_original: 4, reviewed_external: 0 }[r.sourceType] || 0, null);
  if (r.access === 'open') add(2, null);
  if (!why.length) why.push(r.programmes.length ? `General ${r.programmes.join(' and ')} resource` : 'General resource for any programme');
  return { score, why };
}

const byRank = (a, b) => b.score - a.score || SOURCE_RANK[a.r.sourceType] - SOURCE_RANK[b.r.sourceType] || a.r.title.localeCompare(b.r.title);

/** The Hub's results: filtered, then ranked for the context. */
export function searchResources(f = {}, pool = ACTIVE) {
  return pool.filter((r) => matches(r, f)).map((r) => ({ r, ...scoreResource(r, f) })).sort(byRank);
}

/** The minimum score for a resource to be recommended unasked: it must match more than the programme. */
export const RECOMMEND_MIN = 20;

/**
 * Recommendations for a planning context and tool, best first, each with reasons. Never invents anything:
 * it only chooses from verified, active registry entries.
 */
export function recommend(ctx = {}, { module = null, objective = null, limit = 4, pool = ACTIVE } = {}) {
  const c = { ...ctx, module, objective: objective || MODULE_OBJECTIVE[module] || 'explore' };
  return pool.filter((r) => applies(r, c))
    .map((r) => ({ r, ...scoreResource(r, c) }))
    .filter((x) => x.score >= RECOMMEND_MIN)
    .sort(byRank)
    .slice(0, limit);
}

/** Official starting points when nothing approved matches: the programme's curriculum and the school-login centre. */
const FALLBACK = { MYP: ['ib-myp-curriculum', 'ib-myp-teacher-resources', 'ib-prc-guides'], DP: ['ib-dp-curriculum', 'ib-dp-teacher-resources', 'ib-prc-guides'] };
export const fallbackFor = (prog) => (FALLBACK[prog] || [...new Set([...FALLBACK.MYP, ...FALLBACK.DP])]).map(resourceById).filter(Boolean);

/** How many active resources each category holds for a programme. */
export function categoryCounts(prog, pool = ACTIVE) {
  return Object.fromEntries(categoriesFor(prog).map((cat) => [cat.id, pool.filter((r) => r.categories.includes(cat.id) && applies(r, { prog })).length]));
}

// ---------- filters that make sense for the current selection ----------
/**
 * Which filters to show, and their options, so impossible combinations can't be chosen: subjects follow the
 * group, levels follow the subject (and appear only for courses with more than one), MYP criteria appear only
 * for MYP, DP-only categories only for DP, and the language and paper filters only when the registry has a choice.
 */
export function filterOptions(f = {}, pool = ACTIVE) {
  const prog = f.prog === 'DP' ? 'DP' : 'MYP';
  const groups = groupNames(prog);
  const group = groups.includes(f.group) ? f.group : '';
  const subjects = group ? subjectsOf(prog, group).filter((s) => s !== 'Other / custom') : [];
  const subject = subjects.includes(f.subject) ? f.subject : '';
  const levels = subject ? levelsOf(prog, group, subject).filter((l) => LEVELS.includes(l)) : [];
  const record = prog === 'MYP' && group ? recordFor({ prog, group, subject }) : null;
  const criteria = prog === 'MYP' && record?.criteria ? record.criteria.map((title, i) => ({ id: CRITERIA[i], title })) : [];
  const languages = [...new Set(pool.map((r) => r.language))].sort();
  return {
    prog, group, subject,
    groups, subjects, years: yearsOf(prog), levels: levels.length > 1 ? levels : [], criteria,
    categories: categoriesFor(prog),
    sources: SOURCE_TYPES.map((id) => ({ id, label: sourceLabel(id) })),
    access: Object.keys(ACCESS).filter((a) => pool.some((r) => r.access === a)).map((id) => ({ id, label: ACCESS[id] })),
    languages: languages.length > 1 ? languages : [],
    papers: pool.some((r) => r.paperNumber) && prog === 'DP',
  };
}

/** Keep only values that are still valid after a change, such as a programme switch. */
export function tidyFilters(f = {}) {
  const o = filterOptions(f);
  return {
    ...f,
    prog: o.prog,
    group: o.group,
    subject: o.subject,
    year: o.years.includes(f.year) ? f.year : '',
    level: o.levels.includes(f.level) ? f.level : '',
    criteria: (f.criteria || []).filter((x) => o.criteria.some((c) => c.id === x)),
    category: o.categories.some((c) => c.id === f.category) ? f.category : '',
    source: SOURCE_TYPES.includes(f.source) ? f.source : '',
    access: ACCESS[f.access] ? f.access : '',
    language: o.languages.includes(f.language) ? f.language : '',
    objective: objectiveById(f.objective).id,
  };
}
