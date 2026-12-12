import { createLeniaSession } from "./simulate.js";
import { decodeLeniaRle, stampPattern } from "./rle.js";
import { fieldToGeometry } from "./mesh.js";
import {
  getLeniaPreset,
  LENIA_PRESET_IDS,
  LENIA_PRESET_LABELS,
  LENIA_PRESETS,
} from "./presets.js";

export { LENIA_PRESET_IDS, LENIA_PRESET_LABELS, LENIA_PRESETS, getLeniaPreset };

/** Shared live session (one creature in the editor). */
const session = createLeniaSession({ size: 128 });

let hatchedPreset = "";
let hatchedGrid = 0;
let frozen = false;
let meshDirty = true;
let stepsSinceRemesh = 0;
let status = "idle";

function ringsFromParams(params) {
  const count = Math.max(1, Math.min(4, Math.round(params.leniaRingCount ?? 1)));
  const rings = [];
  for (let i = 0; i < count; i++) {
    const v = params[`leniaRing${i}`];
    rings.push(typeof v === "number" ? v : i === count - 1 ? 1 : 0.5);
  }
  return rings;
}

function applyRuleFromParams(params) {
  session.setRule({
    R: params.leniaR,
    T: params.leniaT,
    m: params.leniaMu,
    s: params.leniaSigma,
    kn: params.leniaKn ?? 1,
    gn: params.leniaGn ?? 1,
    rings: ringsFromParams(params),
  });
}

/**
 * Copy a preset's genotype into morphParams (does not hatch by itself).
 */
export function applyLeniaPresetToParams(params, presetId = params.leniaPreset) {
  const preset = getLeniaPreset(presetId);
  params.leniaPreset = preset.id;
  params.leniaR = preset.R;
  params.leniaT = preset.T;
  params.leniaMu = preset.m;
  params.leniaSigma = preset.s;
  params.leniaKn = preset.kn;
  params.leniaGn = preset.gn;
  const rings = preset.rings?.length ? preset.rings : [1];
  params.leniaRingCount = Math.min(4, rings.length);
  for (let i = 0; i < 4; i++) {
    params[`leniaRing${i}`] = rings[i] ?? 0;
  }
  // Prefer a grid that comfortably fits 2R of breathing room.
  const need = Math.max(64, Math.min(256, nextPow2(preset.R * 6 + 32)));
  params.leniaGridSize = need;
  return preset;
}

function nextPow2(n) {
  let p = 64;
  while (p < n) p <<= 1;
  return Math.min(256, p);
}

/**
 * Reseed from a published pattern. When `restorePresetRule` is true (default),
 * genotype knobs are reset to the species' published values.
 */
export function hatchLenia(params, { restorePresetRule = true } = {}) {
  const preset = getLeniaPreset(params.leniaPreset);
  if (restorePresetRule) {
    applyLeniaPresetToParams(params, preset.id);
  } else {
    params.leniaPreset = preset.id;
  }

  const size = Math.max(64, Math.min(256, Math.round(params.leniaGridSize || 128)));
  session.ensureSize(size);
  applyRuleFromParams(params);
  const pattern = decodeLeniaRle(preset.cells);
  stampPattern(session.field, session.size, pattern);
  session.measure();
  session.recenter();
  hatchedPreset = preset.id;
  hatchedGrid = session.size;
  frozen = false;
  meshDirty = true;
  stepsSinceRemesh = 0;
  status = session.alive ? "alive" : "dead";
  params.leniaAlive = true;
  params.leniaStatus = status;
  return session;
}

/**
 * Jitter μ, σ, and ring weights; keep the living field.
 */
export function varyLenia(params, amount = 0.08) {
  const jitter = (v, scale) => v * (1 + (Math.random() * 2 - 1) * amount * scale);
  params.leniaMu = Math.max(0.01, Math.min(0.5, jitter(params.leniaMu, 1)));
  params.leniaSigma = Math.max(0.001, Math.min(0.12, jitter(params.leniaSigma, 1.2)));
  const count = Math.max(1, Math.min(4, Math.round(params.leniaRingCount ?? 1)));
  for (let i = 0; i < count; i++) {
    const key = `leniaRing${i}`;
    params[key] = Math.max(0, Math.min(1, jitter(params[key] ?? 0.5, 1)));
  }
  // Renormalize so max ring is 1 (Chan's equivalence).
  let maxB = 0;
  for (let i = 0; i < count; i++) maxB = Math.max(maxB, params[`leniaRing${i}`]);
  if (maxB > 0) {
    for (let i = 0; i < count; i++) params[`leniaRing${i}`] /= maxB;
  }
  applyRuleFromParams(params);
  frozen = false;
  params.leniaAlive = true;
  meshDirty = true;
}

export function freezeLenia() {
  frozen = true;
}

export function isLeniaFrozen() {
  return frozen;
}

export function resumeLenia(params) {
  frozen = false;
  if (params) params.leniaAlive = true;
}

export function getLeniaStatus() {
  return status;
}

export function getLeniaSession() {
  return session;
}

/**
 * Advance simulation when the creature is alive and not frozen.
 * @returns {boolean} true if the mesh should be swapped
 */
export function tickLenia(params, delta = 1 / 60) {
  if (params.shape !== "lenia") return false;
  if (frozen || params.leniaAlive === false) {
    status = frozen ? "frozen" : session.alive ? "paused" : "dead";
    params.leniaStatus = status;
    return false;
  }

  ensureHatched(params);
  applyRuleFromParams(params);

  const speed = Math.max(0.1, Math.min(4, params.leniaSpeed ?? 1));
  // One Euler step per frame at speed 1; extra steps when sped up.
  const steps = Math.max(1, Math.round(speed));
  session.step(steps);
  session.recenter();
  stepsSinceRemesh += steps;
  status = session.alive ? "alive" : "dead";
  params.leniaStatus = status;
  if (!session.alive) {
    params.leniaAlive = false;
  }

  const remeshEvery = Math.max(1, Math.round(params.leniaRemeshEvery ?? 2));
  if (stepsSinceRemesh >= remeshEvery || meshDirty) {
    stepsSinceRemesh = 0;
    meshDirty = false;
    return true;
  }
  return false;
}

function ensureHatched(params) {
  const preset = params.leniaPreset || "orbium";
  const grid = Math.max(64, Math.min(256, Math.round(params.leniaGridSize || 128)));
  params.leniaGridSize = grid;
  if (!hatchedPreset || hatchedPreset !== preset || hatchedGrid !== grid) {
    // New species or grid → restore that species' published seed + rule.
    const restore = !hatchedPreset || hatchedPreset !== preset;
    params.leniaPreset = preset;
    hatchLenia(params, { restorePresetRule: restore });
  }
}

/**
 * Morphogenesis entry: current creature mesh fitted like other primitives.
 */
export function createLeniaGeometry(extent, params) {
  ensureHatched(params);
  applyRuleFromParams(params);
  meshDirty = false;
  stepsSinceRemesh = 0;
  status = session.alive ? "alive" : "dead";
  params.leniaStatus = status;
  const targetSize = Math.max(0.1, extent * (params.envelopeRadius ?? 1));
  return fieldToGeometry(session.field, session.size, {
    threshold: params.leniaThreshold ?? 0.08,
    thickness: params.leniaThickness ?? 0.45,
    targetSize,
  });
}

/** Mark that threshold/thickness changed — remesh without stepping. */
export function markLeniaMeshDirty() {
  meshDirty = true;
}

export function getLeniaFieldForSave() {
  if (hatchedPreset === "" && session.mass < 1e-3) return null;
  const q = session.getQuantizedField();
  // base64 encode
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < q.data.length; i += chunk) {
    binary += String.fromCharCode(...q.data.subarray(i, i + chunk));
  }
  return {
    encoding: "base64",
    format: "u8",
    size: q.size,
    gen: session.gen,
    mass: session.mass,
    data: btoa(binary),
  };
}

export function applyLeniaFieldFromOrganism(block, params) {
  if (!block?.data) return false;
  let bytes;
  if (block.encoding === "base64" && typeof block.data === "string") {
    const bin = atob(block.data);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } else if (block.data instanceof Uint8Array) {
    bytes = block.data;
  } else {
    return false;
  }
  const size = block.size || Math.round(Math.sqrt(bytes.length));
  if (params) {
    params.leniaGridSize = size;
    applyRuleFromParams(params);
  }
  session.loadQuantizedField({ size, data: bytes });
  session.recenter();
  hatchedPreset = params?.leniaPreset || hatchedPreset || "orbium";
  hatchedGrid = session.size;
  frozen = false;
  meshDirty = true;
  status = session.alive ? "alive" : "dead";
  if (params) {
    params.leniaStatus = status;
    params.leniaAlive = session.alive;
  }
  return true;
}

export function resetLeniaSession() {
  hatchedPreset = "";
  hatchedGrid = 0;
  frozen = false;
  meshDirty = true;
  stepsSinceRemesh = 0;
  status = "idle";
  session.setField(new Float32Array(session.size * session.size));
}
