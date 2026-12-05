import { dpHours } from '../shared.js';

export default function checks(text, c) {
  const out = [];
  const rows = [...String(text).matchAll(/^\|\s*(\d+)\s*\|/gm)].map((m) => +m[1]);
  const weeks = rows.length ? Math.max(...rows) : 0;
  out.push([weeks === c.qty && weeks <= 52, `Calendar · ${weeks} of ${c.qty} weeks`]);
  if (c.prog === 'DP') {
    const h = Math.round((c.qty * (c.lpw || 4) * c.dur) / 60), g = dpHours(c.level, c.subject);
    if (g) {
      // One school year should use roughly half the two-year guidance; allow up to 65%.
      out.push([h <= g * 0.65, `Hours · ${h} h this year, ${c.level} guidance ${g} h over two years${h > g * 0.65 ? ', check lessons per week' : ''}`]);
    }
  }
  return out;
}
