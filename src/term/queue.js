// Drafts a term one request at a time, saving after each, so a closed tab or Google's free limit loses nothing.
// generate, save and sleep are passed in, which keeps this testable without a browser or a key.
import { jobsFor, demoText, promptFor, splitLessons } from './jobs.js';

const WAITS = [15000, 30000, 60000];
const TRIES = 2; // a lesson missing from two replies in one run is marked failed, to be tried again next run
export const NOTES = {
  limit: "Paused at Gemini's free limit. Continue drafting in a minute.",
  daily: "Gemini's daily free limit is used up. Continue after 2 pm Dhaka time.",
  failed: 'Some documents could not be drafted. Continue drafting to try them again.',
};

const wait = (ms, signal) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('Stopped', 'AbortError')); }, { once: true });
});
const isAbort = (e) => e?.name === 'AbortError';

/**
 * Run every job still to do. Returns { status: 'done'|'paused'|'stopped', note }.
 * Never writes a document the teacher has edited.
 */
export async function runQueue(term, { mode = 'demo', generate, save = async () => {}, sleep = wait, signal, onProgress = () => {} } = {}) {
  const tries = {};
  const finish = async (status, note = '') => {
    term.status = status;
    term.note = note;
    term.updated = new Date().toISOString();
    await save(term);
    onProgress(term);
    return { status, note };
  };
  term.status = 'drafting';
  term.note = '';

  for (;;) {
    const job = jobsFor(term).map((j) => ({ ...j, docIds: j.docIds.filter((id) => (tries[id] || 0) < TRIES) })).find((j) => j.docIds.length);
    if (!job) break;
    const docs = job.docIds.map((id) => term.docs.find((d) => d.id === id));
    docs.forEach((d) => { d.status = 'drafting'; });
    onProgress(term);

    let reply = null;
    if (mode === 'demo') {
      reply = docs.map((d) => demoText(term, d));
    } else {
      const req = promptFor(term, job);
      for (let attempt = 0; ; attempt++) {
        try {
          const { text } = await generate({ ...req, signal });
          reply = text;
          break;
        } catch (e) {
          if (isAbort(e) || signal?.aborted) {
            docs.forEach((d) => { if (d.status === 'drafting') d.status = 'waiting'; });
            return finish('stopped');
          }
          docs.forEach((d) => { if (d.status === 'drafting') d.status = 'waiting'; });
          if (e?.kind === 'limit' && attempt < WAITS.length) {
            onProgress(term, { waiting: WAITS[attempt] });
            try { await sleep(WAITS[attempt], signal); } catch { return finish('stopped'); }
            docs.forEach((d) => { d.status = 'drafting'; });
            continue;
          }
          if (e?.kind === 'limit') return finish('paused', NOTES.limit);
          if (e?.kind === 'limit-daily') return finish('paused', NOTES.daily);
          return finish('paused', e?.message || NOTES.failed);
        }
      }
    }

    const put = (d, text) => {
      if (d.edited) return;
      if (text) { d.text = text; d.status = 'done'; return; }
      tries[d.id] = (tries[d.id] || 0) + 1;
      d.status = tries[d.id] >= TRIES ? 'failed' : 'waiting';
    };
    if (Array.isArray(reply)) docs.forEach((d, i) => put(d, reply[i]));
    else if (job.kind === 'lesson') {
      const got = splitLessons(reply);
      docs.forEach((d) => put(d, got.get(d.n)));
    } else put(docs[0], reply);

    term.updated = new Date().toISOString();
    await save(term);
    onProgress(term);
    if (signal?.aborted) return finish('stopped');
  }

  return term.docs.some((d) => d.status !== 'done' && !d.edited) ? finish('paused', NOTES.failed) : finish('done');
}
