// Pieces shared by the ten modules' demo templates and checks.
import { resolveVersion, criteriaOf, dpHours } from '../data/curriculum.js';
import { topicsOf } from '../lib/text.js';
import { genQ } from '../lib/maths.js';
import { APP } from '../config.js';

export { genQ, topicsOf, criteriaOf, dpHours };

export const DEMO_NOTE = `> Demo template, not AI-generated. It shows ${APP.name}'s structure; connect your free Gemini key for real drafts.`;

/** Title, demo notice and the curriculum stamp table every document starts with. */
export function header(c, title) {
  const v = resolveVersion(c);
  const when = c.prog === 'MYP' ? c.framework : `${c.session} ${c.exam} session`;
  return `# ${title}: ${c.unit}\n\n${DEMO_NOTE}\n\n| Programme | Subject | Year | Level | Curriculum version |\n| --- | --- | --- | --- | --- |\n| ${c.prog} | ${c.subject} | ${c.year} | ${c.level} | ${when} (${v.status}) |\n`;
}

export function review(c) {
  return `\n## Teacher review\n- Check accuracy, timing and alignment with your authorised guide before use.\n- ${
    c.prog === 'MYP'
      ? 'Confirm criterion strands and year-specific objectives in the MYP guide.'
      : 'Confirm syllabus references, SL/HL scope and the exam session in the subject guide.'
  }\n`;
}

/** Topic i, cycling through the teacher's topics, or the unit title when none are given. */
export const topicAt = (c) => {
  const tp = topicsOf(c);
  return (i) => tp[i % tp.length] || c.unit;
};

export const isCoursework = (c) =>
  /Personal project|Community project|Extended essay|Theory of knowledge|Creativity, activity, service|internal assessment/i.test(
    `${c.subject} ${c.unit}`,
  );

/** Sum of every "[N marks]" in the student part of a document (above the teacher markscheme). */
export function studentMarks(text) {
  const stu = String(text).split(/^## Teacher markscheme/m)[0];
  return [...stu.matchAll(/\[(\d+)\s*marks?\]/gi)].map((m) => +m[1]);
}

/** "Question 2 (a)", "2a", "**2(a)**" all become "2(a)". */
export function normLabel(s) {
  const t = String(s).replace(/\*\*/g, '').replace(/^\s*Question\s*/i, '').replace(/\s+/g, '').replace(/[.:]$/, '');
  const m = t.match(/^(\d+)(?:\(?([a-z]{1,2}|[ivx]{1,4})\)?)?(?:\(?([ivx]{1,4})\)?)?$/i);
  if (!m) return t;
  return m[1] + (m[2] ? `(${m[2].toLowerCase()})` : '') + (m[3] ? `(${m[3].toLowerCase()})` : '');
}

const Q_LINE = /^\s*(?:\*\*)?(?:Question\s+)?(\d+)[.)](?:\*\*)?\s+(.*)$/i;
const PART_LINE = /^\s*(?:[-*]\s+)?(?:\*\*)?\(([a-z]{1,2}|[ivx]{1,4})\)(?:\*\*)?\s+(.*)$/i;
const MARKS = /\[(\d+)\s*marks?\]/i;

/**
 * Question numbers and marks from a paper, in order. Whole questions ("**Question 3.** ... [4 marks]", "3. ... [4 marks]")
 * and parts ("(a) ... [2 marks]" under question 2 gives "2(a)"). Only the student part is read.
 */
export function paperQuestions(text) {
  const stu = String(text).split(/^## (?:Teacher markscheme|Markscheme)/m)[0];
  const out = [];
  let cur = null;
  for (const line of stu.split(/\r?\n/)) {
    const q = line.match(Q_LINE);
    if (q) {
      cur = q[1];
      const mk = q[2].match(MARKS);
      if (mk) out.push({ n: cur, q: q[2].slice(0, mk.index).replace(/\*\*/g, '').trim(), m: +mk[1] });
      continue;
    }
    const p = line.match(PART_LINE);
    if (p && cur) {
      const mk = p[2].match(MARKS);
      if (mk) out.push({ n: `${cur}(${p[1].toLowerCase()})`, q: p[2].slice(0, mk.index).replace(/\*\*/g, '').trim(), m: +mk[1] });
    }
  }
  return out;
}

/** Markscheme rows from the first table whose header starts with "Question": { n: label, m: marks }. */
export function markschemeRows(text) {
  const part = /^## (Teacher markscheme|Markscheme)/m.test(text)
    ? String(text).split(/^## (?:Teacher markscheme|Markscheme)\s*$/m).slice(1).join('\n')
    : String(text);
  const lines = part.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const head = lines[i];
    if (!/^\s*\|\s*Question/i.test(head) || !/-{3,}/.test(lines[i + 1] || '')) continue;
    const cols = head.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim().toLowerCase());
    const mi = cols.findIndex((x) => /^marks?$/.test(x));
    const rows = [];
    for (let j = i + 2; j < lines.length && lines[j].includes('|'); j++) {
      const cells = lines[j].trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
      if (!/^\**\s*(Question\s*)?\d/i.test(cells[0])) continue; // skips "Total" rows
      rows.push({ n: normLabel(cells[0]), m: mi >= 0 ? parseInt(cells[mi], 10) : NaN });
    }
    return rows;
  }
  return [];
}
