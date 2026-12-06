// Curriculum registry: an index (curriculum/registry.json) plus one record per course
// (curriculum/dp/*.json, curriculum/myp/*.json), bundled at build time.
// Retrieval is an exact lookup of the one matching record and version. No search, no vector database.
import registry from '../../curriculum/registry.json';
import { APP } from '../config.js';

const files = import.meta.glob('../../curriculum/{dp,myp}/*.json', { eager: true, import: 'default' });
export const RECORDS = Object.values(files);
export const REGISTRY = registry;

const P = (prog) => registry.programmes[prog];

export const groupNames = (prog) => P(prog).groups.map((g) => g.name);
export const groupOf = (prog, name) => P(prog).groups.find((g) => g.name === name) || null;
export const subjectsOf = (prog, group) => groupOf(prog, group)?.subjects || [];
export const yearsOf = (prog) => P(prog).years;
export const sourceById = (id) => registry.sources.find((s) => s.id === id) || null;

/** The one record for a context, or null for a custom course. */
export function recordFor(ctx) {
  const prog = ctx.prog === 'DP' ? 'DP' : 'MYP';
  const subject = ctx.subject || '';
  if (prog === 'DP') return RECORDS.find((r) => r.programme === 'DP' && r.course === subject) || null;
  return RECORDS.find((r) => r.programme === 'MYP' && r.kind !== 'subject' && r.course === subject)
    || RECORDS.find((r) => r.programme === 'MYP' && r.kind === 'subject' && (r.group === ctx.group || r.courses.includes(subject)))
    || null;
}

/** Levels offered for a course. */
export function levelsOf(prog, group, subject) {
  const r = recordFor({ prog, group, subject });
  if (r) return r.levels;
  if (prog === 'MYP' || groupOf(prog, group)?.noLevel) return ['Not applicable'];
  return ['SL', 'HL'];
}

/** MYP criterion titles for a subject group, or null where project criteria apply. */
export function criteriaOf(group) {
  const r = RECORDS.find((x) => x.programme === 'MYP' && x.kind === 'subject' && x.group === group);
  return r?.criteria || null;
}

/** DP teaching-hour guidance across both years, or null. */
export function dpHours(level, subject) {
  const r = RECORDS.find((x) => x.programme === 'DP' && x.course === subject);
  if (r?.hours?.total) return r.hours.total;
  if (r) return r.hours?.[level] ?? null;
  return { SL: 150, HL: 240 }[level] ?? null;
}

// ---------- exam sessions as sortable numbers: May Y -> 2Y, November Y -> 2Y+1 ----------
export function sessionKey(text) {
  const m = String(text || '').match(/(May|November)\s+(\d{4})/i);
  return m ? Number(m[2]) * 2 + (/^nov/i.test(m[1]) ? 1 : 0) : null;
}
const ctxKey = (ctx) => Number(ctx.exam) * 2 + (ctx.session === 'November' ? 1 : 0);

/** Each version's assessment window; an open end closes the session before the next version starts. */
export function windows(record) {
  const vs = record.versions || [];
  return vs.map((v, i) => {
    const from = sessionKey(v.firstAssessment);
    let to = sessionKey(v.lastAssessment);
    if (to === null) {
      const next = vs.slice(i + 1).map((n) => sessionKey(n.firstAssessment)).find((k) => k !== null);
      if (next !== undefined && next !== null) to = next - 1;
    }
    return { version: v, from, to };
  });
}

/** The version whose window holds this exam session, or null. Never a future syllabus for a current cohort. */
export function versionFor(record, ctx) {
  if (!record?.versions) return null;
  const k = ctxKey(ctx);
  const hits = windows(record).filter((w) => (w.from === null || k >= w.from) && (w.to === null || k <= w.to));
  return hits.length ? hits[hits.length - 1].version : null;
}

/** The record's next scheduled change after this session, if any. */
function nextChange(record, ctx) {
  const k = ctxKey(ctx);
  return windows(record).find((w) => w.from !== null && w.from > k)?.version || null;
}

/** Which May session a DP year group usually sits, given today's date (academic year from August). */
export function usualExamYear(year, now = new Date()) {
  const y = now.getFullYear() + (now.getMonth() >= 7 ? 1 : 0); // the May at the end of this academic year
  return year === 'DP 1' ? y + 1 : year === 'DP 2' ? y : null;
}

/**
 * Resolve the curriculum version for a teaching context.
 * Returns { record, version, label, status, hint, sources, checked, topicsStatus }.
 * status: verified, provisional or teacher-supplied.
 */
export function resolveVersion(ctx, now = new Date()) {
  const record = recordFor(ctx);
  if (ctx.prog === 'MYP') {
    const enhanced = /enhanced/i.test(ctx.framework || '');
    const fw = record?.frameworks?.find((f) => (enhanced ? /enhanced/i : /established/i).test(f.framework));
    const custom = !record || (record.kind === 'subject' && ctx.subject && !record.courses.includes(ctx.subject));
    const base = enhanced
      ? { label: 'Enhanced MYP framework (school confirmed)', status: 'teacher-supplied', hint: 'Enhanced framework: paste your school-confirmed guidance in Advanced options.' }
      : { label: 'Established MYP framework', status: fw?.status || 'verified', hint: 'Established MYP framework. Confirm year-specific objectives and strands in your guide.' };
    return {
      ...base,
      status: custom && !enhanced ? 'teacher-supplied' : base.status,
      record, version: fw || null,
      sources: record?.sources || ['M1'], checked: record?.checked || REGISTRY.checked,
      topicsStatus: record?.criteriaStatus || 'none',
    };
  }

  const session = ctx.session === 'November' ? 'November' : 'May';
  const year = Number(ctx.exam) || 0;
  const usual = usualExamYear(ctx.year, now);
  const timing = usual && session === 'May' && year !== usual ? ` ${ctx.year} students this year usually sit May ${usual}; check the exam year.` : '';
  if (!record) {
    return { record: null, version: null, label: `Teacher-supplied course, ${session} ${year}`, status: 'teacher-supplied', hint: `Custom course: paste the guide details in Advanced options.${timing}`, sources: [], checked: null, topicsStatus: 'none' };
  }
  const v = versionFor(record, ctx);
  const next = nextChange(record, ctx);
  const maths = /^Mathematics/.test(record.course);
  const short = maths ? record.course.split(': ')[1] : record.course;
  const common = { record, version: v, sources: [...new Set([...(v?.sources || []), ...record.sources])], checked: v?.checked || record.checked, topicsStatus: v?.topicsStatus || 'none' };
  if (!v && next) {
    return { ...common, label: `${record.course}: not yet assessed in ${session} ${year}`, status: 'provisional', hint: `${record.course} is first assessed in ${next.firstAssessment}. Earlier cohorts follow a different course; check the subject.${timing}` };
  }
  if (!v) {
    return { ...common, label: `Guide for ${session} ${year} not in ${APP.name}'s records`, status: 'provisional', hint: `${APP.name} has no guide for ${session} ${year}. Confirm the edition in your subject guide.${timing}` };
  }
  const isNew = v.firstAssessment && windows(record).length > 1 && windows(record)[0].version !== v;
  let hint;
  if (maths && next) hint = `Current mathematics course (last assessment ${v.lastAssessment}). The new course starts with ${next.firstAssessment} candidates.`;
  else if (maths && isNew) hint = `New ${short} course (first assessment ${v.firstAssessment}). ${v.notes}`;
  else if (next) hint = `Earlier syllabus for this session; the new one is first assessed in ${next.firstAssessment}.`;
  else if (isNew) hint = `Updated syllabus: first assessment ${v.firstAssessment}.`;
  else hint = `${v.version}${v.status === 'provisional' ? ' (provisional)' : ''}. Confirm the subject guide edition for this exam session.`;
  return { ...common, label: `${record.course}: ${v.version}`, status: v.status, hint: `${hint}${timing}` };
}

/** Compatibility helper for the curriculum view: the record's verified change, if any. */
export function transitionFor(subject) {
  const r = RECORDS.find((x) => x.programme === 'DP' && x.course === subject);
  if (!r || r.versions.length < 2) return null;
  const v = r.versions[r.versions.length - 1];
  const prev = r.versions[r.versions.length - 2];
  return { firstAssessment: v.firstAssessment, firstTeaching: v.firstTeaching, year: Math.floor(sessionKey(v.firstAssessment) / 2), lastOutgoing: prev.lastAssessment, status: v.status, notes: v.notes };
}

/** The curriculum stamp added to every document: programme, subject, level, version, session or year, sources and date. */
export function stampMarkdown(ctx, generated = new Date()) {
  const v = resolveVersion(ctx, generated);
  const when = ctx.prog === 'MYP' ? `${ctx.year}, ${ctx.framework}` : `${ctx.year}, ${ctx.session} ${ctx.exam}`;
  const srcs = v.sources.map(sourceById).filter(Boolean);
  const nb = (d) => String(d).replace(/-/g, '\u2011'); // non-breaking hyphens keep dates on one line
  const date = nb(generated.toISOString().slice(0, 10));
  const ver = v.version?.version || v.label;
  return `\n## Curriculum record\n| Programme | Subject | Level | Version | Year and session | Status | Generated |\n| --- | --- | --- | --- | --- | --- | --- |\n| ${ctx.prog} | ${ctx.subject} | ${ctx.level || 'Not applicable'} | ${ver} | ${when} | ${v.status}${v.checked ? `, checked ${nb(v.checked)}` : ''} | ${date} |\n`
    + (srcs.length ? `\nSources: ${srcs.map((s) => `${s.title} (${s.url})`).join('; ')}.\n` : '\nSources: teacher-supplied. Confirm every detail in your guide.\n')
    + (v.status !== 'verified' || v.topicsStatus === 'provisional' ? '\n_Some curriculum details are provisional. Confirm them in your authorised guide._\n' : '');
}
