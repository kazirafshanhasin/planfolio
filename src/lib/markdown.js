// A small Markdown subset shared by the screen renderer, the print view and the DOCX writer.
// Supported: # ## ### headings, paragraphs, - and 1. lists, > quotes, pipe tables, --- page breaks,
// **bold**, _quiet_, and LaTeX between $ or $$.
// Rendering builds DOM nodes with textContent; untrusted text never reaches innerHTML.

const TABLE_RULE = /^\s*\|?\s*:?-{3,}/;

export const splitCells = (s) => s.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim());

/** Parse Markdown text into a flat list of blocks. */
export function parseBlocks(text) {
  const L = String(text || '').split(/\r?\n/);
  const out = [];
  let list = null;
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (!l.trim()) { list = null; continue; }
    if (l.includes('|') && TABLE_RULE.test(L[i + 1] || '')) {
      list = null;
      const rows = [splitCells(l)];
      i += 2;
      while (i < L.length && L[i].includes('|') && L[i].trim()) rows.push(splitCells(L[i++]));
      i--;
      out.push({ type: 'table', rows });
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { list = null; out.push({ type: 'hr' }); continue; }
    if (/^\s*\$\$\s*$/.test(l)) {
      // Display maths spread over several lines
      list = null;
      const body = [];
      i++;
      while (i < L.length && !/^\s*\$\$\s*$/.test(L[i])) body.push(L[i++]);
      out.push({ type: 'p', text: `$$${body.join(' ')}$$` });
      continue;
    }
    const h = l.match(/^(#{1,4})\s+(.*)/);
    const b = l.match(/^\s*([-*•]|\d+[.)])\s+(.*)/);
    const q = l.match(/^>\s?(.*)/);
    if (h) { list = null; out.push({ type: 'h', level: Math.min(3, h[1].length), text: h[2].trim() }); }
    else if (q) { list = null; out.push({ type: 'quote', text: q[1] }); }
    else if (b) {
      const type = /\d/.test(b[1]) ? 'ol' : 'ul';
      if (!list || list.type !== type) { list = { type, items: [] }; out.push(list); }
      list.items.push(b[2]);
    } else { list = null; out.push({ type: 'p', text: l.trim() }); }
  }
  return out;
}

// Inline tokens. Maths first, so _ and * inside LaTeX are left alone.
// Inline $...$ must not start or end with a space and must not be followed by a digit, so "$5 and $10" stays text.
const INLINE = /\$\$([^$]+?)\$\$|\$(?=\S)([^$\n]*?\S)\$(?!\d)|\*\*(.+?)\*\*|(?<![\w\\])_([^_\n]+?)_(?!\w)/g;

/** Split a line into tokens: { t: 'text' | 'bold' | 'em' | 'math', v, display?, children? } */
export function parseInline(text) {
  const s = String(text ?? '');
  const out = [];
  let last = 0;
  for (const m of s.matchAll(INLINE)) {
    if (m.index > last) out.push({ t: 'text', v: s.slice(last, m.index) });
    if (m[1] != null) out.push({ t: 'math', v: m[1].trim(), display: true });
    else if (m[2] != null) out.push({ t: 'math', v: m[2], display: false });
    else if (m[3] != null) out.push({ t: 'bold', v: m[3], children: parseInline(m[3]) });
    else out.push({ t: 'em', v: m[4], children: parseInline(m[4]) });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ t: 'text', v: s.slice(last) });
  return out;
}

/** Every LaTeX expression in a text, in order. */
export function mathIn(text) {
  const out = [];
  for (const b of parseBlocks(text)) {
    const lines = b.type === 'table' ? b.rows.flat() : b.items || [b.text || ''];
    for (const line of lines) {
      const walk = (toks) => toks.forEach((t) => (t.t === 'math' ? out.push(t.v) : t.children && walk(t.children)));
      walk(parseInline(line));
    }
  }
  return out;
}

/** Plain text for a line: markers removed, LaTeX kept as written. */
export function plainInline(text) {
  return parseInline(text).map((t) => (t.t === 'math' ? t.v : t.children ? plainInline(t.v) : t.v)).join('');
}

let katexModule = null;
/** Provide KaTeX once at start-up (kept injectable so unit tests run without a DOM). */
export function useKatex(k) { katexModule = k; }

function appendInline(parent, text, doc) {
  for (const tok of parseInline(text)) {
    if (tok.t === 'text') parent.append(doc.createTextNode(tok.v));
    else if (tok.t === 'math') {
      const span = doc.createElement('span');
      span.className = tok.display ? 'math display' : 'math';
      if (katexModule) {
        try {
          katexModule.render(tok.v, span, { throwOnError: true, displayMode: tok.display, output: 'htmlAndMathml', trust: false, strict: 'ignore' });
        } catch {
          span.className += ' tex-error';
          span.textContent = tok.v;
          span.title = 'This formula could not be read';
        }
      } else span.textContent = tok.v;
      parent.append(span);
    } else {
      const e = doc.createElement(tok.t === 'bold' ? 'strong' : 'em');
      appendInline(e, tok.v, doc);
      parent.append(e);
    }
  }
}

/** Render Markdown into a DOM node, replacing its children. */
export function render(text, node) {
  const doc = node.ownerDocument;
  const mk = (tag, cls) => { const e = doc.createElement(tag); if (cls) e.className = cls; return e; };
  node.replaceChildren();
  for (const b of parseBlocks(text)) {
    if (b.type === 'h') { const h = mk(`h${b.level}`); appendInline(h, b.text, doc); node.append(h); }
    else if (b.type === 'p') { const p = mk('p'); appendInline(p, b.text, doc); node.append(p); }
    else if (b.type === 'quote') { const q = mk('blockquote'); appendInline(q, b.text, doc); node.append(q); }
    else if (b.type === 'hr') node.append(mk('hr'));
    else if (b.type === 'ul' || b.type === 'ol') {
      const list = mk(b.type);
      b.items.forEach((it) => { const li = mk('li'); appendInline(li, it, doc); list.append(li); });
      node.append(list);
    } else if (b.type === 'table') {
      const wrap = mk('div', 'tw'), table = mk('table'), thead = mk('thead'), tbody = mk('tbody'), hr = mk('tr');
      const width = Math.max(...b.rows.map((r) => r.length));
      for (let k = 0; k < width; k++) { const th = mk('th'); th.scope = 'col'; appendInline(th, b.rows[0][k] || '', doc); hr.append(th); }
      thead.append(hr);
      b.rows.slice(1).forEach((r) => {
        const tr = mk('tr');
        for (let k = 0; k < width; k++) { const td = mk('td'); appendInline(td, r[k] || '', doc); tr.append(td); }
        tbody.append(tr);
      });
      table.append(thead, tbody);
      wrap.append(table);
      node.append(wrap);
    }
  }
}
