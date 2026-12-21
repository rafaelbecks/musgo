/**
 * Curve network after DART Lab rib layout:
 * isocurves of the support distance field, agent curves along the gradient,
 * and medial seams where two supports meet.
 */
import {
  buildAdjacency,
  buildFaceNeighbors,
  closestPointOnMesh,
  faceNormal,
  geodesicField,
  interpolateScalar,
  maxFinite,
  meanEdgeLength,
  nearestVertex,
  readPoint,
  triangleGradient,
  vertexFaces,
} from "./mesh.js";

function pointKey(p) {
  const q = 2e3;
  return `${Math.round(p[0] * q)},${Math.round(p[1] * q)},${Math.round(p[2] * q)}`;
}

function chainSegments(segments) {
  const unused = segments.map((seg, i) => i);
  const adj = new Map();
  const add = (k, i) => {
    const list = adj.get(k);
    if (list) list.push(i);
    else adj.set(k, [i]);
  };
  for (let i = 0; i < segments.length; i++) {
    add(pointKey(segments[i][0]), i);
    add(pointKey(segments[i][1]), i);
  }
  const used = new Uint8Array(segments.length);
  const polylines = [];

  const walk = (startIndex, startAtEnd) => {
    const line = [];
    let idx = startIndex;
    let fromEnd = startAtEnd;
    while (idx != null && !used[idx]) {
      used[idx] = 1;
      const seg = segments[idx];
      const a = fromEnd ? seg[1] : seg[0];
      const b = fromEnd ? seg[0] : seg[1];
      if (!line.length) line.push(a);
      line.push(b);
      const nexts = adj.get(pointKey(b)) || [];
      idx = null;
      for (const n of nexts) {
        if (used[n]) continue;
        const ns = segments[n];
        if (pointKey(ns[0]) === pointKey(b)) {
          idx = n;
          fromEnd = false;
          break;
        }
        if (pointKey(ns[1]) === pointKey(b)) {
          idx = n;
          fromEnd = true;
          break;
        }
      }
    }
    return line;
  };

  for (const i of unused) {
    if (used[i]) continue;
    const line = walk(i, false);
    if (line.length >= 2) polylines.push(line);
  }
  return polylines;
}

function lerpEdge(positions, dist, ia, ib, level, out) {
  const da = dist[ia];
  const db = dist[ib];
  const t = Math.abs(db - da) < 1e-12 ? 0.5 : (level - da) / (db - da);
  const a = ia * 3;
  const b = ib * 3;
  out[0] = positions[a] + (positions[b] - positions[a]) * t;
  out[1] = positions[a + 1] + (positions[b + 1] - positions[a + 1]) * t;
  out[2] = positions[a + 2] + (positions[b + 2] - positions[a + 2]) * t;
  return out;
}

export function extractIsocurves(positions, faces, dist, spacing) {
  const maxD = maxFinite(dist);
  const segments = [];
  if (!(spacing > 0) || !(maxD > spacing * 0.5)) return [];
  const p = [0, 0, 0];
  for (let level = spacing; level < maxD - spacing * 0.15; level += spacing) {
    for (let f = 0; f < faces.length; f += 3) {
      const ids = [faces[f], faces[f + 1], faces[f + 2]];
      const hits = [];
      for (let e = 0; e < 3; e++) {
        const ia = ids[e];
        const ib = ids[(e + 1) % 3];
        const da = dist[ia];
        const db = dist[ib];
        if (!Number.isFinite(da) || !Number.isFinite(db)) continue;
        if ((da - level) * (db - level) > 0) continue;
        if (da === db) continue;
        hits.push(lerpEdge(positions, dist, ia, ib, level, p).slice());
      }
      if (hits.length >= 2) segments.push([hits[0], hits[1]]);
    }
  }
  return chainSegments(segments).filter((line) => line.length >= 2);
}

export function extractSeams(positions, faces, source) {
  const segments = [];
  const seen = new Set();
  const edgeKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  for (let f = 0; f < faces.length; f += 3) {
    const ids = [faces[f], faces[f + 1], faces[f + 2]];
    const hits = [];
    for (let e = 0; e < 3; e++) {
      const ia = ids[e];
      const ib = ids[(e + 1) % 3];
      if (source[ia] < 0 || source[ib] < 0 || source[ia] === source[ib]) continue;
      const key = edgeKey(ia, ib);
      const a = ia * 3;
      const b = ib * 3;
      const mid = [
        (positions[a] + positions[b]) * 0.5,
        (positions[a + 1] + positions[b + 1]) * 0.5,
        (positions[a + 2] + positions[b + 2]) * 0.5,
      ];
      hits.push({ key, mid });
    }
    if (hits.length >= 2) {
      const pair = `${hits[0].key}|${hits[1].key}`;
      if (!seen.has(pair)) {
        seen.add(pair);
        segments.push([hits[0].mid, hits[1].mid]);
      }
    }
  }
  return chainSegments(segments).filter((line) => line.length >= 2);
}

function barycentric(positions, faces, face, x, y, z) {
  const ia = faces[face * 3] * 3;
  const ib = faces[face * 3 + 1] * 3;
  const ic = faces[face * 3 + 2] * 3;
  const ax = positions[ia];
  const ay = positions[ia + 1];
  const az = positions[ia + 2];
  const v0x = positions[ib] - ax;
  const v0y = positions[ib + 1] - ay;
  const v0z = positions[ib + 2] - az;
  const v1x = positions[ic] - ax;
  const v1y = positions[ic + 1] - ay;
  const v1z = positions[ic + 2] - az;
  const v2x = x - ax;
  const v2y = y - ay;
  const v2z = z - az;
  const d00 = v0x * v0x + v0y * v0y + v0z * v0z;
  const d01 = v0x * v1x + v0y * v1y + v0z * v1z;
  const d11 = v1x * v1x + v1y * v1y + v1z * v1z;
  const d20 = v2x * v0x + v2y * v0y + v2z * v0z;
  const d21 = v2x * v1x + v2y * v1y + v2z * v1z;
  const denom = d00 * d11 - d01 * d01;
  if (Math.abs(denom) < 1e-18) return [1, 0, 0];
  const v = (d11 * d20 - d01 * d21) / denom;
  const w = (d00 * d21 - d01 * d20) / denom;
  return [1 - v - w, v, w];
}

function locateFace(positions, faces, vFaces, x, y, z, hintFace) {
  if (hintFace >= 0) {
    const bary = barycentric(positions, faces, hintFace, x, y, z);
    if (bary[0] >= -0.02 && bary[1] >= -0.02 && bary[2] >= -0.02) {
      return { face: hintFace, bary };
    }
  }
  const hit = closestPointOnMesh(positions, faces, x, y, z);
  return hit ? { face: hit.face, bary: hit.bary, point: hit.point } : null;
}

function seedDirections(positions, faces, dist, support, count, radius) {
  const nrm = [0, 0, 0];
  const hit = closestPointOnMesh(positions, faces, support[0], support[1], support[2]);
  if (!hit) return [];
  faceNormal(positions, faces, hit.face, nrm);
  let tx = 1;
  let ty = 0;
  let tz = 0;
  if (Math.abs(nrm[0]) > 0.9) {
    tx = 0;
    ty = 1;
  }
  let bx = nrm[1] * tz - nrm[2] * ty;
  let by = nrm[2] * tx - nrm[0] * tz;
  let bz = nrm[0] * ty - nrm[1] * tx;
  let bl = Math.hypot(bx, by, bz) || 1;
  bx /= bl;
  by /= bl;
  bz /= bl;
  tx = by * nrm[2] - bz * nrm[1];
  ty = bz * nrm[0] - bx * nrm[2];
  tz = bx * nrm[1] - by * nrm[0];
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const x = hit.point[0] + (Math.cos(a) * tx + Math.sin(a) * bx) * radius;
    const y = hit.point[1] + (Math.cos(a) * ty + Math.sin(a) * by) * radius;
    const z = hit.point[2] + (Math.cos(a) * tz + Math.sin(a) * bz) * radius;
    const proj = closestPointOnMesh(positions, faces, x, y, z);
    if (proj) seeds.push({ point: proj.point, face: proj.face });
  }
  return seeds;
}

function traceAgent(mesh, dist, source, seed, supportIndex, step, maxSteps) {
  const { positions, faces, neighbors, vFaces } = mesh;
  const line = [seed.point.slice()];
  let face = seed.face;
  let x = seed.point[0];
  let y = seed.point[1];
  let z = seed.point[2];
  const g = [0, 0, 0];
  let travelled = 0;
  for (let s = 0; s < maxSteps; s++) {
    const loc = locateFace(positions, faces, vFaces, x, y, z, face);
    if (!loc) break;
    face = loc.face;
    if (loc.point) {
      x = loc.point[0];
      y = loc.point[1];
      z = loc.point[2];
    }
    triangleGradient(positions, faces, dist, face, g);
    const glen = Math.hypot(g[0], g[1], g[2]);
    if (!(glen > 1e-8) || !Number.isFinite(glen)) break;
    x += (g[0] / glen) * step;
    y += (g[1] / glen) * step;
    z += (g[2] / glen) * step;
    const next = closestPointOnMesh(positions, faces, x, y, z);
    if (!next || !next.point.every(Number.isFinite)) break;
    const jump = Math.hypot(next.point[0] - line[line.length - 1][0], next.point[1] - line[line.length - 1][1], next.point[2] - line[line.length - 1][2]);
    if (!(jump <= step * 3.5)) break;
    x = next.point[0];
    y = next.point[1];
    z = next.point[2];
    face = next.face;
    const d = interpolateScalar(dist, faces, face, next.bary);
    const prev = line[line.length - 1];
    const prevHit = closestPointOnMesh(positions, faces, prev[0], prev[1], prev[2]);
    const prevD = prevHit ? interpolateScalar(dist, faces, prevHit.face, prevHit.bary) : 0;
    if (!Number.isFinite(d) || !Number.isFinite(prevD)) break;
    if (d + step * 0.05 < prevD) break;
    const src = source[faces[face * 3]];
    if (src >= 0 && src !== supportIndex && d < step * 2) break;
    line.push([x, y, z]);
    travelled += step;
    const boundary =
      neighbors[face * 3] < 0 || neighbors[face * 3 + 1] < 0 || neighbors[face * 3 + 2] < 0;
    if (boundary && travelled > step * 2) {
      // keep going until the projected point stops advancing
    }
    if (next.dist2 > step * step * 4) break;
  }
  return line;
}

export function buildCurveNetwork(hostGeometry, supports, opts) {
  const positions = hostGeometry.attributes.position.array;
  const index = hostGeometry.index?.array;
  const faces = [];
  if (index) {
    for (let i = 0; i < index.length; i += 3) faces.push(index[i], index[i + 1], index[i + 2]);
  } else {
    for (let i = 0; i < positions.length / 3; i += 3) faces.push(i, i + 1, i + 2);
  }
  const n = positions.length / 3;
  const adj = buildAdjacency(n, faces);
  const neighbors = buildFaceNeighbors(faces);
  const vFaces = vertexFaces(n, faces);
  const mesh = { positions, faces, neighbors, vFaces, n };

  const sourceVerts = supports.map((p) => nearestVertex(positions, n, p[0], p[1], p[2]));
  const { dist, source } = geodesicField(positions, adj, sourceVerts);
  const edge = meanEdgeLength(positions, faces);
  const spacing = Math.max(edge * 1.4, opts.isoSpacing);
  const iso = opts.showIso === false ? [] : extractIsocurves(positions, faces, dist, spacing);
  const seams = opts.showSeams === false ? [] : extractSeams(positions, faces, source);

  const agents = [];
  const agentCount = Math.max(4, Math.min(48, Math.round(opts.agentCount ?? 16)));
  const step = Math.max(edge * 0.45, spacing * 0.18);
  const maxSteps = Math.max(24, Math.round((maxFinite(dist) / step) * 1.35));
  const seedRadius = Math.max(edge * 1.6, spacing * 0.35);

  if (opts.showAgents !== false) {
    for (let s = 0; s < supports.length; s++) {
      const seeds = seedDirections(positions, faces, dist, supports[s], agentCount, seedRadius);
      for (const seed of seeds) {
        const line = traceAgent(mesh, dist, source, seed, s, step, maxSteps);
        if (line.length >= 3) agents.push(line);
      }
    }
  }

  const rings = [];
  if (opts.showRings !== false) {
    const ringR = Math.max(edge * 1.8, spacing * 0.4);
    for (const support of supports) {
      const seeds = seedDirections(positions, faces, dist, support, 28, ringR);
      if (seeds.length >= 8) {
        const ring = seeds.map((s) => s.point);
        ring.push(ring[0].slice());
        rings.push(ring);
      }
    }
  }

  return { iso, agents, seams, rings, dist, source, edge, spacing };
}

export function polylinesToSegments(polylines, out = []) {
  for (const line of polylines) {
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i];
      const b = line[i + 1];
      if (!a || !b) continue;
      if (![a[0], a[1], a[2], b[0], b[1], b[2]].every(Number.isFinite)) continue;
      out.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
  }
  return out;
}
