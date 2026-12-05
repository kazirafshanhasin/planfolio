import { paperQuestions, markschemeRows } from '../shared.js';

/** When built from a paper, numbers and marks must match question by question. */
export default function checks(text, c, parent) {
  const out = [];
  const rows = markschemeRows(text);
  const stated = +((String(text).match(/Total:\**\s*(\d+)/) || [])[1] || NaN);
  const sum = rows.reduce((a, r) => a + (Number.isNaN(r.m) ? 0 : r.m), 0);
  out.push([stated === sum, `Total · ${Number.isNaN(stated) ? '?' : stated} stated, ${sum} in rows`]);
  if (parent) {
    const paper = paperQuestions(parent.text);
    const paperTotal = paper.reduce((a, q) => a + q.m, 0);
    const mismatch = paper.filter((q, i) => !rows[i] || rows[i].n !== q.n || rows[i].m !== q.m);
    out.push([paper.length > 0 && paper.length === rows.length && !mismatch.length,
      mismatch.length || paper.length !== rows.length
        ? `Paper match · ${paper.length - mismatch.length} of ${paper.length} questions${mismatch[0] ? `, check question ${mismatch[0].n}` : ''}`
        : `Paper match · ${paper.length} of ${paper.length} questions`]);
    out.push([sum === paperTotal, `Marks · ${sum} of ${paperTotal}`]);
  }
  return out;
}
