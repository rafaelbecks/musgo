/**
 * Triangle-mesh helpers for the rib network: adjacency, geodesic distance,
 * closest-point queries, and tangent frames.
 */

export function vertexCount(positions) {
  return positions.length / 3;
}

export function readPoint(positions, i, out = [0, 0, 0]) {
  const o = i * 3;
  out[0] = positions[o];
  out[1] = positions[o + 1];
  out[2] = positions[o + 2];
  return out;
}

export function dist2(ax, ay, az, bx, by, bz) {
  const dx = ax - bx;
  const dy = ay - by;
  const dz = az - bz;
  return dx * dx + dy * dy + dz * dz;
}

export function buildFaces(geometry) {
  const positions = geometry.attributes.position.array;
  const index = geometry.index?.array;
  const faces = [];
  if (index) {
    for (let i = 0; i < index.length; i += 3) {
      faces.push(index[i], index[i + 1], index[i + 2]);
    }
  } else {
    const n = vertexCount(positions);
    for (let i = 0; i < n; i += 3) faces.push(i, i + 1, i + 2);
  }
  return { positions, faces, n: vertexCount(positions) };
}

export function buildAdjacency(n, faces) {
  const adj = Array.from({ length: n }, () => []);
  const seen = Array.from({ length: n }, () => new Set());
  for (let f = 0; f < faces.length; f += 3) {
    const a = faces[f];
    const b = faces[f + 1];
    const c = faces[f + 2];
    link(adj, seen, a, b);
    link(adj, seen, b, c);
    link(adj, seen, c, a);
  }
  return adj;
}

function link(adj, seen, a, b) {
  if (a === b) return;
  if (!seen[a].has(b)) {
    seen[a].add(b);
    adj[a].push(b);
  }
  if (!seen[b].has(a)) {
    seen[b].add(a);
    adj[b].push(a);
  }
}

export function buildFaceNeighbors(faces) {
  const edgeMap = new Map();
  const faceCount = faces.length / 3;
  const neighbors = new Int32Array(faceCount * 3).fill(-1);
  const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

  for (let f = 0; f < faceCount; f++) {
    for (let e = 0; e < 3; e++) {
      const a = faces[f * 3 + e];
      const b = faces[f * 3 + ((e + 1) % 3)];
      const k = key(a, b);
      const prev = edgeMap.get(k);
      if (prev == null) {
        edgeMap.set(k, f * 3 + e);
      } else {
        const pf = (prev / 3) | 0;
        const pe = prev % 3;
        neighbors[f * 3 + e] = pf;
        neighbors[pf * 3 + pe] = f;
        edgeMap.delete(k);
      }
    }
  }
  return neighbors;
}

export function vertexFaces(n, faces) {
  const list = Array.from({ length: n }, () => []);
  for (let f = 0; f < faces.length / 3; f++) {
    list[faces[f * 3]].push(f);
    list[faces[f * 3 + 1]].push(f);
    list[faces[f * 3 + 2]].push(f);
  }
  return list;
}

class MinHeap {
  constructor() {
    this.ids = [];
    this.ds = [];
  }
  get size() {
    return this.ids.length;
  }
  push(id, d) {
    this.ids.push(id);
    this.ds.push(d);
    this.up(this.ids.length - 1);
  }
  pop() {
    const id = this.ids[0];
    const d = this.ds[0];
    const lastId = this.ids.pop();
    const lastD = this.ds.pop();
    if (this.ids.length) {
      this.ids[0] = lastId;
      this.ds[0] = lastD;
      this.down(0);
    }
    return { id, d };
  }
  up(i) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.ds[p] <= this.ds[i]) break;
      this.swap(i, p);
      i = p;
    }
  }
  down(i) {
    const n = this.ids.length;
    while (true) {
      let m = i;
      const l = i * 2 + 1;
      const r = l + 1;
      if (l < n && this.ds[l] < this.ds[m]) m = l;
      if (r < n && this.ds[r] < this.ds[m]) m = r;
      if (m === i) break;
      this.swap(i, m);
      i = m;
    }
  }
  swap(i, j) {
    const id = this.ids[i];
    const d = this.ds[i];
    this.ids[i] = this.ids[j];
    this.ds[i] = this.ds[j];
    this.ids[j] = id;
    this.ds[j] = d;
  }
}

/**
 * Multi-source Dijkstra on the mesh graph.
 * @returns {{ dist: Float32Array, source: Int32Array }}
 */
export function geodesicField(positions, adj, sources) {
  const n = adj.length;
  const dist = new Float32Array(n);
  const source = new Int32Array(n);
  dist.fill(Infinity);
  source.fill(-1);
  const heap = new MinHeap();
  for (let s = 0; s < sources.length; s++) {
    const v = sources[s];
    if (v < 0 || v >= n) continue;
    if (dist[v] === 0) continue;
    dist[v] = 0;
    source[v] = s;
    heap.push(v, dist[v]);
  }
  const pa = [0, 0, 0];
  const pb = [0, 0, 0];
  while (heap.size) {
    const { id, d } = heap.pop();
    if (d !== dist[id]) continue;
    readPoint(positions, id, pa);
    for (const nb of adj[id]) {
      readPoint(positions, nb, pb);
      const nd = d + Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]);
      if (nd < dist[nb]) {
        dist[nb] = nd;
        source[nb] = source[id];
        // Push the stored float32 value so lazy-deletion compares equal on pop.
        heap.push(nb, dist[nb]);
      }
    }
  }
  return { dist, source };
}

export function nearestVertex(positions, n, x, y, z) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < n; i++) {
    const o = i * 3;
    const d = dist2(positions[o], positions[o + 1], positions[o + 2], x, y, z);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

/** Closest point on triangle abc to p. Returns { point, bary, dist2 }. */
export function closestPointOnTriangle(ax, ay, az, bx, by, bz, cx, cy, cz, px, py, pz) {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const acx = cx - ax;
  const acy = cy - ay;
  const acz = cz - az;
  const apx = px - ax;
  const apy = py - ay;
  const apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    return { point: [ax, ay, az], bary: [1, 0, 0], dist2: dist2(ax, ay, az, px, py, pz) };
  }
  const bpx = px - bx;
  const bpy = py - by;
  const bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    return { point: [bx, by, bz], bary: [0, 1, 0], dist2: dist2(bx, by, bz, px, py, pz) };
  }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const x = ax + abx * v;
    const y = ay + aby * v;
    const z = az + abz * v;
    return { point: [x, y, z], bary: [1 - v, v, 0], dist2: dist2(x, y, z, px, py, pz) };
  }
  const cpx = px - cx;
  const cpy = py - cy;
  const cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) {
    return { point: [cx, cy, cz], bary: [0, 0, 1], dist2: dist2(cx, cy, cz, px, py, pz) };
  }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const x = ax + acx * w;
    const y = ay + acy * w;
    const z = az + acz * w;
    return { point: [x, y, z], bary: [1 - w, 0, w], dist2: dist2(x, y, z, px, py, pz) };
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const x = bx + (cx - bx) * w;
    const y = by + (cy - by) * w;
    const z = bz + (cz - bz) * w;
    return { point: [x, y, z], bary: [0, 1 - w, w], dist2: dist2(x, y, z, px, py, pz) };
  }
  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const x = ax + abx * v + acx * w;
  const y = ay + aby * v + acy * w;
  const z = az + abz * v + acz * w;
  return { point: [x, y, z], bary: [1 - v - w, v, w], dist2: dist2(x, y, z, px, py, pz) };
}

export function closestPointOnMesh(positions, faces, x, y, z) {
  let best = null;
  for (let f = 0; f < faces.length; f += 3) {
    const ia = faces[f] * 3;
    const ib = faces[f + 1] * 3;
    const ic = faces[f + 2] * 3;
    const hit = closestPointOnTriangle(
      positions[ia], positions[ia + 1], positions[ia + 2],
      positions[ib], positions[ib + 1], positions[ib + 2],
      positions[ic], positions[ic + 1], positions[ic + 2],
      x, y, z
    );
    if (!best || hit.dist2 < best.dist2) {
      best = { ...hit, face: f / 3 };
    }
  }
  return best;
}

export function interpolateScalar(dist, faces, face, bary) {
  const i = face * 3;
  return dist[faces[i]] * bary[0] + dist[faces[i + 1]] * bary[1] + dist[faces[i + 2]] * bary[2];
}

export function faceNormal(positions, faces, face, out = [0, 0, 0]) {
  const ia = faces[face * 3] * 3;
  const ib = faces[face * 3 + 1] * 3;
  const ic = faces[face * 3 + 2] * 3;
  const abx = positions[ib] - positions[ia];
  const aby = positions[ib + 1] - positions[ia + 1];
  const abz = positions[ib + 2] - positions[ia + 2];
  const acx = positions[ic] - positions[ia];
  const acy = positions[ic + 1] - positions[ia + 1];
  const acz = positions[ic + 2] - positions[ia + 2];
  let nx = aby * acz - abz * acy;
  let ny = abz * acx - abx * acz;
  let nz = abx * acy - aby * acx;
  const len = Math.hypot(nx, ny, nz) || 1;
  out[0] = nx / len;
  out[1] = ny / len;
  out[2] = nz / len;
  return out;
}

/** Gradient of a vertex scalar field inside one triangle. */
export function triangleGradient(positions, faces, dist, face, out = [0, 0, 0]) {
  const ia = faces[face * 3];
  const ib = faces[face * 3 + 1];
  const ic = faces[face * 3 + 2];
  const p0 = readPoint(positions, ia);
  const p1 = readPoint(positions, ib);
  const p2 = readPoint(positions, ic);
  const e1x = p1[0] - p0[0];
  const e1y = p1[1] - p0[1];
  const e1z = p1[2] - p0[2];
  const e2x = p2[0] - p0[0];
  const e2y = p2[1] - p0[1];
  const e2z = p2[2] - p0[2];
  const d0 = dist[ia];
  const rhs1 = dist[ib] - d0;
  const rhs2 = dist[ic] - d0;
  const g11 = e1x * e1x + e1y * e1y + e1z * e1z;
  const g12 = e1x * e2x + e1y * e2y + e1z * e2z;
  const g22 = e2x * e2x + e2y * e2y + e2z * e2z;
  const det = g11 * g22 - g12 * g12;
  if (Math.abs(det) < 1e-18 || ![d0, rhs1, rhs2].every(Number.isFinite)) {
    out[0] = out[1] = out[2] = 0;
    return out;
  }
  const a = (g22 * rhs1 - g12 * rhs2) / det;
  const b = (g11 * rhs2 - g12 * rhs1) / det;
  out[0] = a * e1x + b * e2x;
  out[1] = a * e1y + b * e2y;
  out[2] = a * e1z + b * e2z;
  return out;
}

export function meanEdgeLength(positions, faces) {
  let sum = 0;
  let count = 0;
  for (let f = 0; f < faces.length; f += 3) {
    for (let e = 0; e < 3; e++) {
      const ia = faces[f + e] * 3;
      const ib = faces[f + ((e + 1) % 3)] * 3;
      sum += Math.hypot(
        positions[ia] - positions[ib],
        positions[ia + 1] - positions[ib + 1],
        positions[ia + 2] - positions[ib + 2]
      );
      count++;
    }
  }
  return count ? sum / count : 0.05;
}

export function maxFinite(dist) {
  let m = 0;
  for (let i = 0; i < dist.length; i++) {
    if (Number.isFinite(dist[i]) && dist[i] > m) m = dist[i];
  }
  return m;
}
