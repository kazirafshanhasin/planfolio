import { header, review, topicAt, topicsOf, criteriaOf, dpHours } from '../shared.js';

const EXPERIENCES = ['Diagnostic and hook', 'Concept development', 'Guided practice', 'Investigation', 'Application in context', 'Error analysis', 'Review', 'Summative task'];

export default function demo(c) {
  const tp = topicsOf(c), at = topicAt(c), n = c.qty, crit = criteriaOf(c.group);
  const maths = c.group === 'Mathematics';
  let o = header(c, 'Unit planner');
  if (c.prog === 'MYP') {
    const idu = /Interdisciplinary/i.test(c.subject);
    const fr = maths && /fraction/i.test(`${c.unit} ${c.topics}`);
    o += `\n## Inquiry\n| Element | Draft |\n| --- | --- |\n`
      + (idu ? `| Subject groups | ${tp.join('; ') || 'Confirm the two or more subject groups involved'} |\n` : '')
      + `| Key concept | ${maths ? 'Relationships' : idu ? 'Systems' : 'Connections'} |\n| Related concepts | ${fr ? 'Equivalence, Representation' : 'Confirm in your guide'} |\n| Global context | ${idu ? 'Globalization and sustainability' : 'Scientific and technical innovation'} |\n| Statement of inquiry | ${fr ? 'Representing quantities in equivalent ways helps us compare and share them fairly.' : `Understanding ${c.unit.toLowerCase()} helps us connect ideas and act responsibly in new contexts (draft: refine with your department).`} |\n\n### Inquiry questions\n- Factual: What do we already know about ${c.unit.toLowerCase()}?\n- Conceptual: How does ${c.unit.toLowerCase()} connect to the key concept?\n- Debatable: To what extent should ${c.unit.toLowerCase()} change how we act?\n\n## Objectives and criteria\n`
      + (crit ? crit.map((x, j) => `- Criterion ${'ABCD'[j]}: ${x}`).join('\n') : idu ? '- Use the interdisciplinary criteria from the MYP interdisciplinary learning guide (confirm in your guide), together with the subject objectives of each group involved.' : '- Use the project or interdisciplinary criteria from your guide.')
      + `\n- Summative task assesses criteria A and D; strands to confirm in your guide.\n`;
  } else {
    const hrs = dpHours(c.level, c.subject);
    o += `\n## Syllabus and objectives\n| Element | Draft |\n| --- | --- |\n| Syllabus content | ${tp.join('; ')} (confirm references in the subject guide) |\n| Assessment objectives | Knowledge and understanding; problem solving; communication; technology |\n| TOK link | ${maths ? 'How do we know a mathematical model is good enough?' : `What counts as reliable knowledge in ${c.subject.toLowerCase()}?`} |\n| International-mindedness | ${maths ? 'How calculus developed across cultures' : `How ${c.unit.toLowerCase()} is understood in different places and cultures`} |\n| Teaching hours | About ${Math.round((n * c.dur) / 60)} h${hrs ? ` of the ${hrs} h course` : ''} |\n`;
  }
  o += `\n## Lesson sequence\n| Lesson | Focus | Learning experience | Evidence |\n| --- | --- | --- | --- |\n`
    + Array.from({ length: n }, (_, i) => `| ${i + 1} | ${at(Math.floor((i * Math.max(1, tp.length)) / n))} | ${EXPERIENCES[i % 8]} | ${i === n - 1 ? 'Summative evidence' : 'Exit ticket'} |`).join('\n')
    + `\n\n## Reflection\n- Before: prior knowledge and likely barriers.\n- During: adjustments made from formative evidence.\n- After: what students achieved and what to change.\n`;
  return o + review(c);
}
