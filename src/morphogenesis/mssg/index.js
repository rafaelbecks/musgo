/**
 * Minimal surfaces through skeletal graphs (MSSG).
 *
 * Port of the method by Mania Aghaei Meibodi and the DART Laboratory
 * (Taubman College, University of Michigan): the surface is the set of
 * points equidistant to two curve families A and B — the zero level set of
 * f = dist(p, A) − dist(p, B) — extracted with marching cubes.
 * Reference code: github.com/DART-Research/MSSG and github.com/DART-Research/BSSG.
 *
 * On top of the paper's pipeline (domain → grid → difference field →
 * marching cubes), the skeleton curves can be warped live so the surface
 * reflows and changes topology as parameters are modulated.
 */
import * as THREE from "three";
import { buildSkeleton, MSSG_PRESETS, MSSG_LATTICE_PRESETS } from "./skeletons.js";
import { warpSkeleton, hasTimeWarp } from "./warp.js";
import { makeGrid, distanceField, gaussianBlur3 } from "./field.js";
import { marchingCubes } from "./marchingCubes.js";
import { MSSG_MODES, MSSG_DOMAINS } from "./constants.js";

let clock = 0;

export function readMssgParams(params) {
  const preset = MSSG_PRESETS.includes(params.mssgPreset) ? params.mssgPreset : "schwarzP";
  const count = Math.max(1, Math.min(4, Math.round(params.mssgCells ?? 2)));
  return {
    preset,
    count,
    unitCells: MSSG_LATTICE_PRESETS.has(preset) ? count : 1,
    res: Math.max(16, Math.min(128, Math.round(params.mssgResolution ?? 48))),
    mode: MSSG_MODES.includes(params.mssgMode) ? params.mssgMode : "wall",
    domain: MSSG_DOMAINS.includes(params.mssgDomain) ? params.mssgDomain : "box",
    iso: params.mssgIso ?? 0,
    weight: Math.max(0.05, params.mssgWeight ?? 1),
    normalize: Boolean(params.mssgNormalize),
    thickness: Math.max(0.005, params.mssgThickness ?? 0.08),
    sigma: Math.max(0, params.mssgSigma ?? 1),
    smooth: Math.max(0, Math.round(params.mssgSmooth ?? 0)),
    shift: params.mssgShift ?? 0,
    rotate: params.mssgRotate ?? 0,
    twist: params.mssgTwist ?? 0,
    waveAmp: Math.max(0, params.mssgWaveAmp ?? 0),
    waveFreq: Math.max(0.1, params.mssgWaveFreq ?? 1),
    wavePhase: params.mssgWavePhase ?? 0,
    noiseAmp: Math.max(0, params.mssgNoiseAmp ?? 0),
    noiseScale: Math.max(0.05, params.mssgNoiseScale ?? 1),
  };
}

/** Advance the flow clock; true when the skeleton moved and needs a remesh. */
export function tickMssg(params, delta) {
  if (params.shape !== "mssg") return false;
  const flow = params.mssgFlow ?? 0;
  if (!(flow > 0)) return false;
  if (!hasTimeWarp(readMssgParams(params))) return false;
  clock += delta * flow;
  return true;
}

const cache = {
  skeletonKey: "",
  skeleton: null,
  warpKey: "",
  warped: null,
  fieldKey: "",
  grid: null,
  dA: null,
  dB: null,
  ids: null,
  f: null,
  scratch: null,
};

function ensureBuffers(n) {
  if (cache.dA?.length === n) return;
  cache.dA = new Float32Array(n);
  cache.dB = new Float32Array(n);
  cache.ids = new Int32Array(n);
  cache.f = new Float32Array(n);
  cache.scratch = new Float32Array(n);
}

function getSkeleton(cfg) {
  const key = `${cfg.preset}|${cfg.count}`;
  if (cache.skeletonKey !== key) {
    cache.skeleton = buildSkeleton(cfg.preset, cfg.count);
    cache.skeletonKey = key;
  }
  return cache.skeleton;
}

function getWarped(cfg, skeleton) {
  const time = hasTimeWarp(cfg) ? clock : 0;
  const key = [
    cache.skeletonKey, cfg.shift, cfg.rotate, cfg.twist, cfg.waveAmp, cfg.waveFreq,
    cfg.wavePhase, cfg.noiseAmp, cfg.noiseScale, time,
  ].join("|");
  if (cache.warpKey !== key) {
    cache.warped = warpSkeleton(skeleton, cfg, time);
    cache.warpKey = key;
  }
  return cache.warped;
}

function getDistances(cfg, skeleton, warped, closed) {
  const pad = closed ? 2 : 0;
  const key = `${cache.warpKey}|${cfg.res}|${pad}`;
  if (cache.fieldKey === key) return true;
  const grid = makeGrid(skeleton.box, cfg.res, pad);
  ensureBuffers(grid.nx * grid.ny * grid.nz);
  cache.grid = grid;
  const okA = distanceField(warped.a, grid, cache.dA, cache.ids);
  const okB = distanceField(warped.b, grid, cache.dB, cache.ids);
  cache.fieldKey = okA && okB ? key : "";
  return okA && okB;
}

function domainSdf(domain, box) {
  const c = [0, 1, 2].map((i) => (box.min[i] + box.max[i]) * 0.5);
  const e = [0, 1, 2].map((i) => (box.max[i] - box.min[i]) * 0.5);
  if (domain === "sphere") {
    const r = Math.min(...e);
    return (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
  }
  if (domain === "cylinder") {
    const r = Math.min(e[0], e[2]);
    return (x, y, z) =>
      Math.max(Math.hypot(x - c[0], z - c[2]) - r, Math.abs(y - c[1]) - e[1]);
  }
  return (x, y, z) => {
    const qx = Math.abs(x - c[0]) - e[0];
    const qy = Math.abs(y - c[1]) - e[1];
    const qz = Math.abs(z - c[2]) - e[2];
    const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
    return outside + Math.min(Math.max(qx, qy, qz), 0);
  };
}

function buildScalarField(cfg, skeleton) {
  const { grid, dA, dB, f } = cache;
  const n = f.length;
  const w = cfg.weight;
  for (let i = 0; i < n; i++) {
    const a = dA[i];
    const b = dB[i] * w;
    f[i] = cfg.normalize ? (a - b) / (a + b + 1e-9) : a - b;
  }
  gaussianBlur3(f, grid, cfg.sigma, cache.scratch);

  const { nx, ny, nz, ox, oy, oz, h } = grid;
  const iso = cfg.iso;
  let out = f;
  if (cfg.mode === "shell") {
    // |f − τ| / |∇f| is a distance to the wall, so thickness is in lattice
    // units for raw and normalized fields alike. Thinner than ~1.5 cells breaks up.
    out = cache.scratch;
    const half = Math.max(cfg.thickness * 0.5, h * 0.75);
    const sxy = nx * ny;
    let i = 0;
    for (let z = 0; z < nz; z++) {
      for (let y = 0; y < ny; y++) {
        for (let x = 0; x < nx; x++, i++) {
          const gx = (f[x < nx - 1 ? i + 1 : i] - f[x > 0 ? i - 1 : i]) / ((x > 0 && x < nx - 1 ? 2 : 1) * h);
          const gy = (f[y < ny - 1 ? i + nx : i] - f[y > 0 ? i - nx : i]) / ((y > 0 && y < ny - 1 ? 2 : 1) * h);
          const gz = (f[z < nz - 1 ? i + sxy : i] - f[z > 0 ? i - sxy : i]) / ((z > 0 && z < nz - 1 ? 2 : 1) * h);
          const mag = Math.max(1e-6, Math.sqrt(gx * gx + gy * gy + gz * gz));
          out[i] = Math.abs(f[i] - iso) / mag - half;
        }
      }
    }
  } else {
    const sign = cfg.mode === "labyrinthB" ? -1 : 1;
    for (let i = 0; i < n; i++) f[i] = sign * (f[i] - iso);
  }

  if (cfg.mode !== "wall") {
    const sdf = domainSdf(cfg.domain, skeleton.box);
    let i = 0;
    for (let z = 0; z < nz; z++) {
      for (let y = 0; y < ny; y++) {
        for (let x = 0; x < nx; x++, i++) {
          const d = sdf(ox + x * h, oy + y * h, oz + z * h);
          if (d > out[i]) out[i] = d;
        }
      }
    }
  }
  return out;
}

/** Taubin λ|μ smoothing (no shrink); boundary vertices stay pinned. */
function smoothMesh(positions, indices, passes, pinned) {
  if (!passes) return;
  const count = positions.length / 3;
  const degree = new Uint32Array(count + 1);
  for (let t = 0; t < indices.length; t += 3) {
    for (let k = 0; k < 3; k++) degree[indices[t + k]] += 2;
  }
  const start = new Uint32Array(count + 1);
  for (let i = 0; i < count; i++) start[i + 1] = start[i] + degree[i];
  const fill = start.slice(0, count);
  const nbr = new Uint32Array(start[count]);
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t];
    const b = indices[t + 1];
    const c = indices[t + 2];
    nbr[fill[a]++] = b;
    nbr[fill[a]++] = c;
    nbr[fill[b]++] = a;
    nbr[fill[b]++] = c;
    nbr[fill[c]++] = a;
    nbr[fill[c]++] = b;
  }
  const tmp = new Float32Array(positions.length);
  const step = (factor) => {
    for (let i = 0; i < count; i++) {
      const s = start[i];
      const e = start[i + 1];
      const o = i * 3;
      if (pinned?.[i] || e === s) {
        tmp[o] = positions[o];
        tmp[o + 1] = positions[o + 1];
        tmp[o + 2] = positions[o + 2];
        continue;
      }
      let sx = 0;
      let sy = 0;
      let sz = 0;
      for (let k = s; k < e; k++) {
        const j = nbr[k] * 3;
        sx += positions[j];
        sy += positions[j + 1];
        sz += positions[j + 2];
      }
      const inv = 1 / (e - s);
      tmp[o] = positions[o] + factor * (sx * inv - positions[o]);
      tmp[o + 1] = positions[o + 1] + factor * (sy * inv - positions[o + 1]);
      tmp[o + 2] = positions[o + 2] + factor * (sz * inv - positions[o + 2]);
    }
    positions.set(tmp);
  };
  for (let p = 0; p < passes; p++) {
    step(0.5);
    step(-0.53);
  }
}

function pinnedOnGrid(positions, grid) {
  const { nx, ny, nz, ox, oy, oz, h } = grid;
  const eps = h * 1e-4;
  const max = [ox + (nx - 1) * h, oy + (ny - 1) * h, oz + (nz - 1) * h];
  const pinned = new Uint8Array(positions.length / 3);
  for (let i = 0; i < pinned.length; i++) {
    const x = positions[i * 3];
    const y = positions[i * 3 + 1];
    const z = positions[i * 3 + 2];
    if (
      x - ox < eps || y - oy < eps || z - oz < eps ||
      max[0] - x < eps || max[1] - y < eps || max[2] - z < eps
    ) {
      pinned[i] = 1;
    }
  }
  return pinned;
}

/** Liang–Barsky clip of every segment against the box, for the overlay. */
function clipSegments(segs, box, out) {
  const lo = box.min.map((v, i) => v - (box.max[i] - box.min[i]) * 0.01);
  const hi = box.max.map((v, i) => v + (box.max[i] - box.min[i]) * 0.01);
  for (let s = 0; s < segs.length; s += 6) {
    let t0 = 0;
    let t1 = 1;
    let ok = true;
    for (let k = 0; k < 3 && ok; k++) {
      const p = segs[s + k];
      const d = segs[s + 3 + k] - p;
      if (Math.abs(d) < 1e-12) {
        if (p < lo[k] || p > hi[k]) ok = false;
        continue;
      }
      let ta = (lo[k] - p) / d;
      let tb = (hi[k] - p) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
      if (t0 > t1) ok = false;
    }
    if (!ok) continue;
    for (const t of [t0, t1]) {
      for (let k = 0; k < 3; k++) out.push(segs[s + k] + (segs[s + 3 + k] - segs[s + k]) * t);
    }
  }
}

function boxProjectUVs(positions, normals, unit) {
  const uvs = new Float32Array((positions.length / 3) * 2);
  const inv = 1 / unit;
  for (let i = 0; i < positions.length / 3; i++) {
    const nx = Math.abs(normals[i * 3]);
    const ny = Math.abs(normals[i * 3 + 1]);
    const nz = Math.abs(normals[i * 3 + 2]);
    const x = positions[i * 3] * inv;
    const y = positions[i * 3 + 1] * inv;
    const z = positions[i * 3 + 2] * inv;
    if (nx >= ny && nx >= nz) {
      uvs[i * 2] = z;
      uvs[i * 2 + 1] = y;
    } else if (ny >= nz) {
      uvs[i * 2] = x;
      uvs[i * 2 + 1] = z;
    } else {
      uvs[i * 2] = x;
      uvs[i * 2 + 1] = y;
    }
  }
  return uvs;
}

/**
 * Raw MSSG mesh in lattice units plus the warped skeleton (no three.js).
 * @returns {{ positions: Float32Array, indices: Uint32Array, skeleton: object, warped: { a: Float32Array, b: Float32Array }, cfg: object, ms: number }}
 */
export function solveMssg(params) {
  const t0 = performance.now();
  const cfg = readMssgParams(params);
  const skeleton = getSkeleton(cfg);
  const warped = getWarped(cfg, skeleton);
  const closed = cfg.mode !== "wall";
  let positions = new Float32Array(0);
  let indices = new Uint32Array(0);
  if (getDistances(cfg, skeleton, warped, closed)) {
    const g = buildScalarField(cfg, skeleton);
    ({ positions, indices } = marchingCubes(g, cache.grid));
    if (cfg.smooth && positions.length) {
      smoothMesh(positions, indices, cfg.smooth, closed ? null : pinnedOnGrid(positions, cache.grid));
    }
  }
  return { positions, indices, skeleton, warped, cfg, ms: performance.now() - t0 };
}

export function createMssgGeometry(extent, params) {
  const { positions, indices, skeleton, warped, cfg, ms } = solveMssg(params);
  const { min, max } = skeleton.box;
  const center = [0, 1, 2].map((i) => (min[i] + max[i]) * 0.5);
  const span = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  const scale = Math.max(0.1, extent * (params.envelopeRadius ?? 1)) / span;

  const geometry = new THREE.BufferGeometry();
  const unit = span / cfg.unitCells;
  const local = positions;
  const uvSource = new Float32Array(local);
  for (let i = 0; i < local.length; i += 3) {
    local[i] = (local[i] - center[0]) * scale;
    local[i + 1] = (local[i + 1] - center[1]) * scale;
    local[i + 2] = (local[i + 2] - center[2]) * scale;
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(local, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  geometry.setAttribute(
    "uv",
    new THREE.BufferAttribute(boxProjectUVs(uvSource, geometry.attributes.normal.array, unit), 2)
  );

  // Fixed bounds from the domain so live remeshes don't jitter noise scale or culling.
  const half = new THREE.Vector3(
    (max[0] - min[0]) * 0.5 * scale,
    (max[1] - min[1]) * 0.5 * scale,
    (max[2] - min[2]) * 0.5 * scale
  );
  geometry.boundingBox = new THREE.Box3(half.clone().negate(), half);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), half.length());

  const overlay = [];
  clipSegments(warped.a, skeleton.box, overlay);
  const splitA = overlay.length;
  clipSegments(warped.b, skeleton.box, overlay);
  for (let i = 0; i < overlay.length; i += 3) {
    overlay[i] = (overlay[i] - center[0]) * scale;
    overlay[i + 1] = (overlay[i + 1] - center[1]) * scale;
    overlay[i + 2] = (overlay[i + 2] - center[2]) * scale;
  }
  geometry.userData.mssgSkeleton = { positions: new Float32Array(overlay), splitA };

  const tris = indices.length / 3;
  params.mssgStatus = tris
    ? `${(local.length / 3) | 0} verts · ${tris} tris · ${ms.toFixed(0)} ms`
    : "empty — iso outside field";
  return geometry;
}
