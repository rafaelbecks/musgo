import { buildLeniaKernel } from "./kernel.js";
import { applyGrowth } from "./growth.js";
import { fft2d } from "./fft.js";

function nextPow2(n) {
  let p = 64;
  while (p < n) p <<= 1;
  return Math.min(256, Math.max(64, p));
}

/**
 * Create a Lenia simulation session.
 * @param {{ size?: number }} [opts]
 */
export function createLeniaSession(opts = {}) {
  let size = nextPow2(opts.size ?? 128);
  let field = new Float32Array(size * size);
  let potential = new Float32Array(size * size);
  let growth = new Float32Array(size * size);
  let kernel = new Float32Array(size * size);
  let fieldSpectrum = new Float32Array(size * size * 2);
  let kernelSpectrum = new Float32Array(size * size * 2);
  let rowScratch = new Float32Array(size * 2);
  let kernelKey = "";
  let gen = 0;
  let mass = 0;
  let alive = true;

  const rule = {
    R: 13,
    T: 10,
    m: 0.15,
    s: 0.015,
    kn: 1,
    gn: 1,
    rings: [1],
  };

  function ensureSize(n) {
    const next = nextPow2(n);
    if (next === size) return;
    size = next;
    field = new Float32Array(size * size);
    potential = new Float32Array(size * size);
    growth = new Float32Array(size * size);
    kernel = new Float32Array(size * size);
    fieldSpectrum = new Float32Array(size * size * 2);
    kernelSpectrum = new Float32Array(size * size * 2);
    rowScratch = new Float32Array(size * 2);
    kernelKey = "";
  }

  function setRule(params) {
    if (params.R != null) rule.R = Math.max(1, Math.round(params.R));
    if (params.T != null) rule.T = Math.max(1, params.T);
    if (params.m != null) rule.m = params.m;
    if (params.s != null) rule.s = Math.max(1e-6, params.s);
    if (params.kn != null) rule.kn = params.kn;
    if (params.gn != null) rule.gn = params.gn;
    if (params.rings) rule.rings = params.rings.slice();
  }

  function rebuildKernel() {
    const key = [
      size,
      rule.R,
      rule.kn,
      rule.rings.map((v) => v.toFixed(5)).join(","),
    ].join("|");
    if (key === kernelKey) return;
    buildLeniaKernel(size, rule, kernel);
    potential.set(kernel);
    fft2d(potential, kernelSpectrum, false, rowScratch);
    kernelKey = key;
  }

  function setField(src, srcSize = size) {
    ensureSize(srcSize);
    if (src.length === field.length) {
      field.set(src);
    } else {
      field.fill(0);
      const copy = Math.min(src.length, field.length);
      field.set(src.subarray(0, copy));
    }
    gen = 0;
    measure();
  }

  function measure() {
    let m = 0;
    for (let i = 0; i < field.length; i++) m += field[i];
    mass = m;
    alive = m > 1e-3;
    return mass;
  }

  /**
   * Roll field so mass centroid sits near the grid center.
   */
  function recenter() {
    measure();
    if (!alive) return;
    let mx = 0;
    let my = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const v = field[y * size + x];
        mx += x * v;
        my += y * v;
      }
    }
    const cx = Math.round(mx / mass);
    const cy = Math.round(my / mass);
    const dx = Math.round(size / 2 - cx);
    const dy = Math.round(size / 2 - cy);
    if (dx === 0 && dy === 0) return;

    potential.set(field);
    for (let y = 0; y < size; y++) {
      const sy = (y - dy + size * 4) % size;
      for (let x = 0; x < size; x++) {
        const sx = (x - dx + size * 4) % size;
        field[y * size + x] = potential[sy * size + sx];
      }
    }
  }

  function step(count = 1) {
    rebuildKernel();
    const dt = 1 / Math.max(1, rule.T);
    for (let n = 0; n < count; n++) {
      fft2d(field, fieldSpectrum, false, rowScratch);
      // pointwise multiply by kernel spectrum
      for (let i = 0; i < size * size; i++) {
        const a = fieldSpectrum[i * 2];
        const b = fieldSpectrum[i * 2 + 1];
        const c = kernelSpectrum[i * 2];
        const d = kernelSpectrum[i * 2 + 1];
        fieldSpectrum[i * 2] = a * c - b * d;
        fieldSpectrum[i * 2 + 1] = a * d + b * c;
      }
      fft2d(potential, fieldSpectrum, true, rowScratch);
      applyGrowth(potential, growth, rule.m, rule.s, rule.gn);
      for (let i = 0; i < field.length; i++) {
        let v = field[i] + dt * growth[i];
        if (v < 0) v = 0;
        else if (v > 1) v = 1;
        field[i] = v;
      }
      gen += 1;
    }
    measure();
    return mass;
  }

  function getSnapshot() {
    return {
      size,
      gen,
      mass,
      alive,
      field: new Float32Array(field),
      rule: { ...rule, rings: rule.rings.slice() },
    };
  }

  /** Quantized u8 field for .organism save. */
  function getQuantizedField() {
    const bytes = new Uint8Array(field.length);
    for (let i = 0; i < field.length; i++) {
      bytes[i] = Math.max(0, Math.min(255, Math.round(field[i] * 255)));
    }
    return { size, encoding: "u8", data: bytes };
  }

  function loadQuantizedField({ size: s, data }) {
    ensureSize(s);
    field.fill(0);
    const src =
      data instanceof Uint8Array
        ? data
        : data instanceof ArrayBuffer
          ? new Uint8Array(data)
          : new Uint8Array(data);
    const n = Math.min(src.length, field.length);
    for (let i = 0; i < n; i++) field[i] = src[i] / 255;
    gen = 0;
    measure();
  }

  return {
    get size() {
      return size;
    },
    get field() {
      return field;
    },
    get gen() {
      return gen;
    },
    get mass() {
      return mass;
    },
    get alive() {
      return alive;
    },
    get rule() {
      return rule;
    },
    ensureSize,
    setRule,
    setField,
    step,
    recenter,
    measure,
    getSnapshot,
    getQuantizedField,
    loadQuantizedField,
  };
}
