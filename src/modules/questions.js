// Demo bodies for the three question documents: summative, worksheet and homework.
import { header, review, topicAt, genQ, criteriaOf } from './shared.js';

/** Spread a total over n questions as evenly as possible; the last questions take the remainder. */
export function spreadMarks(total, n) {
  const base = Math.floor(total / n), rem = total - base * n;
  return Array.from({ length: n }, (_, i) => base + (i >= n - rem ? 1 : 0));
}

export function questionDoc(tool, title, c) {
  const at = topicAt(c), n = c.qty, isM = c.prog === 'MYP', crit = criteriaOf(c.group);
  const qs = Array.from({ length: n }, (_, i) => genQ(i, c, at(i)));
  let o = header(c, title);
  const total = tool === 'summative' ? c.marks || 30 : 0;
  if (tool === 'summative') {
    spreadMarks(total, n).forEach((m, i) => { qs[i].m = m; });
    o += `\n**Teacher-created classroom resource, not an official IB examination.**\n\n| Candidate name | Class | Time allowed | Total marks |\n| --- | --- | --- | --- |\n| | | ${Math.round(n * 6)} minutes | ${total} |\n\n## Instructions\n- Answer all questions. Show all working.\n- Calculator: ${c.calc}.\n${isM && crit ? `- Criteria assessed: A ${crit[0]}; D ${crit[3]}. Raw marks are not criterion levels; judge levels 0–8 with your guide's descriptors.\n` : ''}\n## Questions\n`;
  } else {
    o += `\n${tool === 'homework' ? `**Estimated time:** ${n * 5} minutes. Resources: class notes only.\n` : ''}\n## Questions\n`;
  }
  o += qs.map((q, i) => `\n**Question ${i + 1}.** ${q.q}${tool === 'summative' ? ` **[${q.m} marks]**` : ''}\n\n_${q.lvl}_ · working space\n`).join('');
  if (tool === 'summative') {
    o += `\n## Blueprint\n| Question | Level | Marks |\n| --- | --- | --- |\n` + qs.map((q, i) => `| ${i + 1} | ${q.lvl} | ${q.m} |`).join('\n') + `\n| Total | | ${total} |\n`;
  }
  o += `\n---\n\n## Teacher markscheme\n| Question | Answer | Marks |\n| --- | --- | --- |\n` + qs.map((q, i) => `| ${i + 1} | ${q.a.replace(/\|/g, '/')} | ${q.m} |`).join('\n') + '\n';
  return o + review(c);
}
