import { header, review, topicAt, genQ } from '../shared.js';

const TYPES = ['Diagnostic question', 'Hinge question', 'Exit ticket', 'Error analysis', 'Peer assessment'];

export default function demo(c) {
  const at = topicAt(c);
  let o = header(c, 'Formative assessment');
  const prompts = [];
  for (let i = 0; i < c.qty; i++) {
    const q = genQ(i + 1, c, at(i));
    prompts.push(q.q);
    o += `\n## Task ${i + 1}: ${TYPES[i % 5]} (${q.lvl})\n**Prompt.** ${q.q}\n\n**Expected response.** ${q.a}\n\n**Likely misconception.** ${/fraction/i.test(c.topics) ? 'Adding numerators and denominators separately.' : 'Applying a rule without checking it fits the case.'}\n\n**Next step.** Regroup students by response; reteach with a worked example where needed.\n`;
  }
  o += `\n---\n\n## Student version\n${prompts.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n`;
  return o + review(c);
}
