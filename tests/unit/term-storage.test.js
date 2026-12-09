import { describe, it, expect } from 'vitest';
import { normaliseTerm, parseBackup } from '../../src/services/storage.js';
import { newTerm } from '../../src/term/jobs.js';
import { BRIEF } from './fixtures/term.js';

const KEY = 'AIzaSyD3m0FAKEfakeFAKEfakeFAKEfakeFAKE12';

describe('stored terms', () => {
  it('never keep a pasted key, in the brief or in any document', () => {
    const t = newTerm({ ...BRIEF, notes: `use ${KEY} please` });
    t.docs[3].text = `Lesson text ${KEY}`;
    const n = normaliseTerm(t);
    expect(JSON.stringify(n)).not.toContain(KEY);
    expect(n.docs).toHaveLength(t.docs.length);
  });

  it('come back ready to resume: a document that was drafting is waiting again, an unknown status is waiting', () => {
    const t = newTerm(BRIEF);
    t.docs[0].status = 'drafting';
    t.docs[1].status = 'weird';
    t.docs[2].status = 'done';
    const n = normaliseTerm(t);
    expect(n.docs.slice(0, 3).map((d) => d.status)).toEqual(['waiting', 'waiting', 'done']);
    expect(normaliseTerm({ ...t, status: 'drafting' }).status).toBe('paused');
  });

  it('remember whether they were drafted by AI, and with which model', () => {
    const n = normaliseTerm({ ...newTerm(BRIEF), mode: 'ai', model: 'gemini-3.5-flash' });
    expect([n.mode, n.model]).toEqual(['ai', 'gemini-3.5-flash']);
    expect(normaliseTerm(newTerm(BRIEF)).mode).toBe('demo');
  });

  it('keep a sensible title', () => {
    expect(normaliseTerm({ ...newTerm(BRIEF), title: 'x'.repeat(500) }).title).toHaveLength(200);
  });
});

describe('backup files', () => {
  it('read version 2 backups, which have no terms', () => {
    const v2 = JSON.stringify({ app: 'Planfolio', version: 2, docs: [{ id: 'a', tool: 'lesson', text: 'Hi', title: 'A' }] });
    expect(parseBackup(v2)).toMatchObject({ docs: [{ id: 'a' }], terms: [] });
  });
  it('read terms from version 3 backups', () => {
    const v3 = JSON.stringify({ app: 'Planfolio', version: 3, docs: [], terms: [newTerm(BRIEF)] });
    const b = parseBackup(v3);
    expect(b.terms).toHaveLength(1);
    expect(b.terms[0].docs.length).toBe(53);
  });
  it('refuse other files', () => {
    expect(() => parseBackup('{"app":"Other"}')).toThrow(/backup file/);
  });
});
