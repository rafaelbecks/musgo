import * as THREE from "three";
import { Water } from "three/addons/objects/Water.js";
import { params } from "../config.js";
import { createUnderwaterLook } from "./underwaterLook.js";
import { createWaterRipples } from "./waterRipples.js";

const WATER_NORMALS_URL = "./textures/waternormals.jpg";

const SHAPE_OPTIONS = {
  Sphere: "sphere",
  Cube: "box",
  Plane: "plane",
  Circle: "circle",
  Oval: "oval",
};

const FLAT_SHAPES = new Set(["plane", "circle", "oval"]);

/**
 * Scene water object: closed volumes (sphere / cube) or a flat surface
 * (plane / circle / oval). Size is a scale on the largest organism in
 * the scene; position and rotation stay independent.
 */
export function createUnderwaterSystem({ sceneSystem, morphSystem }) {
  const { scene, camera, controls, light, renderer } = sceneSystem;

  let water = null;
  let waterNormals = null;
  let enabled = false;
  let settingLight = false;
  let builtKey = null;

  const sun = new THREE.Vector3();
  const lightDir = new THREE.Vector3();
  const waterCenter = new THREE.Vector3();
  const boundsBox = new THREE.Box3();
  const boundsSize = new THREE.Vector3();
  const organismSize = new THREE.Vector3(2, 2, 2);
  const organismSizeOut = new THREE.Vector3(2, 2, 2);
  const underwaterLook = createUnderwaterLook({
    scene,
    camera,
    morphSystem,
    sceneSystem,
  });
  const waterRipples = createWaterRipples({ renderer });

  function isFlatShape(shape = params.uwShape) {
    return FLAT_SHAPES.has(shape);
  }

  function loadWaterNormals() {
    if (waterNormals) return waterNormals;
    waterNormals = new THREE.TextureLoader().load(WATER_NORMALS_URL, (tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    });
    return waterNormals;
  }

  function waterSide() {
    if (isFlatShape()) return THREE.DoubleSide;
    switch (params.uwSide) {
      case "inside":
        return THREE.BackSide;
      case "outside":
        return THREE.FrontSide;
      default:
        return THREE.DoubleSide;
    }
  }

  function clampScale(value, fallback = 1.35) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(1, n) : fallback;
  }

  function largestOrganismSize() {
    const meshes = morphSystem?.getOrganismMeshes?.() ?? [];
    let bestScore = -1;
    organismSize.set(2, 2, 2);
    for (const mesh of meshes) {
      if (!mesh) continue;
      mesh.updateMatrixWorld(true);
      boundsBox.setFromObject(mesh);
      if (boundsBox.isEmpty()) continue;
      boundsBox.getSize(boundsSize);
      const score = boundsSize.length();
      if (score > bestScore) {
        bestScore = score;
        organismSize.copy(boundsSize);
      }
    }
    if (bestScore < 0) {
      const mesh = morphSystem?.getAnalysisMesh?.();
      if (mesh) {
        mesh.updateMatrixWorld(true);
        boundsBox.setFromObject(mesh);
        if (!boundsBox.isEmpty()) boundsBox.getSize(organismSize);
      }
    }
    organismSize.x = Math.max(organismSize.x, 0.4);
    organismSize.y = Math.max(organismSize.y, 0.4);
    organismSize.z = Math.max(organismSize.z, 0.4);
    organismSizeOut.copy(organismSize);
    return organismSizeOut;
  }

  function organismRadius(size = largestOrganismSize()) {
    return size.length() * 0.5;
  }

  function flatExtent(size = largestOrganismSize()) {
    const span = Math.max(size.x, size.z, organismRadius(size) * 2, 0.4);
    return span * clampScale(params.uwPlaneSize, 2.5);
  }

  function waterRadius() {
    const size = largestOrganismSize();
    if (isFlatShape()) return flatExtent(size) * 0.5;
    if (params.uwShape === "box") {
      return (
        0.5 *
        Math.hypot(
          size.x * clampScale(params.uwSizeX),
          size.y * clampScale(params.uwSizeY),
          size.z * clampScale(params.uwSizeZ)
        )
      );
    }
    return organismRadius(size) * clampScale(params.uwSize);
  }

  function createEnvelopeGeometry() {
    const segments = Math.max(16, Math.floor(params.uwSegments));
    const size = largestOrganismSize();

    if (params.uwShape === "box") {
      const w = size.x * clampScale(params.uwSizeX);
      const h = size.y * clampScale(params.uwSizeY);
      const d = size.z * clampScale(params.uwSizeZ);
      const div = Math.max(1, Math.floor(segments * 0.25));
      return new THREE.BoxGeometry(w, h, d, div, div, div);
    }

    if (params.uwShape === "plane") {
      const extent = flatExtent(size);
      return new THREE.PlaneGeometry(extent, extent, 1, 1);
    }

    if (params.uwShape === "circle" || params.uwShape === "oval") {
      const radius = flatExtent(size) * 0.5;
      const geo = new THREE.CircleGeometry(radius, segments);
      if (params.uwShape === "oval") {
        const ratio = Math.max(0.25, params.uwOvalRatio);
        geo.scale(ratio, 1 / ratio, 1);
      }
      return geo;
    }

    const r = organismRadius(size) * clampScale(params.uwSize);
    return new THREE.SphereGeometry(
      r,
      segments,
      Math.max(8, Math.floor(segments * 0.75))
    );
  }

  function patchWaterRipples(mesh) {
    const material = mesh?.material;
    if (!material || material.userData.uwRipplesPatched) return;
    material.uniforms.uRippleMap = { value: null };
    material.uniforms.uHasRipples = { value: 0 };
    material.uniforms.uRippleExtent = { value: 1 };
    material.uniforms.uRippleStrength = { value: 1 };
    material.uniforms.uPlanePoint = { value: new THREE.Vector3() };
    material.uniforms.uPlaneTangent = { value: new THREE.Vector3(1, 0, 0) };
    material.uniforms.uPlaneBitangent = { value: new THREE.Vector3(0, 0, 1) };
    material.fragmentShader = material.fragmentShader
      .replace(
        "uniform vec3 waterColor;",
        `uniform vec3 waterColor;
				uniform sampler2D uRippleMap;
				uniform float uHasRipples;
				uniform float uRippleExtent;
				uniform float uRippleStrength;
				uniform vec3 uPlanePoint;
				uniform vec3 uPlaneTangent;
				uniform vec3 uPlaneBitangent;`
      )
      .replace(
        "vec3 surfaceNormal = normalize( noise.xzy * vec3( 1.5, 1.0, 1.5 ) );",
        `vec3 surfaceNormal = normalize( noise.xzy * vec3( 1.5, 1.0, 1.5 ) );
					if ( uHasRipples > 0.5 ) {
						vec3 rel = worldPosition.xyz - uPlanePoint;
						vec2 rippleUv = vec2( dot( rel, uPlaneTangent ), dot( rel, uPlaneBitangent ) ) / max( uRippleExtent, 1e-3 ) + 0.5;
						if ( rippleUv.x > 0.0 && rippleUv.x < 1.0 && rippleUv.y > 0.0 && rippleUv.y < 1.0 ) {
							float texel = 1.0 / 256.0;
							float hL = texture2D( uRippleMap, rippleUv - vec2( texel, 0.0 ) ).r;
							float hR = texture2D( uRippleMap, rippleUv + vec2( texel, 0.0 ) ).r;
							float hD = texture2D( uRippleMap, rippleUv - vec2( 0.0, texel ) ).r;
							float hU = texture2D( uRippleMap, rippleUv + vec2( 0.0, texel ) ).r;
							vec3 rippleN = normalize( vec3( ( hL - hR ) * uRippleStrength, 0.28, ( hD - hU ) * uRippleStrength ) );
							surfaceNormal = normalize( surfaceNormal + rippleN );
						}
					}
					if ( !gl_FrontFacing ) surfaceNormal = -surfaceNormal;`
      );
    material.userData.uwRipplesPatched = true;
    material.needsUpdate = true;
  }

  function syncWaterRipples() {
    if (!water) return;
    patchWaterRipples(water);
    const domain = waterRipples.getDomain(water);
    const uniforms = water.material.uniforms;
    const strength = isFlatShape() ? Math.max(0, Number(params.uwDisturbance) || 0) : 0;
    uniforms.uRippleMap.value = waterRipples.getTexture();
    uniforms.uHasRipples.value = strength > 0 ? 1 : 0;
    uniforms.uRippleExtent.value = domain.extent;
    uniforms.uRippleStrength.value = strength;
    uniforms.uPlanePoint.value.copy(domain.origin);
    uniforms.uPlaneTangent.value.copy(domain.tangent);
    uniforms.uPlaneBitangent.value.copy(domain.bitangent);
  }

  function patchWaterMirrorFromBelow(mesh) {
    const original = mesh.onBeforeRender;
    const mirrorWorldPosition = new THREE.Vector3();
    const cameraWorldPosition = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const view = new THREE.Vector3();
    const reflectedPosition = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const up = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();
    const mirrorCamera = new THREE.PerspectiveCamera();

    mesh.onBeforeRender = function (renderer, scene, camera) {
      mirrorWorldPosition.setFromMatrixPosition(mesh.matrixWorld);
      cameraWorldPosition.setFromMatrixPosition(camera.matrixWorld);
      normal.set(0, 0, 1).transformDirection(mesh.matrixWorld).normalize();
      view.subVectors(mirrorWorldPosition, cameraWorldPosition);
      if (view.dot(normal) > 0) {
        const dist = view.dot(normal);
        reflectedPosition.copy(cameraWorldPosition).addScaledVector(normal, 2 * dist);
        camera.getWorldDirection(forward);
        up.copy(camera.up);
        forward.reflect(normal);
        up.reflect(normal);
        mirrorCamera.copy(camera);
        mirrorCamera.position.copy(reflectedPosition);
        mirrorCamera.up.copy(up);
        mirrorCamera.lookAt(lookTarget.copy(reflectedPosition).add(forward));
        mirrorCamera.updateMatrixWorld(true);
        original.call(mesh, renderer, scene, mirrorCamera);
        mesh.material.uniforms.eye.value.copy(cameraWorldPosition);
        return;
      }
      original.call(mesh, renderer, scene, camera);
    };
  }

  function createWaterMesh(geometry) {
    const mesh = new Water(geometry, {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals: loadWaterNormals(),
      sunDirection: new THREE.Vector3(),
      sunColor: new THREE.Color(params.uwSunColor),
      waterColor: new THREE.Color(params.uwWaterColor),
      distortionScale: params.uwDistortion,
      alpha: params.uwAlpha,
      side: waterSide(),
      fog: false,
    });
    patchWaterRipples(mesh);
    patchWaterMirrorFromBelow(mesh);
    return mesh;
  }

  function sunFromAngles(elevation, azimuth) {
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    sun.setFromSphericalCoords(1, phi, theta);
    lightDir.copy(sun).normalize();
  }

  function anglesFromDirection(dir) {
    const n = dir.clone().normalize();
    const elevation = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(n.y, -1, 1)));
    const azimuth = THREE.MathUtils.radToDeg(Math.atan2(n.x, n.z));
    return { elevation, azimuth };
  }

  function updateSunFromLightDir() {
    if (!water) return;
    sun.copy(lightDir).normalize();
    water.material.uniforms.sunDirection.value.copy(sun);
  }

  function applySunFromParams() {
    sunFromAngles(params.uwSunElevation, params.uwSunAzimuth);
    updateSunFromLightDir();
  }

  function applyWaterUniforms() {
    if (!water) return;
    const u = water.material.uniforms;
    u.waterColor.value.set(params.uwWaterColor);
    u.sunColor.value.set(params.uwSunColor);
    u.distortionScale.value = params.uwDistortion;
    u.size.value = params.uwWaveSize;
    u.alpha.value = params.uwAlpha;
    water.material.side = waterSide();
    water.material.transparent = params.uwAlpha < 0.999;
    water.material.needsUpdate = true;
    if (!(settingLight || params.uwLightFollow)) applySunFromParams();
    else updateSunFromLightDir();
  }

  function geometryKey() {
    const size = largestOrganismSize();
    return [
      params.uwShape,
      Number(params.uwSize).toFixed(2),
      Number(params.uwSizeX).toFixed(2),
      Number(params.uwSizeY).toFixed(2),
      Number(params.uwSizeZ).toFixed(2),
      Number(params.uwPlaneSize).toFixed(2),
      Number(params.uwOvalRatio).toFixed(2),
      params.uwSegments,
      params.uwSide,
      size.x.toFixed(2),
      size.y.toFixed(2),
      size.z.toFixed(2),
    ].join("|");
  }

  function applyTransform() {
    if (!water) return;
    const x = Number(params.uwPosX) || 0;
    const y = Number(params.uwPosY) || 0;
    const z = Number(params.uwPosZ) || 0;
    const rx = Number(params.uwRotX) || 0;
    const ry = Number(params.uwRotY) || 0;
    const rz = Number(params.uwRotZ) || 0;
    if (isFlatShape()) {
      water.rotation.set(-Math.PI / 2 + rx, ry, rz);
      water.position.set(x, y + (Number(params.uwHeight) || 0), z);
    } else {
      water.rotation.set(rx, ry, rz);
      water.position.set(x, y, z);
    }
    waterCenter.copy(water.position);
  }

  function rebuildEnvelope(force = false) {
    const key = geometryKey();
    if (!force && water && builtKey === key) {
      applyTransform();
      return;
    }

    const geometry = createEnvelopeGeometry();
    if (water) {
      water.geometry.dispose();
      water.geometry = geometry;
    } else {
      water = createWaterMesh(geometry);
      water.renderOrder = 2;
      scene.add(water);
    }

    applyTransform();
    applyWaterUniforms();
    builtKey = key;
  }

  function setLightFromCamera({ writeParams = true } = {}) {
    lightDir.copy(camera.position).sub(controls.target).normalize();
    if (lightDir.lengthSq() < 1e-6) {
      sunFromAngles(params.uwSunElevation, params.uwSunAzimuth);
    }
    if (writeParams) {
      const { elevation, azimuth } = anglesFromDirection(lightDir);
      params.uwSunElevation = elevation;
      params.uwSunAzimuth = azimuth;
    }
    updateSunFromLightDir();
    if (enabled && light) {
      applyTransform();
      light.position
        .copy(waterCenter)
        .addScaledVector(lightDir, Math.max(waterRadius() * 3, 4));
    }
  }

  function onKeyDown(e) {
    if (!enabled) return;
    if (e.code === "KeyL") {
      settingLight = true;
      setLightFromCamera();
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    if (e.code === "KeyL") settingLight = false;
  }

  let inputConnected = false;
  function connectInput() {
    if (inputConnected) return;
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    inputConnected = true;
  }

  function disconnectInput() {
    if (!inputConnected) return;
    window.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("keyup", onKeyUp, true);
    settingLight = false;
    inputConnected = false;
  }

  function setEnabled(value) {
    if (value === enabled) {
      if (value) sync();
      return;
    }

    if (value) {
      rebuildEnvelope(true);
      applyWaterUniforms();
      connectInput();
      enabled = true;
      params.uwEnabled = true;
    } else {
      disconnectInput();
      if (water) {
        scene.remove(water);
        water.geometry.dispose();
        water.material.dispose();
        water = null;
        builtKey = null;
      }
      underwaterLook.dispose();
      waterRipples.clear();
      enabled = false;
      params.uwEnabled = false;
    }
  }

  function sync() {
    if (!params.uwEnabled) {
      if (enabled) setEnabled(false);
      return;
    }
    if (!enabled) {
      setEnabled(true);
      return;
    }
    rebuildEnvelope();
    applyWaterUniforms();
  }

  function refreshFromMorph() {
    if (!enabled) return;
    rebuildEnvelope();
    applyWaterUniforms();
  }

  function applyParams() {
    if (params.uwEnabled !== enabled) {
      setEnabled(params.uwEnabled);
      return;
    }
    if (!enabled) return;
    rebuildEnvelope(true);
    applyWaterUniforms();
  }

  function update(delta) {
    if (!enabled) return;

    if (settingLight || params.uwLightFollow) {
      setLightFromCamera({ writeParams: settingLight });
    } else {
      applySunFromParams();
    }

    if (water) {
      water.material.uniforms.time.value += delta * params.uwWaveSpeed;
      rebuildEnvelope();
    }

    if (water && isFlatShape()) {
      const strength = Math.max(0, Number(params.uwDisturbance) || 0);
      waterRipples.step({
        water,
        meshes: morphSystem?.getOrganismMeshes?.() ?? [],
        strength,
      });
      syncWaterRipples();
    }

    underwaterLook.update({
      delta,
      water,
      enabled,
      flat: isFlatShape(),
      params,
      lightDirection: lightDir,
    });
  }

  function onResize() {
    // Mirror RT resizes with renderer; nothing extra required
  }

  applySunFromParams();

  return {
    setEnabled,
    isEnabled: () => enabled,
    update,
    onResize,
    refreshFromMorph,
    applyParams,
    sync,
    setLightFromCamera,
    isFlatShape,
    SHAPE_OPTIONS,
    dispose() {
      setEnabled(false);
      waterRipples.dispose();
    },
  };
}
