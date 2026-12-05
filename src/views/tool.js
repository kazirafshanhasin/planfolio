// The shared workspace used by all ten modules: planning brief on the left, the document page on the right.
import { $, $$, el, toast } from '../lib/dom.js';
import { render } from '../lib/markdown.js';
import { today, wordCount, safeFileName } from '../lib/text.js';
import { S, prefs, ensureCtx, emit } from '../state.js';
import { T, demoFor, runChecks } from '../modules/index.js';
import { buildPrompt } from '../modules/prompts.js';
import { groupNames, subjectsOf, yearsOf, levelsOf, resolveVersion } from '../data/curriculum.js';
import { getKey } from '../services/keyStore.js';
import { generate as geminiGenerate } from '../services/gemini.js';
import { cleanMarkdown } from '../services/sanitize.js';
import { putDoc } from '../services/storage.js';
import { printDocument } from '../services/print.js';

/** Drafts are kept per programme and tool, so an MYP draft never shows under DP. */
export const rk = (tool = S.tool, prog = S.prog) => `${prog}:${tool}`;

// ---------- brief <-> context ----------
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

function verHint() {
  const c = readCtx();
  $('#verHint').textContent = resolveVersion(c).hint;
}

const clamp = (v, lo, hi, d) => Math.min(hi, Math.max(lo, Number.isFinite(+v) && v !== '' ? +v : d));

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

function writeCtx() {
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

export function saveCtx() {
  const { qty, ...shared } = readCtx();
  S.ctx = shared;
  prefs.set('pf-ctx', S.ctx);
  emit('ctx');
}

// ---------- workspace ----------
export function openTool() {
  const t = T(S.tool);
  ensureCtx();
  $('#toolTitle').textContent = t.name;
  $('#toolDesc').textContent = t.desc;
  $('#qtyLabel').textContent = t.qty;
  $('#fQty').max = t.max;
  $('#fQty').value = S.qty[t.id] || t.def;
  $('#lpwWrap').classList.toggle('hidden', t.id !== 'annual');
  $('#progBadge').textContent = S.prog;
  $('#fStatus').textContent = S.pending && S.pending.tool !== S.tool ? `Building on ${S.pending.title}` : '';
  writeCtx();
  showResult();
}

const metaLine = (r) => {
  const v = resolveVersion(r.ctx);
  return `${r.mode === 'ai' ? `AI draft (${r.model})` : 'Demo template'} · ${r.ctx.prog} · ${r.ctx.subject} · ${r.ctx.year}${r.ctx.level && r.ctx.level !== 'Not applicable' ? ` · ${r.ctx.level}` : ''} · ${v.label} · ${r.date}${r.parentTitle ? ` · built from ${r.parentTitle}` : ''} · teacher review required`;
};

export function showResult() {
  const r = S.results[rk()];
  const has = !!r;
  ['#doc', '#meta', '#checks', '#next'].forEach((s) => $(s).classList.toggle('hidden', !has));
  $('#empty').classList.toggle('hidden', has);
  $('#editor').classList.add('hidden');
  $('#tPrev').setAttribute('aria-pressed', 'true');
  $('#tEdit').setAttribute('aria-pressed', 'false');
  ['#aSave', '#aCopy', '#aDocx', '#aPdf', '#tEdit'].forEach((s) => { $(s).disabled = !has; });
  $('#aUndo').disabled = !S.undo.some((u) => u.tool === rk());
  if (!has) { $('#words').textContent = '0 words'; return; }
  $('#meta').textContent = metaLine(r);
  render(r.text, $('#doc'));
  $('#editor').value = r.text;
  $('#checks').replaceChildren(...runChecks(S.tool, r.text, r.ctx, r.parent).map(([ok, m]) => el('span', m, `ck ${ok ? 'ok' : 'bad'}`)));
  const nx = $('#next');
  nx.replaceChildren();
  const ns = T(S.tool).next;
  if (ns.length) {
    nx.append(el('span', 'Create next:'));
    ns.forEach((id) => {
      const b = el('button', T(id).short);
      b.type = 'button';
      b.addEventListener('click', () => {
        S.pending = { tool: S.tool, text: r.text, title: `${T(S.tool).short}: ${r.ctx.unit}` };
        emit('go', T(id).hash);
      });
      nx.append(b);
    });
  } else nx.classList.add('hidden');
  $('#words').textContent = `${wordCount(r.text)} words`;
}

function pushUndo() {
  const prev = S.results[rk()];
  if (!prev) return;
  S.undo.push({ tool: rk(), res: { ...prev } });
  if (S.undo.length > 30) S.undo.shift();
  S.redo = [];
}

async function generate() {
  if (S.busy) return;
  const c = readCtx();
  if (!c.unit || !c.topics) { $('#fStatus').textContent = 'Add a unit title and topics first.'; (c.unit ? $('#fTopics') : $('#fUnit')).focus(); return; }
  S.qty[S.tool] = c.qty;
  prefs.set('pf-qty', S.qty);
  saveCtx();
  const parent = S.pending && S.pending.tool !== S.tool ? S.pending : S.results[rk()]?.parent || null;
  S.pending = null;
  const key = getKey();
  S.busy = true;
  $('#genBtn').disabled = true;
  try {
    let text, mode = 'demo';
    if (key) {
      $('#fStatus').textContent = `Writing your draft with ${S.model}. Long documents can take a minute.`;
      $('#stopBtn').classList.remove('hidden');
      S.abort = new AbortController();
      const { system, user } = buildPrompt(S.tool, c, { parent });
      const out = await geminiGenerate({ model: S.model, system, user, signal: S.abort.signal });
      text = cleanMarkdown(out.text);
      mode = 'ai';
      if (out.truncated) toast('The draft reached the length limit. Ask for fewer items to get a complete document.');
    } else {
      text = demoFor(S.tool, c, parent);
    }
    pushUndo();
    S.results[rk()] = { text, mode, ctx: c, model: S.model, date: today(), parent, parentTitle: parent?.title };
    showResult();
    $('#fStatus').textContent = mode === 'ai' ? 'Draft ready. Check it and edit before use.' : 'Demo template ready. Connect your key for real AI drafts.';
  } catch (e) {
    $('#fStatus').textContent = e.name === 'AbortError' ? 'Stopped. Your previous draft is unchanged.' : e.message;
  } finally {
    S.busy = false;
    $('#genBtn').disabled = false;
    $('#stopBtn').classList.add('hidden');
    S.abort = null;
  }
}

function setTab(edit) {
  const r = S.results[rk()];
  if (!r) return;
  if (edit) {
    pushUndo();
    $('#doc').classList.add('hidden');
    $('#editor').classList.remove('hidden');
    $('#editor').focus();
  } else {
    r.text = $('#editor').value;
    showResult();
  }
  $('#tEdit').setAttribute('aria-pressed', String(edit));
  $('#tPrev').setAttribute('aria-pressed', String(!edit));
  $('#aUndo').disabled = !S.undo.some((u) => u.tool === rk());
}

const fname = () => safeFileName(`${S.results[rk()]?.ctx.unit || 'Planfolio'} ${T(S.tool).short}`);

function download(blob, name) {
  const a = document.createElement('a'), u = URL.createObjectURL(blob);
  a.href = u; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 3000);
}

export function initTool() {
  $('#fGroup').addEventListener('change', () => { S.ctx.group = $('#fGroup').value; S.ctx.subject = ''; fillSubjects(); });
  $('#fSubject').addEventListener('change', fillLevels);
  $('#fExam').addEventListener('input', verHint);
  $('#fSession').addEventListener('change', verHint);
  $('#fFramework').addEventListener('change', verHint);
  $('#brief').addEventListener('submit', (e) => { e.preventDefault(); generate(); });
  $('#brief').addEventListener('change', saveCtx);
  $('#stopBtn').addEventListener('click', () => S.abort?.abort());
  $('#tPrev').addEventListener('click', () => setTab(false));
  $('#tEdit').addEventListener('click', () => setTab(true));
  $('#editor').addEventListener('input', () => {
    const r = S.results[rk()];
    if (r) { r.text = $('#editor').value; $('#words').textContent = `${wordCount(r.text)} words`; }
  });
  $('#aUndo').addEventListener('click', () => {
    const i = S.undo.map((u) => u.tool).lastIndexOf(rk());
    if (i < 0) return;
    const [u] = S.undo.splice(i, 1);
    S.redo.push({ tool: rk(), res: S.results[rk()] });
    S.results[rk()] = u.res;
    showResult();
    toast('Restored the previous version.');
  });
  $('#aSave').addEventListener('click', async () => {
    const r = S.results[rk()];
    if (!r) return;
    if (!$('#editor').classList.contains('hidden')) r.text = $('#editor').value;
    try {
      const rec = await putDoc({ id: r.docId, title: `${T(S.tool).short}: ${r.ctx.unit}`, tool: S.tool, prog: r.ctx.prog, subject: r.ctx.subject, date: today(), text: r.text, mode: r.mode, model: r.model, ctx: r.ctx, parentTitle: r.parentTitle });
      r.docId = rec.id;
      emit('docs');
      toast('Saved in this browser.');
    } catch {
      toast('This browser blocked saving. Use Copy or Word instead.');
    }
  });
  $('#aCopy').addEventListener('click', async () => {
    const r = S.results[rk()];
    try { await navigator.clipboard.writeText(r.text); toast('Copied the document text.'); }
    catch { setTab(true); $('#editor').select(); toast('Press Ctrl+C (or Cmd+C) to copy the selected text.'); }
  });
  $('#aDocx').addEventListener('click', async () => {
    const r = S.results[rk()];
    $('#aDocx').disabled = true;
    try {
      const { makeDocx } = await import('../services/docx.js');
      download(await makeDocx(r.text, metaLine(r)), `${fname()}.docx`);
    } catch (e) {
      toast('The Word file could not be made. Try Copy instead.');
      console.error(e);
    } finally { $('#aDocx').disabled = false; }
  });
  $('#aPdf').addEventListener('click', () => {
    const r = S.results[rk()];
    printDocument(r.text, metaLine(r));
  });
}

/** Seed the lesson planner with a demo draft so the first visit shows a real page. */
export function seedFirstDraft() {
  if (S.results[rk('lesson')]) return;
  const c = { ...ensureCtx(), qty: S.qty.lesson || 5 };
  S.results[rk('lesson')] = { text: demoFor('lesson', c, null), mode: 'demo', ctx: c, date: today() };
}

export { $$ };
