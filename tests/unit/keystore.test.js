// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { saveKey, getKey, removeKey, keyPlace, scrubKey } from '../../src/services/keyStore.js';
import { normalise } from '../../src/services/storage.js';
import { buildPrompt } from '../../src/modules/prompts.js';

const KEY = 'AIzaSyTESTKEY_0123456789abcdefghijklmnop';

describe('key storage', () => {
  beforeEach(() => { removeKey(); sessionStorage.clear(); localStorage.clear(); });
  it('defaults to this tab only', () => {
    saveKey(KEY);
    expect(sessionStorage.getItem('pf-gemini-key')).toBe(KEY);
    expect(localStorage.getItem('pf-gemini-key')).toBeNull();
    expect(keyPlace()).toBe('session');
  });
  it('remembers on this device only when asked, and Remove key deletes it everywhere', () => {
    saveKey(KEY, 'local');
    expect(localStorage.getItem('pf-gemini-key')).toBe(KEY);
    expect(getKey()).toBe(KEY);
    removeKey();
    expect(getKey()).toBe('');
    expect(localStorage.getItem('pf-gemini-key')).toBeNull();
    expect(sessionStorage.getItem('pf-gemini-key')).toBeNull();
  });
  it('never appears in saved documents or backups', () => {
    saveKey(KEY);
    const rec = normalise({ title: `Plan ${KEY}`, tool: 'lesson', text: `Body ${KEY} and AIzaSyOTHERKEY_0123456789abcdefghijklmnopq`, ctx: { unit: KEY, apiKey: KEY } });
    expect(JSON.stringify(rec)).not.toContain(KEY);
    expect(JSON.stringify(rec)).not.toMatch(/AIza[0-9A-Za-z_-]{35}/);
    expect(rec.ctx.apiKey).toBeUndefined();
    expect(scrubKey(`x ${KEY} y`)).toBe('x [removed] y');
  });
  it('never appears in the prompt text sent as the request body', () => {
    saveKey(KEY);
    const p = buildPrompt('lesson', { prog: 'MYP', group: 'Mathematics', subject: 'Mathematics', unit: 'Fractions', topics: 'a', dur: 60, qty: 1, framework: 'Established MYP framework' });
    expect(JSON.stringify(p)).not.toContain(KEY);
  });
});
