import { APP } from '../config.js';
export const topicsOf = (c) => String(c.topics || '').split(/[;\n]+/).map((s) => s.trim()).filter(Boolean);

/**
 * Split a total into whole parts in proportion to weights, by largest remainder.
 * The parts always add up to the total, are never negative, and are at least 1 when the total allows.
 */
export function split(total, parts) {
  const n = parts.length;
  if (!n) return [];
  const floor = total >= n ? 1 : 0;
  const spare = total - floor * n;
  const ws = parts.map((p) => p[1]);
  const sum = ws.reduce((a, b) => a + b, 0) || 1;
  const raw = ws.map((w) => (spare * w) / sum);
  const out = raw.map((r) => floor + Math.floor(r));
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k = (k + 1) % n, left--) out[order[k][1]]++;
  return parts.map((p, i) => [p[0], out[i]]);
}

export const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const isoDate = () => new Date().toISOString().slice(0, 10);
export const wordCount = (t) => (String(t).trim() ? String(t).trim().split(/\s+/).length : 0);
export const safeFileName = (s) =>
  String(s).replace(/[^a-z0-9 -]/gi, '').trim().replace(/ +/g, '-').slice(0, 70) || APP.name;
