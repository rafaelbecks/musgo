import * as THREE from "three";

const SIM_SIZE = 256;
const MAX_DROPS = 6;

const simVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const updateFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uState;
  uniform vec2 uTexel;
  uniform float uDamping;
  varying vec2 vUv;

  void main() {
    vec4 info = texture2D(uState, vUv);
    float average = (
      texture2D(uState, vUv + vec2(-uTexel.x, 0.0)).r +
      texture2D(uState, vUv + vec2(uTexel.x, 0.0)).r +
      texture2D(uState, vUv + vec2(0.0, -uTexel.y)).r +
      texture2D(uState, vUv + vec2(0.0, uTexel.y)).r
    ) * 0.25;
    info.g += (average - info.r) * 2.0;
    info.g *= uDamping;
    info.r += info.g;
    gl_FragColor = info;
  }
`;

const dropFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uState;
  uniform vec2 uCenter;
  uniform float uRadius;
  uniform float uStrength;
  varying vec2 vUv;

  void main() {
    vec4 info = texture2D(uState, vUv);
    float drop = max(0.0, 1.0 - length(uCenter - vUv) / max(uRadius, 1e-4));
    drop = 0.5 - cos(drop * 3.14159265) * 0.5;
    info.r += drop * uStrength;
    gl_FragColor = info;
  }
`;

function makeTarget() {
  const target = new THREE.WebGLRenderTarget(SIM_SIZE, SIM_SIZE, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    depthBuffer: false,
    stencilBuffer: false,
  });
  target.texture.generateMipmaps = false;
  return target;
}

/**
 * GPU heightfield ripples, adapted from Evan Wallace's WebGL Water.
 * Organisms disturb the field when they move through the water plane.
 */
export function createWaterRipples({ renderer }) {
  let read = makeTarget();
  let write = makeTarget();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  scene.add(quad);

  const updateMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uState: { value: null },
      uTexel: { value: new THREE.Vector2(1 / SIM_SIZE, 1 / SIM_SIZE) },
      uDamping: { value: 0.992 },
    },
    vertexShader: simVertex,
    fragmentShader: updateFragment,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });

  const dropMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uState: { value: null },
      uCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uRadius: { value: 0.04 },
      uStrength: { value: 0.1 },
    },
    vertexShader: simVertex,
    fragmentShader: dropFragment,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });

  const prev = new Map();
  const box = new THREE.Box3();
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  const local = new THREE.Vector3();
  const planePoint = new THREE.Vector3();
  const planeNormal = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const bitangent = new THREE.Vector3();
  const drops = [];

  function swap() {
    const tmp = read;
    read = write;
    write = tmp;
  }

  function blit(material) {
    quad.material = material;
    renderer.setRenderTarget(write);
    renderer.render(scene, camera);
    swap();
  }

  function clear() {
    const prevTarget = renderer.getRenderTarget();
    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = true;
    renderer.setRenderTarget(read);
    renderer.clear();
    renderer.setRenderTarget(write);
    renderer.clear();
    renderer.setRenderTarget(prevTarget);
    renderer.autoClear = prevAutoClear;
    prev.clear();
  }

  function setPlaneBasis(water) {
    water.updateMatrixWorld(true);
    planePoint.setFromMatrixPosition(water.matrixWorld);
    planeNormal.set(0, 0, 1).transformDirection(water.matrixWorld).normalize();
    if (planeNormal.y < 0) planeNormal.negate();
    tangent.set(1, 0, 0).transformDirection(water.matrixWorld).normalize();
    bitangent.crossVectors(planeNormal, tangent).normalize();
    tangent.crossVectors(bitangent, planeNormal).normalize();
  }

  function planeExtent(water) {
    const geo = water.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const sx = Math.abs(water.scale.x) * Math.max(0.001, bb.max.x - bb.min.x);
    const sy = Math.abs(water.scale.y) * Math.max(0.001, bb.max.y - bb.min.y);
    return Math.max(sx, sy, 1);
  }

  function signedRange(meshBox) {
    let minD = Infinity;
    let maxD = -Infinity;
    const { min, max } = meshBox;
    for (let i = 0; i < 8; i++) {
      local.set(
        i & 1 ? max.x : min.x,
        i & 2 ? max.y : min.y,
        i & 4 ? max.z : min.z
      );
      const d = local.sub(planePoint).dot(planeNormal);
      if (d < minD) minD = d;
      if (d > maxD) maxD = d;
    }
    return { minD, maxD };
  }

  function collectDrops({ water, meshes, strength }) {
    drops.length = 0;
    if (!water || strength <= 0) return drops;
    setPlaneBasis(water);
    const extent = planeExtent(water);
    const seen = new Set();

    for (const mesh of meshes ?? []) {
      if (!mesh) continue;
      mesh.updateMatrixWorld(true);
      box.setFromObject(mesh);
      if (box.isEmpty()) continue;
      box.getCenter(center);
      box.getSize(size);
      const { minD, maxD } = signedRange(box);
      const intersecting = minD <= 0.08 && maxD >= -0.08;
      const id = mesh.uuid;
      seen.add(id);
      const prevState = prev.get(id);
      const moved = prevState
        ? center.distanceTo(prevState.center) > 0.012
        : false;
      const crossed = prevState ? prevState.intersecting !== intersecting : false;
      prev.set(id, {
        center: center.clone(),
        size: size.length(),
        intersecting,
      });

      if (!intersecting && !crossed) continue;
      if (!moved && !crossed) continue;

      local.copy(center).sub(planePoint);
      const u = local.dot(tangent) / extent + 0.5;
      const v = local.dot(bitangent) / extent + 0.5;
      if (u < -0.05 || u > 1.05 || v < -0.05 || v > 1.05) continue;

      const speed = prevState ? center.distanceTo(prevState.center) : 0.08;
      const radius = THREE.MathUtils.clamp(size.length() / extent * 0.18, 0.025, 0.12);
      const splash = crossed ? 0.22 : 0.08;
      drops.push({
        u: THREE.MathUtils.clamp(u, 0, 1),
        v: THREE.MathUtils.clamp(v, 0, 1),
        radius,
        strength: (splash + speed * 1.8) * strength,
      });
      if (drops.length >= MAX_DROPS) break;
    }

    for (const id of prev.keys()) {
      if (!seen.has(id)) prev.delete(id);
    }
    return drops;
  }

  function step({ water, meshes, strength, steps = 2 }) {
    if (!renderer || !water) return read.texture;
    const pending = collectDrops({ water, meshes, strength });
    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevAutoClear = renderer.autoClear;
    renderer.xr.enabled = false;
    renderer.autoClear = false;

    for (const drop of pending) {
      dropMaterial.uniforms.uState.value = read.texture;
      dropMaterial.uniforms.uCenter.value.set(drop.u, drop.v);
      dropMaterial.uniforms.uRadius.value = drop.radius;
      dropMaterial.uniforms.uStrength.value = drop.strength;
      blit(dropMaterial);
    }

    updateMaterial.uniforms.uDamping.value = 0.992;
    for (let i = 0; i < steps; i++) {
      updateMaterial.uniforms.uState.value = read.texture;
      blit(updateMaterial);
    }

    renderer.xr.enabled = prevXr;
    renderer.autoClear = prevAutoClear;
    renderer.setRenderTarget(prevTarget);
    return read.texture;
  }

  function getDomain(water) {
    if (!water) {
      return {
        origin: planePoint.set(0, 0, 0),
        tangent: tangent.set(1, 0, 0),
        bitangent: bitangent.set(0, 0, 1),
        extent: 1,
      };
    }
    setPlaneBasis(water);
    return {
      origin: planePoint,
      tangent,
      bitangent,
      extent: planeExtent(water),
    };
  }

  function dispose() {
    read.dispose();
    write.dispose();
    quad.geometry.dispose();
    updateMaterial.dispose();
    dropMaterial.dispose();
    prev.clear();
  }

  clear();

  return {
    step,
    clear,
    getDomain,
    getTexture: () => read.texture,
    dispose,
  };
}
