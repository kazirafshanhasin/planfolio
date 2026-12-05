import { header, review, topicAt, topicsOf, genQ } from '../shared.js';
import { split } from '../../lib/text.js';

export default function demo(c) {
  const at = topicAt(c), n = c.qty, tp = topicsOf(c);
  const per = split(c.dur, Array.from({ length: n }, (_, i) => [`s${i}`, i === 0 || i === n - 1 ? 1 : 2]));
  let o = header(c, 'Teaching slides');
  o += Array.from({ length: n }, (_, i) => {
    const t = i === 0 ? 'Learning goals' : i === n - 1 ? 'Exit ticket' : at(i - 1);
    const q = genQ(i, c, t);
    const screen = i === 0 ? `Today: ${c.unit}. Goal: explain and apply ${tp[0] || c.unit}.` : i === n - 1 ? q.q : `Key idea and one example on ${t.toLowerCase()}.`;
    return `\n## Slide ${i + 1}: ${t}\n- **On screen:** ${screen}\n- **Visual:** ${i % 2 ? 'Diagram building step by step' : 'Large worked example with the key step highlighted'}\n- **Speaker notes:** Ask one question before revealing; check understanding with mini-whiteboards.\n- **Time:** ${per[i][1]} min\n`;
  }).join('');
  return o + review(c);
}
