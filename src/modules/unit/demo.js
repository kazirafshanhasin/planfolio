import { header, review, topicAt, topicsOf, criteriaOf, dpHours } from '../shared.js';

const EXPERIENCES = ['Diagnostic and hook', 'Concept development', 'Guided practice', 'Investigation', 'Application in context', 'Error analysis', 'Review', 'Summative task'];

export default function demo(c) {
  const tp = topicsOf(c), at = topicAt(c), n = c.qty, crit = criteriaOf(c.group);
  const maths = c.group === 'Mathematics';
  let o = header(c, 'Unit planner');
  if (c.prog === 'MYP') {
    o += `\n## Inquiry\n| Element | Draft |\n| --- | --- |\n| Key concept | ${maths ? 'Relationships' : 'Connections'} |\n| Related concepts | ${maths ? 'Equivalence, Representation' : 'Confirm in your guide'} |\n| Global context | Scientific and technical innovation |\n| Statement of inquiry | Representing quantities in equivalent ways helps us compare and share them fairly. |\n\n### Inquiry questions\n- Factual: What makes two ${c.unit.toLowerCase()} equivalent?\n- Conceptual: How does choosing a representation change what we can see?\n- Debatable: Is there ever one best way to represent a quantity?\n\n## Objectives and criteria\n`
      + (crit ? crit.map((x, j) => `- Criterion ${'ABCD'[j]}: ${x}`).join('\n') : '- Use the project or interdisciplinary criteria from your guide.')
      + `\n- Summative task assesses criteria A and D; strands to confirm in your guide.\n`;
  } else {
    const hrs = dpHours(c.level, c.subject);
    o += `\n## Syllabus and objectives\n| Element | Draft |\n| --- | --- |\n| Syllabus content | ${tp.join('; ')} (confirm references in the subject guide) |\n| Assessment objectives | Knowledge and understanding; problem solving; communication; technology |\n| TOK link | How do we know a mathematical model is good enough? |\n| International-mindedness | How calculus developed across cultures |\n| Teaching hours | About ${Math.round((n * c.dur) / 60)} h${hrs ? ` of the ${hrs} h course` : ''} |\n`;
  }
  o += `\n## Lesson sequence\n| Lesson | Focus | Learning experience | Evidence |\n| --- | --- | --- | --- |\n`
    + Array.from({ length: n }, (_, i) => `| ${i + 1} | ${at(Math.floor((i * Math.max(1, tp.length)) / n))} | ${EXPERIENCES[i % 8]} | ${i === n - 1 ? 'Summative evidence' : 'Exit ticket'} |`).join('\n')
    + `\n\n## Reflection\n- Before: prior knowledge and likely barriers.\n- During: adjustments made from formative evidence.\n- After: what students achieved and what to change.\n`;
  return o + review(c);
}
