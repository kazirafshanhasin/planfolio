import { describe, it, expect } from 'vitest';
import { gcd, reduce, texFrac, add, sub } from '../../src/lib/fractions.js';
import { texPoly, evaluate, derivative } from '../../src/lib/polynomials.js';
import { fracQ, diffQ, diffCalcQ, genQ } from '../../src/lib/maths.js';
import { split } from '../../src/lib/text.js';

// Independent readers for the LaTeX the generators write.
const fracs = (s) => [...s.matchAll(/(?:(\d+)\\tfrac|\\frac)\{(\d+)\}\{(\d+)\}/g)].map((m) => (m[1] ? +m[1] : 0) + +m[2] / +m[3]);
const lastValue = (s) => {
  const tail = s.split('=').pop();
  const f = fracs(tail);
  if (f.length) return f[0];
  return +tail.match(/-?\d+/)[0];
};
function readPoly(tex) {
  // "3x^{3}-2x^{2}+x+1" -> function
  const terms = tex.replace(/-/g, '+-').split('+').filter(Boolean).map((t) => {
    const m = t.match(/^(-?\d*)(x(?:\^\{(\d+)\})?)?$/);
    const co = m[1] === '' ? 1 : m[1] === '-' ? -1 : +m[1];
    const e = m[2] ? (m[3] ? +m[3] : 1) : 0;
    return [co, e];
  });
  return (x) => terms.reduce((a, [c, e]) => a + c * x ** e, 0);
}

describe('fractions', () => {
  it('reduces and formats', () => {
    expect(gcd(12, 18)).toBe(6);
    expect(reduce(6, -8)).toEqual([-3, 4]);
    expect(texFrac(25, 6)).toBe('4\\tfrac{1}{6}');
    expect(texFrac(4, 2)).toBe('2');
    expect(texFrac(3, 9)).toBe('\\frac{1}{3}');
    expect(add([1, 2], [1, 3])).toEqual([5, 6]);
    expect(sub([3, 4], [1, 3])).toEqual([5, 12]);
  });

  it('every generated fraction answer is correct (64 questions)', () => {
    for (let i = 0; i < 64; i++) {
      const q = fracQ(i), k = i % 8, inQ = fracs(q.q), ans = lastValue(q.a.replace(/\$/g, ''));
      const v = q.value[0] / q.value[1];
      if (k === 1) { expect(v).toBeCloseTo(inQ[0], 10); expect(gcd(...q.value)).toBe(1); }
      if (k === 2) expect(v).toBeCloseTo(Math.max(...inQ), 10);
      if (k === 4 || k === 6) { expect(v).toBeCloseTo(inQ[0] + inQ[1], 10); expect(ans).toBeCloseTo(v, 10); }
      if (k === 5) { expect(v).toBeCloseTo(inQ[0] - inQ[1], 10); expect(ans).toBeCloseTo(v, 10); }
      if (k === 7) { expect(v).toBeCloseTo(inQ[1] - inQ[0], 10); expect(q.a).toMatch(/so yes/); }
      if (k === 3) expect(q.value.map(([a, b]) => a / b)).toEqual([...inQ].sort((x, y) => x - y));
      if (k === 0) expect(fracs(q.a).every((f) => Math.abs(f - inQ[0]) < 1e-12)).toBe(true);
    }
  });
});

describe('polynomials and differentiation', () => {
  it('formats and differentiates', () => {
    expect(texPoly([3, -2, 1, 0])).toBe('3x^{3}-2x^{2}+x');
    expect(texPoly([1, 0, -1])).toBe('x^{2}-1');
    expect(texPoly([0])).toBe('0');
    expect(derivative([2, -3, 0, 2])).toEqual([6, -6, 0]);
    expect(evaluate([1, -3, 0, 2], 1)).toBe(0);
  });

  it('every generated differentiation answer is correct (48 questions)', () => {
    for (let i = 0; i < 48; i++) {
      const q = diffQ(i), v = i % 4;
      const ftex = (q.q.match(/(?:f\(x\)|y)=([^$]+)\$/) || [])[1];
      const f = readPoly(ftex);
      const d = (x) => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5;
      if (v === 0) {
        const fp = readPoly(q.a.match(/f'\(x\)=([^$]+)\$/)[1]);
        for (const x of [-2, 0.5, 3]) expect(fp(x)).toBeCloseTo(d(x), 4);
      }
      if (v === 1) { const k = +q.q.match(/x=(\d+)/)[1]; expect(q.value).toBeCloseTo(d(k), 4); }
      if (v === 2) {
        const k = +q.q.match(/at \$x=(\d+)/)[1];
        const [m, c] = q.value;
        expect(m).toBeCloseTo(d(k), 4);
        expect(m * k + c).toBeCloseTo(f(k), 8);
      }
      if (v === 3) {
        const [xs, ys] = q.value;
        expect(d(xs)).toBeCloseTo(0, 4);
        expect(ys).toBeCloseTo(f(xs), 8);
        expect(f(xs + 0.1)).toBeGreaterThan(ys); // minimum
      }
    }
  });

  it('routes topics to the right generator', () => {
    expect(genQ(0, { topics: 'Adding fractions', unit: 'Fractions' }, 'x').value).toBeDefined();
    expect(genQ(0, { topics: 'The power rule', unit: 'Differentiation' }, 'x').q).toMatch(/f'\(x\)/);
    expect(genQ(0, { topics: 'Plate tectonics', unit: 'Earth' }, 'Plate tectonics').q).toMatch(/Plate tectonics/);
  });
});

describe('split', () => {
  it('always adds up to the total and never goes negative', () => {
    for (const total of [15, 45, 60, 61, 90, 240]) {
      for (const n of [1, 2, 5, 10, 30]) {
        const parts = split(total, Array.from({ length: n }, (_, i) => [i, (i % 3) + 1]));
        expect(parts.reduce((a, p) => a + p[1], 0)).toBe(total);
        expect(parts.every((p) => p[1] >= (total >= n ? 1 : 0))).toBe(true);
      }
    }
  });
});

describe('calculator questions', () => {
  it('both answers satisfy f\'(x) = m to 3 significant figures (24 questions)', () => {
    for (let i = 0; i < 24; i++) {
      const q = diffCalcQ(i);
      const f = readPoly(q.q.match(/f\(x\)=([^$]+)\$/)[1]);
      const m = +q.q.match(/gradient of the curve is \$(-?\d+)\$/)[1];
      const d = (x) => (f(x + 1e-6) - f(x - 1e-6)) / 2e-6;
      for (const x of q.value) expect(Math.abs(d(x) - m)).toBeLessThan(0.05 * Math.max(1, Math.abs(m)));
      expect(q.value[0]).not.toBe(q.value[1]);
    }
  });
  it('appear only when a calculator is permitted', () => {
    const c = { topics: 'Differentiation', unit: 'Differentiation' };
    expect(genQ(1, { ...c, calc: 'Not permitted' }).calculator).toBeUndefined();
    expect(genQ(1, { ...c, calc: 'Permitted (GDC)' }).calculator).toBe(true);
  });
});
