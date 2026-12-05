import { header, review, topicAt, topicsOf, dpHours } from '../shared.js';

export default function demo(c) {
  const at = topicAt(c), n = c.qty, isM = c.prog === 'MYP';
  const lpw = c.lpw || 4, hrs = Math.round((n * lpw * c.dur) / 60), units = Math.max(1, topicsOf(c).length), teach = Math.max(1, n - 2);
  const g = dpHours(c.level, c.subject);
  let o = header(c, 'Annual curriculum plan');
  o += `\n## Time available\n${n} weeks × ${lpw} lessons × ${c.dur} min = **${hrs} teaching hours**${!isM && g ? ` (course guidance: ${g} h across both years)` : ''}.\n\n## Week-by-week map\n| Week | Unit / topic | Focus | Assessment |\n| --- | --- | --- | --- |\n`
    + Array.from({ length: n }, (_, w) => {
      if (w >= teach) return `| ${w + 1} | Buffer and revision | Catch-up, review, mock preparation | None |`;
      const u = Math.floor((w * units) / teach);
      const start = w === Math.ceil((u * teach) / units), end = w === Math.ceil(((u + 1) * teach) / units) - 1;
      return `| ${w + 1} | ${at(u)} | ${start ? 'Launch and diagnostic' : 'Development and practice'} | ${end ? 'Summative' : w % 2 ? 'Formative' : 'None'} |`;
    }).join('\n')
    + `\n\n## Coverage check\n- ${units} topics across ${teach} teaching weeks, plus ${n - teach} buffer weeks.\n`;
  return o + review(c);
}
