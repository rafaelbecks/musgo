/**
 * Lenia growth mapping G:[0,1]→[-1,1] (Chan 2019).
 * gn: 1 polynomial, 2 Gaussian, 3 step.
 */

/**
 * @param {number} u potential
 * @param {number} m μ
 * @param {number} s σ
 * @param {number} [gn=1]
 */
export function growthAt(u, m, s, gn = 1) {
  const ss = Math.max(1e-8, s);
  switch (gn) {
    case 2:
      return Math.exp(-((u - m) * (u - m)) / (2 * ss * ss)) * 2 - 1;
    case 3:
      return Math.abs(u - m) <= ss ? 1 : -1;
    case 1:
    default: {
      const t = Math.max(0, 1 - ((u - m) * (u - m)) / (9 * ss * ss));
      return t ** 4 * 2 - 1;
    }
  }
}

/**
 * Apply growth to a potential field in place into `out`.
 * @param {Float32Array} potential
 * @param {Float32Array} out
 * @param {number} m
 * @param {number} s
 * @param {number} [gn=1]
 */
export function applyGrowth(potential, out, m, s, gn = 1) {
  for (let i = 0; i < potential.length; i++) {
    out[i] = growthAt(potential[i], m, s, gn);
  }
}
