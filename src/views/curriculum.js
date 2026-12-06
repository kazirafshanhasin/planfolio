// Curriculum resources: everything here is read from the version-controlled records in curriculum/.
import { $, el } from '../lib/dom.js';
import { render } from '../lib/markdown.js';
import { REGISTRY, RECORDS, sourceById, sessionKey } from '../data/curriculum.js';

const cell = (s) => String(s ?? '').replace(/\|/g, '/');

export function initCurriculum() {
  const dp = RECORDS.filter((r) => r.programme === 'DP');
  const myp = RECORDS.filter((r) => r.programme === 'MYP');

  // DP courses with a scheduled new guide, in order of first assessment
  const changes = dp.filter((r) => r.versions.length > 1 || r.versions[0]?.firstAssessment && sessionKey(r.versions[0].firstAssessment) >= 2026 * 2)
    .map((r) => {
      const nv = r.versions[r.versions.length - 1];
      const prev = r.versions.length > 1 ? r.versions[r.versions.length - 2] : null;
      return { r, nv, prev, k: sessionKey(nv.firstAssessment) || 0 };
    })
    .filter((x) => x.k >= 2026 * 2)
    .sort((a, b) => a.k - b.k || a.r.course.localeCompare(b.r.course));
  render(
    '| DP course or core | First assessment of new guide | Last assessment of outgoing guide | Status |\n| --- | --- | --- | --- |\n'
      + changes.map(({ r, nv, prev }) => `| ${cell(r.course)} | ${nv.firstAssessment} | ${prev?.lastAssessment || 'Confirm in your guide'} | ${nv.status} |`).join('\n'),
    $('#transTable'),
  );

  const subj = myp.filter((r) => r.kind === 'subject');
  render(
    '| Subject group | A | B | C | D |\n| --- | --- | --- | --- | --- |\n' + subj.map((r) => `| ${cell(r.group)} | ${r.criteria.map(cell).join(' | ')} |`).join('\n'),
    $('#critTable'),
  );
  const other = myp.filter((r) => r.kind !== 'subject');
  render(
    '| Project or programme element | Criteria | Status |\n| --- | --- | --- |\n'
      + other.map((r) => `| ${cell(r.course)} | ${r.criteria ? r.criteria.map((c, i) => `${'ABCD'[i]} ${c}`).join('; ') : 'No criteria; confirm outcomes in your guide'} | ${r.criteriaStatus} |`).join('\n'),
    $('#projTable'),
  );

  const counts = { verified: 0, provisional: 0 };
  dp.forEach((r) => r.versions.forEach((v) => { counts[v.status] = (counts[v.status] || 0) + 1; }));
  $('#recordNote').textContent = `${dp.length} DP course records and ${myp.length} MYP records, checked ${REGISTRY.checked}. ${counts.verified} DP guide windows verified, ${counts.provisional} provisional.`;

  $('#links').replaceChildren(...REGISTRY.links.map((l) => {
    const url = l.url || sourceById(l.source)?.url;
    const d = el('div', null, 'row'), a = el('a', l.title);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    d.append(a);
    return d;
  }));
}
