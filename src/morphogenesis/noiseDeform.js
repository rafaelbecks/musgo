import * as THREE from "three";
import { triangleLfo } from "../math/lfo.js";
import { createPerlin3D, sampleFbm3 } from "../math/perlin.js";
import { NOISE_TARGETS, NOISE_TARGET_LABELS } from "./dla/constants.js";

export { NOISE_TARGETS, NOISE_TARGET_LABELS };

const _point = new THREE.Vector3();
const _offset = new THREE.Vector3();
const _va = new THREE.Vector3();
const _vb = new THREE.Vector3();
const _vc = new THREE.Vector3();
const _cb = new THREE.Vector3();
const _ab = new THREE.Vector3();
const noiseCache = new Map();

/**
 * Smooth normals by welding identical positions, without changing UV islands.
 * Needed when a mesh is non-indexed (USDZ) so Three's computeVertexNormals
 * would otherwise produce one normal per triangle.
 */
export function computePositionSharedNormals(geometry) {
  const posAttr = geometry.attributes.position;
  if (!posAttr) return geometry;

  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const size = new THREE.Vector3();
  geometry.boundingBox.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 1e-6);
  const quant = 1 / Math.max(maxDim * 1e-7, 1e-8);

  const hashOf = (x, y, z) =>
    `${Math.round(x * quant)},${Math.round(y * quant)},${Math.round(z * quant)}`;

  const index = geometry.index;
  const vertCount = posAttr.count;
  const triCount = (index ? index.count : vertCount) / 3;
  const vertexHash = new Array(vertCount);
  const acc = new Map();

  for (let i = 0; i < vertCount; i++) {
    _va.fromBufferAttribute(posAttr, i);
    vertexHash[i] = hashOf(_va.x, _va.y, _va.z);
  }

  const triIndex = (i) => (index ? index.getX(i) : i);

  for (let t = 0; t < triCount; t++) {
    const i0 = triIndex(t * 3);
    const i1 = triIndex(t * 3 + 1);
    const i2 = triIndex(t * 3 + 2);
    _va.fromBufferAttribute(posAttr, i0);
    _vb.fromBufferAttribute(posAttr, i1);
    _vc.fromBufferAttribute(posAttr, i2);
    _cb.subVectors(_vc, _vb);
    _ab.subVectors(_va, _vb);
    _cb.cross(_ab);
    if (_cb.lengthSq() === 0) continue;

    for (const idx of [i0, i1, i2]) {
      const h = vertexHash[idx];
      let n = acc.get(h);
      if (!n) {
        n = [0, 0, 0];
        acc.set(h, n);
      }
      n[0] += _cb.x;
      n[1] += _cb.y;
      n[2] += _cb.z;
    }
  }

  const normals = new Float32Array(vertCount * 3);
  for (let i = 0; i < vertCount; i++) {
    const n = acc.get(vertexHash[i]);
    if (n) {
      _va.set(n[0], n[1], n[2]);
      if (_va.lengthSq() > 0) _va.normalize();
      else _va.set(0, 1, 0);
    } else {
      _va.set(0, 1, 0);
    }
    normals[i * 3] = _va.x;
    normals[i * 3 + 1] = _va.y;
    normals[i * 3 + 2] = _va.z;
  }

  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  return geometry;
}

export function refreshGeometryNormals(geometry) {
  if (geometry.userData.smoothByPosition || !geometry.index) {
    computePositionSharedNormals(geometry);
    return;
  }
  geometry.computeVertexNormals();
}

function getNoise3d(seed) {
  const key = Math.floor(seed);
  if (!noiseCache.has(key)) noiseCache.set(key, createPerlin3D(key));
  return noiseCache.get(key);
}

export function captureBaseGeometry(geometry) {
  const position = geometry.attributes.position;
  geometry.userData.basePosition = new Float32Array(position.array);
  // Keep authored / loader normals. Recomputing on non-indexed USDZ
  // triangles produces per-face (faceted) shading.
  if (!geometry.attributes.normal) {
    if (geometry.userData.smoothByPosition || !geometry.index) {
      computePositionSharedNormals(geometry);
    } else {
      geometry.computeVertexNormals();
    }
  }
  geometry.userData.baseNormal = new Float32Array(geometry.attributes.normal.array);
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  geometry.userData.baseRadius = geometry.boundingSphere?.radius ?? 1;
  geometry.userData.cpuNoiseApplied = false;
}

export function restoreBaseGeometry(geometry) {
  const basePos = geometry?.userData?.basePosition;
  const baseNorm = geometry?.userData?.baseNormal;
  if (!basePos || !baseNorm || !geometry.attributes?.position) return;
  geometry.attributes.position.array.set(basePos);
  geometry.attributes.position.needsUpdate = true;
  if (geometry.attributes.normal) {
    geometry.attributes.normal.array.set(baseNorm);
    geometry.attributes.normal.needsUpdate = true;
  }
  geometry.userData.cpuNoiseApplied = false;
}

function getNoiseScale(params, timeSeconds) {
  const base = params.noiseScale;
  if (!params.noiseScaleModEnabled) return base;
  const amount = params.noiseScaleModAmount;
  const min = Math.max(0.1, base - amount);
  const max = base + amount;
  return triangleLfo(timeSeconds, params.noiseScaleModRate, min, max);
}

function applyWholeNoise(geometry, params, mix, timeSeconds) {
  const basePos = geometry.userData.basePosition;
  const baseNorm = geometry.userData.baseNormal;
  const position = geometry.attributes.position;

  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  const displacementScale = geometry.boundingSphere.radius * params.noiseAmplitude;

  const noise3d = getNoise3d(params.noiseSeed);
  const freq = getNoiseScale(params, timeSeconds) * 0.08;
  const octaves = Math.max(1, Math.floor(params.noiseOctaves));

  for (let i = 0; i < position.count; i++) {
    const i3 = i * 3;
    _point.set(basePos[i3], basePos[i3 + 1], basePos[i3 + 2]);

    const n = sampleFbm3(noise3d, _point.x * freq, _point.y * freq, _point.z * freq, octaves);
    const offset = n * displacementScale * mix;
    const struct = geometry.attributes.hostNormal?.array;
    const nx = struct ? struct[i3] : baseNorm[i3];
    const ny = struct ? struct[i3 + 1] : baseNorm[i3 + 1];
    const nz = struct ? struct[i3 + 2] : baseNorm[i3 + 2];

    position.array[i3] = basePos[i3] + nx * offset;
    position.array[i3 + 1] = basePos[i3 + 1] + ny * offset;
    position.array[i3 + 2] = basePos[i3 + 2] + nz * offset;
  }

  position.needsUpdate = true;
  refreshGeometryNormals(geometry);
}

/**
 * Rigid per-element deform: sample noise at each particle center, translate
 * (and lightly scale) the whole element so blobs jiggle independently.
 */
function applyElementNoise(geometry, params, mix, timeSeconds) {
  const basePos = geometry.userData.basePosition;
  const position = geometry.attributes.position;
  const vertsPer = geometry.userData.elementVertsPer | 0;
  const elementCount = geometry.userData.elementCount | 0;
  if (!vertsPer || !elementCount) {
    applyWholeNoise(geometry, params, mix, timeSeconds);
    return;
  }

  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  const displacementScale = geometry.boundingSphere.radius * params.noiseAmplitude;

  const noise3d = getNoise3d(params.noiseSeed);
  const freq = getNoiseScale(params, timeSeconds) * 0.08;
  const octaves = Math.max(1, Math.floor(params.noiseOctaves));
  // Slightly different seeds for XYZ so motion isn't axis-locked.
  const seed = Math.floor(params.noiseSeed) || 1;

  for (let e = 0; e < elementCount; e++) {
    const vertStart = e * vertsPer;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < vertsPer; i++) {
      const i3 = (vertStart + i) * 3;
      cx += basePos[i3];
      cy += basePos[i3 + 1];
      cz += basePos[i3 + 2];
    }
    cx /= vertsPer;
    cy /= vertsPer;
    cz /= vertsPer;

    const nx = sampleFbm3(noise3d, cx * freq + seed * 0.17, cy * freq, cz * freq, octaves);
    const ny = sampleFbm3(noise3d, cx * freq, cy * freq + seed * 0.31, cz * freq, octaves);
    const nz = sampleFbm3(noise3d, cx * freq, cy * freq, cz * freq + seed * 0.47, octaves);
    const ns = sampleFbm3(
      noise3d,
      cx * freq + 19.1,
      cy * freq + 23.7,
      cz * freq + 29.3,
      octaves
    );

    _offset.set(nx, ny, nz).multiplyScalar(displacementScale * mix);
    const scale = 1 + ns * params.noiseAmplitude * mix * 0.45;

    for (let i = 0; i < vertsPer; i++) {
      const i3 = (vertStart + i) * 3;
      const bx = basePos[i3];
      const by = basePos[i3 + 1];
      const bz = basePos[i3 + 2];
      position.array[i3] = cx + (bx - cx) * scale + _offset.x;
      position.array[i3 + 1] = cy + (by - cy) * scale + _offset.y;
      position.array[i3 + 2] = cz + (bz - cz) * scale + _offset.z;
    }
  }

  position.needsUpdate = true;
  refreshGeometryNormals(geometry);
}

export function applyNoiseDeform(geometry, params, mix, timeSeconds = 0) {
  const basePos = geometry.userData.basePosition;
  const baseNorm = geometry.userData.baseNormal;
  if (!basePos || !baseNorm) return;

  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;

  if (mix <= 0.0001) {
    position.array.set(basePos);
    normal.array.set(baseNorm);
    position.needsUpdate = true;
    normal.needsUpdate = true;
    geometry.userData.cpuNoiseApplied = false;
    return;
  }

  const target = params.noiseTarget === "element" ? "element" : "whole";
  if (target === "element") {
    applyElementNoise(geometry, params, mix, timeSeconds);
  } else {
    applyWholeNoise(geometry, params, mix, timeSeconds);
  }
  geometry.userData.cpuNoiseApplied = true;
}
