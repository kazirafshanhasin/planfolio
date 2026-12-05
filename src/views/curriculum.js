import { $, el } from '../lib/dom.js';
import { render } from '../lib/markdown.js';
import { REGISTRY, sourceById } from '../data/curriculum.js';

export function initCurriculum() {
  const tr = REGISTRY.programmes.DP.transitions.flatMap((t) => t.courses.map((c) => [c, t.firstAssessment, t.lastAssessmentOfOutgoing?.[c]]));
  render(
    '| DP course or core | First assessment of new syllabus | Last assessment of outgoing |\n| --- | --- | --- |\n'
      + tr.map(([c, f, l]) => `| ${c} | ${f} | ${l || 'Confirm in your guide'} |`).join('\n'),
    $('#transTable'),
  );
  const groups = REGISTRY.programmes.MYP.groups.filter((g) => g.criteria);
  render(
    '| Subject group | A | B | C | D |\n| --- | --- | --- | --- | --- |\n' + groups.map((g) => `| ${g.name} | ${g.criteria.join(' | ')} |`).join('\n'),
    $('#critTable'),
  );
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
