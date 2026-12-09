// "Download everything": a whole term as one ZIP of Word files, each in its fixed orientation.
import { zipSync } from 'fflate';
import { makeDocx } from '../services/docx.js';
import { splitSections, joinSections, viewFor } from '../lib/sections.js';
import { safeFileName } from '../lib/text.js';
import { fmtDate } from '../lib/term.js';
import { withStamp } from './jobs.js';

const BREAK = '\n\n---\n\n';
const done = (d) => d.status === 'done' && d.text;

export const zipName = (term) => `${safeFileName(term.brief?.unit || term.title).replace(/-/g, ' ')} term set.zip`;

/** The one-line stamp under each file's header. */
export function termMeta(term) {
  const b = term.brief || {};
  const when = b.prog === 'MYP' ? b.framework : `${b.session} ${b.exam} session`;
  return [term.mode === 'ai' ? 'AI draft' : 'Demo template', b.prog, b.subject, b.year, b.level && b.level !== 'Not applicable' ? b.level : '', when,
    `${fmtDate(b.start)} – ${fmtDate(b.end)}`, 'teacher review required'].filter(Boolean).join(' · ');
}

/** An assessment as a student paper, then its markscheme on a new page. */
function paperThenMarkscheme(doc) {
  if (doc.kind === 'formative') {
    const secs = splitSections(doc.text);
    const teacher = joinSections(secs.filter((s) => !/^Student version/i.test(s.title))).trimEnd().replace(/\n-{3,}$/, '');
    return `${viewFor('formative', doc.text, 'student').trim()}${BREAK}${teacher.replace(/^# .*\n/, '# Expected responses\n').trim()}\n`;
  }
  return `${viewFor('summative', doc.text, 'student').trim()}${BREAK}${viewFor('summative', doc.text, 'markscheme').trim()}\n`;
}

/** The files the ZIP will hold: { name, text, meta, orientation }. */
export function termFiles(term) {
  const meta = termMeta(term);
  const of = (kind) => term.docs.filter((d) => d.kind === kind).sort((a, b) => a.n - b.n);
  const unit = of('unit')[0];
  const files = [];
  if (unit) files.push({ name: '01 Unit planner.docx', orientation: 'landscape', meta, text: withStamp(done(unit) ? unit.text : `# ${unit.title}\n\n_Not drafted yet._`, unit.ctx) });
  const lessons = of('lesson');
  if (lessons.length) {
    const body = lessons.map((d) => (done(d) ? d.text.trim() : `## Lesson ${d.n} · ${fmtDate(d.date, 'long')}: ${d.lesson?.topic || ''}\n\n_Lesson ${d.n}: not drafted yet._`)).join(BREAK);
    files.push({ name: '02 Lesson plans.docx', orientation: 'portrait', meta, text: withStamp(`# Lesson plans: ${term.brief?.unit || term.title}\n\n${body}`, lessons[0].ctx) });
  }
  for (const d of of('formative')) {
    files.push({ name: `03 Formative ${d.n}.docx`, orientation: 'portrait', meta, text: withStamp(done(d) ? paperThenMarkscheme(d) : `# ${d.title}\n\n_Not drafted yet._`, d.ctx) });
  }
  for (const d of of('summative')) {
    files.push({ name: '04 Summative.docx', orientation: 'portrait', meta, text: withStamp(done(d) ? paperThenMarkscheme(d) : `# ${d.title}\n\n_Not drafted yet._`, d.ctx) });
  }
  return files;
}

/** The ZIP's bytes. opts: the export settings (paper, school name and logo, Planfolio logo). */
export async function termZip(term, opts = {}) {
  const out = {};
  for (const f of termFiles(term)) {
    out[f.name] = new Uint8Array(await makeDocx(f.text, f.meta, { ...opts, orientation: f.orientation, asBuffer: true }));
  }
  return zipSync(out, { level: 6 });
}
