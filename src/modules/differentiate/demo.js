import { header, review, topicAt, genQ } from '../shared.js';

export default function demo(c) {
  const at = topicAt(c);
  let o = header(c, 'Differentiated tasks');
  for (let i = 0; i < c.qty; i++) {
    const q = genQ(i + 3, c, at(i));
    o += `\n## Task ${i + 1}: ${at(i)}\n**Shared goal.** ${q.q}\n\n| Version | Task | Scaffold |\n| --- | --- | --- |\n| Support | The same question with the first step done | Worked example and key vocabulary |\n| Core | ${q.q.replace(/\|/g, '/')} | Success criteria checklist |\n| Extension | Write a harder version and explain what makes it harder | Peer check |\n\n**Answer.** ${q.a}\n`;
  }
  return o + review(c);
}
