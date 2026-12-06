// Planfolio start-up and hash routing (#lesson-plan), so refresh and direct links work on GitHub Pages.
import 'katex/dist/katex.min.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/print.css';

import katex from 'katex';
import { useKatex } from './lib/markdown.js';
import { $, $$, el } from './lib/dom.js';
import { S, prefs, ensureCtx, on } from './state.js';
import { TOOLS, byHash } from './modules/index.js';
import { initTool, openTool, seedFirstDraft, showResult } from './views/tool.js';
import { renderDash } from './views/dashboard.js';
import { initSaved, renderSaved, updateCount } from './views/saved.js';
import { initAiConnection, keyUI } from './views/ai-connection.js';
import { initCurriculum } from './views/curriculum.js';
import { initDonate } from './views/donate.js';
import { APP } from './config.js';

useKatex(katex);

const VIEWS = { dashboard: 'Dashboard', 'saved-documents': 'Saved documents', curriculum: 'Curriculum resources', 'connect-ai': 'AI connection', help: 'Help and about' };
const SECTION = { dashboard: 'v-dashboard', 'saved-documents': 'v-saved', curriculum: 'v-curriculum', 'connect-ai': 'v-connect-ai', help: 'v-help' };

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
  add('dashboard', 'Dashboard');
  let g = '';
  for (const t of TOOLS) {
    if (t.group !== g) { g = t.group; n.append(el('div', g, 'ngroup')); }
    add(t.hash, t.name);
  }
  n.append(el('div', 'Workspace', 'ngroup'));
  const cnt = el('span', '0', 'count');
  cnt.id = 'docCount';
  add('saved-documents', 'Saved documents', cnt);
  add('curriculum', 'Curriculum resources');
  add('connect-ai', 'AI connection');
  add('help', 'Help and about');
}

function route() {
  const h = decodeURIComponent((location.hash || '#dashboard').slice(1));
  const tool = byHash(h);
  $$('.view').forEach((v) => v.classList.add('hidden'));
  if (tool) {
    S.view = 'tool';
    S.tool = tool.id;
    $('#v-tool').classList.remove('hidden');
    openTool();
  } else {
    S.view = VIEWS[h] ? h : 'dashboard';
    $(`#${SECTION[S.view]}`).classList.remove('hidden');
    if (S.view === 'saved-documents') renderSaved();
    if (S.view === 'dashboard') renderDash();
  }
  const title = tool ? tool.name : VIEWS[S.view];
  $('#crumb').textContent = title;
  document.title = `${title} · ${APP.name}`;
  const current = tool ? tool.hash : S.view;
  $$('.nav').forEach((b) => {
    if (b.dataset.go === current) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  // Keep the active item visible in the horizontal nav on small screens
  $('.nav[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  window.scrollTo(0, 0);
}

function go(hash) {
  if (location.hash === `#${hash}`) route();
  else location.hash = hash;
}

function setProg(p) {
  S.prog = p === 'DP' ? 'DP' : 'MYP';
  prefs.set('pf-prog', S.prog);
  document.documentElement.dataset.prog = S.prog;
  $$('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.prog === S.prog)));
  ensureCtx();
  $('#progBadge').textContent = S.prog;
  if (S.view === 'tool') openTool();
  if (S.view === 'dashboard') renderDash();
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
  await initTool();
  initSaved();
  initAiConnection();
  initCurriculum();
  initDonate();

  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); go(g.dataset.go); return; }
    const p = e.target.closest('[data-pickprog]');
    if (p) { setProg(p.dataset.pickprog); go('lesson-plan'); }
  });
  $$('.seg button').forEach((b) => b.addEventListener('click', () => setProg(b.dataset.prog)));

  on('go', go);
  on('prog', setProg);
  on('docs', () => { updateCount(); if (S.view === 'saved-documents') renderSaved(); if (S.view === 'dashboard') renderDash(); });
  on('key', () => { if (S.view === 'dashboard') renderDash(); if (S.view === 'tool') showResult(); });
  on('ctx', () => { if (S.view === 'dashboard') renderDash(); });

  setProg(S.prog);
  keyUI();
  updateCount();
  seedFirstDraft();
  window.addEventListener('hashchange', route);
  route();
}

boot();
