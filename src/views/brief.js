// The planning brief: the shared teaching context, entered once, plus optional reference files.
import { $, el, toast } from '../lib/dom.js';
import { S, prefs, emit } from '../state.js';
import { T } from '../modules/index.js';
import { groupNames, subjectsOf, yearsOf, levelsOf, resolveVersion } from '../data/curriculum.js';
import { readReference } from '../services/upload.js';
import { allRefs, putRef, deleteRef, clearRefs, newId } from '../services/storage.js';

function opts(id, list, val) {
  const s = $(id);
  s.replaceChildren(...list.map((x) => el('option', x)));
  if (list.includes(val)) s.value = val;
}

function fillGroups() { opts('#fGroup', groupNames(S.prog), S.ctx.group); fillSubjects(); }
function fillSubjects() { opts('#fSubject', subjectsOf(S.prog, $('#fGroup').value), S.ctx.subject); fillLevels(); }
function fillLevels() {
  const g = $('#fGroup').value, s = $('#fSubject').value;
  $('#customWrap').classList.toggle('hidden', s !== 'Other / custom');
  opts('#fYear', yearsOf(S.prog), S.ctx.year);
  opts('#fLevel', levelsOf(S.prog, g, s), S.ctx.level);
  $('#mypVer').classList.toggle('hidden', S.prog !== 'MYP');
  $('#dpVer').classList.toggle('hidden', S.prog !== 'DP');
  verHint();
}

function verHint() { $('#verHint').textContent = resolveVersion(readCtx()).hint; }

const clamp = (v, lo, hi, d) => Math.min(hi, Math.max(lo, v !== '' && Number.isFinite(+v) ? Math.round(+v) : d));

/** The teaching context as the brief shows it now. */
export function readCtx() {
  const s = $('#fSubject').value;
  const t = T(S.tool);
  return {
    prog: S.prog,
    group: $('#fGroup').value,
    subject: s === 'Other / custom' ? $('#fCustom').value.trim() || 'Custom course' : s,
    year: $('#fYear').value,
    level: $('#fLevel').value,
    framework: $('#fFramework').value,
    session: $('#fSession').value,
    exam: clamp($('#fExam').value, 2026, 2035, 2027),
    unit: $('#fUnit').value.trim(),
    topics: $('#fTopics').value.trim(),
    dur: clamp($('#fDur').value, 15, 240, 60),
    qty: clamp($('#fQty').value, 1, t.max, t.def),
    lpw: clamp($('#fLpw').value, 1, 10, 4),
    obj: $('#fObj').value.trim(),
    ready: $('#fReady').value,
    lang: $('#fLang').value.trim() || 'English',
    marks: clamp($('#fMarks').value, 5, 200, 30),
    calc: $('#fCalc').value,
    ctx: $('#fCtx').value.trim(),
    notes: $('#fNotes').value.trim(),
  };
}

export function writeCtx() {
  const c = S.ctx;
  fillGroups();
  if (c.subject && ![...$('#fSubject').options].some((o) => o.value === c.subject) && subjectsOf(S.prog, c.group).includes('Other / custom')) {
    $('#fSubject').value = 'Other / custom';
    $('#fCustom').value = c.subject;
    fillLevels();
  }
  const map = [['framework', '#fFramework'], ['session', '#fSession'], ['exam', '#fExam'], ['unit', '#fUnit'], ['topics', '#fTopics'], ['dur', '#fDur'], ['lpw', '#fLpw'], ['obj', '#fObj'], ['ready', '#fReady'], ['lang', '#fLang'], ['marks', '#fMarks'], ['calc', '#fCalc'], ['ctx', '#fCtx'], ['notes', '#fNotes']];
  for (const [k, id] of map) if (c[k] != null) $(id).value = c[k];
  verHint();
}

/** Store the shared context (everything except the per-tool quantity). */
export function saveCtx() {
  const { qty, ...shared } = readCtx();
  S.ctx = shared;
  prefs.set('pf-ctx', S.ctx);
  emit('ctx');
}

// ---------- reference files ----------
const kb = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

function renderFiles() {
  const list = $('#fileList');
  list.replaceChildren(...S.uploads.map((u) => {
    const li = el('li');
    const name = el('span', u.name);
    name.title = u.name;
    const meta = el('small', `${u.kind.toUpperCase()} · ${kb(u.size)}${u.truncated ? ' · first 60,000 characters' : ''}`);
    const rm = el('button', 'Remove');
    rm.type = 'button';
    rm.setAttribute('aria-label', `Remove ${u.name}`);
    rm.addEventListener('click', async () => {
      S.uploads = S.uploads.filter((x) => x.id !== u.id);
      try { await deleteRef(u.id); } catch { /* not kept */ }
      renderFiles();
    });
    const left = el('div');
    left.append(name, document.createTextNode(' '), meta);
    li.append(left, rm);
    return li;
  }));
}

async function addFiles(files) {
  for (const f of files) {
    $('#fStatus').textContent = `Reading ${f.name}…`;
    try {
      const ref = { id: newId(), ...(await readReference(f)) };
      S.uploads.push(ref);
      if ($('#fKeepFiles').checked) await putRef(ref);
      $('#fStatus').textContent = `${f.name} added as reference.`;
    } catch (e) {
      $('#fStatus').textContent = e.message;
    }
  }
  renderFiles();
}

export async function initBrief() {
  $('#fGroup').addEventListener('change', () => { S.ctx.group = $('#fGroup').value; S.ctx.subject = ''; fillSubjects(); });
  $('#fSubject').addEventListener('change', fillLevels);
  $('#fExam').addEventListener('input', verHint);
  $('#fSession').addEventListener('change', verHint);
  $('#fFramework').addEventListener('change', verHint);
  $('#brief').addEventListener('change', (e) => { if (e.target.id !== 'fFiles' && e.target.id !== 'fKeepFiles') saveCtx(); });
  $('#fFiles').addEventListener('change', async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    await addFiles(files);
  });
  $('#fKeepFiles').addEventListener('change', async (e) => {
    try {
      if (e.target.checked) { for (const u of S.uploads) await putRef(u); toast('Reference files kept in this browser.'); }
      else { await clearRefs(); toast('Reference files will be forgotten when you close this tab.'); }
    } catch { toast('This browser blocked saving the files.'); }
  });
  try {
    const kept = await allRefs();
    if (kept.length) { S.uploads = kept; $('#fKeepFiles').checked = true; renderFiles(); }
  } catch { /* storage blocked: uploads stay in memory */ }
}
