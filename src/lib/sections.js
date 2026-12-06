// A document is a list of sections, split at "## " headings. Section 0 is the title and stamp.
// Sections let the teacher change one part, and let Planfolio derive student, teacher and markscheme views.

/** Split Markdown into sections: [{ index, title, text }]. Joining every text gives the original back. */
export function splitSections(text) {
  const src = String(text ?? '');
  const lines = src.split('\n');
  const out = [];
  let cur = { title: '', lines: [] };
  for (const line of lines) {
    const m = line.match(/^## (.*)/);
    if (m) {
      out.push(cur);
      cur = { title: m[1].trim(), lines: [line] };
    } else cur.lines.push(line);
  }
  out.push(cur);
  return out.map((s, index) => ({ index, title: s.title || 'Title and details', text: s.lines.join('\n') })).filter((s, i) => i > 0 || s.text.trim());
}

export const joinSections = (sections) => sections.map((s) => s.text).join('\n');

/**
 * Replace one section's text, but only if it still reads exactly as it did when the change was proposed.
 * Returns the new document, or null when the teacher has edited that section since.
 */
export function replaceSection(doc, oldText, newText) {
  const src = String(doc);
  const at = src.indexOf(oldText);
  if (at < 0 || src.indexOf(oldText, at + 1) >= 0) return null;
  const tail = oldText.endsWith('\n') && !newText.endsWith('\n') ? '\n' : '';
  return src.slice(0, at) + newText + tail + src.slice(at + oldText.length);
}

// Headings that belong to the teacher only.
const TEACHER_ONLY = /^(Teacher markscheme|Markscheme|Blueprint|Teacher review|Teacher notes|Answers?|Answer key|Expected responses?|Curriculum record)\b/i;
const MARKSCHEME = /^(Teacher markscheme|Markscheme|Answers?|Answer key)\b/i;

/** Which audience views a tool's document supports. */
export function audiencesFor(tool, text) {
  const t = String(text);
  const hasMs = /^## (Teacher markscheme|Markscheme|Answer key)/im.test(t);
  if (tool === 'formative') return /^## Student version/m.test(t) ? ['teacher', 'student'] : ['teacher'];
  if (['summative', 'worksheet', 'homework'].includes(tool)) return hasMs ? ['teacher', 'student', 'markscheme'] : ['teacher', 'student'];
  if (tool === 'differentiate' || tool === 'markscheme') return ['teacher'];
  return ['teacher'];
}

/** The text for one audience. Teacher sees everything. */
export function viewFor(tool, text, audience) {
  if (audience === 'teacher' || !audience) return text;
  const secs = splitSections(text);
  const head = secs[0] && !secs[0].text.startsWith('## ') ? [secs[0]] : [];
  if (audience === 'markscheme') {
    return joinSections([...head, ...secs.filter((s) => MARKSCHEME.test(s.title))]).trim() + '\n';
  }
  if (tool === 'formative') {
    const sv = secs.find((s) => /^Student version/i.test(s.title));
    return joinSections([...head, ...(sv ? [sv] : [])]).trim() + '\n';
  }
  const kept = secs.filter((s) => s === head[0] || !TEACHER_ONLY.test(s.title));
  // Drop a trailing page break left in front of a removed teacher section.
  return joinSections(kept).trimEnd().replace(/\n-{3,}$/, '').trim() + '\n';
}
