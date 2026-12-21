import * as THREE from "three";
import { createGielisGeometry } from "../gielis.js";
import { createMssgGeometry } from "../mssg/index.js";
import { RIBS_HOSTS } from "./constants.js";
import { closestPointOnMesh, buildFaces } from "./mesh.js";

function diskGeometry(radius, rings, segments) {
  const positions = [0, 0, 0];
  const indices = [];
  for (let r = 1; r <= rings; r++) {
    const rad = (r / rings) * radius;
    for (let s = 0; s < segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      positions.push(Math.cos(a) * rad, Math.sin(a) * rad, 0);
    }
  }
  for (let s = 0; s < segments; s++) {
    indices.push(0, 1 + s, 1 + ((s + 1) % segments));
  }
  for (let r = 1; r < rings; r++) {
    for (let s = 0; s < segments; s++) {
      const i0 = 1 + (r - 1) * segments + s;
      const i1 = 1 + (r - 1) * segments + ((s + 1) % segments);
      const i2 = 1 + r * segments + s;
      const i3 = 1 + r * segments + ((s + 1) % segments);
      indices.push(i0, i2, i1, i1, i2, i3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function readRibsHost(params) {
  return RIBS_HOSTS.includes(params.ribsHost) ? params.ribsHost : "plane";
}

export function createHostGeometry(extent, params) {
  const size = Math.max(0.1, extent * (params.envelopeRadius ?? 1));
  const res = Math.max(16, Math.min(96, Math.round(params.ribsResolution ?? 48)));
  const host = readRibsHost(params);

  if (host === "circle") {
    return diskGeometry(size * 0.5, Math.max(8, Math.round(res * 0.5)), Math.max(24, res));
  }
  if (host === "sphere") {
    return new THREE.SphereGeometry(size * 0.5, res, Math.max(8, Math.round(res * 0.5)));
  }
  if (host === "cylinder") {
    const radius = size * 0.5 * (params.cylinderRadius ?? 1);
    const depth = size * (params.cylinderDepth ?? 2) * 0.5;
    return new THREE.CylinderGeometry(radius, radius, depth, res, Math.max(8, Math.round(res * 0.5)), false);
  }
  if (host === "torus") {
    const major = size * 0.5;
    const tube = major * (params.torusTube ?? 0.35);
    return new THREE.TorusGeometry(major, tube, Math.max(12, Math.round(res * 0.4)), res);
  }
  if (host === "gielis") {
    return createGielisGeometry(extent, { ...params, shapeSegments: res, gielisVSegments: Math.max(16, Math.round(res * 0.6)) });
  }
  if (host === "mssg") {
    return createMssgGeometry(extent, { ...params, mssgResolution: Math.max(16, Math.min(48, res)) });
  }
  return new THREE.PlaneGeometry(size, size, res, res);
}

export function defaultSupports(host, extent, params) {
  const size = Math.max(0.1, extent * (params.envelopeRadius ?? 1));
  if (host === "circle") {
    const r = size * 0.22;
    return [
      [0, 0, 0],
      [r, r * 0.4, 0],
      [-r * 0.7, r * 0.55, 0],
      [r * 0.15, -r * 0.85, 0],
    ];
  }
  if (host === "sphere") {
    const r = size * 0.5;
    return [
      [0, r, 0],
      [r * 0.85, -r * 0.2, r * 0.4],
      [-r * 0.7, -r * 0.3, r * 0.55],
      [0.1 * r, -r * 0.15, -r * 0.9],
    ];
  }
  if (host === "cylinder") {
    const radius = size * 0.5 * (params.cylinderRadius ?? 1);
    const h = size * (params.cylinderDepth ?? 2) * 0.25;
    return [
      [radius, h, 0],
      [-radius * 0.5, -h, radius * 0.85],
      [radius * 0.2, 0, -radius],
    ];
  }
  if (host === "torus") {
    const major = size * 0.5;
    return [
      [major, 0, 0],
      [-major * 0.5, 0, major * 0.85],
      [-major * 0.2, 0, -major * 0.9],
    ];
  }
  const s = size * 0.28;
  return [
    [-s * 1.05, -s * 0.15, 0],
    [s * 0.15, s * 0.05, 0],
    [s * 1.05, s * 0.55, 0],
    [s * 0.55, -s * 0.85, 0],
  ];
}

export function normalizeNodes(raw) {
  if (!Array.isArray(raw)) return [];
  const nodes = [];
  for (const item of raw) {
    if (!Array.isArray(item) || item.length < 3) continue;
    const x = Number(item[0]);
    const y = Number(item[1]);
    const z = Number(item[2]);
    if (![x, y, z].every(Number.isFinite)) continue;
    nodes.push([x, y, z]);
    if (nodes.length >= 24) break;
  }
  return nodes;
}

export function projectPointToHost(hostGeometry, point) {
  const { positions, faces } = buildFaces(hostGeometry);
  const hit = closestPointOnMesh(positions, faces, point[0], point[1], point[2]);
  return hit ? hit.point : point.slice();
}
