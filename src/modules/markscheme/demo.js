import { header, review, topicAt, genQ, paperQuestions } from '../shared.js';

export default function demo(c, parent) {
  const at = topicAt(c);
  const rows = parent ? paperQuestions(parent.text) : [];
  const qs = Array.from({ length: rows.length || c.qty }, (_, i) => genQ(i, c, at(i)));
  const marks = (i) => (rows[i] ? rows[i].m : qs[i].m);
  const total = qs.reduce((s, _, i) => s + marks(i), 0);
  let o = header(c, 'Markscheme');
  o += `\n${rows.length ? `Built from "${parent.title}": question numbers and marks match it exactly.` : 'No paper supplied, so a short original practice set is marked here.'}\n\n## Markscheme\n| Question | Answer and method | Marks | Guidance |\n| --- | --- | --- | --- |\n`
    + qs.map((q, i) => `| ${rows[i] ? rows[i].n : i + 1} | ${q.a.replace(/\|/g, '/')} | ${marks(i)} | Accept equivalent forms; follow through one error. |`).join('\n')
    + `\n\n**Total: ${total} marks**\n`;
  return o + review(c);
}
