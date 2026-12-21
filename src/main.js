// Planfolio start-up and hash routing (#lesson-plan), so refresh and direct links work on GitHub Pages.
import 'katex/dist/katex.min.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/print.css';

import katex from 'katex';
import { useKatex } from './lib/markdown.js';
import { $, $$, el, toast } from './lib/dom.js';
import { S, prefs, ensureCtx, on } from './state.js';
import { TOOLS, byHash } from './modules/index.js';
import { initTool, openTool, seedFirstDraft, showResult, privacyOK } from './views/tool.js';
import { initTerms, renderNewTerm, refreshTermSelects, renderTerms, openTerm, openTermDoc, termCount } from './views/term.js';
import { initSaved, renderSaved, updateCount } from './views/saved.js';
import { initAiConnection, keyUI } from './views/ai-connection.js';
import { initCurriculum } from './views/curriculum.js';
import { initResources, renderHub, renderResource, reloadMine } from './views/resources.js';
import { initDonate } from './views/donate.js';
import { APP } from './config.js';

useKatex(katex);

const VIEWS = { 'new-term': 'New term', terms: 'My terms', 'more-tools': 'More tools', resources: 'Resource Hub', 'saved-documents': 'Saved documents', curriculum: 'Curriculum resources', 'connect-ai': 'AI connection', help: 'Help and about' };
const SECTION = { 'new-term': 'v-new-term', terms: 'v-terms', 'more-tools': 'v-more-tools', resources: 'v-resources', 'saved-documents': 'v-saved', curriculum: 'v-curriculum', 'connect-ai': 'v-connect-ai', help: 'v-help' };
// Which menu item is lit for pages that are not in the menu themselves.
const NAV_FOR = { 'saved-documents': 'more-tools', curriculum: 'more-tools', tool: 'more-tools', term: 'terms', termdoc: 'terms', resource: 'resources' };

function buildNav() {
  const n = $('#nav');
  const add = (hash, label, extra) => {
    const b = el('button', null, 'nav');
    b.type = 'button';
    b.dataset.go = hash;
    b.append(el('span', label));
    if (extra) b.append(extra);
    n.append(b);
  };
  add('new-term', 'New term');
  const tc = el('span', '0', 'count');
  tc.id = 'termCount';
  add('terms', 'My terms', tc);
  add('more-tools', 'More tools');
  add('resources', 'Resource Hub');
  n.append(el('div', 'Settings', 'ngroup'));
  add('connect-ai', 'AI connection');
  add('help', 'Help and about');
}

async function route() {
  let h = decodeURIComponent((location.hash || '#new-term').slice(1));
  if (h === 'dashboard') h = 'new-term';
  const tool = byHash(h);
  const termPath = h.startsWith('term/') ? h.split('/').slice(1) : null;
  const resourceId = h.startsWith('resource/') ? h.slice('resource/'.length) : null;
  $$('.view').forEach((v) => v.classList.add('hidden'));
  let title;
  if (termPath && termPath.length >= 2) {
    S.view = 'termdoc';
    const d = await openTermDoc(termPath[0], termPath[1]);
    if (!d) { location.hash = `term/${termPath[0]}`; return; }
    $('#v-tool').classList.remove('hidden');
    openTool();
    title = d.title;
  } else if (termPath) {
    S.view = 'term';
    S.termDoc = null;
    $('#v-term').classList.remove('hidden');
    const t = await openTerm(termPath[0]);
    title = t ? t.title : 'Term set';
  } else if (resourceId !== null) {
    S.view = 'resource';
    S.termDoc = null;
    const t = renderResource(resourceId);
    if (!t) { toast('That resource is no longer listed. Here is the Resource Hub.'); location.hash = 'resources'; return; }
    $('#v-resource').classList.remove('hidden');
    title = t;
  } else if (tool) {
    S.view = 'tool';
    S.termDoc = null;
    S.tool = tool.id;
    $('#v-tool').classList.remove('hidden');
    openTool();
    title = tool.name;
  } else {
    S.termDoc = null;
    S.view = VIEWS[h] ? h : 'new-term';
    $(`#${SECTION[S.view]}`).classList.remove('hidden');
    if (S.view === 'saved-documents') renderSaved();
    if (S.view === 'new-term') renderNewTerm();
    if (S.view === 'terms') renderTerms();
    if (S.view === 'resources') renderHub();
    title = VIEWS[S.view];
  }
  $('#crumb').textContent = title;
  document.title = `${title} · ${APP.name}`;
  const current = NAV_FOR[S.view] || S.view;
  $$('.nav').forEach((b) => {
    if (b.dataset.go === current) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  // Keep the active item visible in the horizontal nav on small screens
  $('.nav[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  window.scrollTo(0, 0);
}

async function updateTermCount() { $('#termCount').textContent = String(await termCount()); }

// The menu is drawn before start-up finishes. Until it does, a click only changes the address;
// the route() at the end of boot() then opens whatever page was asked for, so no click is lost.
let booted = false;

function go(hash) {
  if (location.hash !== `#${hash}`) location.hash = hash;
  else if (booted) route();
}

function setProg(p) {
  S.prog = p === 'DP' ? 'DP' : 'MYP';
  prefs.set('pf-prog', S.prog);
  document.documentElement.dataset.prog = S.prog;
  $$('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.prog === S.prog)));
  ensureCtx();
  $('#progBadge').textContent = S.prog;
  if (S.view === 'tool') openTool();
  if (S.view === 'new-term') refreshTermSelects();
  if (S.view === 'resources') renderHub();
}

function initTheme() {
  const saved = prefs.get('pf-theme', null);
  if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
  $('#themeBtn').addEventListener('click', () => {
    const r = document.documentElement;
    const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    r.dataset.theme = dark ? 'light' : 'dark';
    prefs.set('pf-theme', r.dataset.theme);
  });
}

/** "Made by" credit, filled from config so the name and link live in one place. */
function initCredit() {
  $$('[data-credit]').forEach((n) => {
    const a = el('a', APP.author.name);
    a.href = APP.author.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    n.replaceChildren(document.createTextNode('Made by '), a);
  });
}

async function boot() {
  initCredit();
  initTheme();
  buildNav();
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); go(g.dataset.go); return; }
    const p = e.target.closest('[data-pickprog]');
    if (p) { setProg(p.dataset.pickprog); go('lesson-plan'); }
  });
  window.addEventListener('hashchange', () => { if (booted) route(); });
  await initTool();
  initTerms({ privacy: privacyOK });
  initSaved();
  initAiConnection();
  initCurriculum();
  initResources();
  initDonate();

  $$('.seg button').forEach((b) => b.addEventListener('click', () => setProg(b.dataset.prog)));

  on('go', go);
  on('prog', setProg);
  on('docs', () => { updateCount(); if (S.view === 'saved-documents') renderSaved(); });
  on('terms', () => { updateTermCount(); if (S.view === 'terms') renderTerms(); });
  on('resources', () => { reloadMine(); if (S.view === 'resources') renderHub(); });
  on('key', () => { if (S.view === 'tool' || S.view === 'termdoc') showResult(); });

  setProg(S.prog);
  keyUI();
  updateCount();
  updateTermCount();
  seedFirstDraft();
  booted = true;
  route();
}

boot();
