// The Resource Hub (#resources), one resource (#resource/<id>) and the Related resources panel in the workspace.
// Discovery runs on the bundled registry, so it works offline and in demo mode. External links open the provider's
// site in a new tab; nothing is fetched, proxied or copied. Bookmarks and collections stay in this browser.
import { $, $$, el, toast } from '../lib/dom.js';
import { render } from '../lib/markdown.js';
import { S, prefs, emit } from '../state.js';
import { T } from '../modules/index.js';
import { resolveVersion } from '../data/curriculum.js';
import {
  ACTIVE, OBJECTIVES, MODULE_OBJECTIVE, ACCESS, PENDING_COUNT, RESOURCES_CHECKED, categoryById, objectiveById,
  sourceLabel, providerName, urlOf, hostOf, libraryText, resourceById, searchResources, recommend, fallbackFor,
  categoryCounts, filterOptions, tidyFilters,
} from '../data/resources.js';
import {
  loadState, saveState, toggleBookmark, isBookmarked, addRecent, clearRecent, createCollection, renameCollection,
  deleteCollection, addToCollection, removeFromCollection,
} from '../services/resourceStore.js';
import { allDocs } from '../services/storage.js';
import { readCtx, saveCtx } from './brief.js';
import { docRow } from './saved.js';
import { APP } from '../config.js';

const HUB_KEY = 'pf-hub';
let mine = loadState();
let hub = { tab: 'discover', layout: 'grid', filters: { prog: S.prog }, ...prefs.get(HUB_KEY, {}) };
let back = null; // { hash, label } when the Hub was opened from a planning page
let rel = { ctx: null, module: null }; // what the Related resources panel was last shown for

const persistHub = () => prefs.set(HUB_KEY, { tab: hub.tab, layout: hub.layout, filters: hub.filters });
/** Read My resources again, after a backup import changed it. */
export function reloadMine() { mine = loadState(); }
function persistMine() {
  if (!saveState(mine)) toast('This browser blocked saving, so bookmarks last only until the tab closes.');
  $('#hubMineCount').textContent = String(mine.bookmarks.length);
}

/** Hub filters taken from the planning brief, so nothing is typed twice. */
function fromBrief(ctx, objective = hub.filters.objective) {
  const c = ctx || S.ctx || {};
  return tidyFilters({
    prog: S.prog, group: c.group, subject: c.subject, year: c.year, level: c.level,
    unit: c.unit || '', topics: c.topics || '', session: c.session, exam: c.exam, objective, brief: true,
  });
}

// ---------- cards ----------
const labelOf = (r) => (r.sourceType === 'planfolio_original' ? `${sourceLabel(r.sourceType)} · Draft for teacher review` : sourceLabel(r.sourceType));
const levelText = (r) => [r.years.length && r.years.length < 5 ? r.years.join(', ') : r.programmes.join(' and '), r.levels.join(', '), r.criteria.length ? `Criteria ${r.criteria.join(', ')}` : ''].filter(Boolean).join(' · ');

function openLink(r, text, cls = 'ghost linkghost') {
  const u = urlOf(r);
  if (!u) return null;
  const a = el('a', text || `Open on ${hostOf(u)}`, cls);
  a.href = u;
  a.target = '_blank';
  a.rel = 'noopener noreferrer external';
  a.referrerPolicy = 'no-referrer';
  a.dataset.ext = r.id;
  a.append(el('span', ' (opens in a new tab)', 'visually-hidden'));
  return a;
}

function bookmarkBtn(r) {
  const b = el('button', null, 'ghost bm');
  b.type = 'button';
  b.dataset.bm = r.id;
  const sync = () => {
    const on = isBookmarked(mine, r.id);
    b.textContent = on ? 'Bookmarked' : 'Bookmark';
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', `${on ? 'Remove bookmark for' : 'Bookmark'} ${r.title}`);
  };
  sync();
  b.addEventListener('click', () => {
    mine = toggleBookmark(mine, r.id);
    persistMine();
    $$(`[data-bm="${r.id}"]`).forEach((x) => x.dispatchEvent(new Event('pf-sync')));
    toast(isBookmarked(mine, r.id) ? 'Bookmarked. Find it in My resources.' : 'Bookmark removed.');
    if (hub.tab === 'mine' && S.view === 'resources') renderMine();
  });
  b.addEventListener('pf-sync', sync);
  return b;
}

function collectionPicker(item, title) {
  if (!mine.collections.length) return null;
  const s = el('select', null, 'colpick');
  s.setAttribute('aria-label', `Add ${title} to a collection`);
  s.append(el('option', 'Add to collection'), ...mine.collections.map((c) => { const o = el('option', c.name); o.value = c.id; return o; }));
  s.options[0].value = '';
  s.addEventListener('change', () => {
    if (!s.value) return;
    const c = mine.collections.find((x) => x.id === s.value);
    mine = addToCollection(mine, s.value, item);
    persistMine();
    toast(`Added to ${c?.name || 'the collection'}.`);
    s.value = '';
  });
  return s;
}

/** One resource as a card: what it is, who provides it, how to get in, why it is here, and what to do with it. */
export function resourceCard(x, { compact = false } = {}) {
  const r = x.r || x;
  const card = el('article', null, `rcard${compact ? ' compact' : ''}`);
  card.dataset.source = r.sourceType;
  card.dataset.id = r.id;
  const top = el('div', null, 'rtop');
  top.append(el('span', labelOf(r), 'rsrc'), el('span', ACCESS[r.access], 'racc'));
  const h = el('h3', r.title);
  const meta = el('p', [providerName(r), r.categories.map((c) => categoryById(c)?.label).join(', '), levelText(r)].filter(Boolean).join(' · '), 'rmeta');
  card.append(top, h);
  if (!compact) card.append(el('p', r.description, 'rdesc'));
  card.append(meta);
  if (x.why?.length) {
    const why = el('p', null, 'rwhy');
    why.append(el('span', 'Why: ', 'visually-hidden'), document.createTextNode(x.why.slice(0, 3).join(' · ')));
    card.append(why);
  }
  const acts = el('div', null, 'racts');
  if (r.internal) {
    const v = el('button', 'View', 'btn');
    v.type = 'button';
    v.dataset.go = `resource/${r.id}`;
    v.setAttribute('aria-label', `View ${r.title}`);
    acts.append(v);
  } else {
    const a = openLink(r);
    if (a) acts.append(a);
  }
  acts.append(bookmarkBtn(r));
  if (!compact) { const p = collectionPicker({ kind: 'resource', id: r.id }, r.title); if (p) acts.append(p); }
  card.append(acts);
  return card;
}

// ---------- Discover ----------
function opts(sel, list, val, all) {
  const s = $(sel);
  const items = list.map((o) => (typeof o === 'string' ? { id: o, label: o } : o));
  s.replaceChildren(...(all ? [el('option', all)] : []), ...items.map((o) => { const op = el('option', o.label); op.value = o.id; return op; }));
  if (all) s.options[0].value = '';
  s.value = items.some((o) => o.id === val) ? val : (all ? '' : items[0]?.id || '');
}

function fillFilters() {
  const f = hub.filters;
  const o = filterOptions(f);
  opts('#hubObjective', OBJECTIVES.map((x) => ({ id: x.id, label: x.label })), f.objective);
  opts('#hubGroup', o.groups, f.group, 'All subject groups');
  opts('#hubSubject', o.subjects, f.subject, o.group ? 'All subjects in this group' : 'Choose a group first');
  $('#hubSubject').disabled = !o.group;
  opts('#hubYear', o.years, f.year, 'All years');
  $('#hubLevelWrap').classList.toggle('hidden', !o.levels.length);
  opts('#hubLevel', o.levels, f.level, 'All levels');
  opts('#hubCategory', o.categories.map((c) => ({ id: c.id, label: c.label })), f.category, 'All categories');
  opts('#hubSource', o.sources, f.source, 'All sources');
  opts('#hubAccess', o.access, f.access, 'Any access');
  $('#hubLangWrap').classList.toggle('hidden', !o.languages.length);
  opts('#hubLang', o.languages, f.language, 'All languages');
  $('#hubCrit').classList.toggle('hidden', !o.criteria.length);
  $('#hubCritList').replaceChildren(...o.criteria.map((c) => {
    const l = el('label', null, 'check');
    const i = el('input');
    i.type = 'checkbox';
    i.value = c.id;
    i.checked = (f.criteria || []).includes(c.id);
    l.append(i, document.createTextNode(`${c.id} ${c.title}`));
    return l;
  }));
  $('#hubQ').value = f.q || '';
}

function readFilters() {
  const prev = hub.filters;
  return tidyFilters({
    ...prev,
    prog: S.prog,
    q: $('#hubQ').value.trim(),
    objective: $('#hubObjective').value,
    group: $('#hubGroup').value,
    subject: $('#hubGroup').value === prev.group ? $('#hubSubject').value : '',
    year: $('#hubYear').value,
    level: $('#hubLevel').value,
    category: $('#hubCategory').value,
    source: $('#hubSource').value,
    access: $('#hubAccess').value,
    language: $('#hubLang').value,
    criteria: $$('#hubCritList input:checked').map((i) => i.value),
  });
}

function contextLine(f) {
  if (!f.brief) return 'Not using your planning brief. Choose Match my planning brief to rank for what you are planning.';
  const bits = [f.prog, f.subject || f.group, f.year, f.level && f.level !== 'Not applicable' ? f.level : '', f.unit ? `unit “${f.unit}” from your brief` : ''].filter(Boolean);
  let line = `Ranked for ${bits.join(' · ')}.`;
  if (f.prog === 'DP' && f.subject) line += ` Syllabus: ${resolveVersion({ prog: 'DP', group: f.group, subject: f.subject, year: f.year, session: f.session, exam: f.exam }).label}.`;
  return line;
}

function emptyState(f) {
  const box = el('div', null, 'hubempty');
  const cat = categoryById(f.category);
  box.append(el('h3', cat ? `Nothing approved in ${cat.label.toLowerCase()} for this selection yet` : 'No approved resources match these filters'));
  box.append(el('p', `${APP.name} lists only resources it has reviewed, so some searches come back empty. ${cat ? cat.route : 'Try fewer filters or a shorter search.'}`, 'psub'));
  const acts = el('div', null, 'acts gap-8 mt-12');
  const btn = (label, fn) => { const b = el('button', label, 'ghost'); b.type = 'button'; b.addEventListener('click', fn); acts.append(b); };
  if (f.q) btn('Clear the search', () => { hub.filters = { ...hub.filters, q: '' }; renderHub(); });
  btn('Reset filters', resetFilters);
  box.append(acts);
  const fb = fallbackFor(f.prog);
  if (fb.length) {
    box.append(el('h3', 'Official starting points', 'mt-20'));
    const g = el('div', null, 'rgrid mt-8');
    g.append(...fb.map((r) => resourceCard({ r, why: ['Official starting point'] }, { compact: true })));
    box.append(g);
  }
  return box;
}

function renderDiscover() {
  fillFilters();
  const f = hub.filters;
  $('#hubContext').textContent = contextLine(f);
  const results = searchResources({ ...f, module: null });
  const n = results.length;
  $('#hubCount').textContent = n ? `${n} resource${n === 1 ? '' : 's'}, most relevant first` : 'No resources';
  const box = $('#hubResults');
  box.classList.toggle('list', hub.layout === 'list');
  $$('[data-layout]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layout === hub.layout)));
  box.replaceChildren(...(n ? results.map((x) => resourceCard(x)) : [emptyState(f)]));
  $('#hubPending').textContent = `${ACTIVE.length} reviewed resources, registry checked ${RESOURCES_CHECKED}.${PENDING_COUNT ? ` ${PENDING_COUNT} more sources are waiting for review and are not shown.` : ''} ${APP.name} is independent of the IB and of every provider listed.`;
}

function resetFilters() {
  hub.filters = tidyFilters({ prog: S.prog, objective: 'explore' });
  persistHub();
  renderHub();
  $('#hubQ').focus();
}

// ---------- Browse ----------
function renderBrowse() {
  const counts = categoryCounts(S.prog);
  $('#hubCats').replaceChildren(...filterOptions({ prog: S.prog }).categories.map((c) => {
    const b = el('button', null, 'cattile');
    b.type = 'button';
    const n = counts[c.id];
    b.append(el('b', c.label), el('span', n ? `${n} resource${n === 1 ? '' : 's'}` : 'Nothing approved yet', n ? 'psub' : 'psub none'));
    b.setAttribute('aria-label', `${c.label}: ${n ? `${n} resources` : 'nothing approved yet'}`);
    b.addEventListener('click', () => {
      hub.filters = tidyFilters({ ...hub.filters, category: c.id });
      setTab('discover');
      $('#hubCategory').focus();
    });
    return b;
  }));
}

// ---------- My resources ----------
const has = (q, ...xs) => !q || xs.join(' ').toLowerCase().includes(q);

function startRenameCollection(card, c) {
  const box = el('div', null, 'rename');
  const input = el('input');
  input.value = c.name;
  input.maxLength = 120;
  input.setAttribute('aria-label', 'New collection name');
  const ok = el('button', 'Save name', 'ghost');
  ok.type = 'button';
  const done = (save) => { if (save) { mine = renameCollection(mine, c.id, input.value); persistMine(); } renderMine(); };
  ok.addEventListener('click', () => done(true));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); done(true); }
    if (e.key === 'Escape') { e.preventDefault(); done(false); }
  });
  box.append(input, ok);
  card.querySelector('.colhead b').replaceWith(box);
  input.focus();
  input.select();
}

function collectionCard(c, docs) {
  const card = el('section', null, 'colcard');
  card.setAttribute('aria-label', `Collection ${c.name}`);
  const head = el('div', null, 'colhead');
  const info = el('div', null, 'tinfo');
  info.append(el('b', c.name), el('span', [c.subject, c.unit, c.year, `${c.items.length} item${c.items.length === 1 ? '' : 's'}`].filter(Boolean).join(' · '), 'psub'));
  const acts = el('div', null, 'acts');
  const btn = (label, aria, fn) => { const b = el('button', label); b.type = 'button'; b.setAttribute('aria-label', `${aria} ${c.name}`); b.addEventListener('click', fn); acts.append(b); };
  btn('Rename', 'Rename collection', () => startRenameCollection(card, c));
  btn('Delete', 'Delete collection', () => {
    if (!window.confirm(`Delete the collection "${c.name}"? The resources and documents in it are not deleted.`)) return;
    mine = deleteCollection(mine, c.id);
    persistMine();
    renderMine();
    toast('Collection deleted.');
  });
  head.append(info, acts);
  card.append(head);
  const L = el('div', null, 'list');
  if (!c.items.length) L.append(el('p', 'Empty. Use Add to collection on any resource card or saved document.', 'psub'));
  for (const it of c.items) {
    const row = el('div', null, 'row');
    const r = it.kind === 'resource' ? resourceById(it.id) : null;
    const d = it.kind === 'doc' ? docs.find((x) => x.id === it.id) : null;
    const title = r?.title || d?.title || (it.kind === 'doc' ? 'Saved document no longer in this browser' : 'Resource no longer listed');
    const t = el('div');
    t.append(el('span', title), el('div', r ? `${providerName(r)} · ${sourceLabel(r.sourceType)}` : d ? `Saved document · ${d.prog} · ${d.subject}` : 'Remove it, or restore it from a backup', 'psub'));
    const a = el('div', null, 'acts');
    if (r?.internal) { const v = el('button', 'View'); v.type = 'button'; v.dataset.go = `resource/${r.id}`; v.setAttribute('aria-label', `View ${title}`); a.append(v); }
    else if (r) { const l = openLink(r, 'Open', ''); if (l) a.append(l); }
    if (d) { const o = docRow(d, false).querySelector('.acts button'); if (o) a.append(o); }
    const rm = el('button', 'Remove');
    rm.type = 'button';
    rm.setAttribute('aria-label', `Remove ${title} from ${c.name}`);
    rm.addEventListener('click', () => { mine = removeFromCollection(mine, c.id, it); persistMine(); renderMine(); });
    a.append(rm);
    row.append(t, a);
    L.append(row);
  }
  card.append(L);
  return card;
}

async function renderMine() {
  const q = $('#mineQ').value.trim().toLowerCase();
  const pick = (r) => r && has(q, r.title, r.description, providerName(r), r.topics.join(' '), r.subjects.join(' '));
  const bms = mine.bookmarks.map((b) => resourceById(b.id)).filter(pick);
  $('#mineBookmarks').replaceChildren(...(bms.length ? bms.map((r) => resourceCard({ r })) : [el('p', mine.bookmarks.length ? 'No bookmarks match this search.' : 'No bookmarks yet. Press Bookmark on any resource to keep it here.', 'psub')]));

  const rec = mine.recent.map((x) => ({ x, r: resourceById(x.id) })).filter(({ r }) => pick(r));
  $('#mineClearRecent').classList.toggle('hidden', !mine.recent.length);
  $('#mineRecent').replaceChildren(...(rec.length ? rec.map(({ x, r }) => {
    const row = el('div', null, 'row');
    const t = el('div');
    t.append(el('span', r.title), el('div', `${providerName(r)} · viewed ${new Date(x.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, 'psub'));
    const a = el('div', null, 'acts');
    if (r.internal) { const v = el('button', 'View'); v.type = 'button'; v.dataset.go = `resource/${r.id}`; v.setAttribute('aria-label', `View ${r.title}`); a.append(v); }
    else { const l = openLink(r, 'Open', ''); if (l) a.append(l); }
    row.append(t, a);
    return row;
  }) : [el('p', mine.recent.length ? 'Nothing recent matches this search.' : 'Resources you open appear here.', 'psub')]));

  const D = $('#mineDocs');
  D.replaceChildren(el('p', 'Loading saved documents…', 'psub'));
  let docs = [], blocked = false;
  try { docs = await allDocs(); } catch { blocked = true; }
  const cols = mine.collections.filter((c) => has(q, c.name, c.subject, c.unit, c.year));
  $('#mineCollections').replaceChildren(...(cols.length ? cols.map((c) => collectionCard(c, docs)) : [el('p', mine.collections.length ? 'No collections match this search.' : 'No collections yet. Group resources and saved documents by subject, unit and academic year.', 'psub')]));
  const shown = docs.filter((d) => has(q, d.title, d.subject, d.prog));
  if (blocked) D.replaceChildren(el('p', 'This browser blocks local storage, so saved documents cannot be shown here.', 'psub'));
  else if (!docs.length) D.replaceChildren(el('p', 'Nothing saved yet. Generate a draft in any tool and press Save.', 'psub'));
  else if (!shown.length) D.replaceChildren(el('p', 'No saved documents match this search.', 'psub'));
  else {
    D.replaceChildren(...shown.map((d) => {
      const row = docRow(d, false);
      const p = collectionPicker({ kind: 'doc', id: d.id }, d.title);
      if (p) row.querySelector('.acts').append(p);
      return row;
    }));
  }
}

// ---------- the Hub ----------
function setTab(tab) {
  hub.tab = ['discover', 'browse', 'mine'].includes(tab) ? tab : 'discover';
  persistHub();
  renderHub();
}

/** Draw the Hub for the current programme. Called by the router and after a programme switch. */
export function renderHub() {
  if (!hub.filters.objective) hub.filters = fromBrief(S.ctx, 'explore'); // first visit: start from the planning brief
  if (hub.filters.prog !== S.prog) hub.filters = hub.filters.brief ? fromBrief() : tidyFilters({ ...hub.filters, prog: S.prog });
  hub.filters = tidyFilters(hub.filters);
  $$('#hubTabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hubtab === hub.tab)));
  $('#hubDiscover').classList.toggle('hidden', hub.tab !== 'discover');
  $('#hubBrowse').classList.toggle('hidden', hub.tab !== 'browse');
  $('#hubMine').classList.toggle('hidden', hub.tab !== 'mine');
  $('#hubBack').classList.toggle('hidden', !back);
  if (back) $('#hubBack').textContent = back.label;
  $('#hubMineCount').textContent = String(mine.bookmarks.length);
  if (hub.tab === 'discover') renderDiscover();
  if (hub.tab === 'browse') renderBrowse();
  if (hub.tab === 'mine') renderMine();
  persistHub();
}

/** Open the Hub with the planning context already filled in, and a way back to the page it came from. */
function openHubFrom({ ctx, module, hash, label }) {
  back = hash ? { hash, label } : null;
  hub.tab = 'discover';
  hub.filters = fromBrief(ctx, MODULE_OBJECTIVE[module] || 'explore');
  persistHub();
  emit('go', 'resources');
}

// ---------- one resource ----------
/** Show one resource. Returns its title for the page heading, or null when it is not (or no longer) listed. */
export function renderResource(id) {
  const r = resourceById(id);
  if (!r) return null;
  mine = addRecent(mine, r.id);
  persistMine();
  $('#rvLabel').textContent = `${labelOf(r)} · ${ACCESS[r.access]}`;
  $('#rvTitle').textContent = r.title;
  $('#rvDesc').textContent = r.description;
  const facts = [providerName(r), r.categories.map((c) => categoryById(c)?.label).join(', '), levelText(r), r.subjects.join(', '), r.firstAssessment ? `First assessment ${r.firstAssessment}` : '', r.lastVerified ? `Reviewed ${r.lastVerified}` : ''].filter(Boolean);
  $('#rvMeta').textContent = facts.join(' · ');
  const acts = $('#rvActs');
  acts.replaceChildren();
  const toHub = el('button', back ? back.label : 'Back to the Resource Hub', 'ghost tall');
  toHub.type = 'button';
  toHub.addEventListener('click', () => emit('go', 'resources'));
  acts.append(toHub, bookmarkBtn(r));
  const text = libraryText(r);
  $('#rvSheet').classList.toggle('hidden', !text);
  $('#rvExternal').classList.toggle('hidden', !!text);
  if (text) {
    if (r.generator) {
      const t = T(r.generator);
      const use = el('button', `Use with ${t.name}`, 'btn');
      use.type = 'button';
      use.addEventListener('click', () => {
        S.pending = { tool: 'resource', text, title: r.title };
        toast(`${t.name} will build on "${r.title}". Check the brief, then generate.`);
        emit('go', t.hash);
      });
      acts.append(use);
    }
    const copy = el('button', 'Copy text', 'ghost tall');
    copy.type = 'button';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); toast('Copied the resource text.'); } catch { toast('This browser blocked copying. Select the text on the page instead.'); }
    });
    acts.append(copy);
    render(text, $('#rvDoc'));
  } else {
    const p = $('#rvExternal');
    const link = openLink(r, null, 'btn linkghost');
    p.replaceChildren(
      el('h2', `About this ${r.sourceType === 'official' ? 'official source' : 'provider'}`, 'ptitle'),
      el('p', `${providerName(r)} hosts this resource on its own site. ${APP.name} links to it and does not copy, host or proxy any of it.${r.access !== 'open' ? ` ${ACCESS[r.access]}: you may need to sign in or pay on the provider's site.` : ''}`, 'mt-8 muted'),
      el('p', `Terms: ${r.licence}`, 'mt-8 psub'),
      el('p', r.checkNote, 'mt-8 psub'),
    );
    if (link) { const w = el('p', null, 'mt-16'); w.append(link); p.append(w); }
  }
  return r.title;
}

// ---------- Related resources in the workspace ----------
/** Show up to four resources for the document's context and tool, each with its reasons. */
export function showRelated(ctx, module) {
  rel = { ctx, module };
  const box = $('#related');
  if (!box || !ctx) return;
  const recs = recommend(ctx, { module, limit: 4 });
  $('#relSub').textContent = recs.length ? `${recs.length} for this ${T(module)?.short.toLowerCase() || 'document'}` : 'Nothing specific yet';
  $('#relList').replaceChildren(...(recs.length
    ? recs.map((x) => resourceCard(x, { compact: true }))
    : [el('p', `No reviewed resource matches ${ctx.subject || 'this subject'} closely yet. The Resource Hub lists official starting points.`, 'psub')]));
}

export function initResources() {
  $('#hubMineCount').textContent = String(mine.bookmarks.length);
  $$('#hubTabs button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.hubtab)));
  $$('[data-layout]').forEach((b) => b.addEventListener('click', () => { hub.layout = b.dataset.layout; persistHub(); renderDiscover(); }));
  let typing;
  $('#hubQ').addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => { hub.filters = readFilters(); persistHub(); renderDiscover(); }, 150); });
  $('#hubDiscover .hubfilters').addEventListener('change', (e) => {
    if (e.target.id === 'hubQ') return;
    hub.filters = readFilters();
    persistHub();
    const focusId = e.target.id;
    renderDiscover();
    if (focusId) $(`#${focusId}`)?.focus();
  });
  $('#hubReset').addEventListener('click', resetFilters);
  $('#hubBrief').addEventListener('click', () => { hub.filters = fromBrief(S.ctx, hub.filters.objective); renderHub(); toast('Filters now follow your planning brief.'); });
  $('#hubBack').addEventListener('click', () => { const b = back; back = null; if (b) emit('go', b.hash); });
  $('#mineQ').addEventListener('input', () => renderMine());
  $('#mineClearRecent').addEventListener('click', () => { mine = clearRecent(mine); persistMine(); renderMine(); });
  $('#colForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#colName').value.trim();
    if (!name) { toast('Give the collection a name.'); $('#colName').focus(); return; }
    ({ state: mine } = createCollection(mine, { name, subject: $('#colSubject').value, unit: $('#colUnit').value, year: $('#colYear').value }));
    persistMine();
    $('#colForm').reset();
    renderMine();
    toast(`Created ${name}.`);
  });
  // Opening an external link counts as viewing it.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-ext]');
    if (a) { mine = addRecent(mine, a.dataset.ext); persistMine(); }
  });

  const related = $('#related');
  related.open = prefs.get('pf-related-open', true);
  related.addEventListener('toggle', () => prefs.set('pf-related-open', related.open));
  $('#relAll').addEventListener('click', () => {
    const termdoc = !!S.termDoc;
    if (!termdoc) saveCtx(); // keep what the teacher typed in the brief
    openHubFrom({ ctx: termdoc ? rel.ctx : readCtx(), module: rel.module, hash: location.hash.slice(1), label: termdoc ? 'Back to the document' : `Back to ${T(rel.module)?.name || 'the tool'}` });
  });
}
