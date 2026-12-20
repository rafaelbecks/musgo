import { createPerlin3D } from "../../math/perlin.js";

const noiseA = [createPerlin3D(11), createPerlin3D(23), createPerlin3D(37)];
const noiseB = [createPerlin3D(53), createPerlin3D(71), createPerlin3D(89)];

/** Polylines must bend under these warps, so they are resampled finer. */
export function hasBendingWarp(cfg) {
  return cfg.twist !== 0 || cfg.waveAmp > 0 || cfg.noiseAmp > 0;
}

export function hasTimeWarp(cfg) {
  return cfg.waveAmp > 0 || cfg.noiseAmp > 0;
}

function resample(curve, maxLen) {
  const out = [curve[0], curve[1], curve[2]];
  for (let i = 3; i < curve.length; i += 3) {
    const ax = curve[i - 3];
    const ay = curve[i - 2];
    const az = curve[i - 1];
    const bx = curve[i];
    const by = curve[i + 1];
    const bz = curve[i + 2];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / maxLen));
    for (let s = 1; s <= n; s++) {
      const t = s / n;
      out.push(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t);
    }
  }
  return out;
}

/**
 * Deform both skeleton families and flatten them to segment lists
 * [ax, ay, az, bx, by, bz, …] in lattice units.
 *
 * @param {{ a: number[][], b: number[][], box: { min: number[], max: number[] } }} skeleton
 * @param {object} cfg resolved MSSG params (see readMssgParams)
 * @param {number} time flow clock in seconds
 */
export function warpSkeleton(skeleton, cfg, time) {
  const { min, max } = skeleton.box;
  const cx = (min[0] + max[0]) * 0.5;
  const cy = (min[1] + max[1]) * 0.5;
  const cz = (min[2] + max[2]) * 0.5;
  const height = Math.max(1e-6, max[1] - min[1]);
  const unit = Math.max(max[0] - min[0], height, max[2] - min[2]) / Math.max(1, cfg.unitCells);
  const bend = hasBendingWarp(cfg);
  const maxLen = unit / 10;

  const cosR = Math.cos(cfg.rotate);
  const sinR = Math.sin(cfg.rotate);
  const shift = cfg.shift * unit / Math.sqrt(3);
  const k = (Math.PI * 2 * cfg.waveFreq) / unit;
  const phase = cfg.wavePhase + time * 1.7;
  const waveAmp = cfg.waveAmp * unit;
  const noiseAmp = cfg.noiseAmp * unit;
  const noiseK = cfg.noiseScale / unit;
  const noiseT = time * 0.35;

  function warpPoint(out, x, y, z, isB) {
    if (isB) {
      const dx = x - cx;
      const dz = z - cz;
      x = cx + dx * cosR - dz * sinR;
      z = cz + dx * sinR + dz * cosR;
      x += shift;
      y += shift;
      z += shift;
    }
    if (cfg.twist !== 0) {
      const ang = (cfg.twist * (y - cy)) / height;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const dx = x - cx;
      const dz = z - cz;
      x = cx + dx * c - dz * s;
      z = cz + dx * s + dz * c;
    }
    if (waveAmp > 0) {
      const sign = isB ? -1 : 1;
      const px = x;
      const py = y;
      const pz = z;
      x += sign * waveAmp * Math.sin(k * py + phase);
      y += sign * waveAmp * Math.sin(k * pz + phase + 2.1);
      z += sign * waveAmp * Math.sin(k * px + phase + 4.2);
    }
    if (noiseAmp > 0) {
      const n = isB ? noiseB : noiseA;
      const sx = x * noiseK;
      const sy = y * noiseK;
      const sz = z * noiseK + noiseT;
      x += noiseAmp * n[0](sx, sy, sz);
      y += noiseAmp * n[1](sx + 5.2, sy, sz);
      z += noiseAmp * n[2](sx, sy + 9.7, sz);
    }
    out.push(x, y, z);
  }

  function family(curves, isB) {
    const segs = [];
    const pts = [];
    for (const raw of curves) {
      const curve = bend ? resample(raw, maxLen) : raw;
      pts.length = 0;
      for (let i = 0; i < curve.length; i += 3) {
        warpPoint(pts, curve[i], curve[i + 1], curve[i + 2], isB);
      }
      for (let i = 3; i < pts.length; i += 3) {
        segs.push(pts[i - 3], pts[i - 2], pts[i - 1], pts[i], pts[i + 1], pts[i + 2]);
      }
    }
    return new Float32Array(segs);
  }

  return { a: family(skeleton.a, false), b: family(skeleton.b, true) };
}
