import { edgeTable, triTable } from "three/addons/objects/MarchingCubes.js";

/**
 * Indexed marching cubes (Lorensen & Cline 1987) over a scalar grid.
 * Vertices are shared per crossed grid edge, so the mesh is welded.
 * Triangles face from negative (inside) to positive values.
 */

// Bourke edge numbering: [corner offset x, y, z, axis].
const EDGES = [
  [0, 0, 0, 0], [1, 0, 0, 1], [0, 1, 0, 0], [0, 0, 0, 1],
  [0, 0, 1, 0], [1, 0, 1, 1], [0, 1, 1, 0], [0, 0, 1, 1],
  [0, 0, 0, 2], [1, 0, 0, 2], [1, 1, 0, 2], [0, 1, 0, 2],
];
const CORNERS = [
  [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
  [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
];

let edgeCache = new Int32Array(0);

class Growable {
  constructor(Type, capacity) {
    this.Type = Type;
    this.data = new Type(capacity);
    this.length = 0;
  }

  push3(a, b, c) {
    if (this.length + 3 > this.data.length) {
      const next = new this.Type(this.data.length * 2);
      next.set(this.data);
      this.data = next;
    }
    this.data[this.length++] = a;
    this.data[this.length++] = b;
    this.data[this.length++] = c;
  }

  view() {
    return this.data.slice(0, this.length);
  }
}

/**
 * @param {Float32Array} g scalar field, x fastest
 * @param {{ nx: number, ny: number, nz: number, ox: number, oy: number, oz: number, h: number }} grid
 * @returns {{ positions: Float32Array, indices: Uint32Array }}
 */
export function marchingCubes(g, grid) {
  const { nx, ny, nz, ox, oy, oz, h } = grid;
  const sxy = nx * ny;
  const total = nx * ny * nz;
  if (edgeCache.length < total * 3) edgeCache = new Int32Array(total * 3);
  edgeCache.fill(-1, 0, total * 3);

  const guess = Math.max(1024, Math.round(total * 0.3));
  const positions = new Growable(Float32Array, guess * 3);
  const indices = new Growable(Uint32Array, guess * 6);
  const cornerOffset = CORNERS.map(([x, y, z]) => x + y * nx + z * sxy);
  const values = new Float64Array(8);
  const cubeVerts = new Int32Array(12);

  const value = (i) => {
    const v = g[i];
    return v === 0 ? 1e-12 : v;
  };

  const edgeVertex = (x, y, z, e) => {
    const [ex, ey, ez, axis] = EDGES[e];
    const px = x + ex;
    const py = y + ey;
    const pz = z + ez;
    const i0 = px + py * nx + pz * sxy;
    const key = i0 * 3 + axis;
    const cached = edgeCache[key];
    if (cached >= 0) return cached;
    const i1 = i0 + (axis === 0 ? 1 : axis === 1 ? nx : sxy);
    const v0 = value(i0);
    const v1 = value(i1);
    let t = v0 / (v0 - v1);
    if (!(t >= 0)) t = 0;
    else if (t > 1) t = 1;
    const vx = ox + (px + (axis === 0 ? t : 0)) * h;
    const vy = oy + (py + (axis === 1 ? t : 0)) * h;
    const vz = oz + (pz + (axis === 2 ? t : 0)) * h;
    const id = positions.length / 3;
    positions.push3(vx, vy, vz);
    edgeCache[key] = id;
    return id;
  };

  for (let z = 0; z < nz - 1; z++) {
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        const base = x + y * nx + z * sxy;
        let cube = 0;
        for (let c = 0; c < 8; c++) {
          const v = value(base + cornerOffset[c]);
          values[c] = v;
          if (v < 0) cube |= 1 << c;
        }
        const bits = edgeTable[cube];
        if (!bits) continue;
        for (let e = 0; e < 12; e++) {
          if (bits & (1 << e)) cubeVerts[e] = edgeVertex(x, y, z, e);
        }
        const row = cube * 16;
        for (let t = 0; triTable[row + t] !== -1; t += 3) {
          indices.push3(
            cubeVerts[triTable[row + t]],
            cubeVerts[triTable[row + t + 2]],
            cubeVerts[triTable[row + t + 1]]
          );
        }
      }
    }
  }

  return { positions: positions.view(), indices: indices.view() };
}
