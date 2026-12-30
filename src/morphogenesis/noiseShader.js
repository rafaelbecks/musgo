import * as THREE from "three";
import { createPerm } from "../math/perlin.js";
import { triangleLfo } from "../math/lfo.js";

const permTextures = new Map();

const NOISE_PARS = `
uniform float musgoNoiseMix;
uniform float musgoNoiseAmp;
uniform float musgoNoiseFreq;
uniform float musgoNoiseOctaves;
uniform float musgoNoiseElement;
uniform float musgoNoiseSeed;
uniform float musgoNoiseRadius;
uniform float musgoNoiseHost;
uniform sampler2D musgoNoisePerm;
attribute vec3 musgoNoiseCenter;
attribute vec3 hostNormal;

float musgoPerm(float i) {
  float idx = mod(i, 512.0);
  return floor(texture2D(musgoNoisePerm, vec2((idx + 0.5) / 512.0, 0.5)).r * 255.0 + 0.5);
}

float musgoFade(float t) {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float musgoGrad(float hash, float x, float y, float z) {
  float h = mod(hash, 16.0);
  float u = h < 8.0 ? x : y;
  float v = h < 4.0 ? y : (h == 12.0 || h == 14.0 ? x : z);
  return ((mod(h, 2.0) < 1.0) ? u : -u) + ((mod(h, 4.0) < 2.0) ? v : -v);
}

float musgoNoise(float x, float y, float z) {
  float xi = mod(floor(x), 256.0);
  float yi = mod(floor(y), 256.0);
  float zi = mod(floor(z), 256.0);
  if (xi < 0.0) xi += 256.0;
  if (yi < 0.0) yi += 256.0;
  if (zi < 0.0) zi += 256.0;
  float xf = x - floor(x);
  float yf = y - floor(y);
  float zf = z - floor(z);
  float u = musgoFade(xf);
  float v = musgoFade(yf);
  float w = musgoFade(zf);
  float a = musgoPerm(xi) + yi;
  float aa = musgoPerm(a) + zi;
  float ab = musgoPerm(a + 1.0) + zi;
  float b = musgoPerm(xi + 1.0) + yi;
  float ba = musgoPerm(b) + zi;
  float bb = musgoPerm(b + 1.0) + zi;
  float x1 = mix(musgoGrad(musgoPerm(aa), xf, yf, zf), musgoGrad(musgoPerm(ba), xf - 1.0, yf, zf), u);
  float x2 = mix(musgoGrad(musgoPerm(ab), xf, yf - 1.0, zf), musgoGrad(musgoPerm(bb), xf - 1.0, yf - 1.0, zf), u);
  float y1 = mix(x1, x2, v);
  float x3 = mix(musgoGrad(musgoPerm(aa + 1.0), xf, yf, zf - 1.0), musgoGrad(musgoPerm(ba + 1.0), xf - 1.0, yf, zf - 1.0), u);
  float x4 = mix(musgoGrad(musgoPerm(ab + 1.0), xf, yf - 1.0, zf - 1.0), musgoGrad(musgoPerm(bb + 1.0), xf - 1.0, yf - 1.0, zf - 1.0), u);
  float y2 = mix(x3, x4, v);
  return mix(y1, y2, w);
}

float musgoFbm(vec3 p) {
  float value = 0.0;
  float amp = 1.0;
  float freq = 1.0;
  float totalAmp = 0.0;
  for (int o = 0; o < 5; o++) {
    if (float(o) >= musgoNoiseOctaves) break;
    value += musgoNoise(p.x * freq, p.y * freq, p.z * freq) * amp;
    totalAmp += amp;
    amp *= 0.5;
    freq *= 2.0;
  }
  return value / max(totalAmp, 1e-6);
}

vec3 musgoDisplaceDir(vec3 baseN) {
  return musgoNoiseHost > 0.5 ? hostNormal : baseN;
}

vec3 musgoDisplaceWhole(vec3 base, vec3 baseN) {
  float n = musgoFbm(base * musgoNoiseFreq);
  return base + musgoDisplaceDir(baseN) * (n * musgoNoiseRadius * musgoNoiseAmp * musgoNoiseMix);
}

vec3 musgoDisplaceElement(vec3 base) {
  vec3 c = musgoNoiseCenter;
  float seed = musgoNoiseSeed;
  float nx = musgoFbm(vec3(c.x * musgoNoiseFreq + seed * 0.17, c.y * musgoNoiseFreq, c.z * musgoNoiseFreq));
  float ny = musgoFbm(vec3(c.x * musgoNoiseFreq, c.y * musgoNoiseFreq + seed * 0.31, c.z * musgoNoiseFreq));
  float nz = musgoFbm(vec3(c.x * musgoNoiseFreq, c.y * musgoNoiseFreq, c.z * musgoNoiseFreq + seed * 0.47));
  float ns = musgoFbm(vec3(c.x * musgoNoiseFreq + 19.1, c.y * musgoNoiseFreq + 23.7, c.z * musgoNoiseFreq + 29.3));
  vec3 offset = vec3(nx, ny, nz) * (musgoNoiseRadius * musgoNoiseAmp * musgoNoiseMix);
  float scale = 1.0 + ns * musgoNoiseAmp * musgoNoiseMix * 0.45;
  return c + (base - c) * scale + offset;
}
`;

function permTexture(seed) {
  const key = Math.abs(Math.floor(seed)) || 1;
  let texture = permTextures.get(key);
  if (texture) return texture;
  const perm = createPerm(key);
  texture = new THREE.DataTexture(perm, 512, 1, THREE.RedFormat, THREE.UnsignedByteType);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  permTextures.set(key, texture);
  return texture;
}

function noiseScale(params, timeSeconds) {
  const base = params.noiseScale;
  if (!params.noiseScaleModEnabled) return base;
  const amount = params.noiseScaleModAmount;
  const min = Math.max(0.1, base - amount);
  const max = base + amount;
  return triangleLfo(timeSeconds, params.noiseScaleModRate, min, max);
}

function materialsOf(material) {
  if (!material) return [];
  return Array.isArray(material) ? material : [material];
}

export function ensureNoiseCenters(geometry) {
  const vertsPer = geometry?.userData?.elementVertsPer | 0;
  const elementCount = geometry?.userData?.elementCount | 0;
  const position = geometry?.attributes?.position;
  if (!position) return;

  const centers = new Float32Array(position.count * 3);
  const base = geometry.userData.basePosition || position.array;
  if (!vertsPer || !elementCount) {
    centers.set(base);
  } else {
    for (let e = 0; e < elementCount; e++) {
      const vertStart = e * vertsPer;
      let cx = 0;
      let cy = 0;
      let cz = 0;
      for (let i = 0; i < vertsPer; i++) {
        const i3 = (vertStart + i) * 3;
        cx += base[i3];
        cy += base[i3 + 1];
        cz += base[i3 + 2];
      }
      cx /= vertsPer;
      cy /= vertsPer;
      cz /= vertsPer;
      for (let i = 0; i < vertsPer; i++) {
        const i3 = (vertStart + i) * 3;
        centers[i3] = cx;
        centers[i3 + 1] = cy;
        centers[i3 + 2] = cz;
      }
    }
  }

  const existing = geometry.getAttribute("musgoNoiseCenter");
  if (existing && existing.array.length === centers.length) {
    existing.array.set(centers);
    existing.needsUpdate = true;
  } else {
    geometry.setAttribute("musgoNoiseCenter", new THREE.BufferAttribute(centers, 3));
  }
}

function createNoiseUniforms(seed) {
  return {
    musgoNoiseMix: { value: 0 },
    musgoNoiseAmp: { value: 0 },
    musgoNoiseFreq: { value: 0.08 },
    musgoNoiseOctaves: { value: 3 },
    musgoNoiseElement: { value: 0 },
    musgoNoiseSeed: { value: 1 },
    musgoNoiseRadius: { value: 1 },
    musgoNoiseHost: { value: 0 },
    musgoNoisePerm: { value: permTexture(seed) },
  };
}

export function attachNoiseDeformToMaterial(material) {
  for (const mat of materialsOf(material)) {
    if (!mat || mat.isShaderMaterial || mat.userData.musgoNoiseHooked) continue;

    const uniforms = createNoiseUniforms(1);
    mat.userData.musgoNoiseUniforms = uniforms;
    const prev = mat.onBeforeCompile;
    const prevCache = mat.customProgramCacheKey?.bind(mat);

    mat.onBeforeCompile = (shader, renderer) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        `#include <common>\n${NOISE_PARS}`
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
if (musgoNoiseMix > 0.0001 && musgoNoiseElement < 0.5 && musgoNoiseHost < 0.5) {
  vec3 n = normalize(objectNormal);
  vec3 helper = abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 tangent = normalize(cross(helper, n));
  vec3 bitangent = cross(n, tangent);
  float eps = max(0.002, musgoNoiseRadius * 0.004);
  vec3 p0 = musgoDisplaceWhole(position, n);
  vec3 p1 = musgoDisplaceWhole(position + tangent * eps, n);
  vec3 p2 = musgoDisplaceWhole(position + bitangent * eps, n);
  vec3 nn = normalize(cross(p1 - p0, p2 - p0));
  objectNormal = dot(nn, n) < 0.0 ? -nn : nn;
}`
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
if (musgoNoiseMix > 0.0001) {
  if (musgoNoiseElement > 0.5) transformed = musgoDisplaceElement(position);
  else transformed = musgoDisplaceWhole(position, normalize(normal));
}`
      );
      prev?.(shader, renderer);
    };

    mat.customProgramCacheKey = () => `${prevCache?.() ?? ""}-musgo-noise`;
    mat.userData.musgoNoiseHooked = true;
    mat.needsUpdate = true;
  }
}

export function syncNoiseDeformMaterial(material, geometry, params, mix, timeSeconds = 0) {
  attachNoiseDeformToMaterial(material);
  const radius =
    geometry?.userData?.baseRadius ??
    geometry?.boundingSphere?.radius ??
    1;
  const freq = noiseScale(params, timeSeconds) * 0.08;
  const octaves = Math.max(1, Math.min(5, Math.floor(params.noiseOctaves ?? 3)));
  const seed = Math.floor(params.noiseSeed) || 1;
  const element = params.noiseTarget === "element" ? 1 : 0;
  const gpuMix = geometry?.userData?.cpuNoiseApplied ? 0 : mix;
  const host = geometry?.attributes?.hostNormal ? 1 : 0;

  for (const mat of materialsOf(material)) {
    const uniforms = mat?.userData?.musgoNoiseUniforms;
    if (!uniforms) continue;
    uniforms.musgoNoiseMix.value = gpuMix;
    uniforms.musgoNoiseAmp.value = params.noiseAmplitude ?? 0;
    uniforms.musgoNoiseFreq.value = freq;
    uniforms.musgoNoiseOctaves.value = octaves;
    uniforms.musgoNoiseElement.value = element;
    uniforms.musgoNoiseSeed.value = seed;
    uniforms.musgoNoiseRadius.value = radius;
    uniforms.musgoNoiseHost.value = host;
    uniforms.musgoNoisePerm.value = permTexture(params.noiseSeed ?? 1);
  }
}

export function setNoiseDeformEnabled(material, enabled) {
  for (const mat of materialsOf(material)) {
    const uniforms = mat?.userData?.musgoNoiseUniforms;
    if (uniforms && !enabled) uniforms.musgoNoiseMix.value = 0;
  }
}
