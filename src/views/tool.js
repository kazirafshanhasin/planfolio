// The shared workspace used by all ten modules: planning brief on the left, the document page on the right.
// Changes to a draft are proposals the teacher accepts or rejects; nothing overwrites their edits silently.
import { $, $$, el, toast } from '../lib/dom.js';
import { render } from '../lib/markdown.js';
import { today, wordCount, safeFileName } from '../lib/text.js';
import { splitSections, replaceSection, audiencesFor, viewFor } from '../lib/sections.js';
import { changeDuration, durationTools } from '../lib/duration.js';
import { S, prefs, ensureCtx, emit } from '../state.js';
import { T, demoFor, runChecks, docTitle } from '../modules/index.js';
import { buildPrompt } from '../modules/prompts.js';
import { paperQuestions } from '../modules/shared.js';
import { resolveVersion, stampMarkdown } from '../data/curriculum.js';
import { getKey, scrubKey } from '../services/keyStore.js';
import { generate as geminiGenerate } from '../services/gemini.js';
import { cleanMarkdown } from '../services/sanitize.js';
import { putDoc } from '../services/storage.js';
import { openExport, initExportDialog } from './exportDialog.js';
import { readCtx, writeCtx, saveCtx, initBrief } from './brief.js';
import { showRelated } from './resources.js';
import { APP } from '../config.js';

export { readCtx, saveCtx };

/** Drafts are kept per programme and tool, so an MYP draft never shows under DP. */
export const rk = (tool = S.tool, prog = S.prog) => (S.termDoc ? `term:${S.termDoc.termId}:${S.termDoc.docId}` : `${prog}:${tool}`);
const cur = () => S.results[rk()];

// ---------- drafts survive a refresh ----------
let persistTimer;
function persistDrafts() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    const safe = {};
    for (const [k, r] of Object.entries(S.results)) {
      if (k.startsWith('term:')) continue;
      safe[k] = { ...r, text: scrubKey(r.text), parent: r.parent ? { ...r.parent, text: scrubKey(r.parent.text).slice(0, 40000) } : null };
    }
    if (!prefs.set('pf-drafts', safe)) toast('This browser is full, so the draft will not survive a refresh. Press Save to keep it.');
  }, 300);
}

// ---------- undo and redo, per document ----------
const LIMIT = 40;
function snapshot(res = cur()) {
  if (!res) return;
  S.undo.push({ key: rk(), res: { ...res } });
  if (S.undo.length > LIMIT) S.undo.shift();
  S.redo = S.redo.filter((e) => e.key !== rk());
}
function step(from, to) {
  const i = from.map((e) => e.key).lastIndexOf(rk());
  if (i < 0) return false;
  const [e] = from.splice(i, 1);
  to.push({ key: rk(), res: { ...cur() } });
  S.results[rk()] = e.res;
  return true;
}

// ---------- edit mode ----------
let editBase = null; // text when Edit was opened
const editing = () => !$('#editor').classList.contains('hidden');

/** Fold any typing in the editor into the draft, as one undo step. */
function commitEdit() {
  const r = cur();
  if (!r || editBase === null) return;
  const v = $('#editor').value;
  if (v !== editBase) { snapshot({ ...r, text: editBase }); r.text = v; persistDrafts(); }
  editBase = v;
}

function setMode(edit) {
  const r = cur();
  if (!r) return;
  if (edit) {
    S.audience = 'teacher';
    editBase = r.text;
    $('#editor').value = r.text;
  } else {
    commitEdit();
    editBase = null;
  }
  showResult({ keepMode: edit });
}

// ---------- display ----------
const metaLine = (r, audience = 'teacher') => {
  const v = resolveVersion(r.ctx);
  const aud = audience === 'student' ? ' · student version' : audience === 'markscheme' ? ' · markscheme only' : '';
  return `${r.mode === 'ai' ? `AI draft (${r.model})` : 'Demo template'} · ${r.ctx.prog} · ${r.ctx.subject} · ${r.ctx.year}${r.ctx.level && r.ctx.level !== 'Not applicable' ? ` · ${r.ctx.level}` : ''} · ${v.version?.version || v.label} · ${r.date}${r.parentTitle ? ` · built from ${r.parentTitle}` : ''}${aud} · teacher review required`;
};

function fillSections(r) {
  const sel = $('#secSel');
  const prev = sel.value;
  const secs = splitSections(r.text);
  sel.replaceChildren(el('option', 'Whole document'), ...secs.map((s) => el('option', s.title)));
  sel.options[0].value = '-1';
  secs.forEach((s, i) => { sel.options[i + 1].value = String(i); });
  if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
}

export function showResult({ keepMode = false } = {}) {
  const r = cur();
  const has = !!r;
  const edit = has && keepMode && editBase !== null;
  if (!edit && editBase !== null) { commitEdit(); editBase = null; }
  ['#meta', '#checks', '#next', '#changes'].forEach((s) => $(s).classList.toggle('hidden', !has));
  $('#empty').classList.toggle('hidden', has);
  $('#doc').classList.toggle('hidden', !has || edit);
  $('#editor').classList.toggle('hidden', !edit);
  $('#tPrev').setAttribute('aria-pressed', String(!edit));
  $('#tEdit').setAttribute('aria-pressed', String(edit));
  ['#aSave', '#aCopy', '#aDocx', '#aPdf', '#tEdit'].forEach((s) => { $(s).disabled = !has; });
  $('#aSave').classList.toggle('hidden', !!S.termDoc); // term documents save themselves
  $('#aUndo').disabled = !S.undo.some((e) => e.key === rk());
  $('#aRedo').disabled = !S.redo.some((e) => e.key === rk());
  showProposal();
  if (!has) { $('#audTabs').classList.add('hidden'); $('#words').textContent = '0 words'; return; }

  const auds = audiencesFor(S.tool, r.text);
  if (!auds.includes(S.audience)) S.audience = 'teacher';
  $('#audTabs').classList.toggle('hidden', auds.length < 2 || edit);
  $$('#audTabs button').forEach((b) => {
    b.classList.toggle('hidden', !auds.includes(b.dataset.aud));
    b.setAttribute('aria-pressed', String(b.dataset.aud === S.audience));
  });

  $('#meta').textContent = metaLine(r, S.audience);
  if (!edit) render(viewFor(S.tool, r.text, S.audience), $('#doc'));
  $('#checks').replaceChildren(...runChecks(S.tool, r.text, r.ctx, r.parent).map(([ok, m]) => el('span', m, `ck ${ok ? 'ok' : 'bad'}`)));

  // Change controls: AI changes need a key; Change duration is exact arithmetic and works without one.
  $('#changes').classList.toggle('hidden', edit || S.audience !== 'teacher');
  fillSections(r);
  const key = !!getKey();
  $$('#changeBtns button').forEach((b) => { b.disabled = S.busy; });
  // Without a key the AI changes are hidden, not shown greyed out; one line says how to get them.
  $('#changeBtns').classList.toggle('hidden', !key);
  $('#secSel').classList.toggle('hidden', !key);
  $('#changeHint').classList.toggle('hidden', key);
  const dur = durationTools.includes(S.tool);
  $('#durRow').classList.toggle('hidden', !dur);
  if (dur && document.activeElement !== $('#durNew')) $('#durNew').value = r.ctx.dur;

  const nx = $('#next');
  nx.replaceChildren();
  const ns = T(S.tool).next;
  if (ns.length) {
    nx.append(el('span', 'Create next:'));
    ns.forEach((id) => {
      const b = el('button', T(id).short);
      b.type = 'button';
      b.addEventListener('click', () => {
        commitEdit();
        S.pending = { tool: S.tool, text: cur().text, title: docTitle(S.tool, cur().ctx) };
        emit('go', T(id).hash);
      });
      nx.append(b);
    });
  } else nx.classList.add('hidden');
  $('#words').textContent = `${wordCount(r.text)} words`;
  if (S.termDoc) { nx.classList.add('hidden'); emit('termdoc', { ...S.termDoc, text: r.text }); }
  persistDrafts();
}

export function openTool() {
  const t = T(S.tool);
  ensureCtx();
  editBase = null;
  const td = S.termDoc;
  $('#v-tool').classList.toggle('termdoc', !!td);
  $('#backToTerm').classList.toggle('hidden', !td);
  $('#toolTitle').textContent = td ? td.title : t.name;
  $('#toolDesc').textContent = td ? td.label : t.desc;
  $('#qtyLabel').textContent = t.qty;
  $('#fQty').max = t.max;
  $('#fQty').value = S.qty[t.id] || t.def;
  $('#lpwWrap').classList.toggle('hidden', t.id !== 'annual');
  $('#progBadge').textContent = S.prog;
  $('#fStatus').textContent = S.pending && S.pending.tool !== S.tool ? `Building on ${S.pending.title}` : '';
  if (S.proposal && S.proposal.key !== rk()) S.proposal = null;
  writeCtx();
  showResult();
  refreshRelated();
}

/** Related resources follow the brief as it is typed, or a term document's own context. */
function refreshRelated() { showRelated(S.termDoc ? cur()?.ctx : readCtx(), S.tool); }

// ---------- privacy notice before the first AI request ----------
export function privacyOK() {
  if (prefs.get('pf-privacy-ack', false)) return Promise.resolve(true);
  const d = $('#privacy');
  return new Promise((resolve) => {
    const done = (ok) => {
      d.close();
      $('#privOk').removeEventListener('click', yes);
      $('#privCancel').removeEventListener('click', no);
      d.removeEventListener('cancel', no);
      if (ok) prefs.set('pf-privacy-ack', true);
      resolve(ok);
    };
    const yes = () => done(true);
    const no = (e) => { e?.preventDefault?.(); done(false); };
    $('#privOk').addEventListener('click', yes);
    $('#privCancel').addEventListener('click', no);
    d.addEventListener('cancel', no);
    d.showModal();
    $('#privOk').focus();
  });
}

// ---------- generate ----------
function setBusy(on) {
  S.busy = on;
  $('#genBtn').disabled = on;
  $('#stopBtn').classList.toggle('hidden', !on);
  $$('#changeBtns button').forEach((b) => { b.disabled = on || !getKey(); });
  if (!on) S.abort = null;
}

/** A paper to mark when the markscheme tool has no parent: an uploaded file, else pasted questions. */
function paperFromBrief(c) {
  const sources = [...S.uploads.map((u) => ({ title: u.name, text: u.text, id: u.id })), c.notes ? { title: 'pasted questions', text: c.notes } : null].filter(Boolean);
  const src = sources.find((x) => paperQuestions(x.text).length);
  return src ? { tool: 'paper', title: src.title, text: src.text, refId: src.id } : null;
}

async function generate() {
  if (S.busy) return;
  commitEdit();
  const c = readCtx();
  if (!c.unit || !c.topics) { $('#fStatus').textContent = 'Add a unit title and topics first.'; (c.unit ? $('#fTopics') : $('#fUnit')).focus(); return; }
  S.qty[S.tool] = c.qty;
  prefs.set('pf-qty', S.qty);
  saveCtx();
  let parent = S.pending && S.pending.tool !== S.tool ? S.pending : cur()?.parent || null;
  if (!parent && S.tool === 'markscheme') parent = paperFromBrief(c);
  const key = getKey();
  if (key && !(await privacyOK())) { $('#fStatus').textContent = 'Not sent. Nothing left this browser.'; return; }
  S.pending = null;
  S.proposal = null;
  setBusy(true);
  try {
    let text, mode = 'demo';
    if (key) {
      $('#fStatus').textContent = `Writing your draft with ${S.model}. Long documents can take a minute.`;
      S.abort = new AbortController();
      const references = S.uploads.filter((u) => u.id !== parent?.refId).map((u) => ({ name: u.name, text: u.text }));
      const { system, user } = buildPrompt(S.tool, c, { parent, references });
      const out = await geminiGenerate({ model: S.model, system, user, signal: S.abort.signal });
      text = cleanMarkdown(out.text);
      mode = 'ai';
      if (out.truncated) toast('The draft reached the length limit. Ask for fewer items to get a complete document.');
    } else {
      text = demoFor(S.tool, c, parent);
    }
    if (!/^## Curriculum record/m.test(text)) text = `${text.trimEnd()}\n${stampMarkdown(c)}`;
    if (cur()) snapshot();
    S.results[rk()] = { text, mode, ctx: c, model: S.model, date: today(), parent, parentTitle: parent?.title };
    S.audience = 'teacher';
    showResult();
    $('#fStatus').textContent = mode === 'ai' ? 'Draft ready. Check it and edit before use.' : 'Demo template ready. Connect your key for real AI drafts.';
  } catch (e) {
    $('#fStatus').textContent = e.name === 'AbortError' ? 'Stopped. Your previous draft is unchanged.' : e.message;
  } finally {
    setBusy(false);
    showResult();
  }
}

// ---------- changes as proposals ----------
const ACTIONS = {
  regenerate: { label: 'Regenerate', text: 'Write this part again from scratch with the same purpose, fresh examples and the same heading.' },
  detail: { label: 'More detail', text: 'Add more detail: concrete steps, examples, expected responses and timings where relevant. Keep the same structure.' },
  simplify: { label: 'Simplify', text: 'Simplify the language and structure so it is quicker to read and use, keeping every essential point and number.' },
  harder: { label: 'Harder', text: 'Make the tasks harder: more reasoning, less scaffolding, less familiar contexts. Keep marks, timings and numbering valid and recalculate any totals.' },
  easier: { label: 'Easier', text: 'Make the tasks easier: more scaffolding, smaller steps and familiar contexts, with the same learning goal. Keep marks, timings and numbering valid and recalculate any totals.' },
  differentiation: { label: 'Add differentiation', text: 'Add differentiation: support, core and extension versions or scaffolds for the same goal, without labelling or naming students.' },
};

function showProposal() {
  const p = S.proposal && S.proposal.key === rk() ? S.proposal : null;
  $('#proposal').classList.toggle('hidden', !p);
  if (!p) return;
  $('#propTitle').textContent = p.loading ? `${p.label} · ${p.part}` : `Proposed change · ${p.label} · ${p.part}`;
  $('#propNote').textContent = p.loading
    ? `Writing the change with ${S.model}. Your document stays as it is until you accept.`
    : 'Your document is unchanged until you accept. Read the proposal first.';
  $('#propAccept').classList.toggle('hidden', !!p.loading);
  $('#propReject').textContent = p.loading ? 'Stop' : 'Reject';
  render(p.oldText, $('#propOld'));
  if (p.loading) $('#propNew').replaceChildren(el('p', 'Waiting for Gemini…'));
  else render(p.newText, $('#propNew'));
}

async function requestChange(action) {
  commitEdit();
  const r = cur();
  if (!r || S.busy || !getKey()) return;
  if (!(await privacyOK())) return;
  const idx = Number($('#secSel').value);
  const secs = splitSections(r.text);
  const whole = idx < 0 || !secs[idx];
  const target = whole ? r.text : secs[idx].text;
  const heading = whole ? '' : target.split('\n')[0];
  const a = ACTIONS[action];
  S.proposal = { key: rk(), label: a.label, part: whole ? 'whole document' : secs[idx].title, oldText: target, newText: '', whole, loading: true };
  setBusy(true);
  showProposal();
  $('#proposal').scrollIntoView({ block: 'nearest' });
  try {
    S.abort = new AbortController();
    const instruction = `${a.text} ${whole ? 'Return the complete document.' : `Change only the part shown in the reference "part to change". Return only that part, starting with its heading line exactly: ${heading}`}`;
    const { system, user } = buildPrompt(S.tool, r.ctx, {
      instruction,
      parent: whole ? null : { title: 'whole document, for context only', text: r.text },
      references: [{ name: whole ? 'current document' : 'part to change', text: target }],
    });
    const out = await geminiGenerate({ model: S.model, system, user, signal: S.abort.signal });
    let text = cleanMarkdown(out.text).trim();
    if (!whole && heading.startsWith('## ') && !text.startsWith('## ')) text = `${heading}\n${text}`;
    S.proposal = { ...S.proposal, newText: `${text}\n`, loading: false };
  } catch (e) {
    S.proposal = null;
    toast(e.name === 'AbortError' ? 'Stopped. Your document is unchanged.' : e.message);
  } finally {
    setBusy(false);
    showResult();
  }
}

function proposeDuration() {
  commitEdit();
  const r = cur();
  if (!r) return;
  const n = Math.round(Number($('#durNew').value));
  if (!Number.isFinite(n) || n < 15 || n > 240) { toast('Choose a lesson length from 15 to 240 minutes.'); return; }
  if (n === r.ctx.dur) { toast(`The lesson is already ${n} minutes.`); return; }
  const newText = changeDuration(S.tool, r.text, n);
  S.proposal = { key: rk(), label: `Change duration to ${n} min`, part: 'whole document', oldText: r.text, newText, whole: true, ctxPatch: { dur: n } };
  showResult();
  $('#proposal').scrollIntoView({ block: 'nearest' });
}

function acceptProposal() {
  const p = S.proposal;
  const r = cur();
  if (!p || !r || p.loading) return;
  let next = p.whole ? (r.text === p.oldText ? p.newText : null) : replaceSection(r.text, p.oldText, p.newText);
  // A rewritten whole document keeps its curriculum stamp.
  if (next !== null && p.whole && !/^## Curriculum record/m.test(next)) next = `${next.trimEnd()}\n${stampMarkdown({ ...r.ctx, ...(p.ctxPatch || {}) })}`;
  if (next === null) {
    toast('That part has changed since this proposal was made, so it was not replaced. Ask for the change again.');
    S.proposal = null;
    showResult();
    return;
  }
  snapshot();
  S.results[rk()] = { ...r, text: next, ctx: p.ctxPatch ? { ...r.ctx, ...p.ctxPatch } : r.ctx };
  if (p.ctxPatch?.dur && !S.termDoc) { $('#fDur').value = p.ctxPatch.dur; saveCtx(); }
  S.proposal = null;
  showResult();
  toast('Change accepted. Undo brings back the previous version.');
}

// ---------- exports ----------
const currentView = () => {
  const r = cur();
  return { text: viewFor(S.tool, r.text, S.audience), meta: metaLine(r, S.audience) };
};
const AUD = { teacher: 'Teacher version', student: 'Student version', markscheme: 'Markscheme only' };
/** What gets exported: the version on screen, with a plain description for the dialog. */
const exportView = () => {
  const v = currentView();
  const r = cur();
  return { ...v, what: `${AUD[S.audience] || AUD.teacher} · ${r?.title || docTitle(S.tool, r.ctx)}` };
};
const fname = () => {
  const r = cur();
  const suffix = S.audience === 'student' ? ' student' : S.audience === 'markscheme' ? ' markscheme' : '';
  return safeFileName(`${r?.ctx.unit || APP.name} ${T(S.tool).short}${suffix}`);
};

function download(blob, name) {
  const a = document.createElement('a'), u = URL.createObjectURL(blob);
  a.href = u; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 3000);
}

export async function initTool() {
  await initBrief();
  $('#brief').addEventListener('submit', (e) => { e.preventDefault(); generate(); });
  $('#brief').addEventListener('change', () => { if (!S.termDoc) refreshRelated(); });
  $('#stopBtn').addEventListener('click', () => S.abort?.abort());
  $('#tPrev').addEventListener('click', () => setMode(false));
  $('#tEdit').addEventListener('click', () => setMode(true));
  $('#editor').addEventListener('input', () => { $('#words').textContent = `${wordCount($('#editor').value)} words`; });
  $('#editor').addEventListener('blur', () => { commitEdit(); persistDrafts(); });
  $$('#audTabs button').forEach((b) => b.addEventListener('click', () => { S.audience = b.dataset.aud; showResult(); }));

  $('#aUndo').addEventListener('click', () => { commitEdit(); if (step(S.undo, S.redo)) { S.proposal = null; showResult({ keepMode: editing() }); if (editing()) { editBase = cur().text; $('#editor').value = editBase; } toast('Restored the previous version.'); } });
  $('#aRedo').addEventListener('click', () => { commitEdit(); if (step(S.redo, S.undo)) { S.proposal = null; showResult({ keepMode: editing() }); if (editing()) { editBase = cur().text; $('#editor').value = editBase; } } });

  $$('#changeBtns button').forEach((b) => b.addEventListener('click', () => requestChange(b.dataset.change)));
  $('#durApply').addEventListener('click', proposeDuration);
  $('#durNew').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); proposeDuration(); } });
  $('#propAccept').addEventListener('click', acceptProposal);
  $('#propReject').addEventListener('click', () => {
    if (S.proposal?.loading) { S.abort?.abort(); return; }
    S.proposal = null;
    showResult();
  });

  $('#aSave').addEventListener('click', async () => {
    commitEdit();
    const r = cur();
    if (!r) return;
    try {
      const rec = await putDoc({ id: r.docId, title: r.title || docTitle(S.tool, r.ctx), tool: S.tool, prog: r.ctx.prog, subject: r.ctx.subject, date: today(), text: r.text, mode: r.mode, model: r.model, ctx: r.ctx, parentTitle: r.parentTitle });
      r.docId = rec.id;
      r.title = rec.title;
      persistDrafts();
      emit('docs');
      toast('Saved in this browser.');
    } catch {
      toast('This browser blocked saving. Use Copy or Word instead.');
    }
  });
  $('#aCopy').addEventListener('click', async () => {
    commitEdit();
    try { await navigator.clipboard.writeText(currentView().text); toast(S.audience === 'teacher' ? 'Copied the document text.' : `Copied the ${S.audience} version.`); }
    catch { setMode(true); $('#editor').select(); toast('Press Ctrl+C (or Cmd+C) to copy the selected text.'); }
  });
  initExportDialog();
  $('#backToTerm').addEventListener('click', () => { commitEdit(); if (S.termDoc) emit('go', `term/${S.termDoc.termId}`); });
  const exportJob = { view: exportView, fileName: fname, download };
  $('#aDocx').addEventListener('click', () => { commitEdit(); openExport('docx', exportJob); });
  $('#aPdf').addEventListener('click', () => { commitEdit(); openExport('pdf', exportJob); });
}

/** Seed the lesson planner with a demo draft so the first visit shows a real page. */
export function seedFirstDraft() {
  if (S.results[rk('lesson')]) return;
  const c = { ...ensureCtx(), qty: S.qty.lesson || 5 };
  S.results[rk('lesson')] = { text: `${demoFor('lesson', c, null).trimEnd()}\n${stampMarkdown(c)}`, mode: 'demo', ctx: c, date: today() };
}
