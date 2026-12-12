/**
 * Lenia kernel shell — concentric rings of a unimodal core (Chan 2019).
 * kn: 1 polynomial, 2 exponential, 3 step, 4 staircase.
 */

function kernelCore(r, kn) {
  if (r <= 0 || r >= 1) return 0;
  switch (kn) {
    case 2:
      return Math.exp(4 - 1 / (r * (1 - r)));
    case 3:
      return r >= 0.25 && r <= 0.75 ? 1 : 0;
    case 4:
      if (r >= 0.25 && r <= 0.75) return 1;
      if (r < 0.25) return 0.5;
      return 0;
    case 1:
    default:
      return (4 * r * (1 - r)) ** 4;
  }
}

/**
 * Build a size×size kernel with origin at (0,0) for FFT convolution
 * (toroidal wrap distances — no fftshift needed after multiply).
 *
 * @param {number} size
 * @param {{ R: number, rings: number[], kn?: number }} params
 * @param {Float32Array} [out]
 * @returns {Float32Array} normalized kernel (sums to 1)
 */
export function buildLeniaKernel(size, params, out) {
  const R = Math.max(1, params.R || 13);
  const rings = params.rings?.length ? params.rings : [1];
  const B = rings.length;
  const kn = params.kn ?? 1;
  const kernel = out && out.length === size * size ? out : new Float32Array(size * size);

  let sum = 0;
  for (let y = 0; y < size; y++) {
    const dy = y <= size / 2 ? y : y - size;
    for (let x = 0; x < size; x++) {
      const dx = x <= size / 2 ? x : x - size;
      const r = Math.hypot(dx, dy) / R;
      let v = 0;
      if (r < 1) {
        const Br = B * r;
        const bi = Math.min(Math.floor(Br), B - 1);
        const b = rings[bi] ?? 0;
        v = kernelCore(Math.min(Br % 1, 1 - 1e-12), kn) * b;
      }
      kernel[y * size + x] = v;
      sum += v;
    }
  }

  if (sum > 0) {
    const inv = 1 / sum;
    for (let i = 0; i < kernel.length; i++) kernel[i] *= inv;
  }
  return kernel;
}
