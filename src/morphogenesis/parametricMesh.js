import * as THREE from "three";

function evaluateParametricGrid({
  evaluate,
  uSegments,
  vSegments,
  uMin,
  uMax,
  vMin,
  vMax,
  shouldSkipVertex = () => false,
}) {
  const uCount = uSegments + 1;
  const vCount = vSegments + 1;
  const vertCount = uCount * vCount;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const valid = new Uint8Array(vertCount);

  for (let j = 0; j < vCount; j++) {
    const v = vMin + (j / vSegments) * (vMax - vMin);
    for (let i = 0; i < uCount; i++) {
      const u = uMin + (i / uSegments) * (uMax - uMin);
      const point = evaluate(u, v);
      const skip = !point || shouldSkipVertex(u, v, point);
      const index = j * uCount + i;
      valid[index] = skip ? 0 : 1;
      const i3 = index * 3;
      if (!skip) {
        positions[i3] = point.x;
        positions[i3 + 1] = point.y;
        positions[i3 + 2] = point.z;
      }
      uvs[index * 2] = i / uSegments;
      uvs[index * 2 + 1] = j / vSegments;
    }
  }

  const indices = [];
  for (let j = 0; j < vSegments; j++) {
    for (let i = 0; i < uSegments; i++) {
      const a = j * uCount + i;
      const b = a + 1;
      const c = a + uCount;
      const d = c + 1;
      if (!valid[a] || !valid[b] || !valid[c] || !valid[d]) continue;
      indices.push(a, c, b, b, c, d);
    }
  }

  return { positions, uvs, indices, valid, uSegments, vSegments };
}

function stampParametric(geometry, grid) {
  geometry.userData.parametricUSegments = grid.uSegments;
  geometry.userData.parametricVSegments = grid.vSegments;
  geometry.userData.parametricValid = grid.valid;
  return geometry;
}

/**
 * Build an indexed parametric mesh with UV.u as the ring parameter.
 */
export function buildParametricMesh(spec) {
  const grid = evaluateParametricGrid(spec);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(grid.positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(grid.uvs, 2));
  geometry.setIndex(grid.indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return stampParametric(geometry, grid);
}

/**
 * Rewrite an existing parametric mesh when the grid and skip pattern still match.
 * Returns false when topology changed and the caller should rebuild.
 */
export function updateParametricMesh(geometry, spec) {
  if (!geometry?.attributes?.position) return false;
  const grid = evaluateParametricGrid(spec);
  const sameVerts = grid.positions.length === geometry.attributes.position.array.length;
  const prevValid = geometry.userData.parametricValid;
  const sameValid =
    prevValid &&
    prevValid.length === grid.valid.length &&
    prevValid.every((value, i) => value === grid.valid[i]);
  const prevIndex = geometry.index;
  const sameIndex =
    Boolean(prevIndex) &&
    prevIndex.count === grid.indices.length &&
    (sameValid || grid.indices.every((value, i) => value === prevIndex.array[i]));
  if (!sameVerts || !sameIndex) return false;

  geometry.attributes.position.array.set(grid.positions);
  geometry.attributes.position.needsUpdate = true;
  if (geometry.attributes.uv) {
    geometry.attributes.uv.array.set(grid.uvs);
    geometry.attributes.uv.needsUpdate = true;
  }
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();
  return Boolean(stampParametric(geometry, grid));
}
