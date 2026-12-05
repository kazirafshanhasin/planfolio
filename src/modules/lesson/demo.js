import { header, review, topicAt, genQ } from '../shared.js';
import { split } from '../../lib/text.js';

const PHASES = [['Starter: retrieval and hook', 10], ['Teacher model: worked example', 20], ['Guided practice in pairs', 25], ['Independent practice', 30], ['Plenary: exit ticket', 15]];
const TEACHER = ['Pose a quick retrieval question', 'Model the worked example below', 'Circulate, question, correct misconceptions', 'Set graded practice', 'Collect exit tickets'];
const STUDENT = ['Answer on mini-whiteboards', 'Note the method', 'Work in pairs', 'Work alone', 'Answer one question'];
const EVIDENCE = ['Whiteboard answers', 'Questions asked', 'Pair talk', 'Written work', 'Exit ticket'];

export default function demo(c) {
  const at = topicAt(c);
  let o = header(c, 'Lesson planner');
  for (let i = 0; i < c.qty; i++) {
    const t = at(i), seg = split(c.dur, PHASES), ex = genQ(i * 2, c, t);
    o += `\n## Lesson ${i + 1}: ${t}\n### Objectives\n- Students explain the idea behind ${t.toLowerCase()}.\n- Students apply it accurately to unfamiliar examples.\n### Success criteria\n- I can solve a problem on ${t.toLowerCase()} and show each step.\n- I can explain my method to a partner.\n### Timing (${c.dur} minutes)\n| Time | Phase | Teacher | Students | Evidence |\n| --- | --- | --- | --- | --- |\n`
      + seg.map(([p, m], j) => `| ${m} min | ${p} | ${TEACHER[j]} | ${STUDENT[j]} | ${EVIDENCE[j]} |`).join('\n')
      + `\n\n**Worked example.** ${ex.q} ${ex.a}\n\n### Differentiation\n- Support: worked example and sentence starters.\n- Extension: create a harder example and solve it.\n### Reflection\n- Which part of the method needed reteaching?\n`;
  }
  return o + review(c);
}
