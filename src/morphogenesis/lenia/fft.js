/**
 * In-place radix-2 complex FFT for power-of-2 lengths.
 * Arrays are interleaved [re0, im0, re1, im1, ...].
 */

function bitReverse(n, bits) {
  let r = 0;
  for (let i = 0; i < bits; i++) {
    r = (r << 1) | (n & 1);
    n >>= 1;
  }
  return r;
}

/**
 * @param {Float32Array} data interleaved complex
 * @param {boolean} inverse
 */
export function fft1d(data, inverse = false) {
  const n = data.length >> 1;
  let bits = 0;
  while (1 << bits < n) bits++;

  for (let i = 0; i < n; i++) {
    const j = bitReverse(i, bits);
    if (j > i) {
      const ir = i * 2;
      const jr = j * 2;
      const tr = data[ir];
      const ti = data[ir + 1];
      data[ir] = data[jr];
      data[ir + 1] = data[jr + 1];
      data[jr] = tr;
      data[jr + 1] = ti;
    }
  }

  const sign = inverse ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const ang = (sign * 2 * Math.PI) / len;
    const wrStep = Math.cos(ang);
    const wiStep = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wr = 1;
      let wi = 0;
      for (let j = 0; j < half; j++) {
        const u = (i + j) * 2;
        const v = (i + j + half) * 2;
        const tr = wr * data[v] - wi * data[v + 1];
        const ti = wr * data[v + 1] + wi * data[v];
        data[v] = data[u] - tr;
        data[v + 1] = data[u + 1] - ti;
        data[u] += tr;
        data[u + 1] += ti;
        const nwr = wr * wrStep - wi * wiStep;
        wi = wr * wiStep + wi * wrStep;
        wr = nwr;
      }
    }
  }

  if (inverse) {
    const inv = 1 / n;
    for (let i = 0; i < data.length; i++) data[i] *= inv;
  }
}

/**
 * 2D FFT of a size×size real field into interleaved complex spectrum.
 * @param {Float32Array} real size*size
 * @param {Float32Array} complex size*size*2 (output)
 * @param {boolean} inverse
 * @param {Float32Array} [rowScratch]
 */
export function fft2d(real, complex, inverse, rowScratch) {
  const size = Math.sqrt(real.length) | 0;
  const row = rowScratch ?? new Float32Array(size * 2);

  if (!inverse) {
    for (let y = 0; y < size; y++) {
      const base = y * size;
      for (let x = 0; x < size; x++) {
        row[x * 2] = real[base + x];
        row[x * 2 + 1] = 0;
      }
      fft1d(row, false);
      const cbase = base * 2;
      for (let x = 0; x < size * 2; x++) complex[cbase + x] = row[x];
    }
  } else {
    for (let y = 0; y < size; y++) {
      const cbase = y * size * 2;
      for (let x = 0; x < size * 2; x++) row[x] = complex[cbase + x];
      fft1d(row, true);
      for (let x = 0; x < size * 2; x++) complex[cbase + x] = row[x];
    }
  }

  // Columns
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      const i = (y * size + x) * 2;
      row[y * 2] = complex[i];
      row[y * 2 + 1] = complex[i + 1];
    }
    fft1d(row, inverse);
    for (let y = 0; y < size; y++) {
      const i = (y * size + x) * 2;
      complex[i] = row[y * 2];
      complex[i + 1] = row[y * 2 + 1];
    }
  }

  if (inverse) {
    for (let i = 0; i < size * size; i++) {
      real[i] = complex[i * 2];
    }
  }
}

/** Circular shift so DC moves between corner and center (Chan-style). */
export function fftshift2d(field, size, out) {
  const half = size >> 1;
  const dst = out ?? field;
  if (dst === field) {
    const tmp = new Float32Array(field.length);
    for (let y = 0; y < size; y++) {
      const ny = (y + half) % size;
      for (let x = 0; x < size; x++) {
        const nx = (x + half) % size;
        tmp[ny * size + nx] = field[y * size + x];
      }
    }
    field.set(tmp);
    return field;
  }
  for (let y = 0; y < size; y++) {
    const ny = (y + half) % size;
    for (let x = 0; x < size; x++) {
      const nx = (x + half) % size;
      dst[ny * size + nx] = field[y * size + x];
    }
  }
  return dst;
}
