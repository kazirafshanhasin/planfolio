// Export settings kept in this browser: paper, orientation, the Planfolio logo option,
// the teacher's school logo and school name. Nothing here ever holds the Gemini key.
import { prefs } from '../state.js';

/** Page sizes in twentieths of a point (Word) and the CSS @page keyword (print). */
export const PAPER = {
  A4: { w: 11906, h: 16838, css: 'A4', label: 'A4' },
  Letter: { w: 12240, h: 15840, css: 'letter', label: 'US Letter' },
};

/** Letter where it is the local standard, A4 everywhere else. */
export function defaultPaper(lang = globalThis.navigator?.language || '') {
  return /-(US|CA|MX|PH|CL|CO|VE|GT|CR|PA|DO|PR|SV)$/i.test(lang) ? 'Letter' : 'A4';
}

export const LOGO_KEY = 'pf-school-logo';
const OPTS_KEY = 'pf-export';
export const MAX_LOGO_FILE = 2 * 1024 * 1024; // 2 MB
const LOGO_BOX = { w: 640, h: 200 }; // stored size; plenty for a header at print resolution

export function getExportOpts() {
  const o = prefs.get(OPTS_KEY, {}) || {};
  return {
    paper: PAPER[o.paper] ? o.paper : defaultPaper(),
    orientation: o.orientation === 'landscape' ? 'landscape' : 'portrait',
    planfolioLogo: o.planfolioLogo === true, // off by default
    schoolName: typeof o.schoolName === 'string' ? o.schoolName.slice(0, 120) : '',
  };
}

/** Save only the known settings; anything else passed in is dropped. */
export function setExportOpts(patch) {
  const { paper, orientation, planfolioLogo, schoolName } = { ...getExportOpts(), ...patch };
  prefs.set(OPTS_KEY, { paper, orientation, planfolioLogo, schoolName });
  return getExportOpts();
}

/** { src: 'data:image/png;base64,...', w, h } or null. */
export function getSchoolLogo() {
  const l = prefs.get(LOGO_KEY, null);
  return l && typeof l.src === 'string' && l.src.startsWith('data:image/png;base64,') && l.w > 0 && l.h > 0 ? l : null;
}
export const clearSchoolLogo = () => { try { localStorage.removeItem(LOGO_KEY); } catch { /* storage blocked */ } };

/** Load an image source (same-origin URL, data: or blob:) into an <img>. */
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = src;
  });
}

/** Draw an image onto a canvas no larger than box, keeping its proportions. Returns a PNG data URL. */
function toPng(img, box) {
  const scale = Math.min(1, box.w / img.naturalWidth, box.h / img.naturalHeight);
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  return { src: c.toDataURL('image/png'), w, h };
}

/**
 * A PNG or JPEG school logo, re-drawn as a small PNG so it fits in browser storage
 * and drops anything else the file carried (metadata, scripts in odd formats).
 */
export async function readSchoolLogo(file) {
  if (!/^image\/(png|jpeg)$/.test(file.type)) throw new Error('type');
  if (file.size > MAX_LOGO_FILE) throw new Error('size');
  const url = URL.createObjectURL(file);
  try {
    const logo = toPng(await loadImage(url), LOGO_BOX);
    if (!prefs.set(LOGO_KEY, logo)) throw new Error('storage');
    return logo;
  } finally { URL.revokeObjectURL(url); }
}

/** Bytes of a base64 data URL. */
export function dataUrlBytes(src) {
  const bin = atob(src.slice(src.indexOf(',') + 1));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** The Planfolio logo as PNG bytes. Read through an <img> because the page's CSP only lets fetch() reach Google. */
export const planfolioLogoSrc = () => `${import.meta.env.BASE_URL}logo-light.png`;
export async function planfolioLogoBytes() {
  const img = await loadImage(planfolioLogoSrc());
  const { src, w, h } = toPng(img, { w: img.naturalWidth, h: img.naturalHeight });
  return { data: dataUrlBytes(src), w, h };
}

/** Logo size for a header: fixed height, width from the proportions, capped. */
export function fitLogo(w, h, height, maxWidth) {
  let width = Math.round((w / h) * height);
  if (width > maxWidth) { height = Math.round((h / w) * maxWidth); width = maxWidth; }
  return { width, height };
}
