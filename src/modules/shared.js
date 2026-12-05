// Pieces shared by the ten modules' demo templates and checks.
import { resolveVersion, criteriaOf, dpHours } from '../data/curriculum.js';
import { topicsOf } from '../lib/text.js';
import { genQ } from '../lib/maths.js';

export { genQ, topicsOf, criteriaOf, dpHours };

export const DEMO_NOTE = "> Demo template, not AI-generated. It shows Planfolio's structure; connect your free Gemini key for real drafts.";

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

/** Question numbers and marks from a paper: "**Question 3.** ... [4 marks]" or "3. ... [4 marks]". */
export function paperQuestions(text) {
  const stu = String(text).split(/^## Teacher markscheme/m)[0];
  const out = [];
  const re = /^\s*(?:\*\*)?(?:Question\s+)?(\d+)[.)](?:\*\*)?\s+(.*?)\[(\d+)\s*marks?\]/gim;
  let m;
  while ((m = re.exec(stu))) out.push({ n: +m[1], q: m[2].replace(/\*\*/g, '').trim(), m: +m[3] });
  return out;
}

/** Markscheme rows: first table whose header starts with "Question", reading number and marks columns. */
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
      const n = parseInt(cells[0], 10);
      if (Number.isNaN(n)) continue;
      rows.push({ n, m: mi >= 0 ? parseInt(cells[mi], 10) : NaN });
    }
    return rows;
  }
  return [];
}
