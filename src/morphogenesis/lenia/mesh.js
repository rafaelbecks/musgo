import * as THREE from "three";
import { fitGeometryToSize } from "../lsystem/geometry.js";

/**
 * Build a closed 2.5D body from a Lenia field.
 * Cells under threshold are empty (holes / exterior). Height follows a
 * rounded profile so rings, teeth, and thin crescents stay open.
 *
 * @param {Float32Array} field
 * @param {number} size
 * @param {{ threshold?: number, thickness?: number, targetSize?: number }} opts
 */
export function fieldToGeometry(field, size, opts = {}) {
  const threshold = opts.threshold ?? 0.08;
  const thickness = Math.max(0.05, opts.thickness ?? 0.45);
  const targetSize = Math.max(0.1, opts.targetSize ?? 1);

  // Crop to mass bounding box with a 1-cell pad.
  let minX = size;
  let minY = size;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (field[y * size + x] >= threshold) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX) {
    const empty = new THREE.SphereGeometry(0.05, 8, 8);
    return fitGeometryToSize(empty, targetSize);
  }

  minX = Math.max(0, minX - 1);
  minY = Math.max(0, minY - 1);
  maxX = Math.min(size - 1, maxX + 1);
  maxY = Math.min(size - 1, maxY + 1);

  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const values = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = field[(minY + y) * size + (minX + x)];
      values[y * w + x] = Math.max(0, v - threshold);
    }
  }

  // Vertex grid: top + bottom for each sample.
  const positions = [];
  const indices = [];
  const topIndex = new Int32Array(w * h);
  const botIndex = new Int32Array(w * h);
  topIndex.fill(-1);
  botIndex.fill(-1);

  const halfT = thickness * 0.5;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = values[y * w + x];
      if (a <= 0) continue;
      // Rounded profile: height grows with sqrt(excess density).
      const hz = halfT * Math.sqrt(Math.min(1, a / Math.max(1e-6, 1 - threshold)));
      const px = x - (w - 1) * 0.5;
      const py = y - (h - 1) * 0.5;
      const ti = positions.length / 3;
      positions.push(px, py, hz);
      topIndex[y * w + x] = ti;
      const bi = positions.length / 3;
      positions.push(px, py, -hz);
      botIndex[y * w + x] = bi;
    }
  }

  if (!positions.length) {
    const empty = new THREE.SphereGeometry(0.05, 8, 8);
    return fitGeometryToSize(empty, targetSize);
  }

  function active(x, y) {
    return x >= 0 && y >= 0 && x < w && y < h && values[y * w + x] > 0;
  }

  // Top / bottom quads for each cell where all 4 corners are alive.
  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      if (!active(x, y) || !active(x + 1, y) || !active(x, y + 1) || !active(x + 1, y + 1)) {
        continue;
      }
      const t00 = topIndex[y * w + x];
      const t10 = topIndex[y * w + (x + 1)];
      const t01 = topIndex[(y + 1) * w + x];
      const t11 = topIndex[(y + 1) * w + (x + 1)];
      indices.push(t00, t10, t11, t00, t11, t01);

      const b00 = botIndex[y * w + x];
      const b10 = botIndex[y * w + (x + 1)];
      const b01 = botIndex[(y + 1) * w + x];
      const b11 = botIndex[(y + 1) * w + (x + 1)];
      indices.push(b00, b11, b10, b00, b01, b11);
    }
  }

  // Side walls along edges where one side is solid and the other empty.
  function wall(ax, ay, bx, by) {
    const ta = topIndex[ay * w + ax];
    const tb = topIndex[by * w + bx];
    const ba = botIndex[ay * w + ax];
    const bb = botIndex[by * w + bx];
    if (ta < 0 || tb < 0 || ba < 0 || bb < 0) return;
    indices.push(ta, tb, bb, ta, bb, ba);
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!active(x, y)) continue;
      // +X edge
      if (x + 1 >= w || !active(x + 1, y)) {
        // Need a partner along Y for a wall segment — use +Y neighbor if both exist.
      }
    }
  }

  // Horizontal edges (along X): between (x,y)-(x+1,y)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w - 1; x++) {
      if (!active(x, y) || !active(x + 1, y)) continue;
      const up = y + 1 < h && active(x, y + 1) && active(x + 1, y + 1);
      const down = y - 1 >= 0 && active(x, y - 1) && active(x + 1, y - 1);
      if (up === down) {
        if (!up) wall(x, y, x + 1, y);
      } else if (!up) {
        wall(x, y, x + 1, y);
      } else {
        wall(x + 1, y, x, y);
      }
    }
  }

  // Vertical edges (along Y): between (x,y)-(x,y+1)
  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w; x++) {
      if (!active(x, y) || !active(x, y + 1)) continue;
      const right = x + 1 < w && active(x + 1, y) && active(x + 1, y + 1);
      const left = x - 1 >= 0 && active(x - 1, y) && active(x - 1, y + 1);
      if (right === left) {
        if (!right) wall(x, y, x, y + 1);
      } else if (!right) {
        wall(x, y, x, y + 1);
      } else {
        wall(x, y + 1, x, y);
      }
    }
  }

  // Lone cells / diagonal-only: ensure isolated samples still get a small prism.
  // Caps already exist as points; add a tetra-ish stub by connecting to neighbors if needed.
  // For fully isolated points with no quads, extrude a tiny diamond.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!active(x, y)) continue;
      const hasQuad =
        (x < w - 1 &&
          y < h - 1 &&
          active(x + 1, y) &&
          active(x, y + 1) &&
          active(x + 1, y + 1)) ||
        (x > 0 &&
          y < h - 1 &&
          active(x - 1, y) &&
          active(x, y + 1) &&
          active(x - 1, y + 1)) ||
        (x < w - 1 &&
          y > 0 &&
          active(x + 1, y) &&
          active(x, y - 1) &&
          active(x + 1, y - 1)) ||
        (x > 0 &&
          y > 0 &&
          active(x - 1, y) &&
          active(x, y - 1) &&
          active(x - 1, y - 1));
      if (hasQuad) continue;
      const ti = topIndex[y * w + x];
      const bi = botIndex[y * w + x];
      const px = x - (w - 1) * 0.5;
      const py = y - (h - 1) * 0.5;
      const r = 0.45;
      const ring = [];
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + Math.PI / 4;
        const ix = positions.length / 3;
        positions.push(px + Math.cos(ang) * r, py + Math.sin(ang) * r, 0);
        ring.push(ix);
      }
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4;
        indices.push(ti, ring[k], ring[n]);
        indices.push(bi, ring[n], ring[k]);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(indices), 1));
  geometry.computeVertexNormals();
  return fitGeometryToSize(geometry, targetSize);
}
