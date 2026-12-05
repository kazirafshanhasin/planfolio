// Exact fraction arithmetic for the demo question generators.
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => Math.abs(a * b) / (gcd(a, b) || 1);

/** Reduce n/d to lowest terms with a positive denominator. */
export function reduce(n, d) {
  if (d === 0) throw new RangeError('Denominator cannot be zero');
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return [(s * n) / g, (s * d) / g];
}

/** LaTeX for n/d in lowest terms: an integer, a proper fraction or a mixed number. */
export function texFrac(n, d) {
  [n, d] = reduce(n, d);
  if (d === 1) return String(n);
  const neg = n < 0;
  const a = Math.abs(n);
  if (a > d) {
    const w = Math.floor(a / d), r = a % d;
    return `${neg ? '-' : ''}${w}\\tfrac{${r}}{${d}}`;
  }
  return `${neg ? '-' : ''}\\frac{${a}}{${d}}`;
}

/** Add, subtract and compare fractions given as [n, d] pairs. */
export const add = ([a, b], [c, d]) => reduce(a * d + c * b, b * d);
export const sub = ([a, b], [c, d]) => reduce(a * d - c * b, b * d);
export const compare = ([a, b], [c, d]) => Math.sign(a * d - c * b);
