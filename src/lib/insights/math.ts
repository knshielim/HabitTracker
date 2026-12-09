/** Small statistics helpers for the insight engine. */

export function pearson(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return 0;
  let sx = 0, sy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; }
  const mx = sx / n, my = sy / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx, b = ys[i] - my;
    num += a * b; dx += a * a; dy += b * b;
  }
  const den = Math.sqrt(dx * dy);
  return den === 0 ? 0 : num / den;
}

/** Phi coefficient for two binary series (co-occurrence strength, −1…1). */
export function phi(a: boolean[], b: boolean[]): number {
  let n11 = 0, n10 = 0, n01 = 0, n00 = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] && b[i]) n11++;
    else if (a[i]) n10++;
    else if (b[i]) n01++;
    else n00++;
  }
  const den = Math.sqrt((n11 + n10) * (n01 + n00) * (n11 + n01) * (n10 + n00));
  return den === 0 ? 0 : (n11 * n00 - n10 * n01) / den;
}

/** Percentage change from a to b, rounded. Returns null when a is 0. */
export function pctChange(a: number, b: number): number | null {
  if (a === 0) return null;
  return Math.round(((b - a) / a) * 100);
}
