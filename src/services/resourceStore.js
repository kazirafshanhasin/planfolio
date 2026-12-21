// My resources: bookmarks, recently viewed and personal collections, kept in this browser only.
// Stored as one small versioned object in localStorage (like the other preferences), so it is easy to move to
// IndexedDB or a server later. Collections hold resources and saved documents. Nothing is ever shared or published.
import { scrubKey } from './keyStore.js';
import { cleanText } from './sanitize.js';

export const STORE_KEY = 'pf-resources';
export const RECENT_MAX = 12;
const MAX_COLLECTIONS = 100;
const MAX_ITEMS = 500;

export const emptyState = () => ({ v: 1, bookmarks: [], recent: [], collections: [] });
const txt = (v, max) => scrubKey(cleanText(v == null ? '' : String(v), max)).trim();
const id = (v) => String(v || '').replace(/[^a-z0-9:-]/gi, '').slice(0, 80);
const time = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const KINDS = ['resource', 'doc'];

/** Clean anything read from storage or a backup into the current shape. Unknown fields are dropped. */
export function normaliseState(s) {
  const o = s && typeof s === 'object' ? s : {};
  const uniq = (xs) => { const seen = new Set(); return xs.filter((x) => (seen.has(x.id) ? false : seen.add(x.id))); };
  const bookmarks = uniq((Array.isArray(o.bookmarks) ? o.bookmarks : []).map((b) => ({ id: id(b?.id), at: time(b?.at) })).filter((b) => b.id)).slice(0, MAX_ITEMS);
  const recent = uniq((Array.isArray(o.recent) ? o.recent : []).map((b) => ({ id: id(b?.id), at: time(b?.at) })).filter((b) => b.id)).slice(0, RECENT_MAX);
  const collections = uniq((Array.isArray(o.collections) ? o.collections : []).map((c) => ({
    id: id(c?.id),
    name: txt(c?.name, 120) || 'Untitled collection',
    subject: txt(c?.subject, 120),
    unit: txt(c?.unit, 160),
    year: txt(c?.year, 20),
    created: time(c?.created),
    items: (Array.isArray(c?.items) ? c.items : [])
      .map((x) => ({ kind: KINDS.includes(x?.kind) ? x.kind : 'resource', id: id(x?.id) }))
      .filter((x, i, a) => x.id && a.findIndex((y) => y.kind === x.kind && y.id === x.id) === i)
      .slice(0, MAX_ITEMS),
  })).filter((c) => c.id)).slice(0, MAX_COLLECTIONS);
  return { v: 1, bookmarks, recent, collections };
}

export const isBookmarked = (s, rid) => s.bookmarks.some((b) => b.id === rid);

/** Add or remove a bookmark. Newest first. */
export function toggleBookmark(s, rid, now = Date.now()) {
  const on = isBookmarked(s, rid);
  return { ...s, bookmarks: on ? s.bookmarks.filter((b) => b.id !== rid) : [{ id: id(rid), at: now }, ...s.bookmarks].slice(0, MAX_ITEMS) };
}

/** Remember a viewed resource: newest first, no repeats, at most RECENT_MAX. */
export function addRecent(s, rid, now = Date.now()) {
  return { ...s, recent: [{ id: id(rid), at: now }, ...s.recent.filter((r) => r.id !== rid)].slice(0, RECENT_MAX) };
}
export const clearRecent = (s) => ({ ...s, recent: [] });

const newCollectionId = () => `col-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** A new, empty collection. Returns { state, collection }. */
export function createCollection(s, { name, subject = '', unit = '', year = '' } = {}, now = Date.now()) {
  const c = normaliseState({ collections: [{ id: newCollectionId(), name, subject, unit, year, created: now, items: [] }] }).collections[0];
  return { state: { ...s, collections: [c, ...s.collections].slice(0, MAX_COLLECTIONS) }, collection: c };
}

const mapCollection = (s, cid, fn) => ({ ...s, collections: s.collections.map((c) => (c.id === cid ? fn(c) : c)) });

export function renameCollection(s, cid, name) {
  const n = txt(name, 120);
  return n ? mapCollection(s, cid, (c) => ({ ...c, name: n })) : s;
}
export const deleteCollection = (s, cid) => ({ ...s, collections: s.collections.filter((c) => c.id !== cid) });

export function addToCollection(s, cid, item) {
  const it = { kind: KINDS.includes(item?.kind) ? item.kind : 'resource', id: id(item?.id) };
  if (!it.id) return s;
  return mapCollection(s, cid, (c) => (c.items.some((x) => x.kind === it.kind && x.id === it.id) ? c : { ...c, items: [...c.items, it].slice(0, MAX_ITEMS) }));
}
export const removeFromCollection = (s, cid, item) => mapCollection(s, cid, (c) => ({ ...c, items: c.items.filter((x) => !(x.kind === item.kind && x.id === item.id)) }));

/** Combine an imported backup with what is here: nothing already saved is lost. */
export function mergeState(here, incoming) {
  const a = normaliseState(here), b = normaliseState(incoming);
  const byId = (xs, ys) => [...xs, ...ys.filter((y) => !xs.some((x) => x.id === y.id))];
  return normaliseState({
    bookmarks: byId(a.bookmarks, b.bookmarks),
    recent: byId(a.recent, b.recent).sort((x, y) => y.at - x.at),
    collections: byId(a.collections, b.collections),
  });
}

/** Read the saved state. A browser that blocks storage gets an empty, working state for this visit. */
export function loadState(storage = globalThis.localStorage) {
  try { return normaliseState(JSON.parse(storage.getItem(STORE_KEY) || 'null')); } catch { return emptyState(); }
}
/** Save the state. Returns false when the browser refuses (private mode, storage full). */
export function saveState(s, storage = globalThis.localStorage) {
  try { storage.setItem(STORE_KEY, JSON.stringify(normaliseState(s))); return true; } catch { return false; }
}
