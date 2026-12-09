// Shared app state and the one teaching context all ten modules read.
import { GEMINI } from './config.js';
import { usualExamYear } from './data/curriculum.js';

export const prefs = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};

/** Starting examples, one per programme (acceptance scenarios 1 and 3). */
export const SAMPLE = {
  MYP: { group: 'Mathematics', subject: 'Mathematics', year: 'MYP 1', level: 'Standard', unit: 'Fractions', topics: 'Equivalent fractions; comparing and ordering fractions; adding and subtracting fractions; fractions in context', dur: 60 },
  DP: { group: 'Mathematics', subject: 'Mathematics: analysis and approaches', year: 'DP 1', level: 'SL', unit: 'Differentiation', topics: 'Gradient and the derivative; the power rule; tangents and normals; stationary points', dur: 60 },
};

export const S = {
  prog: prefs.get('pf-prog', 'MYP') === 'DP' ? 'DP' : 'MYP',
  tool: 'lesson',
  view: 'dashboard',
  ctx: prefs.get('pf-ctx', null),
  qty: prefs.get('pf-qty', {}),
  results: prefs.get('pf-drafts', {}) || {}, // 'MYP:lesson' -> { text, mode, ctx, model, date, parent, parentTitle, docId }
  pending: null, // parent document handed to the next module by "Create next"
  busy: false,
  abort: null,
  undo: [], // [{ key, res }] newest last
  redo: [],
  audience: 'teacher', // teacher, student or markscheme view
  proposal: null, // a change waiting for Accept or Reject
  termDoc: null, // { termId, docId, title, label } while a term set's document is open in the workspace
  uploads: [], // reference files: { id, name, kind, size, text, truncated }
  model: prefs.get('pf-model', GEMINI.defaultModel),
  models: prefs.get('pf-models', [GEMINI.defaultModel, GEMINI.lightModel]),
};

/** Make sure a context exists for the current programme, keeping shared settings like language. */
export function ensureCtx() {
  if (!S.ctx || S.ctx.prog !== S.prog) {
    const keep = S.ctx || {};
    S.ctx = {
      ...SAMPLE[S.prog], prog: S.prog, framework: 'Established MYP framework', session: 'May', exam: usualExamYear(SAMPLE[S.prog].year) || 2027, lpw: 4, marks: 30,
      calc: 'Not permitted', lang: keep.lang || 'English', ready: 'Mixed readiness', obj: '', ctx: '', notes: '',
    };
    prefs.set('pf-ctx', S.ctx);
  }
  return S.ctx;
}

const listeners = new Map();
export function on(evt, fn) { (listeners.get(evt) || listeners.set(evt, []).get(evt)).push(fn); }
export function emit(evt, data) { (listeners.get(evt) || []).forEach((fn) => fn(data)); }
