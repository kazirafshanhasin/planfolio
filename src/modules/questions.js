// Demo bodies for the question documents: summative, worksheet and homework, plus the coursework plan.
import { calcAllowed } from '../lib/maths.js';
import { header, review, topicAt, genQ, criteriaOf, isCoursework } from './shared.js';
import { split } from '../lib/text.js';
import { caseSource } from '../lib/cases.js';
import { resolveVersion } from '../data/curriculum.js';
import { APP } from '../config.js';

/** Scale each question's natural marks to an exact total (largest remainder), never below 1. */
export function scaleMarks(natural, total) {
  return split(total, natural.map((m, i) => [i, m])).map((p) => p[1]);
}

export const calcLabel = (c) => (calcAllowed(c) ? 'calculator' : 'non-calculator');
/** The assessment objectives line for a case-study paper, from the matching curriculum record. */
function aoLine(c) {
  const v = resolveVersion(c).version;
  const aos = v?.assessmentObjectives || [];
  if (!aos.length) return '- Assessment objectives: confirm in your guide.\n';
  return `- Assessment objectives: ${aos.join('; ')}${v.topicsStatus === 'verified' ? '' : ' (confirm in your guide)'}.\n`;
}

export const hasCase = (c) => c.prog === 'DP' && /Business management|Economics/.test(c.subject || '');

/** Coursework (IA, EE, TOK, personal and community project): supervision guidance, never student-submittable work. */
export function courseworkDoc(title, c) {
  let o = header(c, title);
  o += `\n**Coursework: planning, supervision and feedback guidance only. ${APP.name} does not write work for students to submit.**\n\n## Milestones\n| Week | Milestone | Student evidence | Teacher check |\n| --- | --- | --- | --- |\n`
    + ['Topic and question proposal', 'Research plan and sources', 'Process journal or draft section', 'Full draft', 'Final submission and authentication'].map((m, i) => `| ${i * 3 + 1} | ${m} | Student's own notes or draft | Conversation recorded; feedback within the permitted limits |`).join('\n')
    + `\n\n## Supervision and feedback\n- Give feedback on the process and on one full draft only where the guide allows it. Confirm the exact limits in your guide.\n- Ask questions that help the student think; do not edit, rewrite or correct the work.\n- Keep a dated record of each supervision meeting.\n\n## Academic integrity\n- Students cite every source and declare any AI use, following your school's policy and the IB academic integrity policy.\n- Authenticate the final work with the student before submission.\n- Confirm criteria, word limits and deadlines in the current guide for ${c.subject}.\n`;
  return o + review(c);
}

export function questionDoc(tool, title, c) {
  if (tool === 'summative' && isCoursework(c)) return courseworkDoc(title, c);
  const at = topicAt(c), n = c.qty, isM = c.prog === 'MYP', crit = criteriaOf(c.group);
  const qs = Array.from({ length: n }, (_, i) => genQ(i, c, at(i)));
  const total = tool === 'summative' ? c.marks || 30 : 0;
  let adjusted = false;
  if (tool === 'summative') {
    const scaled = scaleMarks(qs.map((q) => q.m), total);
    adjusted = scaled.some((m, i) => m !== qs[i].m);
    scaled.forEach((m, i) => { qs[i].m = m; });
  }
  let o = header(c, c.prog === 'DP' && tool === 'summative' && c.group === 'Mathematics' ? `${title} (${calcLabel(c)})` : title);
  if (tool === 'summative') {
    o += `\n**Teacher-created classroom resource, not an official IB examination.**\n\n| Candidate name | Class | Time allowed | Total marks |\n| --- | --- | --- | --- |\n| | | ${c.dur} minutes | ${total} |\n\n## Instructions\n- Answer all questions. Show all working.\n- Calculator: ${c.calc}.\n`
      + (isM && crit ? `- Criteria assessed: A ${crit[0]}; D ${crit[3]}. Raw marks are not criterion levels; judge levels 0–8 with your guide's descriptors.\n` : '')
      + (c.prog === 'DP' ? '- Use command terms as in your subject guide. Marks show the expected depth of each answer.\n' : '')
      + (hasCase(c) ? aoLine(c) : '');
  } else if (tool === 'homework') {
    o += `\n**Estimated time:** ${n * 5} minutes. Resources: class notes only.\n`;
  }
  if (hasCase(c)) o += `\n${caseSource(c.subject)}`;
  o += '\n## Questions\n';
  o += qs.map((q, i) => `\n**Question ${i + 1}.** ${q.q}${tool === 'summative' ? ` **[${q.m} marks]**` : ''}\n\n_${q.lvl}_ · working space\n`).join('');
  if (tool === 'summative') {
    const ao = qs.some((q) => q.ao);
    o += `\n## Blueprint\n| Question | Level |${ao ? ' Objective |' : ''} Marks |\n| --- | --- |${ao ? ' --- |' : ''} --- |\n`
      + qs.map((q, i) => `| ${i + 1} | ${q.lvl} |${ao ? ` ${q.ao || ''} |` : ''} ${q.m} |`).join('\n') + `\n| Total | |${ao ? ' |' : ''} ${total} |\n`;
  }
  o += `\n---\n\n## Teacher markscheme\n${adjusted ? '_Marks were scaled to the requested total; check that each mark point still fits._\n\n' : ''}| Question | Answer | Marks |\n| --- | --- | --- |\n`
    + qs.map((q, i) => `| ${i + 1} | ${q.a.replace(/\|/g, '/')} | ${q.m} |`).join('\n') + '\n';
  return o + review(c);
}
