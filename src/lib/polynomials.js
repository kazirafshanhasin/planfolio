// Polynomials as coefficient arrays, highest power first: [3, -2, 1] is 3x^2 - 2x + 1.

/** LaTeX for a polynomial. */
export function texPoly(c) {
  let s = '';
  const p = c.length - 1;
  c.forEach((k, j) => {
    const e = p - j;
    if (!k) return;
    const sign = k < 0 ? '-' : s ? '+' : '';
    const abs = Math.abs(k);
    const co = abs === 1 && e > 0 ? '' : abs;
    s += sign + co + (e > 1 ? `x^{${e}}` : e === 1 ? 'x' : '');
  });
  return s || '0';
}

export const evaluate = (c, x) => c.reduce((acc, k) => acc * x + k, 0);

export function derivative(c) {
  const p = c.length - 1;
  if (p < 1) return [0];
  return c.slice(0, -1).map((k, j) => k * (p - j));
}
