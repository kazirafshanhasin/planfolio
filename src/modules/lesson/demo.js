import { header, review, topicAt, genQ } from '../shared.js';
import { split } from '../../lib/text.js';

const LAB_PHASES = [['Starter: retrieval and safety briefing', 10], ['Teacher demonstration of the method', 15], ['Practical investigation in pairs', 35], ['Processing results', 25], ['Plenary: exit ticket', 15]];
const LAB = {
  teacher: ['Retrieval question; walk through the risk assessment', 'Demonstrate the method and the safe set-up', 'Circulate, check technique and safety', 'Model a results table and one calculation', 'Collect exit tickets'],
  student: ['Answer on mini-whiteboards; restate the hazards', 'Note the method and the controls', 'Carry out the practical in pairs', 'Process results with units and uncertainties', 'Answer one question'],
  evidence: ['Whiteboard answers', 'Questions asked', 'Raw data table', 'Processed results', 'Exit ticket'],
};
const PHASES = [['Starter: retrieval and hook', 10], ['Teacher model: worked example', 20], ['Guided practice in pairs', 25], ['Independent practice', 30], ['Plenary: exit ticket', 15]];
const TEACHER = ['Pose a quick retrieval question', 'Model the worked example below', 'Circulate, question, correct misconceptions', 'Set graded practice', 'Collect exit tickets'];
const STUDENT = ['Answer on mini-whiteboards', 'Note the method', 'Work in pairs', 'Work alone', 'Answer one question'];
const EVIDENCE = ['Whiteboard answers', 'Questions asked', 'Pair talk', 'Written work', 'Exit ticket'];

const SAFETY = '### Safety\n- Follow your school\'s risk assessment for this practical and check it before the lesson.\n- Eye protection and lab coats on whenever chemicals or heat are in use; long hair tied back.\n- Check hazard symbols on every reagent; note quantities and concentrations in the risk assessment.\n- Plan disposal of waste and spills; know where the eyewash and first-aid kit are.\n- Confirm specific hazards and controls with your science department\'s safety policy.\n';

export default function demo(c) {
  const at = topicAt(c);
  const lab = c.group === 'Sciences';
  let o = header(c, 'Lesson planner');
  for (let i = 0; i < c.qty; i++) {
    const t = at(i), seg = split(c.dur, lab ? LAB_PHASES : PHASES), ex = genQ(i * 2, c, t);
    o += `\n## Lesson ${i + 1}: ${t}\n### Objectives\n- Students explain the idea behind ${t.toLowerCase()}.\n- Students apply it accurately to unfamiliar examples.\n### Success criteria\n- I can solve a problem on ${t.toLowerCase()} and show each step.\n- I can explain my method to a partner.\n### Timing (${c.dur} minutes)\n| Time | Phase | Teacher | Students | Evidence |\n| --- | --- | --- | --- | --- |\n`
      + seg.map(([p, m], j) => `| ${m} min | ${p} | ${(lab ? LAB.teacher : TEACHER)[j]} | ${(lab ? LAB.student : STUDENT)[j]} | ${(lab ? LAB.evidence : EVIDENCE)[j]} |`).join('\n')
      + `\n\n${lab ? `**Practical.** Students investigate ${t.toLowerCase()} using a method the teacher demonstrates; they record raw data in a table with units and uncertainties.\n\n${SAFETY}` : `**Worked example.** ${ex.q} ${ex.a}\n`}\n### Differentiation\n- Support: worked example and sentence starters.\n- Extension: create a harder example and solve it.\n### Reflection\n- Which part of the method needed reteaching?\n`;
  }
  return o + review(c);
}
