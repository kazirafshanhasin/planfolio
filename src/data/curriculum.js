// Curriculum registry loader and version rules.
// Retrieval is an exact lookup of the one matching record: no search, no vector database.
import registry from '../../curriculum/registry.json';

export const REGISTRY = registry;
const P = (prog) => registry.programmes[prog];

export const groupNames = (prog) => P(prog).groups.map((g) => g.name);
export const groupOf = (prog, name) => P(prog).groups.find((g) => g.name === name) || null;
export const subjectsOf = (prog, group) => groupOf(prog, group)?.subjects || [];
export const yearsOf = (prog) => P(prog).years;

/** Levels offered for a course. MYP mathematics is standard or extended; DP core has none. */
export function levelsOf(prog, group, subject) {
  const g = groupOf(prog, group);
  if (prog === 'MYP') return g?.levels || ['Not applicable'];
  if (!g || g.noLevel) return ['Not applicable'];
  if ((g.slOnly || []).includes(subject)) return ['SL'];
  return ['SL', 'HL'];
}

/** MYP criterion titles A to D for a subject group, or null where project criteria apply. */
export const criteriaOf = (group) => groupOf('MYP', group)?.criteria || null;

/** DP teaching-hour guidance across both years, or null when none applies. */
export function dpHours(level, subject) {
  const h = P('DP').hours;
  if (h[subject]) return h[subject];
  return h[level] || null;
}

/** The transition record for a DP course, if the update hub lists one. */
export function transitionFor(subject) {
  return P('DP').transitions.find((t) => t.courses.includes(subject)) || null;
}

/**
 * Resolve the curriculum version for a teaching context.
 * DP: the exam session and year select the guide. A new syllabus first assessed in May Y applies to
 * May Y and every later session; November Y-1 and earlier stay on the outgoing guide.
 * Returns { label, hint, status, firstAssessment? } where status is verified, provisional or teacher-supplied.
 */
export function resolveVersion(ctx) {
  if (ctx.prog === 'MYP') {
    const enhanced = /enhanced/i.test(ctx.framework || '');
    return enhanced
      ? { label: 'Enhanced MYP framework (school confirmed)', status: 'teacher-supplied', hint: 'Enhanced framework: paste your school-confirmed guidance in Advanced options.' }
      : { label: 'Established MYP framework', status: 'verified', hint: 'Established MYP framework. Confirm year-specific objectives and strands in your guide.' };
  }
  const subject = ctx.subject || '';
  const year = Number(ctx.exam) || 0;
  const session = ctx.session === 'November' ? 'November' : 'May';
  const t = transitionFor(subject);
  if (!t) {
    return { label: `Current guide for ${session} ${year}`, status: 'provisional', hint: 'Confirm the subject guide edition for this exam session.' };
  }
  const isNew = year >= t.year;
  const maths = /^Mathematics/.test(subject);
  const short = maths ? subject.split(': ')[1] : subject;
  if (isNew) {
    const note = t.notes?.[subject] ? ` ${t.notes[subject]}` : '';
    return {
      label: `${subject} guide, first assessment ${t.firstAssessment}`,
      status: t.status,
      firstAssessment: t.firstAssessment,
      hint: maths
        ? `New ${short} course (first assessment ${t.firstAssessment}).${note}`
        : `Updated syllabus: first assessment ${t.firstAssessment}.`,
    };
  }
  const last = t.lastAssessmentOfOutgoing?.[subject];
  return {
    label: `${subject} guide in use before ${t.firstAssessment}`,
    status: last ? t.status : 'provisional',
    hint: maths
      ? `Current mathematics course (last assessment ${last}). The new course starts with ${t.firstAssessment} candidates.`
      : `Earlier syllabus for this session; the new one is first assessed in ${t.firstAssessment}.`,
  };
}

export const sourceById = (id) => registry.sources.find((s) => s.id === id) || null;
