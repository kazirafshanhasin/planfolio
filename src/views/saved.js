import { $, el, toast } from '../lib/dom.js';
import { S, prefs, emit } from '../state.js';
import { T, TOOLS } from '../modules/index.js';
import { allDocs, putDoc, deleteDoc, clearDocs, exportBackup, importBackup, countDocs, newId } from '../services/storage.js';
import { APP } from '../config.js';
import { loadState, saveState, mergeState } from '../services/resourceStore.js';

/** Open a saved document in its tool. */
function openDoc(d) {
  if (S.prog !== d.prog) emit('prog', d.prog);
  S.ctx = { ...S.ctx, ...d.ctx, prog: d.prog };
  prefs.set('pf-ctx', S.ctx);
  S.results[`${d.prog}:${d.tool}`] = { text: d.text, mode: d.mode, ctx: { ...d.ctx, prog: d.prog }, model: d.model, date: d.date, docId: d.id, title: d.title, parentTitle: d.parentTitle };
  emit('go', T(d.tool).hash);
}

function startRename(row, d) {
  const box = el('div', null, 'rename');
  const input = el('input');
  input.value = d.title;
  input.maxLength = 200;
  input.setAttribute('aria-label', 'New name');
  const ok = el('button', 'Save name', 'ghost');
  ok.type = 'button';
  const done = async (save) => {
    const name = input.value.trim();
    if (save && name && name !== d.title) { await putDoc({ ...d, title: name }); toast('Renamed.'); }
    emit('docs');
  };
  ok.addEventListener('click', () => done(true));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); done(true); }
    if (e.key === 'Escape') { e.preventDefault(); done(false); }
  });
  box.append(input, ok);
  row.firstChild.replaceWith(box);
  input.focus();
  input.select();
}

export function docRow(d, full) {
  const r = el('div', null, full ? 'drow' : 'row');
  const t = el('div');
  t.append(el('b', d.title), el('div', `${d.prog} · ${d.subject} · ${T(d.tool)?.short || d.tool} · ${d.date}`, 'psub'));
  const a = el('div', null, 'acts');
  const btn = (label, fn, aria) => { const b = el('button', label); b.type = 'button'; if (aria) b.setAttribute('aria-label', aria); b.addEventListener('click', fn); a.append(b); return b; };
  btn('Open', () => openDoc(d), `Open ${d.title}`);
  if (full) {
    btn('Rename', () => startRename(r, d), `Rename ${d.title}`);
    btn('Duplicate', async () => { await putDoc({ ...d, id: newId(), title: `${d.title} (copy)`, created: Date.now() }); emit('docs'); }, `Duplicate ${d.title}`);
    btn('Delete', async () => { await deleteDoc(d.id); emit('docs'); toast('Deleted.'); }, `Delete ${d.title}`);
  }
  r.append(t, a);
  return r;
}

export async function renderSaved() {
  const q = $('#qSearch').value.toLowerCase(), p = $('#qProg').value, ty = $('#qType').value, sj = $('#qSubj').value;
  const L = $('#savedList');
  let all = [];
  try { all = await allDocs(); } catch { L.replaceChildren(el('p', 'This browser blocks local storage, so documents cannot be saved here.', 'psub')); return; }
  const subjects = [...new Set(all.map((d) => d.subject).filter(Boolean))].sort();
  $('#qSubj').replaceChildren(el('option', 'All subjects'), ...subjects.map((s) => el('option', s)));
  $('#qSubj').options[0].value = '';
  $('#qSubj').value = subjects.includes(sj) ? sj : '';
  const ds = all.filter((d) => (!p || d.prog === p) && (!ty || d.tool === ty) && (!$('#qSubj').value || d.subject === $('#qSubj').value)
    && (!q || `${d.title} ${d.subject}`.toLowerCase().includes(q)));
  L.replaceChildren();
  if (!ds.length) L.append(el('p', all.length ? 'No documents match these filters.' : 'Nothing saved yet. Generate a draft in any tool and press Save.', 'psub'));
  ds.forEach((d) => L.append(docRow(d, true)));
}

export async function updateCount() {
  const n = $('#docCount'); // the Saved documents count, where a page shows it
  if (n) { try { n.textContent = String(await countDocs()); } catch { n.textContent = '0'; } }
}

function download(blob, name) {
  const a = document.createElement('a'), u = URL.createObjectURL(blob);
  a.href = u; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 3000);
}

export function initSaved() {
  $('#qType').append(...TOOLS.map((t) => { const o = el('option', t.short); o.value = t.id; return o; }));
  $('#qSearch').addEventListener('input', renderSaved);
  ['#qProg', '#qType', '#qSubj'].forEach((id) => $(id).addEventListener('change', renderSaved));
  $('#clearAll').addEventListener('click', async () => {
    const b = $('#clearAll');
    if (b.dataset.sure) {
      await clearDocs();
      emit('docs');
      toast('All saved documents cleared.');
      delete b.dataset.sure;
      b.textContent = 'Clear all';
    } else {
      b.dataset.sure = '1';
      b.textContent = 'Press again to clear all';
      setTimeout(() => { delete b.dataset.sure; b.textContent = 'Clear all'; }, 5000);
    }
  });
  $('#expProj').addEventListener('click', async () => {
    const json = await exportBackup(S.ctx, { resources: loadState() });
    download(new Blob([json], { type: 'application/json' }), `planfolio-backup-${new Date().toISOString().slice(0, 10)}.json`);
  });
  $('#impProj').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 5e6) { toast('That file is too large.'); return; }
    try {
      const n = await importBackup(await f.text());
      if (n.resources) { saveState(mergeState(loadState(), n.resources)); emit('resources'); }
      emit('docs'); emit('terms');
      toast(`Imported ${n.docs} documents${n.terms ? ` and ${n.terms} term sets` : ''}${n.resources ? ', bookmarks and collections' : ''}.`);
    }
    catch { toast(`Not a ${APP.name} backup file.`); }
  });
}
