// The term set screens: New term (the form), a term (banner, cards, lessons), My terms and More tools.
import { $, el, toast } from '../lib/dom.js';
import { S, prefs, emit, on } from '../state.js';
import { groupNames, subjectsOf, yearsOf, levelsOf, usualExamYear } from '../data/curriculum.js';
import { validateTerm, buildCalendar, fmtDate } from '../lib/term.js';
import { topicsOf, today } from '../lib/text.js';
import { splitSections, joinSections } from '../lib/sections.js';
import { newTerm, withStamp } from '../term/jobs.js';
import { runQueue } from '../term/queue.js';
import { allTerms, getTerm, putTerm, deleteTerm } from '../services/storage.js';
import { generate } from '../services/gemini.js';
import { getKey } from '../services/keyStore.js';
import { runChecks, TOOLS } from '../modules/index.js';
import { getExportOpts, getSchoolLogo, dataUrlBytes, planfolioLogoBytes } from '../services/exportOptions.js';

const BRIEF_KEY = 'pf-term-brief';
const WEEK = { 'sun-thu': 'Sunday to Thursday', 'mon-fri': 'Monday to Friday' };
const live = new Map(); // termId -> the term object being shown or drafted
const running = new Map(); // termId -> AbortController
const deleted = new Set(); // terms deleted this session: a draft still finishing must not save them again
let shown = null; // termId on screen
let waitNote = '';
let privacyCheck = async () => true;
let renaming = false; // the list waits while a name is being typed

// ---------- the form ----------
function opts(id, list, val) {
  const s = $(id);
  s.replaceChildren(...list.map((x) => el('option', x)));
  if (list.includes(val)) s.value = val;
}
const num = (id, lo, hi, d) => { const v = Math.round(Number($(id).value)); return Number.isFinite(v) && v >= lo && v <= hi ? v : d; };
const saved = () => prefs.get(BRIEF_KEY, null) || {};

function fillSelects(b = saved()) {
  const base = { ...S.ctx, ...(b.prog === S.prog ? b : {}) };
  opts('#tGroup', groupNames(S.prog), base.group);
  opts('#tSubject', subjectsOf(S.prog, $('#tGroup').value).filter((x) => x !== 'Other / custom'), base.subject);
  opts('#tYear', yearsOf(S.prog), base.year);
  opts('#tLevel', levelsOf(S.prog, $('#tGroup').value, $('#tSubject').value), base.level);
  $('#tMypVer').classList.toggle('hidden', S.prog !== 'MYP');
  document.querySelectorAll('#termForm .tdp').forEach((n) => n.classList.toggle('hidden', S.prog !== 'DP'));
  if (S.prog === 'DP' && !b.exam) $('#tExam').value = usualExamYear($('#tYear').value) || 2027;
}

function nextDay(from, week) {
  const d = new Date(`${from}T00:00:00Z`);
  const first = week === 'sun-thu' ? 0 : 1;
  while (d.getUTCDay() !== first) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** After a programme switch: new subject, year and level lists, and nothing the teacher typed is lost. */
export function refreshTermSelects() {
  const typed = readTermForm();
  fillSelects({ prog: S.prog }); // subject, year and level from the shared brief for this programme
  calcLine();
  return typed;
}

/** Fill the form from the last term (or the shared brief), with sensible dates the first time. */
export function renderNewTerm(b = saved()) {
  fillSelects(b);
  const base = { ...S.ctx, ...b };
  const week = b.week || 'mon-fri';
  const start = b.start || nextDay(new Date().toISOString().slice(0, 10), week);
  const end = b.end || new Date(Date.parse(`${start}T00:00:00Z`) + 81 * 86400000).toISOString().slice(0, 10);
  $('#tUnit').value = base.unit || '';
  $('#tTopics').value = base.topics || '';
  $('#tClass').value = b.classSize || 24;
  $('#tHours').value = b.hours || 40;
  $('#tStart').value = start;
  $('#tEnd').value = end;
  $('#tPerWeek').value = b.perWeek || 4;
  document.querySelector(`input[name="tWeek"][value="${week}"]`).checked = true;
  $('#tMinutes').value = b.minutes || '';
  $('#tLang').value = base.lang || 'English';
  $('#tNotes').value = b.notes || '';
  if (b.framework) $('#tFramework').value = b.framework;
  if (b.session) $('#tSession').value = b.session;
  if (b.exam) $('#tExam').value = b.exam;
  $('#tStatus').textContent = '';
  calcLine();
}

function readTermForm() {
  const sub = $('#tSubject').value;
  return {
    prog: S.prog,
    group: $('#tGroup').value,
    subject: sub,
    year: $('#tYear').value,
    level: $('#tLevel').value,
    framework: $('#tFramework').value,
    session: $('#tSession').value,
    exam: num('#tExam', 2026, 2035, 2027),
    unit: $('#tUnit').value.trim(),
    topics: $('#tTopics').value.trim(),
    lang: $('#tLang').value.trim() || 'English',
    notes: $('#tNotes').value.trim(),
    calc: S.ctx?.calc || 'Not permitted',
    marks: S.ctx?.marks || 30,
    classSize: num('#tClass', 1, 60, 24),
    hours: Number($('#tHours').value) || 0,
    start: $('#tStart').value,
    end: $('#tEnd').value,
    perWeek: Number($('#tPerWeek').value) || 0,
    week: document.querySelector('input[name="tWeek"]:checked')?.value || 'mon-fri',
    minutes: $('#tMinutes').value ? num('#tMinutes', 15, 240, undefined) : undefined,
  };
}

function problem(b) {
  return validateTerm(b) || (!b.unit && 'Enter the unit name.') || (!topicsOf(b).length && 'Enter at least one topic.') || null;
}

/** One "what you get" card: icon, name, detail. */
function previewCard(kind, letter, name, sub) {
  const card = el('div', null, 'tcard');
  card.dataset.kind = kind;
  const ic = el('span', letter, 'ticon');
  ic.setAttribute('aria-hidden', 'true');
  card.append(ic, el('b', name), el('span', sub, 'tsub'));
  return card;
}

/** The banner, the stats and the "what you get" cards follow the form as the teacher types. */
function calcLine() {
  const b = readTermForm();
  $('#v-new-term').dataset.prog = S.prog;
  $('#ntBanner').dataset.prog = S.prog;
  $('#ntTitle').textContent = b.unit || 'New term';
  $('#ntProg').textContent = `${S.prog} ${String(b.year || '').replace(/^(MYP|DP) /, '')} ${b.subject || ''}${S.prog === 'DP' && b.level ? ` ${b.level}` : ''} · new term set`.replace(/\s+/g, ' ');
  const stat = (n, label) => { const d = el('div'); d.append(el('b', String(n)), el('span', label)); return d; };
  const p = validateTerm(b);
  if (p) {
    $('#tCalc').textContent = p;
    $('#ntWhen').textContent = 'Fill in the term dates to see the whole term';
    $('#ntStats').replaceChildren(stat('–', 'lessons'), stat('–', 'teaching'), stat('–', 'weeks'));
    $('#ntPreview').replaceChildren(
      previewCard('unit', 'U', 'Unit planner', 'Landscape, with the term calendar'),
      previewCard('lesson', 'L', 'Lesson plans', 'Portrait, one for every lesson date'),
      previewCard('formative', 'F', 'Formatives', 'One after each topic, with markschemes'),
      previewCard('summative', 'S', 'Summative', 'In the last lesson, with markscheme'),
    );
    return;
  }
  const c = buildCalendar({ ...b, topics: topicsOf(b) });
  const hours = Math.round((c.totalMinutes / 60) * 10) / 10;
  const forms = c.lessons.filter((l) => l.formative).length;
  $('#tCalc').textContent = `${c.lessons.length} lessons of ${c.minutes} minutes over ${c.weeks} weeks, ${hours} h in all`;
  $('#ntWhen').textContent = `${fmtDate(b.start, 'long')} to ${fmtDate(b.end, 'long')} · ${WEEK[b.week] || ''}`;
  $('#ntStats').replaceChildren(stat(c.lessons.length, 'lessons'), stat(`${hours} h`, 'teaching'), stat(c.weeks, 'weeks'));
  $('#ntPreview').replaceChildren(
    previewCard('unit', 'U', 'Unit planner', 'Landscape, with the term calendar'),
    previewCard('lesson', 'L', `${c.lessons.length} lesson plans`, `Portrait, ${c.minutes} minutes each, dated`),
    previewCard('formative', 'F', forms ? `${forms} ${forms === 1 ? 'formative' : 'formatives'}` : 'No formative', forms ? 'One after each topic, with markschemes' : 'Terms of two weeks or more get one'),
    previewCard('summative', 'S', 'Summative', `In lesson ${c.lessons.length}, ${fmtDate(c.lessons.at(-1).date)}, with markscheme`),
  );
}

async function makeTerm(e) {
  e.preventDefault();
  const b = readTermForm();
  const p = problem(b);
  if (p) { $('#tStatus').textContent = p; return; }
  prefs.set(BRIEF_KEY, b);
  const key = !!getKey();
  if (key && !(await privacyCheck())) { $('#tStatus').textContent = 'Not sent. Nothing left this browser.'; return; }
  const t = newTerm(b);
  t.mode = key ? 'ai' : 'demo';
  t.model = key ? S.model : '';
  live.set(t.id, t);
  try { await putTerm(t); } catch { toast('This browser blocked saving, so the term set will be lost when the tab closes.'); }
  emit('terms');
  emit('go', `term/${t.id}`);
  startDrafting(t);
}

// ---------- drafting ----------
async function startDrafting(t) {
  if (running.has(t.id)) return;
  const ac = new AbortController();
  running.set(t.id, ac);
  waitNote = '';
  renderTerm(t);
  const res = await runQueue(t, {
    mode: t.mode,
    generate: (req) => generate({ model: t.model || S.model, ...req }),
    save: (x) => (deleted.has(x.id) ? null : putTerm(x).catch(() => null)),
    signal: ac.signal,
    onProgress: (x, info) => {
      waitNote = info?.waiting ? `Waiting for Gemini's free limit, about ${Math.round(info.waiting / 1000)} seconds` : '';
      if (shown === x.id) renderTerm(x);
    },
  });
  running.delete(t.id);
  waitNote = '';
  if (shown === t.id) renderTerm(t);
  emit('terms');
  if (res.status === 'done') toast(`${t.title}: every document is drafted.`);
}

// ---------- one term ----------
async function load(id) {
  if (live.has(id)) return live.get(id);
  const t = await getTerm(id).catch(() => null);
  if (t) live.set(id, t);
  return t;
}

const STATUS = { done: 'Ready to review', drafting: 'Writing…', waiting: 'Waiting', failed: 'Failed' };
function groupStatus(docs) {
  const done = docs.filter((d) => d.status === 'done').length;
  if (docs.some((d) => d.status === 'drafting')) return [done, 'Writing…'];
  if (docs.some((d) => d.status === 'failed')) return [done, 'Failed'];
  if (done === docs.length) return [done, 'Done'];
  return [done, done ? `${done} of ${docs.length}` : 'Waiting'];
}

function checkDot(d) {
  if (d.status !== 'done' || !d.text) return null;
  const bad = runChecks(d.kind, withStamp(d.text, d.ctx), d.ctx).filter(([ok]) => !ok).length;
  const s = el('span', bad ? `${bad} ${bad === 1 ? 'check' : 'checks'} failed` : '', `lcheck ${bad ? 'bad' : 'ok'}`);
  if (!bad) s.setAttribute('aria-label', 'Checks passed');
  return s;
}

function docButton(t, d, cls, kids) {
  const b = el('button', null, cls);
  b.type = 'button';
  b.dataset.doc = d.id;
  b.append(...kids.filter(Boolean));
  b.addEventListener('click', () => emit('go', `term/${t.id}/${d.id}`));
  return b;
}

function typeCard(t, kind, letter, name, sub, docs) {
  const [done, word] = groupStatus(docs);
  const card = el('div', null, `tcard${word === 'Writing…' ? ' busy' : ''}`);
  card.dataset.kind = kind;
  const ic = el('span', letter, 'ticon');
  ic.setAttribute('aria-hidden', 'true');
  const bar = el('div', null, 'tbar');
  const fill = el('i');
  fill.style.width = `${Math.round((done / Math.max(1, docs.length)) * 100)}%`;
  if (done === docs.length) fill.classList.add('full');
  bar.append(fill);
  const prog = el('div', null, 'tprog');
  prog.append(bar, el('span', word));
  card.append(ic, el('b', name), el('span', sub, 'tsub'), prog);
  if (kind !== 'lesson') {
    const links = el('div', null, 'tlinks');
    docs.forEach((d) => links.append(docButton(t, d, 'tlink', [el('span', kind === 'formative' ? `Formative ${d.n}` : 'Open')])));
    card.append(links);
  }
  return card;
}

export async function openTerm(id) {
  shown = id;
  const t = await load(id);
  if (!t) {
    $('#tbTitle').textContent = 'This term set is not in this browser';
    ['#tbProg', '#tbWhen', '#tbNote'].forEach((s) => { $(s).textContent = ''; });
    ['#tbStats', '#tbChips', '#tbTypes', '#tbLessons'].forEach((s) => $(s).replaceChildren());
    return null;
  }
  renderTerm(t);
  if (t.status === 'drafting' && !running.has(t.id)) startDrafting(t);
  return t;
}

export function renderTerm(t) {
  if (shown !== t.id) return;
  const b = t.brief, c = t.calendar;
  $('#v-term').dataset.prog = t.prog;
  $('#tbBanner').dataset.prog = t.prog;
  $('#tbProg').textContent = `${t.prog} ${String(b.year || '').replace(/^(MYP|DP) /, '')} ${b.subject}${t.prog === 'DP' && b.level ? ` ${b.level}` : ''} · term set`;
  $('#tbTitle').textContent = t.title;
  $('#tbWhen').textContent = `${fmtDate(b.start, 'long')} to ${fmtDate(b.end, 'long')} · ${WEEK[b.week] || ''}`;
  const stat = (n, label) => { const d = el('div'); d.append(el('b', String(n)), el('span', label)); return d; };
  $('#tbStats').replaceChildren(stat(c.lessons.length, 'lessons'), stat(`${Math.round((c.totalMinutes / 60) * 10) / 10} h`, 'teaching'), stat(b.classSize, 'students'));

  const chip = (s) => el('span', s, 'pchip');
  const edit = el('button', 'Edit the brief', 'linkbtn');
  edit.type = 'button';
  edit.addEventListener('click', () => { prefs.set(BRIEF_KEY, b); emit('go', 'new-term'); });
  $('#tbChips').replaceChildren(chip(`${b.perWeek} lessons a week`), chip(`${c.minutes} min each`), chip([...new Set(c.lessons.map((l) => l.topic))].join(' · ')), edit);

  const busy = running.has(t.id);
  const left = t.docs.some((d) => d.status !== 'done' && !d.edited);
  $('#tbStop').classList.toggle('hidden', !busy);
  $('#tbContinue').classList.toggle('hidden', busy || !left);
  $('#tbNote').textContent = busy
    ? (waitNote || `Drafting with ${t.mode === 'ai' ? 'Gemini' : 'demo templates'}. Documents appear as they are ready; you can open any that is done.`)
    : t.note || (left ? 'Drafting stopped. Continue drafting to finish the term set.' : `${t.mode === 'ai' ? 'AI drafts' : 'Demo templates'}. Open each document to check and edit it, then download everything.`);

  const of = (k) => t.docs.filter((d) => d.kind === k).sort((x, y) => x.n - y.n);
  const lessons = of('lesson'), forms = of('formative');
  $('#tbTypes').replaceChildren(
    typeCard(t, 'unit', 'U', 'Unit planner', 'Landscape', of('unit')),
    typeCard(t, 'lesson', 'L', `${lessons.length} lesson plans`, 'Portrait, dated', lessons),
    ...(forms.length ? [typeCard(t, 'formative', 'F', `${forms.length} ${forms.length === 1 ? 'formative' : 'formatives'}`, 'With markschemes', forms)] : []),
    typeCard(t, 'summative', 'S', 'Summative', 'With markscheme', of('summative')),
  );

  $('#tbLessons').replaceChildren(...lessons.map((d, i) => {
    const l = d.lesson || {};
    const word = d.edited ? 'Edited' : STATUS[d.status];
    const top = el('span', null, 'ltop');
    top.append(el('span', `Lesson ${d.n}`), el('span', fmtDate(d.date)));
    const foot = el('span', null, 'lfoot');
    foot.append(el('span', `${c.minutes} min`), el('span', word, `lstatus s-${d.edited ? 'edited' : d.status}`));
    const tag = l.summative ? el('span', 'Summative', 'ltag sum') : l.formative ? el('span', `Formative ${l.formative}`, 'ltag form') : null;
    const btn = docButton(t, d, `lcard s-${d.status}`, [top, el('b', l.topic || d.title), tag, foot, checkDot(d)]);
    btn.style.animationDelay = `${Math.min(i, 24) * 30}ms`;
    btn.setAttribute('aria-label', `Lesson ${d.n}, ${fmtDate(d.date, 'long')}: ${l.topic || ''}. ${word}`);
    return btn;
  }));
  $('#tbDownload').disabled = !t.docs.some((d) => d.status === 'done');
}

async function downloadAll() {
  const t = live.get(shown);
  if (!t) return;
  const btn = $('#tbDownload');
  btn.disabled = true;
  try {
    const [{ termZip, zipName }, o] = [await import('../term/zip.js'), getExportOpts()];
    const school = getSchoolLogo();
    const zip = await termZip(t, {
      paper: o.paper, schoolName: o.schoolName,
      schoolLogo: school ? { data: dataUrlBytes(school.src), w: school.w, h: school.h } : null,
      planfolioLogo: o.planfolioLogo ? await planfolioLogoBytes().catch(() => null) : null,
    });
    const a = el('a');
    const u = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }));
    a.href = u; a.download = zipName(t);
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 3000);
    toast(t.docs.every((d) => d.status === 'done') ? 'Term set downloaded.' : 'Downloaded. Documents not drafted yet are marked in the files.');
  } catch (e) {
    toast('The files could not be made. Open a document and use Word instead.');
    console.error(e);
  } finally { btn.disabled = false; }
}

// ---------- a document of the term, in the shared workspace ----------
const stripStamp = (text) => joinSections(splitSections(text).filter((s) => !/^Curriculum record/i.test(s.title))).trim();

/** Load a term document into the tool workspace. Returns the doc, or null. */
export async function openTermDoc(id, docId) {
  const t = await load(id);
  const d = t?.docs.find((x) => x.id === docId);
  if (!t || !d) return null;
  S.termDoc = { termId: id, docId, title: d.title, label: `${t.title} · ${fmtDate(t.brief.start)} – ${fmtDate(t.brief.end)}` };
  S.tool = d.kind;
  const key = `term:${id}:${docId}`;
  const r = S.results[key];
  if (!r || r.base !== d.text) {
    S.results[key] = { text: d.text ? withStamp(d.text, d.ctx) : `# ${d.title}\n\n_Not drafted yet. Continue drafting on the term page._\n`, mode: t.mode, model: t.model, ctx: d.ctx, date: today(), title: d.title, base: d.text };
  }
  return d;
}

async function keepEdit({ termId, docId, text }) {
  const t = await load(termId);
  const d = t?.docs.find((x) => x.id === docId);
  if (!d || deleted.has(termId)) return;
  const body = stripStamp(text);
  if (!body || /^# .*\n+_Not drafted yet/.test(body) || body === String(d.text).trim()) return;
  d.text = body;
  d.edited = true;
  d.status = 'done';
  const r = S.results[`term:${termId}:${docId}`];
  if (r) r.base = d.text;
  // Saved at once: edits arrive only when the teacher leaves the editor or accepts a change.
  try { await putTerm(t); emit('terms'); } catch { toast('This browser blocked saving the edit.'); }
}

// ---------- My terms ----------
export async function renderTerms() {
  if (renaming) return;
  let ts = [];
  try { ts = await allTerms(); } catch { /* storage blocked */ }
  if (renaming) return; // a rename started while the list was loading: keep its input
  const list = $('#termList');
  if (!ts.length) { list.replaceChildren(el('p', 'No term sets yet. Make one from New term.', 'empty')); return; }
  list.replaceChildren(...ts.map((t) => {
    const row = el('div', null, 'trow');
    row.dataset.prog = t.prog;
    const info = el('div', null, 'tinfo');
    const done = t.docs.filter((d) => d.status === 'done').length;
    const bar = el('div', null, 'tbar');
    const fill = el('i');
    fill.style.width = `${Math.round((done / Math.max(1, t.docs.length)) * 100)}%`;
    if (done === t.docs.length) fill.classList.add('full');
    bar.append(fill);
    info.append(el('b', t.title), el('span', `${t.prog} · ${t.brief?.subject || ''} · ${t.brief?.start ? `${fmtDate(t.brief.start)} – ${fmtDate(t.brief.end)}` : ''}`, 'psub'), bar, el('span', `${done} of ${t.docs.length} documents drafted`, 'psub'));
    const acts = el('div', null, 'acts gap-8');
    const btn = (label, aria, fn, cls = 'ghost') => { const b = el('button', label, cls); b.type = 'button'; b.setAttribute('aria-label', `${aria} ${t.title}`); b.addEventListener('click', fn); return b; };
    acts.append(
      btn('Open', 'Open', () => emit('go', `term/${t.id}`)),
      btn('Rename', 'Rename', () => startRename(row, t)),
      btn('Duplicate', 'Duplicate', async () => {
        const copy = { ...JSON.parse(JSON.stringify(t)), id: `term-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, title: `${t.title} (copy)` };
        await putTerm(copy); emit('terms'); renderTerms();
      }),
      btn('Delete', 'Delete', async () => {
        if (!window.confirm(`Delete the term set "${t.title}" from this browser?`)) return;
        deleted.add(t.id);
        running.get(t.id)?.abort();
        live.delete(t.id);
        await deleteTerm(t.id); emit('terms'); renderTerms();
      }),
    );
    row.append(info, acts);
    return row;
  }));
}

function startRename(row, t) {
  renaming = true;
  const box = el('div', null, 'rename');
  const input = el('input');
  input.value = t.title;
  input.maxLength = 200;
  input.setAttribute('aria-label', 'New name');
  box.append(input);
  row.querySelector('.tinfo b').replaceWith(box);
  input.focus();
  input.select();
  let done = false;
  const finish = async (ok) => {
    if (done) return;
    done = true;
    renaming = false;
    const name = input.value.trim();
    if (ok && name) {
      const live1 = live.get(t.id) || t;
      live1.title = name;
      await putTerm(live1);
      emit('terms');
    }
    renderTerms();
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') finish(true); if (e.key === 'Escape') finish(false); });
  input.addEventListener('blur', () => finish(true));
}

export async function termCount() {
  try { return (await allTerms()).length; } catch { return 0; }
}

// ---------- More tools ----------
function renderTools() {
  const g = $('#toolGrid');
  const groups = [...new Set(TOOLS.map((t) => t.group))];
  const card = (hash, name, desc, extra) => {
    const c = el('div', null, 'toolcard');
    const b = el('button', name);
    b.type = 'button';
    b.dataset.go = hash;
    c.append(b);
    if (extra) c.append(extra);
    c.append(el('p', desc, 'psub'));
    return c;
  };
  const count = el('span', '0', 'count');
  count.id = 'docCount';
  count.setAttribute('aria-label', 'saved documents');
  g.replaceChildren(...groups.map((name) => {
    const sec = el('section', null, 'toolgroup');
    sec.append(el('h2', name, 'ptitle'), ...TOOLS.filter((t) => t.group === name).map((t) => card(t.hash, t.name, t.desc)));
    return sec;
  }), (() => {
    const sec = el('section', null, 'toolgroup');
    sec.append(el('h2', 'Workspace', 'ptitle'), card('saved-documents', 'Saved documents', 'Single documents saved in this browser, and backups', count), card('curriculum', 'Curriculum resources', 'Syllabus changes, MYP criteria and official sources'));
    return sec;
  })());
}

export function initTerms({ privacy } = {}) {
  if (privacy) privacyCheck = privacy;
  $('#termForm').addEventListener('submit', makeTerm);
  $('#tGroup').addEventListener('change', () => { opts('#tSubject', subjectsOf(S.prog, $('#tGroup').value).filter((x) => x !== 'Other / custom')); opts('#tLevel', levelsOf(S.prog, $('#tGroup').value, $('#tSubject').value)); });
  $('#tSubject').addEventListener('change', () => opts('#tLevel', levelsOf(S.prog, $('#tGroup').value, $('#tSubject').value)));
  $('#tYear').addEventListener('change', () => { if (S.prog === 'DP') $('#tExam').value = usualExamYear($('#tYear').value) || $('#tExam').value; });
  $('#termForm').addEventListener('input', calcLine);
  $('#termForm').addEventListener('change', calcLine);
  $('#tbStop').addEventListener('click', () => running.get(shown)?.abort());
  $('#tbContinue').addEventListener('click', async () => {
    const t = live.get(shown);
    if (!t) return;
    const key = !!getKey();
    if (t.mode === 'ai' && !key) { toast('Add your Gemini key in AI connection to continue drafting.'); return; }
    if (t.mode === 'ai' && !(await privacyCheck())) return;
    startDrafting(t);
  });
  $('#tbDownload').addEventListener('click', downloadAll);
  on('termdoc', keepEdit);
  renderTools();
}
