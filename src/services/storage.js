// Saved documents live in this browser's IndexedDB. Nothing leaves the device.
import { openDB } from 'idb';
import { scrubKey } from './keyStore.js';
import { cleanText } from './sanitize.js';
import { APP } from '../config.js';
import { normaliseState } from './resourceStore.js';

// The backup file's format name. It stays fixed when the site is renamed, so older backups still import.
const BACKUP_APP = 'Planfolio';

const DB = 'planfolio';
const STORE = 'documents';
const REFS = 'references'; // reference files the teacher chose to keep
const TERMS = 'terms'; // term sets: a whole term's documents
let dbp = null;

function db() {
  if (!dbp) {
    dbp = openDB(DB, 3, {
      upgrade(d, oldVersion) {
        if (oldVersion < 1) {
          const s = d.createObjectStore(STORE, { keyPath: 'id' });
          s.createIndex('updated', 'updated');
        }
        if (oldVersion < 2) d.createObjectStore(REFS, { keyPath: 'id' });
        if (oldVersion < 3) d.createObjectStore(TERMS, { keyPath: 'id' });
      },
    });
  }
  return dbp;
}

const TOOL_IDS = ['annual', 'unit', 'lesson', 'formative', 'summative', 'markscheme', 'worksheet', 'differentiate', 'homework', 'slides'];
const str = (v, max = 500) => cleanText(v == null ? '' : String(v), max);

/** Shape and clean a document record. The key is scrubbed from every text field. */
export function normalise(d) {
  const ctx = d && typeof d.ctx === 'object' && d.ctx ? d.ctx : {};
  const cleanCtx = {};
  for (const [k, v] of Object.entries(ctx)) {
    if (/key/i.test(k)) continue;
    cleanCtx[k] = typeof v === 'number' ? v : scrubKey(str(v, 20000));
  }
  return {
    id: str(d.id || newId(), 80),
    title: scrubKey(str(d.title || 'Untitled', 200)),
    tool: TOOL_IDS.includes(d.tool) ? d.tool : 'lesson',
    prog: d.prog === 'DP' ? 'DP' : 'MYP',
    subject: scrubKey(str(d.subject, 200)),
    date: str(d.date, 40),
    created: Number(d.created) || Date.now(),
    updated: Number(d.updated) || Date.now(),
    text: scrubKey(cleanText(d.text || '')),
    mode: d.mode === 'ai' ? 'ai' : 'demo',
    model: str(d.model, 80),
    ctx: cleanCtx,
    parentTitle: d.parentTitle ? scrubKey(str(d.parentTitle, 200)) : undefined,
  };
}

const DOC_STATUS = ['waiting', 'done', 'failed'];
const TERM_KINDS = ['unit', 'lesson', 'formative', 'summative'];
const cleanFields = (o) => {
  const out = {};
  for (const [k, v] of Object.entries(o && typeof o === 'object' ? o : {})) {
    if (/key/i.test(k)) continue;
    out[k] = typeof v === 'number' || typeof v === 'boolean' ? v : v && typeof v === 'object' ? cleanFields(v) : scrubKey(str(v, 20000));
  }
  return out;
};

/**
 * Shape and clean a term. The key is scrubbed from every text field. A document that was being drafted when the
 * tab closed comes back waiting, and a term that was drafting comes back paused, ready for Continue drafting.
 */
export function normaliseTerm(t) {
  const docs = (Array.isArray(t?.docs) ? t.docs : []).filter((d) => d && TERM_KINDS.includes(d.kind)).slice(0, 600).map((d) => ({
    id: str(d.id, 80),
    kind: d.kind,
    n: Number(d.n) || 0,
    date: str(d.date, 10),
    title: scrubKey(str(d.title || 'Untitled', 200)),
    text: scrubKey(cleanText(d.text || '')),
    status: DOC_STATUS.includes(d.status) ? d.status : 'waiting',
    edited: d.edited === true,
    lesson: d.lesson ? cleanFields(d.lesson) : undefined,
    ctx: cleanFields(d.ctx),
  }));
  return {
    id: str(t?.id || `term-${newId()}`, 80),
    title: scrubKey(str(t?.title || 'Untitled term', 200)),
    prog: t?.prog === 'DP' ? 'DP' : 'MYP',
    mode: t?.mode === 'ai' ? 'ai' : 'demo',
    model: str(t?.model, 80),
    brief: cleanFields(t?.brief),
    calendar: t?.calendar && typeof t.calendar === 'object' ? JSON.parse(scrubKey(JSON.stringify(t.calendar))) : { lessons: [], weeks: 0, minutes: 0, totalMinutes: 0 },
    docs,
    status: ['done', 'paused', 'stopped'].includes(t?.status) ? t.status : 'paused',
    note: scrubKey(str(t?.note, 300)),
    created: str(t?.created, 40),
    updated: str(t?.updated, 40),
  };
}

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export async function allDocs() {
  const list = await (await db()).getAll(STORE);
  return list.sort((a, b) => b.updated - a.updated);
}
export async function getDoc(id) { return (await db()).get(STORE, id); }
export async function putDoc(d) {
  const rec = normalise({ ...d, updated: Date.now() });
  await (await db()).put(STORE, rec);
  return rec;
}
export async function deleteDoc(id) { await (await db()).delete(STORE, id); }
export async function clearDocs() { await (await db()).clear(STORE); }
export async function countDocs() { return (await db()).count(STORE); }

/** Backup file contents. Never includes the key. `resources` is the My resources state (bookmarks, collections). */
export async function exportBackup(ctx, { resources } = {}) {
  const docs = (await allDocs()).map(normalise);
  const safeCtx = normalise({ ctx }).ctx;
  const terms = (await allTerms()).map(normaliseTerm);
  const extra = resources ? { resources: normaliseState(resources) } : {};
  return scrubKey(JSON.stringify({ app: BACKUP_APP, version: 3, exported: new Date().toISOString(), docs, terms, ctx: safeCtx, ...extra }, null, 1));
}

/** Read and clean a backup file's text: { docs, terms, resources }. Version 2 files have no terms; older files no resources. */
export function parseBackup(json) {
  let j;
  try { j = JSON.parse(json); } catch { j = null; }
  if (j?.app !== BACKUP_APP || !Array.isArray(j.docs)) throw new Error(`Not a ${APP.name} backup file.`);
  const docs = j.docs.filter((d) => d && typeof d.text === 'string' && TOOL_IDS.includes(d.tool)).slice(0, 500).map(normalise);
  const terms = (Array.isArray(j.terms) ? j.terms : []).filter((t) => t && Array.isArray(t.docs)).slice(0, 100).map(normaliseTerm);
  const resources = j.resources && typeof j.resources === 'object' ? normaliseState(j.resources) : null;
  return { docs, terms, resources };
}

/** Import a backup file's text. Returns how many documents and terms were added, and the My resources state found. */
export async function importBackup(json) {
  const { docs, terms, resources } = parseBackup(json);
  const d = await db();
  const tx = d.transaction([STORE, TERMS], 'readwrite');
  for (const rec of docs) await tx.objectStore(STORE).put(rec);
  for (const t of terms) await tx.objectStore(TERMS).put(t);
  await tx.done;
  return { docs: docs.length, terms: terms.length, resources };
}

// ---------- term sets ----------
export async function allTerms() { return ((await db()).getAll(TERMS)).then((ts) => ts.sort((a, b) => String(b.updated).localeCompare(String(a.updated)))); }
export async function getTerm(id) { const t = await (await db()).get(TERMS, id); return t ? normaliseTerm(t) : null; }
export async function putTerm(t) {
  const rec = normaliseTerm({ ...t, updated: new Date().toISOString() });
  await (await db()).put(TERMS, rec);
  return rec;
}
export async function deleteTerm(id) { await (await db()).delete(TERMS, id); }

// ---------- reference files the teacher chose to keep ----------
export async function allRefs() { return (await db()).getAll(REFS); }
export async function putRef(r) {
  const rec = { id: str(r.id || newId(), 80), name: str(r.name, 120), kind: str(r.kind, 8), size: Number(r.size) || 0, text: scrubKey(cleanText(r.text || '', 60000)), truncated: !!r.truncated };
  await (await db()).put(REFS, rec);
  return rec;
}
export async function deleteRef(id) { await (await db()).delete(REFS, id); }
export async function clearRefs() { await (await db()).clear(REFS); }
