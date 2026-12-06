import { header, review, topicAt, genQ, paperQuestions, isCoursework } from '../shared.js';
import { courseworkDoc } from '../questions.js';

const norm = (t) => String(t).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();

/** The computed answer when the paper's question is the one Planfolio generated; otherwise a clear placeholder. */
function answerFor(row, q) {
  if (!row || norm(row.q) === norm(q.q)) return q.a;
  return `Teacher to add the model answer for: ${norm(row.q).slice(0, 120)}`;
}

export default function demo(c, parent) {
  if (isCoursework(c)) return courseworkDoc('Markscheme', c);
  const at = topicAt(c);
  const rows = parent ? paperQuestions(parent.text) : [];
  const qs = Array.from({ length: rows.length || c.qty }, (_, i) => genQ(i, c, at(i)));
  const marks = (i) => (rows[i] ? rows[i].m : qs[i].m);
  const total = qs.reduce((s, _, i) => s + marks(i), 0);
  let o = header(c, 'Markscheme');
  o += `\n${rows.length ? `Built from "${parent.title}": question numbers and marks match it exactly.` : 'No paper supplied, so a short original practice set is marked here.'}\n\n## Markscheme\n| Question | Answer and method | Marks | Guidance |\n| --- | --- | --- | --- |\n`
    + qs.map((q, i) => `| ${rows[i] ? rows[i].n : i + 1} | ${answerFor(rows[i], q).replace(/\|/g, '/')} | ${marks(i)} | Accept equivalent forms; follow through one error. |`).join('\n')
    + `\n\n**Total: ${total} marks**\n`;
  return o + review(c);
}
