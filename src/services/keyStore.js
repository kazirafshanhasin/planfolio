// The teacher's own Gemini key. Kept in sessionStorage (this tab only, the default) or
// localStorage (remember on this device). Never put into a URL, log, export, saved document or backup.
const KEY = 'pf-gemini-key';

const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };

let memory = '';

export function getKey() {
  return memory || safe(() => sessionStorage.getItem(KEY), null) || safe(() => localStorage.getItem(KEY), null) || '';
}

/** Where the key is kept now: 'session', 'local' or null. */
export function keyPlace() {
  if (safe(() => sessionStorage.getItem(KEY), null)) return 'session';
  if (safe(() => localStorage.getItem(KEY), null)) return 'local';
  return memory ? 'session' : null;
}

export function saveKey(value, place = 'session') {
  const v = String(value || '').trim();
  removeKey();
  memory = v;
  if (!v) return;
  safe(() => (place === 'local' ? localStorage : sessionStorage).setItem(KEY, v));
}

export function removeKey() {
  memory = '';
  safe(() => sessionStorage.removeItem(KEY));
  safe(() => localStorage.removeItem(KEY));
}

export const hasKey = () => !!getKey();

/** Remove anything that looks like a Gemini key from text that is about to be stored or exported. */
export function scrubKey(text) {
  const k = getKey();
  let s = String(text);
  if (k) s = s.split(k).join('[removed]');
  return s.replace(/AIza[0-9A-Za-z_-]{35}/g, '[removed]');
}
