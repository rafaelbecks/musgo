import * as THREE from "three";
import { CAUSTIC_GLSL } from "./causticShaders.js";

const shared = {
  uwCausticEnabled: { value: 0 },
  uwCausticStrength: { value: 0.85 },
  uwCausticScale: { value: 0.55 },
  uwCausticTime: { value: 0 },
  uwCausticSun: { value: new THREE.Vector3(0.3, 0.8, 0.4) },
  uwCausticColor: { value: new THREE.Color(0.75, 0.95, 1.0) },
  uwPlanePoint: { value: new THREE.Vector3() },
  uwPlaneNormal: { value: new THREE.Vector3(0, 1, 0) },
  uwAbsorb: { value: 0.18 },
};

function materialsOf(object) {
  const material = object?.material;
  if (!material) return [];
  return Array.isArray(material) ? material : [material];
}

/**
 * Injects world-space caustics into MeshPhysical / Standard materials.
 * Safe to call repeatedly; already-hooked materials are left alone.
 */
export function attachCausticsToMaterial(material) {
  if (!material || material.isShaderMaterial || material.userData.uwCausticsHooked) {
    return;
  }

  const prev = material.onBeforeCompile;
  const prevCache = material.customProgramCacheKey?.bind(material);

  material.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    Object.assign(shader.uniforms, shared);
    material.userData.uwCausticUniforms = shader.uniforms;

    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>
varying vec3 vUwWorldPos;`
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <worldpos_vertex>",
      `#include <worldpos_vertex>
vUwWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
    );
    if (!shader.vertexShader.includes("vUwWorldPos =")) {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <project_vertex>",
        `vUwWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
#include <project_vertex>`
      );
    }

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>
uniform float uwCausticEnabled;
uniform float uwCausticStrength;
uniform float uwCausticScale;
uniform float uwCausticTime;
uniform vec3 uwCausticSun;
uniform vec3 uwCausticColor;
uniform vec3 uwPlanePoint;
uniform vec3 uwPlaneNormal;
uniform float uwAbsorb;
varying vec3 vUwWorldPos;
${CAUSTIC_GLSL}`
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <tonemapping_fragment>",
      `if (uwCausticEnabled > 0.5) {
  vec3 planeN = normalize(uwPlaneNormal);
  float signedDist = dot(vUwWorldPos - uwPlanePoint, planeN);
  if (signedDist < 0.0) {
    float depth = -signedDist;
    vec3 up = abs(planeN.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangent = normalize(cross(up, planeN));
    vec3 bitangent = cross(planeN, tangent);
    vec2 uv = vec2(dot(vUwWorldPos, tangent), dot(vUwWorldPos, bitangent)) * uwCausticScale;
    vec2 flow = uwCausticSun.xz * uwCausticTime * 0.35;
    float caus = uwCausticField(uv, uwCausticTime, flow);
    float sunAmt = clamp(uwCausticSun.y, 0.0, 1.0);
    float fade = exp(-depth * 0.22) * (0.35 + 0.65 * sunAmt);
    gl_FragColor.rgb += uwCausticColor * caus * uwCausticStrength * fade;
    vec3 absorb = exp(-vec3(0.45, 0.12, 0.06) * depth * uwAbsorb);
    gl_FragColor.rgb *= mix(vec3(1.0), absorb, 0.16);
  }
}
#include <tonemapping_fragment>`
    );
  };

  material.customProgramCacheKey = () =>
    `${prevCache?.() ?? ""}-uw-caustics`;
  material.userData.uwCausticsHooked = true;
  material.needsUpdate = true;
}

export function attachCausticsToObject(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    for (const material of materialsOf(obj)) attachCausticsToMaterial(material);
  });
}

export function syncCausticUniforms({
  enabled,
  strength,
  scale,
  time,
  sunDir,
  color,
  planePoint,
  planeNormal,
  absorb,
}) {
  shared.uwCausticEnabled.value = enabled ? 1 : 0;
  if (strength != null) shared.uwCausticStrength.value = strength;
  if (scale != null) shared.uwCausticScale.value = scale;
  if (time != null) shared.uwCausticTime.value = time;
  if (sunDir) shared.uwCausticSun.value.copy(sunDir);
  if (color) shared.uwCausticColor.value.set(color);
  if (planePoint) shared.uwPlanePoint.value.copy(planePoint);
  if (planeNormal) shared.uwPlaneNormal.value.copy(planeNormal);
  if (absorb != null) shared.uwAbsorb.value = absorb;
}

export function causticUniformState() {
  return shared;
}
