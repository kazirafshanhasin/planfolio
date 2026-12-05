import { $, el } from '../lib/dom.js';
import { ensureCtx } from '../state.js';
import { T } from '../modules/index.js';
import { hasKey } from '../services/keyStore.js';
import { allDocs } from '../services/storage.js';
import { docRow } from './saved.js';

const FLOW = ['annual', 'unit', 'lesson', 'formative', 'summative', 'markscheme', 'worksheet', 'homework', 'slides'];

export async function renderDash() {
  const c = ensureCtx();
  $('#dashTitle').textContent = c.unit || 'Planning';
  $('#dashSub').textContent = `${c.year} · ${c.subject}${c.prog === 'DP' ? ` · ${c.level} · ${c.session} ${c.exam}` : ''}`;
  const cards = [
    ['Programme', c.prog], ['Subject', c.subject], ['Year', c.year + (c.level && c.level !== 'Not applicable' ? ` · ${c.level}` : '')], ['Unit', c.unit],
    [c.prog === 'DP' ? 'Exam session' : 'Framework', c.prog === 'DP' ? `${c.session} ${c.exam}` : String(c.framework).replace(' framework', '')],
  ];
  $('#ctxCards').replaceChildren(...cards.map(([k, v]) => { const d = el('div'); d.append(el('small', k), el('b', v || 'Not set')); return d; }));
  const f = $('#flow');
  f.replaceChildren();
  FLOW.forEach((id, i) => {
    if (i) f.append(el('span', '→'));
    const b = el('button', T(id).short);
    b.type = 'button';
    b.dataset.go = T(id).hash;
    f.append(b);
  });
  $('#keyCallout').classList.toggle('hidden', hasKey());
  const r = $('#recent');
  let docs = [];
  try { docs = (await allDocs()).slice(0, 5); } catch { /* storage blocked: show the empty state */ }
  r.replaceChildren();
  if (!docs.length) r.append(el('p', 'No saved documents yet. Generate a draft and press Save.', 'psub'));
  docs.forEach((d) => r.append(docRow(d, false)));
}
