// Saved documents live in this browser's IndexedDB. Nothing leaves the device.
import { openDB } from 'idb';
import { scrubKey } from './keyStore.js';
import { cleanText } from './sanitize.js';
import { APP } from '../config.js';

// The backup file's format name. It stays fixed when the site is renamed, so older backups still import.
const BACKUP_APP = 'Planfolio';

const DB = 'planfolio';
const STORE = 'documents';
const REFS = 'references'; // reference files the teacher chose to keep
let dbp = null;

function db() {
  if (!dbp) {
    dbp = openDB(DB, 2, {
      upgrade(d, oldVersion) {
        if (oldVersion < 1) {
          const s = d.createObjectStore(STORE, { keyPath: 'id' });
          s.createIndex('updated', 'updated');
        }
        if (oldVersion < 2) d.createObjectStore(REFS, { keyPath: 'id' });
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

/** Backup file contents. Never includes the key. */
export async function exportBackup(ctx) {
  const docs = (await allDocs()).map(normalise);
  const safeCtx = normalise({ ctx }).ctx;
  return scrubKey(JSON.stringify({ app: BACKUP_APP, version: 2, exported: new Date().toISOString(), docs, ctx: safeCtx }, null, 1));
}

/** Import a backup file's text. Returns the number of documents added. */
export async function importBackup(json) {
  const j = JSON.parse(json);
  if (j?.app !== BACKUP_APP || !Array.isArray(j.docs)) throw new Error(`Not a ${APP.name} backup file.`);
  const ok = j.docs.filter((d) => d && typeof d.text === 'string' && TOOL_IDS.includes(d.tool)).slice(0, 500).map(normalise);
  const d = await db();
  const tx = d.transaction(STORE, 'readwrite');
  for (const rec of ok) await tx.store.put(rec);
  await tx.done;
  return ok.length;
}

// ---------- reference files the teacher chose to keep ----------
export async function allRefs() { return (await db()).getAll(REFS); }
export async function putRef(r) {
  const rec = { id: str(r.id || newId(), 80), name: str(r.name, 120), kind: str(r.kind, 8), size: Number(r.size) || 0, text: scrubKey(cleanText(r.text || '', 60000)), truncated: !!r.truncated };
  await (await db()).put(REFS, rec);
  return rec;
}
export async function deleteRef(id) { await (await db()).delete(REFS, id); }
export async function clearRefs() { await (await db()).clear(REFS); }
