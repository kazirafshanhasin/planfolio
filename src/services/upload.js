// Reference files read in the browser: PDF (pdf.js), DOCX (mammoth) and TXT.
// The text is reference data only. It is never run, never treated as instructions,
// and kept only in memory unless the teacher chooses to keep it.
import { cleanText } from './sanitize.js';
import { APP } from '../config.js';

export const MAX_BYTES = 5 * 1024 * 1024;
export const MAX_CHARS = 60000;

export function kindOf(file) {
  const n = file.name.toLowerCase();
  if (n.endsWith('.pdf') || file.type === 'application/pdf') return 'pdf';
  if (n.endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'docx';
  if (n.endsWith('.txt') || file.type === 'text/plain') return 'txt';
  return null;
}

async function pdfText(buf) {
  const pdfjs = await import('pdfjs-dist');
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const base = new URL(`${import.meta.env.BASE_URL}pdfjs/`, window.location.href).href;
  const task = pdfjs.getDocument({
    data: new Uint8Array(buf),
    isEvalSupported: false,
    disableFontFace: true,
    useSystemFonts: false,
    standardFontDataUrl: `${base}standard_fonts/`,
    cMapUrl: `${base}cmaps/`,
    cMapPacked: true,
    useWorkerFetch: true,
  });
  const doc = await task.promise;
  const pages = [];
  for (let p = 1; p <= Math.min(doc.numPages, 60); p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    let line = '', out = '', lastY = null;
    for (const it of tc.items) {
      const y = it.transform?.[5];
      if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 2) { out += `${line.trimEnd()}\n`; line = ''; }
      line += it.str + (it.hasEOL ? '\n' : '');
      if (y !== undefined) lastY = y;
    }
    pages.push(out + line);
  }
  await task.destroy();
  return pages.join('\n');
}

async function docxText(buf) {
  const mammoth = (await import('mammoth/mammoth.browser.js')).default;
  const r = await mammoth.extractRawText({ arrayBuffer: buf });
  return r.value;
}

/** Read one file. Resolves to { name, kind, size, text, truncated } or throws an Error with a plain message. */
export async function readReference(file) {
  const kind = kindOf(file);
  if (!kind) throw new Error(`${file.name}: use a PDF, DOCX or TXT file.`);
  if (file.size > MAX_BYTES) throw new Error(`${file.name} is larger than 5 MB.`);
  let text;
  try {
    const buf = await file.arrayBuffer();
    text = kind === 'pdf' ? await pdfText(buf) : kind === 'docx' ? await docxText(buf) : new TextDecoder().decode(buf);
  } catch (e) {
    console.warn(`${APP.name} could not read`, file.name, e);
    throw new Error(`${file.name} could not be read. Try saving it again as PDF, DOCX or TXT.`);
  }
  const clean = cleanText(text).replace(/\n{3,}/g, '\n\n').trim();
  if (!clean) throw new Error(`${file.name} has no readable text. Scanned pages need text, not images.`);
  return { name: file.name.slice(0, 120), kind, size: file.size, text: clean.slice(0, MAX_CHARS), truncated: clean.length > MAX_CHARS };
}
