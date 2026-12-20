import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { ColorGradeShader } from "./postprocessing/ColorGradeShader.js";
import { OrderedDitherPass } from "./postprocessing/OrderedDitherPass.js";
import { clampDitherPattern, getPatternMatrix, getPatternSize } from "./postprocessing/ditherPatterns.js";

export function createPostProcessing({ renderer, scene, camera, params }) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    params.bloomStrength,
    params.bloomRadius,
    params.bloomThreshold
  );
  composer.addPass(bloomPass);

  const ditherPass = new OrderedDitherPass(params.ditherMapSize, params.ditherScale);
  composer.addPass(ditherPass);
  composer.addPass(new OutputPass());

  const colorPass = new ShaderPass(ColorGradeShader);
  composer.addPass(colorPass);

  function syncColor() {
    const u = colorPass.uniforms;
    u.brightness.value = params.colorBrightness / 100;
    u.contrast.value = params.colorContrast / 100;
    u.saturation.value = params.colorSaturation / 100;
    u.threshold.value = params.colorThreshold;
    u.posterize.value = Math.round(params.colorPosterize);
    colorPass.enabled =
      params.colorBrightness !== 100 ||
      params.colorContrast !== 100 ||
      params.colorSaturation !== 100 ||
      params.colorThreshold > 0 ||
      params.colorPosterize >= 2;
  }

  function syncBloom() {
    bloomPass.enabled = params.bloomEnabled;
    bloomPass.strength = params.bloomStrength;
    bloomPass.radius = params.bloomRadius;
    bloomPass.threshold = params.bloomThreshold;
  }

  const thresholdTextures = new Map();

  function thresholdTexture(id) {
    if (thresholdTextures.has(id)) return thresholdTextures.get(id);
    const matrix = getPatternMatrix(id);
    const size = getPatternSize(id);
    const maxIndex = size * size - 1;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const value = Math.round((matrix[y][x] / maxIndex) * 255);
        const i = (y * size + x) * 4;
        data[i] = value;
        data[i + 1] = value;
        data[i + 2] = value;
        data[i + 3] = 255;
      }
    }
    const texture = new THREE.DataTexture(data, size, size);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.colorSpace = THREE.NoColorSpace;
    texture.flipY = true;
    texture.needsUpdate = true;
    thresholdTextures.set(id, texture);
    return texture;
  }

  function syncDither() {
    ditherPass.enabled = params.ditherEnabled;
    ditherPass.uniforms.thresholdMapSize.value = params.ditherMapSize;
    ditherPass.uniforms.scale.value = params.ditherScale;
    ditherPass.uniforms.amount.value = params.ditherAmount;
    ditherPass.uniforms.saturate.value = params.ditherSaturate;
    ditherPass.uniforms.crush.value = params.ditherCrush;
    ditherPass.uniforms.table.value.set(
      params.ditherTableR,
      params.ditherTableG,
      params.ditherTableB
    );

    const pattern = clampDitherPattern(params.ditherPattern);
    if (pattern === "bayer") {
      ditherPass.uniforms.algorithm.value = 0;
      if (!ditherPass.uniforms.thresholdMap.value) {
        ditherPass.uniforms.thresholdMap.value = thresholdTexture("dot");
      }
      return;
    }

    ditherPass.uniforms.algorithm.value = 1;
    ditherPass.uniforms.thresholdMap.value = thresholdTexture(pattern);
    ditherPass.uniforms.mapTexSize.value = getPatternSize(pattern);
  }

  function setSize(width, height) {
    composer.setSize(width, height);
    bloomPass.resolution.set(width, height);
  }

  function render() {
    syncBloom();
    syncDither();
    syncColor();
    composer.render();
  }

  function dispose() {
    for (const texture of thresholdTextures.values()) texture.dispose();
    thresholdTextures.clear();
    ditherPass.dispose();
    composer.dispose();
  }

  return { render, setSize, dispose, bloomPass, ditherPass };
}
