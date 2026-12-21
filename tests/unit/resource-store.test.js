// My resources: bookmarks, recently viewed and collections, saved in this browser only.
import { describe, it, expect } from 'vitest';
import {
  emptyState, normaliseState, toggleBookmark, isBookmarked, addRecent, clearRecent, createCollection, renameCollection,
  deleteCollection, addToCollection, removeFromCollection, mergeState, loadState, saveState, STORE_KEY, RECENT_MAX,
} from '../../src/services/resourceStore.js';
import { parseBackup } from '../../src/services/storage.js';

const memoryStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
};

describe('bookmarks and recently viewed', () => {
  it('toggles a bookmark on and off, newest first', () => {
    let s = emptyState();
    s = toggleBookmark(s, 'desmos-graphing', 1);
    s = toggleBookmark(s, 'phet-simulations', 2);
    expect(s.bookmarks.map((b) => b.id)).toEqual(['phet-simulations', 'desmos-graphing']);
    expect(isBookmarked(s, 'desmos-graphing')).toBe(true);
    s = toggleBookmark(s, 'desmos-graphing', 3);
    expect(isBookmarked(s, 'desmos-graphing')).toBe(false);
  });

  it('keeps recent items unique, newest first and capped', () => {
    let s = emptyState();
    for (let i = 0; i < RECENT_MAX + 5; i++) s = addRecent(s, `r${i}`, i);
    s = addRecent(s, 'r14', 100);
    expect(s.recent).toHaveLength(RECENT_MAX);
    expect(s.recent[0].id).toBe('r14');
    expect(new Set(s.recent.map((r) => r.id)).size).toBe(RECENT_MAX);
    expect(clearRecent(s).recent).toEqual([]);
  });
});

describe('collections', () => {
  it('creates, renames, fills, empties and deletes a collection', () => {
    let { state: s, collection: c } = createCollection(emptyState(), { name: 'Calculus term 2', subject: 'Mathematics: analysis and approaches', unit: 'Integration', year: '2026–27' });
    expect(c).toMatchObject({ name: 'Calculus term 2', subject: 'Mathematics: analysis and approaches', unit: 'Integration', year: '2026–27', items: [] });
    s = renameCollection(s, c.id, 'Integration unit');
    s = renameCollection(s, c.id, '   '); // a blank name is ignored
    expect(s.collections[0].name).toBe('Integration unit');
    s = addToCollection(s, c.id, { kind: 'resource', id: 'desmos-graphing' });
    s = addToCollection(s, c.id, { kind: 'resource', id: 'desmos-graphing' });
    s = addToCollection(s, c.id, { kind: 'doc', id: 'lx2-abc123' });
    expect(s.collections[0].items).toEqual([{ kind: 'resource', id: 'desmos-graphing' }, { kind: 'doc', id: 'lx2-abc123' }]);
    s = removeFromCollection(s, c.id, { kind: 'resource', id: 'desmos-graphing' });
    expect(s.collections[0].items).toEqual([{ kind: 'doc', id: 'lx2-abc123' }]);
    s = deleteCollection(s, c.id);
    expect(s.collections).toEqual([]);
  });

  it('cleans names: control characters and anything that looks like an API key are removed', () => {
    const { collection } = createCollection(emptyState(), { name: 'Unit\u0007 AIzaSyA1234567890abcdefghijklmnopqrstuv' });
    expect(collection.name).toBe('Unit [removed]');
  });
});

describe('persistence', () => {
  it('saves and loads through storage, and survives junk', () => {
    const st = memoryStorage();
    let s = toggleBookmark(emptyState(), 'ib-dp-curriculum', 5);
    expect(saveState(s, st)).toBe(true);
    expect(loadState(st)).toEqual(s);
    st.setItem(STORE_KEY, '{not json');
    expect(loadState(st)).toEqual(emptyState());
    st.setItem(STORE_KEY, JSON.stringify({ bookmarks: 'nope', collections: [{ id: 'c1', items: [{ kind: 'evil', id: '<script>' }] }], extra: 1 }));
    expect(loadState(st)).toEqual({ v: 1, bookmarks: [], recent: [], collections: [{ id: 'c1', name: 'Untitled collection', subject: '', unit: '', year: '', created: 0, items: [{ kind: 'resource', id: 'script' }] }] });
  });

  it('reports failure instead of throwing when the browser refuses storage', () => {
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } };
    expect(loadState(broken)).toEqual(emptyState());
    expect(saveState(emptyState(), broken)).toBe(false);
  });

  it('merging an imported backup keeps everything already here', () => {
    const here = toggleBookmark(emptyState(), 'a', 1);
    const there = toggleBookmark(toggleBookmark(emptyState(), 'a', 1), 'b', 2);
    const m = mergeState(here, there);
    expect(m.bookmarks.map((b) => b.id).sort()).toEqual(['a', 'b']);
  });

  it('backups carry My resources and older backups without them still import', () => {
    const state = toggleBookmark(emptyState(), 'desmos-graphing', 9);
    const withRes = parseBackup(JSON.stringify({ app: 'Planfolio', version: 3, docs: [], terms: [], resources: state }));
    expect(withRes.resources).toEqual(state);
    const old = parseBackup(JSON.stringify({ app: 'Planfolio', version: 2, docs: [] }));
    expect(old.resources).toBeNull();
  });
});
