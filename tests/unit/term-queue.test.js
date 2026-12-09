import { describe, it, expect } from 'vitest';
import { runQueue } from '../../src/term/queue.js';
import { newTerm } from '../../src/term/jobs.js';
import { GeminiError, friendly } from '../../src/services/gemini.js';
import { BRIEF } from './fixtures/term.js';

const SHORT = { ...BRIEF, end: '2027-01-28' }; // 3 weeks: 12 lessons, 3 formatives, 1 summative
const doc = (t, id) => t.docs.find((d) => d.id === id);
const saves = () => { const s = []; return { list: s, save: async (t) => { s.push(t.docs.filter((d) => d.status === 'done').length); } }; };
const noSleep = (log) => async (ms) => { log.push(ms); };

/** A fake Gemini that answers every request with the lessons it was asked for. */
function fakeGemini({ drop = [], failWith = [] } = {}) {
  const calls = [];
  const generate = async ({ user }) => {
    calls.push(user);
    const err = failWith.shift();
    if (err) throw err;
    const asked = [...user.matchAll(/^- (## Lesson (\d+)[^\n(]*)/gm)];
    if (asked.length) return { text: asked.filter((m) => !drop.includes(Number(m[2]))).map((m) => `${m[1].trim()}\n| Time | Phase |\n| --- | --- |\n| 10 min | Starter |`).join('\n') };
    return { text: '# Draft\n## Teacher markscheme\n| Question | Answer | Marks |\n| --- | --- | --- |\n| 1 | A | 1 |' };
  };
  return { calls, generate };
}

describe('drafting queue', () => {
  it('demo mode drafts every document and saves after each job', async () => {
    const t = newTerm(SHORT);
    const s = saves();
    const r = await runQueue(t, { mode: 'demo', save: s.save });
    expect(r.status).toBe('done');
    expect(t.docs.every((d) => d.status === 'done' && d.text)).toBe(true);
    expect(s.list).toHaveLength(1 + 2 + 3 + 1 + 1); // unit, 2 lesson batches, 3 formatives, summative, then the final status
    expect(t.status).toBe('done');
  });

  it('resumes without redoing finished documents', async () => {
    const t = newTerm(SHORT);
    const ac = new AbortController();
    let n = 0;
    const g = fakeGemini();
    const generate = async (req) => { if (++n === 4) ac.abort(); if (ac.signal.aborted) throw new DOMException('stop', 'AbortError'); return g.generate(req); };
    const first = await runQueue(t, { mode: 'ai', generate, save: async () => {}, sleep: noSleep([]), signal: ac.signal });
    expect(first.status).toBe('stopped');
    const done = t.docs.filter((d) => d.status === 'done').map((d) => d.id);
    expect(done.length).toBeGreaterThan(0);
    const g2 = fakeGemini();
    const second = await runQueue(t, { mode: 'ai', generate: g2.generate, save: async () => {}, sleep: noSleep([]) });
    expect(second.status).toBe('done');
    expect(g2.calls.some((u) => u.includes('## Lesson 1 ·'))).toBe(false);
    expect(g2.calls).toHaveLength(7 - 3); // 3 jobs finished before the stop
  });

  it('skips documents the teacher edited', async () => {
    const t = newTerm(SHORT);
    Object.assign(doc(t, 'lesson-2'), { status: 'done', text: 'MY EDIT', edited: true });
    await runQueue(t, { mode: 'demo', save: async () => {} });
    expect(doc(t, 'lesson-2').text).toBe('MY EDIT');
  });

  it('waits and retries at the per-minute limit, then pauses after three waits', async () => {
    const limit = () => new GeminiError('Free limit reached', 'limit', 429);
    const waits = [];
    const t = newTerm(SHORT);
    const ok = await runQueue(t, { mode: 'ai', ...fakeGemini({ failWith: [limit(), limit()] }), save: async () => {}, sleep: noSleep(waits) });
    expect(waits).toEqual([15000, 30000]);
    expect(ok.status).toBe('done');

    const t2 = newTerm(SHORT);
    const r = await runQueue(t2, { mode: 'ai', ...fakeGemini({ failWith: [null, limit(), limit(), limit(), limit()].map((e) => e || undefined) }), save: async () => {}, sleep: noSleep([]) });
    expect(r.status).toBe('paused');
    expect(t2.status).toBe('paused');
    expect(t2.note).toBe("Paused at Gemini's free limit. Continue drafting in a minute.");
    expect(doc(t2, 'unit').status).toBe('done');
  });

  it('pauses at once at the daily limit', async () => {
    const t = newTerm(SHORT);
    const waits = [];
    const r = await runQueue(t, { mode: 'ai', ...fakeGemini({ failWith: [new GeminiError('x', 'limit-daily', 429)] }), save: async () => {}, sleep: noSleep(waits) });
    expect(r.status).toBe('paused');
    expect(waits).toEqual([]);
    expect(t.note).toBe("Gemini's daily free limit is used up. Continue after 2 pm Dhaka time.");
  });

  it('a partial batch leaves the missing lessons waiting, and they are drafted later', async () => {
    const t = newTerm(SHORT);
    const r = await runQueue(t, { mode: 'ai', ...fakeGemini({ drop: [5, 6] }), save: async () => {}, sleep: noSleep([]) });
    // Lessons 5 and 6 are dropped by every reply here, so they end failed, and the term pauses rather than finishing with blanks.
    expect(doc(t, 'lesson-4').status).toBe('done');
    expect(doc(t, 'lesson-5').status).toBe('failed');
    expect(doc(t, 'lesson-5').text).toBe('');
    expect(r.status).toBe('paused');
    const r2 = await runQueue(t, { mode: 'ai', ...fakeGemini(), save: async () => {}, sleep: noSleep([]) });
    expect(r2.status).toBe('done');
    expect(doc(t, 'lesson-5').text).toContain('## Lesson 5 ·');
  });

  it('stopping mid-job puts the running documents back to waiting', async () => {
    const t = newTerm(SHORT);
    const ac = new AbortController();
    const generate = async () => { ac.abort(); throw new DOMException('stop', 'AbortError'); };
    const r = await runQueue(t, { mode: 'ai', generate, save: async () => {}, sleep: noSleep([]), signal: ac.signal });
    expect(r.status).toBe('stopped');
    expect(t.docs.every((d) => d.status === 'waiting')).toBe(true);
    expect(t.status).toBe('stopped');
  });
});

describe('Gemini limits', () => {
  it('tells the daily limit apart from the per-minute limit', () => {
    expect(friendly(429, 'Quota exceeded for metric: generate_content_free_tier_requests, limit: 250, PerDay').kind).toBe('limit-daily');
    expect(friendly(429, 'Quota exceeded for quota metric requests per day').kind).toBe('limit-daily');
    expect(friendly(429, 'Quota exceeded for metric: requests per minute').kind).toBe('limit');
  });
});
