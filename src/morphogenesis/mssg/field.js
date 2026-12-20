/**
 * Distance fields to curve families on a regular grid, and the MSSG
 * difference field f = dA − dB built from them.
 *
 * Distances are exact point-to-segment values. Each voxel only needs to
 * know which segment is nearest: seeds are stamped around every segment,
 * then raster sweeps hand segment ids to neighbours (vector propagation),
 * so cost scales with voxels rather than voxels × segments.
 */

/**
 * @typedef {{ nx: number, ny: number, nz: number, ox: number, oy: number, oz: number, h: number }} Grid
 */

/** Grid with `res` points along the longest box edge and near-cubic cells. */
export function makeGrid(box, res, pad = 0) {
  const span = [0, 1, 2].map((i) => box.max[i] - box.min[i]);
  const h = Math.max(...span) / (res - 1);
  const counts = span.map((s) => Math.max(2, Math.round(s / h) + 1));
  return {
    nx: counts[0] + pad * 2,
    ny: counts[1] + pad * 2,
    nz: counts[2] + pad * 2,
    ox: box.min[0] - pad * h,
    oy: box.min[1] - pad * h,
    oz: box.min[2] - pad * h,
    h,
  };
}

function packSegments(segs) {
  const count = segs.length / 6;
  const packed = new Float64Array(count * 7);
  for (let s = 0; s < count; s++) {
    const i = s * 6;
    const o = s * 7;
    const dx = segs[i + 3] - segs[i];
    const dy = segs[i + 4] - segs[i + 1];
    const dz = segs[i + 5] - segs[i + 2];
    const len2 = dx * dx + dy * dy + dz * dz;
    packed[o] = segs[i];
    packed[o + 1] = segs[i + 1];
    packed[o + 2] = segs[i + 2];
    packed[o + 3] = dx;
    packed[o + 4] = dy;
    packed[o + 5] = dz;
    packed[o + 6] = len2 > 1e-18 ? 1 / len2 : 0;
  }
  return packed;
}

function segDist2(seg, s, px, py, pz) {
  const o = s * 7;
  const ax = seg[o];
  const ay = seg[o + 1];
  const az = seg[o + 2];
  const dx = seg[o + 3];
  const dy = seg[o + 4];
  const dz = seg[o + 5];
  let t = ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) * seg[o + 6];
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const ex = ax + dx * t - px;
  const ey = ay + dy * t - py;
  const ez = az + dz * t - pz;
  return ex * ex + ey * ey + ez * ez;
}

const FORWARD = [];
for (let dz = -1; dz <= 1; dz++) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dz < 0 || (dz === 0 && dy < 0) || (dz === 0 && dy === 0 && dx < 0)) {
        FORWARD.push([dx, dy, dz]);
      }
    }
  }
}
const BACKWARD = FORWARD.map(([dx, dy, dz]) => [-dx, -dy, -dz]);

function sweep(grid, seg, best, ids, offsets, reverse) {
  const { nx, ny, nz, ox, oy, oz, h } = grid;
  const sxy = nx * ny;
  const count = offsets.length;
  const odx = new Int32Array(offsets.map((o) => o[0]));
  const ody = new Int32Array(offsets.map((o) => o[1]));
  const odz = new Int32Array(offsets.map((o) => o[2]));
  const od = new Int32Array(offsets.map(([dx, dy, dz]) => dx + dy * nx + dz * sxy));
  const step = reverse ? -1 : 1;
  for (let z = reverse ? nz - 1 : 0; z !== (reverse ? -1 : nz); z += step) {
    const pz = oz + z * h;
    const zEdge = z === 0 || z === nz - 1;
    for (let y = reverse ? ny - 1 : 0; y !== (reverse ? -1 : ny); y += step) {
      const py = oy + y * h;
      const yzEdge = zEdge || y === 0 || y === ny - 1;
      for (let x = reverse ? nx - 1 : 0; x !== (reverse ? -1 : nx); x += step) {
        const i = x + y * nx + z * sxy;
        const edge = yzEdge || x === 0 || x === nx - 1;
        let cur = ids[i];
        let d2 = best[i];
        let last = -1;
        const px = ox + x * h;
        for (let k = 0; k < count; k++) {
          if (edge) {
            const xx = x + odx[k];
            const yy = y + ody[k];
            const zz = z + odz[k];
            if (xx < 0 || yy < 0 || zz < 0 || xx >= nx || yy >= ny || zz >= nz) continue;
          }
          const c = ids[i + od[k]];
          if (c < 0 || c === cur || c === last) continue;
          last = c;
          const dd = segDist2(seg, c, px, py, pz);
          if (dd < d2) {
            d2 = dd;
            cur = c;
          }
        }
        ids[i] = cur;
        best[i] = d2;
      }
    }
  }
}

/**
 * A voxel whose nearest curve point q lies outside the grid reaches q along a
 * straight line that exits through a face q is beyond. Seeding each face with
 * exact distances to the segments past it lets the sweeps carry those ids in.
 */
function seedFacesFromOutside(grid, seg, count, best, ids) {
  const { nx, ny, nz, ox, oy, oz, h } = grid;
  const sxy = nx * ny;
  const lo = [ox, oy, oz];
  const hi = [ox + (nx - 1) * h, oy + (ny - 1) * h, oz + (nz - 1) * h];
  const beyond = [[], [], [], [], [], []];
  for (let s = 0; s < count; s++) {
    const o = s * 7;
    for (let axis = 0; axis < 3; axis++) {
      const a = seg[o + axis];
      const b = a + seg[o + 3 + axis];
      if (Math.min(a, b) < lo[axis]) beyond[axis * 2].push(s);
      if (Math.max(a, b) > hi[axis]) beyond[axis * 2 + 1].push(s);
    }
  }
  const dims = [nx, ny, nz];
  for (let face = 0; face < 6; face++) {
    const list = beyond[face];
    if (!list.length) continue;
    const axis = face >> 1;
    const fixed = face & 1 ? dims[axis] - 1 : 0;
    const u = axis === 0 ? 1 : 0;
    const v = axis === 2 ? 1 : 2;
    for (let j = 0; j < dims[v]; j++) {
      for (let k = 0; k < dims[u]; k++) {
        const c = [0, 0, 0];
        c[axis] = fixed;
        c[u] = k;
        c[v] = j;
        const i = c[0] + c[1] * nx + c[2] * sxy;
        const px = ox + c[0] * h;
        const py = oy + c[1] * h;
        const pz = oz + c[2] * h;
        for (const s of list) {
          const d2 = segDist2(seg, s, px, py, pz);
          if (d2 < best[i]) {
            best[i] = d2;
            ids[i] = s;
          }
        }
      }
    }
  }
}

/**
 * Unsigned distance from every grid point to the nearest segment.
 * @param {Float32Array} segs flat segment list
 * @param {Grid} grid
 * @param {Float32Array} out length nx·ny·nz
 * @param {Int32Array} ids scratch, same length
 * @returns {boolean} false when there are no segments
 */
export function distanceField(segs, grid, out, ids) {
  const count = segs.length / 6;
  if (!count) return false;
  const seg = packSegments(segs);
  const { nx, ny, nz, ox, oy, oz, h } = grid;
  const sxy = nx * ny;
  out.fill(Infinity);
  ids.fill(-1);

  // Samples outside the grid are clamped onto its faces, so curves that leave
  // the box still seed the boundary voxels nearest to them.
  const clampCell = (v, n) => (v < 0 ? 0 : v > n - 1 ? n - 1 : v);
  const stamp = (s, px, py, pz) => {
    const cx = clampCell(Math.round((px - ox) / h), nx);
    const cy = clampCell(Math.round((py - oy) / h), ny);
    const cz = clampCell(Math.round((pz - oz) / h), nz);
    for (let z = cz - 1; z <= cz + 1; z++) {
      if (z < 0 || z >= nz) continue;
      for (let y = cy - 1; y <= cy + 1; y++) {
        if (y < 0 || y >= ny) continue;
        for (let x = cx - 1; x <= cx + 1; x++) {
          if (x < 0 || x >= nx) continue;
          const i = x + y * nx + z * sxy;
          if (ids[i] === s) continue;
          const d2 = segDist2(seg, s, ox + x * h, oy + y * h, oz + z * h);
          if (d2 < out[i]) {
            out[i] = d2;
            ids[i] = s;
          }
        }
      }
    }
  };

  for (let s = 0; s < count; s++) {
    const o = s * 7;
    const len = Math.sqrt(seg[o + 3] ** 2 + seg[o + 4] ** 2 + seg[o + 5] ** 2);
    const n = Math.max(1, Math.ceil(len / (h * 0.5)));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      stamp(s, seg[o] + seg[o + 3] * t, seg[o + 1] + seg[o + 4] * t, seg[o + 2] + seg[o + 5] * t);
    }
  }

  seedFacesFromOutside(grid, seg, count, out, ids);

  sweep(grid, seg, out, ids, FORWARD, false);
  sweep(grid, seg, out, ids, BACKWARD, true);

  for (let i = 0; i < out.length; i++) out[i] = Math.sqrt(out[i]);
  return true;
}

/** Separable Gaussian blur in place, sigma in cells, clamped edges. */
export function gaussianBlur3(field, grid, sigma, scratch) {
  if (!(sigma > 0.05)) return;
  const radius = Math.max(1, Math.ceil(sigma * 2.5));
  const kernel = new Float64Array(radius * 2 + 1);
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const w = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel[i + radius] = w;
    sum += w;
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= sum;

  const { nx, ny, nz } = grid;
  const sxy = nx * ny;
  const pass = (src, dst, n, stride, outer) => {
    for (const base of outer) {
      for (let a = 0; a < n; a++) {
        let acc = 0;
        for (let k = -radius; k <= radius; k++) {
          let b = a + k;
          if (b < 0) b = 0;
          else if (b >= n) b = n - 1;
          acc += src[base + b * stride] * kernel[k + radius];
        }
        dst[base + a * stride] = acc;
      }
    }
  };

  const rowsX = [];
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) rowsX.push(y * nx + z * sxy);
  const rowsY = [];
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) rowsY.push(x + z * sxy);
  const rowsZ = [];
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) rowsZ.push(x + y * nx);

  pass(field, scratch, nx, 1, rowsX);
  pass(scratch, field, ny, nx, rowsY);
  pass(field, scratch, nz, sxy, rowsZ);
  field.set(scratch);
}
