import * as THREE from "three";
import { params as viewerParams } from "../config.js";
import {
  attachCausticsToObject,
  syncCausticUniforms,
} from "./caustics.js";

const UNDER_BG = new THREE.Color();
const WATER_TINT = new THREE.Color();
const ENV_AVG = new THREE.Color(0.55, 0.62, 0.7);
const CAUSTIC_TINT = new THREE.Color();
const planeNormal = new THREE.Vector3();
const planePoint = new THREE.Vector3();
const sunDir = new THREE.Vector3();
const cameraOffset = new THREE.Vector3();
const organismSize = new THREE.Vector3();

function toneMapChannel(value) {
  const n = Number(value) || 0;
  return n / (1 + Math.max(0, n));
}

function sampleTextureAverage(texture) {
  const image = texture?.image;
  if (!image) return null;

  if (image.data && image.width && image.height) {
    const data = image.data;
    const channels = Math.max(3, Math.round(data.length / (image.width * image.height)));
    const pixels = image.width * image.height;
    const step = Math.max(1, Math.floor(pixels / 2048));
    const half = data instanceof Uint16Array;
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let i = 0; i < pixels; i += step) {
      const o = i * channels;
      const rv = half ? THREE.DataUtils.fromHalfFloat(data[o]) : data[o];
      const gv = half ? THREE.DataUtils.fromHalfFloat(data[o + 1]) : data[o + 1];
      const bv = half ? THREE.DataUtils.fromHalfFloat(data[o + 2]) : data[o + 2];
      const scale = !half && data instanceof Uint8Array ? 1 / 255 : 1;
      r += toneMapChannel(rv * scale);
      g += toneMapChannel(gv * scale);
      b += toneMapChannel(bv * scale);
      n += 1;
    }
    if (!n) return null;
    return new THREE.Color(r / n, g / n, b / n);
  }

  if (typeof HTMLImageElement !== "undefined" && image instanceof HTMLImageElement) {
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 8;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0, 16, 8);
    const data = ctx.getImageData(0, 0, 16, 8).data;
    let r = 0;
    let g = 0;
    let b = 0;
    for (let i = 0; i < data.length; i += 4) {
      r += data[i] / 255;
      g += data[i + 1] / 255;
      b += data[i + 2] / 255;
    }
    const n = data.length / 4;
    return new THREE.Color(r / n, g / n, b / n);
  }

  return null;
}

/**
 * Plane-water immersion fog and projected caustics.
 * The water surface itself stays the same mesh and material from both sides.
 */
export function createUnderwaterLook({ camera, morphSystem, sceneSystem, scene }) {
  let immersed = false;
  let savedBackground = null;
  let savedFog = undefined;
  let savedBlurriness = 0;
  let causticTime = 0;
  let envSampleId = "";
  const fog = new THREE.FogExp2(0x0a3d4a, 0.12);

  function refreshEnvSample() {
    const texture = sceneSystem?.getEnvironmentEquirect?.() ?? null;
    const id = texture ? `${texture.uuid}:${viewerParams.customEnvIntensity ?? 1}` : "";
    if (id === envSampleId) return texture;
    envSampleId = id;
    const sampled = texture ? sampleTextureAverage(texture) : null;
    if (sampled) ENV_AVG.copy(sampled);
    else ENV_AVG.set(0.55, 0.62, 0.7);
    ENV_AVG.multiplyScalar(viewerParams.customEnvIntensity ?? 1);
    return texture;
  }

  function readPlane(water) {
    water.updateMatrixWorld(true);
    planePoint.setFromMatrixPosition(water.matrixWorld);
    planeNormal.set(0, 0, 1).transformDirection(water.matrixWorld).normalize();
    if (planeNormal.y < 0) planeNormal.negate();
  }

  function cameraBelow(water) {
    readPlane(water);
    return cameraOffset.copy(camera.position).sub(planePoint).dot(planeNormal) < -0.02;
  }

  function applyAtmosphere(waterColor, envTexture) {
    if (envTexture) {
      UNDER_BG.copy(ENV_AVG).lerp(WATER_TINT.set(waterColor), 0.16);
    } else {
      UNDER_BG.set(waterColor).multiplyScalar(0.55);
    }
    fog.color.copy(UNDER_BG);
    if (!immersed) {
      savedBackground = scene.background;
      savedFog = scene.fog;
      savedBlurriness = scene.backgroundBlurriness ?? 0;
      immersed = true;
    }
    if (envTexture && scene.environment) {
      scene.background = scene.environment;
      scene.backgroundBlurriness = Math.max(savedBlurriness, 0.18);
    } else {
      scene.background = UNDER_BG;
    }
    scene.fog = fog;
  }

  function restoreAtmosphere() {
    if (!immersed) return;
    scene.background = scene.environment ?? savedBackground;
    scene.fog = savedFog ?? null;
    scene.backgroundBlurriness = savedBlurriness;
    savedBackground = null;
    savedFog = undefined;
    immersed = false;
  }

  function syncOrganisms(enabled) {
    if (!enabled) return;
    const meshes = morphSystem?.getOrganismMeshes?.() ?? [];
    for (const mesh of meshes) attachCausticsToObject(mesh);
  }

  function update({
    delta,
    water,
    enabled,
    flat,
    params,
    lightDirection,
  }) {
    const planeOn = Boolean(enabled && flat && water);
    const lookOn = Boolean(planeOn && params.uwUnderwaterLook);
    causticTime += delta * (Number(params.uwCausticSpeed) || 0);

    if (!planeOn) {
      restoreAtmosphere();
      syncCausticUniforms({ enabled: false });
      return { immersed: false };
    }

    const envTexture = lookOn ? refreshEnvSample() : sceneSystem?.getEnvironmentEquirect?.() ?? null;
    readPlane(water);
    sunDir.copy(lightDirection).normalize();

    const meshes = morphSystem?.getOrganismMeshes?.() ?? [];
    let organismSpan = 4;
    for (const mesh of meshes) {
      if (!mesh) continue;
      mesh.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(mesh);
      if (box.isEmpty()) continue;
      organismSpan = Math.max(organismSpan, box.getSize(organismSize).length());
    }
    fog.density = Math.max(0, Number(params.uwFogDensity) || 0) * Math.min(1, 5 / organismSpan);

    const below = cameraBelow(water);
    const causticsOn = Boolean(params.uwCaustics);
    CAUSTIC_TINT.set(params.uwSunColor).lerp(ENV_AVG, envTexture ? 0.62 : 0);
    syncOrganisms(causticsOn);
    syncCausticUniforms({
      enabled: causticsOn,
      strength: params.uwCausticStrength,
      scale: params.uwCausticScale,
      time: causticTime,
      sunDir,
      color: CAUSTIC_TINT,
      planePoint,
      planeNormal,
      absorb: params.uwFogDensity,
    });

    if (water) water.visible = true;

    if (lookOn && below) {
      applyAtmosphere(params.uwWaterColor, envTexture);
    } else {
      restoreAtmosphere();
    }

    return { immersed: lookOn && below };
  }

  function dispose() {
    restoreAtmosphere();
    syncCausticUniforms({ enabled: false });
  }

  return {
    update,
    dispose,
    isImmersed: () => immersed,
  };
}
