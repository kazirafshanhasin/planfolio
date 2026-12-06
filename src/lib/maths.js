// Demo question generators. Every answer is computed from the question's numbers, never typed.
import { gcd, lcm, reduce, texFrac as F } from './fractions.js';
import { texPoly, evaluate, derivative } from './polynomials.js';
import { caseQ } from './cases.js';

/** Fractions question i (MYP 1 style). Returns { q, a, m, lvl, value } where value is the exact answer if numeric. */
export function fracQ(i) {
  const k = i % 8;
  const a = [2, 3, 4, 5, 3, 2, 5, 3][Math.floor(i / 8) % 8];
  switch (k) {
    case 0: {
      const n = a, d = a + 1;
      return { q: `Write two fractions equivalent to $${F(n, d)}$.`, a: `For example $\\frac{${2 * n}}{${2 * d}}$ and $\\frac{${3 * n}}{${3 * d}}$ (multiply top and bottom by the same number).`, m: 2, lvl: 'Retrieval', value: reduce(n, d) };
    }
    case 1: {
      const n = 3 * a, d = 4 * a + 4;
      const [sn, sd] = reduce(n, d);
      return { q: `Simplify $\\frac{${n}}{${d}}$ fully.`, a: `$\\frac{${sn}}{${sd}}$ (divide by ${gcd(n, d)}).`, m: 2, lvl: 'Retrieval', value: [sn, sd] };
    }
    case 2: {
      const n1 = a + 2, d1 = a + 5, n2 = a + 1, d2 = a + 3;
      const L = lcm(d1, d2), x = (n1 * L) / d1, y = (n2 * L) / d2;
      const larger = x > y ? [n1, d1] : [n2, d2];
      return { q: `Which is larger, $${F(n1, d1)}$ or $${F(n2, d2)}$? Show your method.`, a: `Common denominator ${L}: $\\frac{${x}}{${L}}$ and $\\frac{${y}}{${L}}$, so $${F(...larger)}$ is larger.`, m: 3, lvl: 'Practice', value: reduce(...larger) };
    }
    case 3: {
      const fs = [[2, 3], [3, 5], [7, 10]];
      const L = fs.reduce((acc, f) => lcm(acc, f[1]), 1);
      const sorted = [...fs].sort((p, q) => p[0] / p[1] - q[0] / q[1]);
      return {
        q: `Order from smallest to largest: ${fs.map((f) => `$\\frac{${f[0]}}{${f[1]}}$`).join(', ')}.`,
        a: `With denominator ${L}: ${fs.map((f) => (f[0] * L) / f[1]).join(', ')}, so $${sorted.map((f) => `\\frac{${f[0]}}{${f[1]}}`).join('<')}$.`,
        m: 3, lvl: 'Practice', value: sorted,
      };
    }
    case 4: {
      const n1 = 2, d1 = a + 3, n2 = 1, d2 = a + 1;
      const L = lcm(d1, d2);
      const sum = (n1 * L) / d1 + (n2 * L) / d2;
      return { q: `Calculate $${F(n1, d1)}+${F(n2, d2)}$.`, a: `$\\frac{${(n1 * L) / d1}}{${L}}+\\frac{${(n2 * L) / d2}}{${L}}=${F(sum, L)}$`, m: 3, lvl: 'Practice', value: reduce(sum, L) };
    }
    case 5: {
      const n1 = a + 3, d1 = a + 4, n2 = 1, d2 = 4;
      const L = lcm(d1, d2), r = (n1 * L) / d1 - (n2 * L) / d2;
      return { q: `Calculate $${F(n1, d1)}-${F(n2, d2)}$.`, a: `$\\frac{${(n1 * L) / d1}}{${L}}-\\frac{${(n2 * L) / d2}}{${L}}=${F(r, L)}$`, m: 3, lvl: 'Practice', value: reduce(r, L) };
    }
    case 6: {
      const [w1, n1, d1] = [1, 1, 2], [w2, n2, d2] = [2, 2, 3];
      const L = lcm(d1, d2), t = ((w1 * d1 + n1) * L) / d1 + ((w2 * d2 + n2) * L) / d2;
      return { q: `Calculate $${w1}\\tfrac{${n1}}{${d1}}+${w2}\\tfrac{${n2}}{${d2}}$, giving a mixed number.`, a: `$\\frac{${((w1 * d1 + n1) * L) / d1}}{${L}}+\\frac{${((w2 * d2 + n2) * L) / d2}}{${L}}=\\frac{${t}}{${L}}=${F(t, L)}$`, m: 4, lvl: 'Reasoning', value: reduce(t, L) };
    }
    default: {
      const have = [3, 4], use = [1, 3];
      const L = lcm(have[1], use[1]);
      const h = (have[0] * L) / have[1], u = (use[0] * L) / use[1], r = h - u;
      const twice = 2 * u;
      return {
        q: `A recipe needs $\\frac{${use[0]}}{${use[1]}}$ of a cup of milk. Rafi has $\\frac{${have[0]}}{${have[1]}}$ of a cup. How much is left after cooking? Explain whether he could cook it twice.`,
        a: `$\\frac{${h}}{${L}}-\\frac{${u}}{${L}}=${F(r, L)}$ cup left. Twice needs $${F(twice, L)}=\\frac{${twice}}{${L}}${twice <= h ? '\\le' : '>'}\\frac{${h}}{${L}}$, so ${twice <= h ? 'yes' : 'no'}.`,
        m: 4, lvl: 'Reasoning', value: reduce(r, L),
      };
    }
  }
}

/** Differentiation question i (DP Mathematics AA SL style), polynomials only. */
export function diffQ(i) {
  const a = (i % 3) + 1, b = -(i % 4) - 2, c = (i % 5) + 1, d = i % 3;
  const k = i % 2 ? 2 : 1, v = i % 4;
  const f = [a, b, c, d], fp = derivative(f);
  switch (v) {
    case 0:
      return { q: `Given $f(x)=${texPoly(f)}$, find $f'(x)$.`, a: `$f'(x)=${texPoly(fp)}$ (A1 for each correct term, award A2 for fully correct).`, m: 3, lvl: 'Retrieval', value: fp };
    case 1:
      return { q: `Given $f(x)=${texPoly(f)}$, find the gradient of the curve at $x=${k}$.`, a: `$f'(x)=${texPoly(fp)}$ (M1); $f'(${k})=${evaluate(fp, k)}$ (A1).`, m: 3, lvl: 'Practice', value: evaluate(fp, k) };
    case 2: {
      const m = evaluate(fp, k), y = evaluate(f, k), cc = y - m * k;
      return { q: `Find the equation of the tangent to $y=${texPoly(f)}$ at $x=${k}$.`, a: `Point $(${k},${y})$ (A1); gradient $${m}$ (M1 A1); $y=${texPoly([m, cc])}$ (A1).`, m: 4, lvl: 'Practice', value: [m, cc] };
    }
    default: {
      const p = (i % 3) + 1, q2 = -2 * p * ((i % 2) + 1), r = i % 5;
      const g = [p, q2, r], gp = derivative(g);
      const xs = -q2 / (2 * p), ys = evaluate(g, xs);
      return { q: `Find the coordinates of the stationary point of $y=${texPoly(g)}$ and state its nature.`, a: `$\\frac{dy}{dx}=${texPoly(gp)}=0$ (M1) so $x=${xs}$ (A1), $y=${ys}$ (A1); minimum because $\\frac{d^2y}{dx^2}=${2 * p}>0$ (R1).`, m: 4, lvl: 'Reasoning', value: [xs, ys] };
    }
  }
}

const LEVELS = ['Retrieval', 'Practice', 'Reasoning', 'Extension'];

/** Pick a generator from the topic. Non-maths topics get a structured stem with no invented answer. */
export function genQ(i, c, topic) {
  const t = `${c.topics || ''} ${c.unit || ''}`.toLowerCase();
  if (/fraction/.test(t)) return fracQ(i);
  if (/differentia|derivative|tangent|stationary/.test(t)) return calcAllowed(c) && i % 2 === 1 ? diffCalcQ(i) : diffQ(i);
  if (c.prog === 'DP' && /Business management|Economics/.test(c.subject || '')) return caseQ(i, c.subject);
  const lv = LEVELS[Math.min(3, Math.floor((i * 4) / Math.max(4, c.qty || 8)))];
  const stems = {
    Retrieval: `Define the key term used in "${topic}" and give one example.`,
    Practice: `Apply what you learned about ${topic} to a new example. Show each step.`,
    Reasoning: `Explain why ${topic} matters, using evidence from class.`,
    Extension: `Evaluate a claim about ${topic}: to what extent is it true? Justify your view.`,
  };
  return {
    q: stems[lv],
    a: 'Look for: accurate subject vocabulary, a relevant example and a justified explanation. Teacher to add the model answer for this subject.',
    m: lv === 'Retrieval' ? 2 : lv === 'Practice' ? 3 : 4,
    lvl: lv,
  };
}

const sf3 = (x) => Number(x.toPrecision(3));

/** True only for "Permitted (GDC)"; "Not permitted" must never count. */
export const calcAllowed = (c) => /^permitted/i.test(String(c?.calc || '').trim());

/**
 * Calculator-permitted differentiation question: solve f'(x) = m with technology.
 * f'(x) = 3a x^2 + 2b x + c, and m = c + 5 keeps the discriminant positive, so there are always two answers.
 */
export function diffCalcQ(i) {
  const a = (i % 3) + 1, b = -(i % 4) - 2, c = (i % 5) + 1, d = i % 3;
  const f = [a, b, c, d], fp = derivative(f), m = c + 5;
  const A = 3 * a, B = 2 * b, C = c - m;
  const disc = B * B - 4 * A * C;
  const roots = [(-B - Math.sqrt(disc)) / (2 * A), (-B + Math.sqrt(disc)) / (2 * A)].map(sf3);
  return {
    q: `Given $f(x)=${texPoly(f)}$, use your graphic display calculator to find the values of $x$ where the gradient of the curve is $${m}$. Give your answers to 3 significant figures.`,
    a: `$f'(x)=${texPoly(fp)}=${m}$ (M1), so $${texPoly([A, B, C])}=0$ (A1); $x=${roots[0]}$ or $x=${roots[1]}$ (A1 A1).`,
    m: 4, lvl: 'Practice', value: roots, calculator: true,
  };
}
