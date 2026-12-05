// LaTeX to readable Unicode text, for Word exports and plain-text copies.
// Covers what classroom documents use: fractions, powers, indices, roots and common symbols.
const SYMBOLS = {
  '\\times': '×', '\\cdot': '·', '\\div': '÷', '\\pm': '±', '\\mp': '∓', '\\le': '≤', '\\leq': '≤', '\\ge': '≥', '\\geq': '≥',
  '\\neq': '≠', '\\ne': '≠', '\\approx': '≈', '\\equiv': '≡', '\\infty': '∞', '\\to': '→', '\\rightarrow': '→', '\\Rightarrow': '⇒',
  '\\leftarrow': '←', '\\Leftrightarrow': '⇔', '\\in': '∈', '\\notin': '∉', '\\subset': '⊂', '\\cup': '∪', '\\cap': '∩',
  '\\emptyset': '∅', '\\forall': '∀', '\\exists': '∃', '\\partial': '∂', '\\nabla': '∇', '\\sum': '∑', '\\prod': '∏', '\\int': '∫',
  '\\alpha': 'α', '\\beta': 'β', '\\gamma': 'γ', '\\delta': 'δ', '\\Delta': 'Δ', '\\epsilon': 'ε', '\\varepsilon': 'ε', '\\theta': 'θ',
  '\\lambda': 'λ', '\\mu': 'μ', '\\pi': 'π', '\\rho': 'ρ', '\\sigma': 'σ', '\\Sigma': 'Σ', '\\tau': 'τ', '\\phi': 'φ', '\\omega': 'ω',
  '\\Omega': 'Ω', '\\circ': '°', '\\degree': '°', '\\angle': '∠', '\\perp': '⊥', '\\parallel': '∥', '\\ldots': '…', '\\dots': '…',
  '\\cdots': '⋯', '\\quad': ' ', '\\qquad': '  ', '\\,': ' ', '\;': ' ', '\\!': '', '\\%': '%', '\\{': '{', '\\}': '}', '\\ ': ' ',
  '\\lt': '<', '\\gt': '>', '\\sin': 'sin', '\\cos': 'cos', '\\tan': 'tan', '\\ln': 'ln', '\\log': 'log', '\\exp': 'exp', '\\lim': 'lim',
};
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ' };
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎' };

/** Read one {group} or single token starting at i. Returns [content, nextIndex]. */
function arg(s, i) {
  while (s[i] === ' ') i++;
  if (s[i] === '{') {
    let depth = 0, j = i;
    for (; j < s.length; j++) {
      if (s[j] === '{') depth++;
      else if (s[j] === '}' && --depth === 0) break;
    }
    return [s.slice(i + 1, j), j + 1];
  }
  if (s[i] === '\\') {
    const m = s.slice(i).match(/^\\[a-zA-Z]+/);
    if (m) return [m[0], i + m[0].length];
  }
  return [s[i] ?? '', i + 1];
}

const wrap = (t) => (/^[\w.√²³⁰¹⁴-⁹]+$/u.test(t) ? t : `(${t})`);
const script = (t, map, mark) => ([...t].every((ch) => map[ch]) ? [...t].map((ch) => map[ch]).join('') : `${mark}${wrap(t)}`);

export function texToPlain(tex) {
  const s = String(tex);
  let out = '';
  for (let i = 0; i < s.length;) {
    const rest = s.slice(i);
    const cmd = rest.match(/^\\([a-zA-Z]+|[,;! %{}])/);
    if (cmd) {
      const name = cmd[0];
      i += name.length;
      if (/^\\[dt]?frac$/.test(name)) {
        const [a, i1] = arg(s, i), [b, i2] = arg(s, i1);
        i = i2;
        if (/\d$/.test(out)) out += ' '; // mixed number: 1 1/2, not 11/2
        out += `${wrap(texToPlain(a))}/${wrap(texToPlain(b))}`;
      } else if (name === '\\sqrt') {
        let n = '';
        if (s[i] === '[') { const e = s.indexOf(']', i); n = s.slice(i + 1, e); i = e + 1; }
        const [a, i1] = arg(s, i);
        i = i1;
        out += `${n ? script(n, SUP, '') : ''}√${wrap(texToPlain(a))}`;
      } else if (['\\text', '\\mathrm', '\\textbf', '\\mathbf', '\\operatorname', '\\mathit'].includes(name)) {
        const [a, i1] = arg(s, i);
        i = i1;
        out += texToPlain(a);
      } else if (name === '\\left' || name === '\\right' || name === '\\displaystyle') {
        // drop sizing commands, keep the delimiter that follows
      } else out += SYMBOLS[name] ?? name.slice(1);
      continue;
    }
    if (s[i] === '^' || s[i] === '_') {
      const [a, i1] = arg(s, i + 1);
      const t = texToPlain(a);
      out += s[i] === '^' ? script(t, SUP, '^') : script(t, SUB, '_');
      i = i1;
      continue;
    }
    if (s[i] === '{' || s[i] === '}') { i++; continue; }
    out += s[i++];
  }
  return out.replace(/\s+/g, ' ').trim();
}
