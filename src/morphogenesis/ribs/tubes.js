import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  buildFaces,
  closestPointOnMesh,
  faceNormal,
  nearestVertex,
  vertexFaces,
} from "./mesh.js";

function cleanLine(line) {
  const out = [];
  for (const p of line) {
    if (!p || p.length < 3) continue;
    if (![p[0], p[1], p[2]].every(Number.isFinite)) continue;
    const prev = out[out.length - 1];
    if (prev && Math.hypot(prev[0] - p[0], prev[1] - p[1], prev[2] - p[2]) < 1e-5) continue;
    out.push(p);
  }
  return out;
}

function resampleLine(line, spacing) {
  const src = cleanLine(line);
  if (src.length < 2) return src;
  const out = [src[0].slice()];
  let carry = 0;
  for (let i = 0; i < src.length - 1; i++) {
    const a = src[i];
    const b = src[i + 1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-8) continue;
    let dist = spacing - carry;
    while (dist < len) {
      const t = dist / len;
      out.push([a[0] + dx * t, a[1] + dy * t, a[2] + dz * t]);
      dist += spacing;
    }
    carry = len - (dist - spacing);
  }
  const last = src[src.length - 1];
  const prev = out[out.length - 1];
  if (Math.hypot(prev[0] - last[0], prev[1] - last[1], prev[2] - last[2]) > spacing * 0.25) {
    out.push(last.slice());
  } else {
    out[out.length - 1] = last.slice();
  }
  return out;
}

function closestOnNeighborhood(positions, faces, vFaces, adjHint, x, y, z) {
  const n = positions.length / 3;
  const v = nearestVertex(positions, n, x, y, z);
  const seen = new Set();
  let best = null;
  const consider = (face) => {
    if (seen.has(face)) return;
    seen.add(face);
    const ia = faces[face * 3] * 3;
    const ib = faces[face * 3 + 1] * 3;
    const ic = faces[face * 3 + 2] * 3;
    const hit = closestPointOnMeshFace(positions, ia, ib, ic, x, y, z);
    if (!best || hit.dist2 < best.dist2) best = { ...hit, face };
  };
  for (const face of vFaces[v]) consider(face);
  if (adjHint) {
    for (const nb of adjHint[v] || []) {
      for (const face of vFaces[nb]) consider(face);
    }
  }
  return best ?? closestPointOnMesh(positions, faces, x, y, z);
}

function closestPointOnMeshFace(positions, ia, ib, ic, x, y, z) {
  // Local copy of the triangle query to avoid importing the slower full-mesh walk.
  const ax = positions[ia];
  const ay = positions[ia + 1];
  const az = positions[ia + 2];
  const bx = positions[ib];
  const by = positions[ib + 1];
  const bz = positions[ib + 2];
  const cx = positions[ic];
  const cy = positions[ic + 1];
  const cz = positions[ic + 2];
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const acx = cx - ax;
  const acy = cy - ay;
  const acz = cz - az;
  const apx = x - ax;
  const apy = y - ay;
  const apz = z - az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    return { point: [ax, ay, az], dist2: (ax - x) ** 2 + (ay - y) ** 2 + (az - z) ** 2 };
  }
  const bpx = x - bx;
  const bpy = y - by;
  const bpz = z - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    return { point: [bx, by, bz], dist2: (bx - x) ** 2 + (by - y) ** 2 + (bz - z) ** 2 };
  }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const px = ax + abx * v;
    const py = ay + aby * v;
    const pz = az + abz * v;
    return { point: [px, py, pz], dist2: (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2 };
  }
  const cpx = x - cx;
  const cpy = y - cy;
  const cpz = z - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) {
    return { point: [cx, cy, cz], dist2: (cx - x) ** 2 + (cy - y) ** 2 + (cz - z) ** 2 };
  }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const px = ax + acx * w;
    const py = ay + acy * w;
    const pz = az + acz * w;
    return { point: [px, py, pz], dist2: (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2 };
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const px = bx + (cx - bx) * w;
    const py = by + (cy - by) * w;
    const pz = bz + (cz - bz) * w;
    return { point: [px, py, pz], dist2: (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2 };
  }
  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const px = ax + abx * v + acx * w;
  const py = ay + aby * v + acy * w;
  const pz = az + abz * v + acz * w;
  return { point: [px, py, pz], dist2: (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2 };
}

function offsetLine(hostMesh, line, lift) {
  const { positions, faces, vFaces, adj } = hostMesh;
  const nrm = [0, 0, 0];
  return line.map((p) => {
    const hit = closestOnNeighborhood(positions, faces, vFaces, adj, p[0], p[1], p[2]);
    if (!hit) return { p: p.slice(), n: [0, 0, 1] };
    faceNormal(positions, faces, hit.face, nrm);
    return {
      p: [
        hit.point[0] + nrm[0] * lift,
        hit.point[1] + nrm[1] * lift,
        hit.point[2] + nrm[2] * lift,
      ],
      n: nrm.slice(),
    };
  });
}

function frameFromDir(dx, dy, dz) {
  const len = Math.hypot(dx, dy, dz) || 1;
  const tx = dx / len;
  const ty = dy / len;
  const tz = dz / len;
  let ax = 0;
  let ay = 1;
  let az = 0;
  if (Math.abs(ty) > 0.9) {
    ax = 1;
    ay = 0;
  }
  let nx = ty * az - tz * ay;
  let ny = tz * ax - tx * az;
  let nz = tx * ay - ty * ax;
  let nl = Math.hypot(nx, ny, nz) || 1;
  nx /= nl;
  ny /= nl;
  nz /= nl;
  const bx = ty * nz - tz * ny;
  const by = tz * nx - tx * nz;
  const bz = tx * ny - ty * nx;
  return { nx, ny, nz, bx, by, bz };
}

function appendCylinder(positions, normals, hostNormals, indices, a, b, na, nb, radius, segs) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  if (dx * dx + dy * dy + dz * dz < 1e-12) return;
  const { nx, ny, nz, bx, by, bz } = frameFromDir(dx, dy, dz);
  const base = positions.length / 3;
  for (let ring = 0; ring < 2; ring++) {
    const p = ring === 0 ? a : b;
    const hn = ring === 0 ? na : nb;
    for (let i = 0; i < segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const ox = (c * nx + s * bx) * radius;
      const oy = (c * ny + s * by) * radius;
      const oz = (c * nz + s * bz) * radius;
      positions.push(p[0] + ox, p[1] + oy, p[2] + oz);
      const ol = Math.hypot(ox, oy, oz) || 1;
      normals.push(ox / ol, oy / ol, oz / ol);
      hostNormals.push(hn[0], hn[1], hn[2]);
    }
  }
  for (let i = 0; i < segs; i++) {
    const i0 = base + i;
    const i1 = base + ((i + 1) % segs);
    const i2 = base + segs + i;
    const i3 = base + segs + ((i + 1) % segs);
    indices.push(i0, i2, i1, i1, i2, i3);
  }
}

function geometryFromBuffers(positions, normals, hostNormals, indices) {
  if (!positions.length || !indices.length) return new THREE.BufferGeometry();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  if (hostNormals?.length === positions.length) {
    geo.setAttribute("hostNormal", new THREE.Float32BufferAttribute(hostNormals, 3));
  }
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function prepareHost(host) {
  const built = buildFaces(host);
  const n = built.n;
  const vFaces = vertexFaces(n, built.faces);
  const adj = Array.from({ length: n }, () => []);
  for (let f = 0; f < built.faces.length; f += 3) {
    const a = built.faces[f];
    const b = built.faces[f + 1];
    const c = built.faces[f + 2];
    adj[a].push(b, c);
    adj[b].push(a, c);
    adj[c].push(a, b);
  }
  return { ...built, vFaces, adj };
}

export function curvesToRibGeometry(host, curves, { radius, radialSegments = 5, lift = 0 }) {
  const hostMesh = prepareHost(host);
  const positions = [];
  const normals = [];
  const hostNormals = [];
  const indices = [];
  const r = Math.max(1e-4, radius);
  const spacing = Math.max(r * 1.6, 0.02);
  const segs = Math.max(4, Math.min(8, Math.round(radialSegments)));
  for (const line of curves) {
    const pts = offsetLine(hostMesh, resampleLine(line, spacing), lift + r);
    for (let i = 0; i < pts.length - 1; i++) {
      appendCylinder(
        positions,
        normals,
        hostNormals,
        indices,
        pts[i].p,
        pts[i + 1].p,
        pts[i].n,
        pts[i + 1].n,
        r,
        segs
      );
    }
  }
  return geometryFromBuffers(positions, normals, hostNormals, indices);
}

export function hostNormalsForPoints(host, points) {
  if (!points?.length) return new Float32Array(0);
  if (!host.attributes.normal) host.computeVertexNormals();
  const pos = host.attributes.position.array;
  const nrm = host.attributes.normal.array;
  const count = pos.length / 3;
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < pos.length; i++) {
    if (pos[i] < min) min = pos[i];
    if (pos[i] > max) max = pos[i];
  }
  const span = Math.max(1e-4, max - min);
  const size = span / 28;
  const grid = new Map();
  const cellKey = (x, y, z) =>
    `${Math.floor((x - min) / size)}|${Math.floor((y - min) / size)}|${Math.floor((z - min) / size)}`;
  for (let i = 0; i < count; i++) {
    const k = cellKey(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const list = grid.get(k);
    if (list) list.push(i);
    else grid.set(k, [i]);
  }
  const out = new Float32Array(points.length);
  for (let p = 0; p < points.length; p += 3) {
    const x = points[p];
    const y = points[p + 1];
    const z = points[p + 2];
    const ix = Math.floor((x - min) / size);
    const iy = Math.floor((y - min) / size);
    const iz = Math.floor((z - min) / size);
    let best = -1;
    let bestD = Infinity;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const list = grid.get(`${ix + dx}|${iy + dy}|${iz + dz}`);
          if (!list) continue;
          for (const i of list) {
            const d =
              (pos[i * 3] - x) ** 2 + (pos[i * 3 + 1] - y) ** 2 + (pos[i * 3 + 2] - z) ** 2;
            if (d < bestD) {
              bestD = d;
              best = i;
            }
          }
        }
      }
    }
    if (best < 0) {
      out[p + 2] = 1;
      continue;
    }
    out[p] = nrm[best * 3];
    out[p + 1] = nrm[best * 3 + 1];
    out[p + 2] = nrm[best * 3 + 2];
  }
  return out;
}

export function supportMarkers(host, supports, radius) {
  const geos = [];
  const hostMesh = prepareHost(host);
  const nrm = [0, 0, 0];
  for (const p of supports) {
    const hit = closestOnNeighborhood(
      hostMesh.positions,
      hostMesh.faces,
      hostMesh.vFaces,
      hostMesh.adj,
      p[0],
      p[1],
      p[2]
    );
    if (!hit) continue;
    faceNormal(hostMesh.positions, hostMesh.faces, hit.face, nrm);
    const geo = new THREE.SphereGeometry(radius, 10, 8);
    geo.translate(
      hit.point[0] + nrm[0] * radius,
      hit.point[1] + nrm[1] * radius,
      hit.point[2] + nrm[2] * radius
    );
    const count = geo.attributes.position.count;
    const hostN = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      hostN[i * 3] = nrm[0];
      hostN[i * 3 + 1] = nrm[1];
      hostN[i * 3 + 2] = nrm[2];
    }
    geo.setAttribute("hostNormal", new THREE.BufferAttribute(hostN, 3));
    geo.deleteAttribute("uv");
    geos.push(geo);
  }
  if (!geos.length) return new THREE.BufferGeometry();
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return merged ?? new THREE.BufferGeometry();
}
