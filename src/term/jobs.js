// A term set: the documents one term needs, the requests that draft them, and demo drafts with dates.
// Reuses the existing modules' demos and prompt rules, so checks, views and exports work unchanged.
import { buildCalendar, fmtDate } from '../lib/term.js';
import { topicsOf } from '../lib/text.js';
import { demoFor, T } from '../modules/index.js';
import { buildPrompt } from '../modules/prompts.js';
import { stampMarkdown } from '../data/curriculum.js';

export const TERM_KINDS = { unit: 'unit', lesson: 'lesson', formative: 'formative', summative: 'summative' };
export const BATCH = 6;
const WEEK_NAME = { 'sun-thu': 'Sunday to Thursday', 'mon-fri': 'Monday to Friday' };
const termId = () => `term-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** The teaching context every document shares. */
function baseCtx(brief, cal) {
  const { start, end, week, perWeek, hours, minutes, ...ctx } = brief;
  return { ...ctx, dur: cal.minutes, lpw: perWeek };
}

/** A new term from the form: every document waiting to be drafted. */
export function newTerm(brief) {
  const topics = topicsOf(brief);
  const calendar = buildCalendar({ ...brief, topics });
  const base = baseCtx(brief, calendar);
  const L = calendar.lessons;
  const blockTopics = (ti) => [...new Set(L.filter((l) => l.topicIndex === ti).map((l) => l.topic))].join('; ');
  const docs = [{ id: 'unit', kind: 'unit', n: 0, date: L[0]?.date || brief.start, title: `Unit planner: ${brief.unit}`, ctx: { ...base, qty: L.length } }];
  for (const l of L) {
    docs.push({ id: `lesson-${l.n}`, kind: 'lesson', n: l.n, date: l.date, title: `Lesson ${l.n} · ${fmtDate(l.date)}: ${l.topic}`, lesson: l, ctx: { ...base, qty: 1, topics: l.topic } });
  }
  for (const l of L.filter((x) => x.formative)) {
    docs.push({ id: `formative-${l.formative}`, kind: 'formative', n: l.formative, date: l.date, title: `Formative ${l.formative}: ${l.topic}`, lesson: l, ctx: { ...base, qty: T('formative').def, topics: blockTopics(l.topicIndex) } });
  }
  const last = L.at(-1);
  if (last) docs.push({ id: 'summative', kind: 'summative', n: 1, date: last.date, title: `Summative assessment: ${brief.unit}`, lesson: last, ctx: { ...base, qty: T('summative').def, topics: topics.join('; ') } });
  const now = new Date().toISOString();
  return {
    id: termId(), title: brief.unit, prog: brief.prog, brief, calendar,
    docs: docs.map((d) => ({ ...d, text: '', status: 'waiting', edited: false })),
    status: 'drafting', note: '', created: now, updated: now,
  };
}

const pending = (d) => (d.status === 'waiting' || d.status === 'failed') && !d.edited;

/** The requests still to run, in order: unit planner, lessons six at a time, formatives, summative. */
export function jobsFor(term) {
  const jobs = [];
  const unit = term.docs.find((d) => d.kind === 'unit');
  if (unit && pending(unit)) jobs.push({ id: 'unit', kind: 'unit', docIds: ['unit'] });
  const lessons = term.docs.filter((d) => d.kind === 'lesson' && pending(d));
  for (let i = 0; i < lessons.length; i += BATCH) {
    const b = lessons.slice(i, i + BATCH);
    jobs.push({ id: `lessons-${b[0].n}-${b.at(-1).n}`, kind: 'lesson', docIds: b.map((d) => d.id) });
  }
  for (const d of term.docs.filter((x) => x.kind === 'formative' && pending(x))) jobs.push({ id: d.id, kind: 'formative', docIds: [d.id] });
  for (const d of term.docs.filter((x) => x.kind === 'summative' && pending(x))) jobs.push({ id: d.id, kind: 'summative', docIds: [d.id] });
  return jobs;
}

const heading = (l) => `## Lesson ${l.n} · ${fmtDate(l.date, 'long')}: ${l.topic}`;
function lessonNote(term, l) {
  const f = term.docs.find((d) => d.kind === 'formative' && d.lesson?.n === l.n);
  if (f) return `\n### Formative check\n- ${f.title.split(':')[0]} takes place in this lesson. Use it in the independent practice and plenary, then plan the next lesson from the responses.\n`;
  if (l.summative) return '\n### Summative assessment\n- Students sit the summative assessment in this lesson. Keep the starter short and collect the papers at the end.\n';
  return '';
}

/** The term's shape for the unit planner. */
function termTable(term) {
  const { calendar: c, brief: b } = term;
  const rows = [];
  for (let w = 1; w <= c.weeks; w++) {
    const ls = c.lessons.filter((l) => l.week === w);
    if (!ls.length) continue;
    const assess = ls.filter((l) => l.formative || l.summative).map((l) => (l.summative ? `Summative (lesson ${l.n})` : `Formative ${l.formative} (lesson ${l.n})`)).join('; ');
    rows.push(`| ${w} | ${fmtDate(ls[0].date)} – ${fmtDate(ls.at(-1).date)} | ${ls.map((l) => l.n).join(', ')} | ${[...new Set(ls.map((l) => l.topic))].join('; ')} | ${assess || 'None'} |`);
  }
  return `\n## Class and term\n- Class size: ${b.classSize} students\n- ${c.lessons.length} lessons of ${c.minutes} minutes, ${b.perWeek} a week, ${WEEK_NAME[b.week] || b.week}, ${fmtDate(b.start, 'long')} to ${fmtDate(b.end, 'long')} (${Math.round((c.totalMinutes / 60) * 10) / 10} h)\n\n## Term calendar\n| Week | Dates | Lessons | Topics | Assessment |\n| --- | --- | --- | --- | --- |\n${rows.join('\n')}\n`;
}

/** A demo draft for one document, without the curriculum stamp. */
export function demoText(term, doc) {
  if (doc.kind === 'unit') {
    const t = demoFor('unit', doc.ctx);
    const at = t.indexOf('\n## Teacher review');
    return at > 0 ? `${t.slice(0, at)}${termTable(term)}${t.slice(at)}` : `${t}${termTable(term)}`;
  }
  if (doc.kind === 'lesson') {
    const t = demoFor('lesson', doc.ctx);
    const start = t.indexOf('\n## Lesson 1:');
    const end = t.indexOf('\n## Teacher review');
    const body = t.slice(start + 1, end > start ? end : undefined).replace(/^## Lesson 1:[^\n]*/, heading(doc.lesson));
    return `${body.trimEnd()}\n${lessonNote(term, doc.lesson)}`;
  }
  return demoFor(doc.kind, doc.ctx);
}

/** The curriculum stamp, added once, for the teacher view and exports. */
export function withStamp(text, ctx) {
  return /^## Curriculum record/m.test(text) ? text : `${String(text).trimEnd()}\n${stampMarkdown(ctx)}`;
}

/** The teacher-facing outline of the term, sent with every request so documents agree. */
function termOutline(term) {
  const { calendar: c, brief: b } = term;
  return `This document belongs to a term set for one unit: ${c.lessons.length} lessons of ${c.minutes} minutes, ${b.perWeek} a week (${WEEK_NAME[b.week] || b.week}), from ${fmtDate(b.start, 'long')} to ${fmtDate(b.end, 'long')}, for a class of ${b.classSize}. Topics in order: ${[...new Set(c.lessons.map((l) => l.topic))].join('; ')}.`;
}

/** { system, user } for one job. */
export function promptFor(term, job) {
  const docs = job.docIds.map((id) => term.docs.find((d) => d.id === id));
  const unit = term.docs.find((d) => d.kind === 'unit');
  const parent = job.kind !== 'unit' && unit?.status === 'done' && unit.text ? { title: unit.title, text: unit.text } : undefined;
  const first = docs[0];
  if (job.kind === 'lesson') {
    const ctx = { ...first.ctx, qty: docs.length, topics: [...new Set(docs.map((d) => d.lesson.topic))].join('; ') };
    const list = docs.map((d) => `- ${heading(d.lesson)}${d.lesson.formative ? ` (formative ${d.lesson.formative} takes place in this lesson)` : ''}${d.lesson.summative ? ' (students sit the summative assessment in this lesson)' : ''}`).join('\n');
    const instruction = `${termOutline(term)}\nWrite lessons ${docs[0].n} to ${docs.at(-1).n} only. Start each lesson with exactly the heading given below, then its sections. Each lesson's timing rows add up to exactly ${term.calendar.minutes} minutes. Do not add a document title or a teacher review section.\n${list}`;
    return buildPrompt('lesson', ctx, { parent, instruction });
  }
  if (job.kind === 'unit') {
    return buildPrompt('unit', first.ctx, { instruction: `${termOutline(term)}\nInclude a lesson sequence row for every lesson, with its date, and a term calendar table by week.` });
  }
  const where = `It is used in lesson ${first.lesson.n} on ${fmtDate(first.lesson.date, 'long')}.`;
  const instruction = job.kind === 'formative'
    ? `${termOutline(term)}\nThis is formative ${first.n}, for the topic block: ${first.ctx.topics}. ${where} Give the expected response for every task.`
    : `${termOutline(term)}\nThis is the end-of-unit summative assessment covering every topic. ${where} Put the markscheme under ## Teacher markscheme.`;
  return buildPrompt(job.kind, first.ctx, { parent, instruction });
}

/** A Gemini reply holding several lessons, split by their "## Lesson N" headings. */
export function splitLessons(text) {
  const out = new Map();
  const parts = String(text).split(/^(?=## Lesson \d+\b)/m);
  for (const p of parts) {
    const m = p.match(/^## Lesson (\d+)\b/);
    if (m) out.set(Number(m[1]), p.trimEnd());
  }
  return out;
}
