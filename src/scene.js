import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";
import { params } from "./config.js";
import { createPostProcessing } from "./scene/postProcessing.js";
import { createVrSystem } from "./scene/vr.js";
import { imageFileFormat } from "./ui/imageFilePicker.js";

function arrayBufferToBase64(buffer) {
  const bytes =
    buffer instanceof ArrayBuffer
      ? new Uint8Array(buffer)
      : new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function mimeFromImageFormat(format, fileName = "") {
  if (format === "hdr") return "image/vnd.radiance";
  if (format === "exr") return "image/x-exr";
  const name = String(fileName).toLowerCase();
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  if (name.endsWith(".bmp")) return "image/bmp";
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

export function createSceneSystem({ mount, loading, getFocusMesh } = {}) {
  const container = mount ?? document.body;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a0c);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 500);
  camera.position.set(4, 3, 6);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.physicallyCorrectLights = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = params.exposure;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.autoRotate = params.autoRotate;
  controls.autoRotateSpeed = params.rotateSpeed;
  controls.target.set(0, 0, 0);

  controls.addEventListener("start", () => {
    controls.autoRotate = false;
  });
  controls.addEventListener("end", () => {
    if (params.autoRotate) controls.autoRotate = true;
  });

  const light = new THREE.DirectionalLight(0xffffff, params.lightIntensity);
  light.position.set(params.lightX, params.lightY, params.lightZ);
  scene.add(light);

  const fill = new THREE.DirectionalLight(0xaabbcc, params.fillIntensity);
  fill.position.set(params.fillX, params.fillY, params.fillZ);
  scene.add(fill);

  const ambient = new THREE.AmbientLight(0xffffff, params.ambient);
  scene.add(ambient);

  const lightHelpers = [
    new THREE.DirectionalLightHelper(light, 0.6),
    new THREE.DirectionalLightHelper(fill, 0.4),
  ];
  for (const helper of lightHelpers) {
    helper.visible = false;
    scene.add(helper);
  }

  // Runs every frame so sliders, LFOs, and HDR switches all agree.
  function syncLights() {
    light.intensity = params.lightIntensity;
    light.position.set(params.lightX, params.lightY, params.lightZ);
    fill.intensity = params.fillIntensity;
    fill.position.set(params.fillX, params.fillY, params.fillZ);
    ambient.intensity = params.ambient;
    light.color.set(params.lightColor);
    fill.color.set(params.fillColor);
    ambient.color.set(params.ambientColor);
    for (const helper of lightHelpers) {
      helper.visible = Boolean(params.showLightHelpers);
      if (helper.visible) helper.update();
    }
  }

  let grid = null;
  let axes = null;

  function rebuildGrid() {
    if (grid) {
      scene.remove(grid);
      grid.geometry.dispose();
      grid.material.dispose();
      grid = null;
    }
    if (!params.showGrid) return;

    grid = new THREE.GridHelper(
      params.gridSize,
      params.gridDivisions,
      0x444455,
      0x222228
    );
    grid.material.opacity = 0.6;
    grid.material.transparent = true;
    scene.add(grid);
  }

  function rebuildAxes() {
    if (axes) {
      scene.remove(axes);
      axes.dispose();
      axes = null;
    }
    if (!params.showAxes) return;
    axes = new THREE.AxesHelper(params.gridSize * 0.4);
    scene.add(axes);
  }

  rebuildGrid();
  rebuildAxes();

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rgbeLoader = new RGBELoader();
  const exrLoader = new EXRLoader();
  const textureLoader = new THREE.TextureLoader();
  let currentEnvMap = null;
  let currentEnvEquirect = null;
  let currentEnvPath = null;
  let customEnvObjectUrl = null;
  /** @type {{ format: string, fileName: string, mime: string, data: ArrayBuffer } | null} */
  let customEnvSource = null;
  let envLoadId = 0;

  function disposeCustomEnvUrl() {
    if (customEnvObjectUrl) {
      URL.revokeObjectURL(customEnvObjectUrl);
      customEnvObjectUrl = null;
    }
  }

  function clearCustomEnvSource() {
    customEnvSource = null;
  }

  function applyCustomEnvTransform() {
    const rotY = THREE.MathUtils.degToRad(params.customEnvRotation ?? 0);
    if (scene.environmentRotation) {
      scene.environmentRotation.set(0, rotY, 0);
    }
    if (scene.backgroundRotation) {
      scene.backgroundRotation.set(0, rotY, 0);
    }
    scene.backgroundIntensity = params.customEnvIntensity ?? 1;
  }

  function applyEnvironmentTexture(texture, { offset = 0 } = {}) {
    if (offset) {
      texture.offset.x = offset;
      texture.needsUpdate = true;
    }
    const envMap = pmrem.fromEquirectangular(texture).texture;
    scene.environment = envMap;
    scene.background = envMap;
    scene.backgroundBlurriness = params.bgBlur;
    applyCustomEnvTransform();

    if (currentEnvMap) currentEnvMap.dispose();
    currentEnvMap = envMap;
    if (currentEnvEquirect && currentEnvEquirect !== texture) {
      currentEnvEquirect.dispose();
    }
    currentEnvEquirect = texture;
  }

  function loadEnvironment(path, { silent = false, format = null } = {}) {
    if (!path) {
      clearEnvironment();
      return Promise.resolve();
    }

    if (path === currentEnvPath && !customEnvObjectUrl) {
      scene.backgroundBlurriness = params.bgBlur;
      applyCustomEnvTransform();
      return Promise.resolve();
    }

    disposeCustomEnvUrl();
    clearCustomEnvSource();
    const id = ++envLoadId;
    const resolvedFormat =
      format ?? (String(path).endsWith(".exr") ? "exr" : "hdr");
    const loader = resolvedFormat === "exr" ? exrLoader : rgbeLoader;

    return new Promise((resolve, reject) => {
      if (!silent) loading?.begin("environment");

      loader.load(
        path,
        (texture) => {
          if (id !== envLoadId) {
            if (!silent) loading?.end("environment");
            resolve(null);
            return;
          }
          applyEnvironmentTexture(texture);
          currentEnvPath = path;
          if (!silent) loading?.end("environment");
          resolve(texture);
        },
        (xhr) => {
          if (!silent && xhr.total) loading?.setProgress(xhr.loaded / xhr.total);
        },
        (err) => {
          if (id === envLoadId && !silent) loading?.end("environment");
          console.error(err);
          reject(err);
        }
      );
    });
  }

  async function loadEnvironmentFromFile(file, { silent = false } = {}) {
    if (!file) {
      clearEnvironment();
      return;
    }

    disposeCustomEnvUrl();
    const data = await file.arrayBuffer();
    const format = imageFileFormat(file);
    const fileName = file.name || "image";
    const mime = file.type || mimeFromImageFormat(format, fileName);
    customEnvSource = { format, fileName, mime, data };

    const blob = new Blob([data], { type: mime || "application/octet-stream" });
    const objectUrl = URL.createObjectURL(blob);
    customEnvObjectUrl = objectUrl;
    currentEnvPath = null;

    const id = ++envLoadId;

    return new Promise((resolve, reject) => {
      if (!silent) loading?.begin("environment");

      const onLoaded = (texture) => {
        if (id !== envLoadId) {
          if (!silent) loading?.end("environment");
          resolve(null);
          return;
        }
        if (format === "image") {
          texture.colorSpace = THREE.SRGBColorSpace;
        }
        applyEnvironmentTexture(texture, { offset: params.customEnvOffset ?? 0 });
        if (!silent) loading?.end("environment");
        resolve(texture);
      };

      const onError = (err) => {
        if (id === envLoadId) {
          disposeCustomEnvUrl();
          clearCustomEnvSource();
          if (!silent) loading?.end("environment");
          console.error(err);
          reject(err);
        }
      };

      if (format === "exr") {
        exrLoader.load(objectUrl, onLoaded, undefined, onError);
      } else if (format === "hdr") {
        rgbeLoader.load(objectUrl, onLoaded, undefined, onError);
      } else {
        textureLoader.load(objectUrl, onLoaded, undefined, onError);
      }
    });
  }

  /**
   * Embeddable payload for .organism save (imported env / HDR images).
   * @returns {{ format: string, fileName: string, mime: string, encoding: string, data: string } | null}
   */
  function getEnvAssetForSave() {
    if (!params.customEnvEnabled || !customEnvSource?.data) return null;
    return {
      format: customEnvSource.format,
      fileName: customEnvSource.fileName,
      mime: customEnvSource.mime,
      encoding: "base64",
      data: arrayBufferToBase64(customEnvSource.data),
    };
  }

  /**
   * Restore an embedded env image from a .organism `envAsset` block.
   * @returns {Promise<File>}
   */
  async function loadEnvAssetFromOrganism(envAsset) {
    if (!envAsset?.data) {
      throw new Error("Organism envAsset is missing data.");
    }
    const format = envAsset.format || "image";
    const fileName = envAsset.fileName || "image";
    const mime = envAsset.mime || mimeFromImageFormat(format, fileName);
    const data =
      envAsset.encoding === "base64"
        ? base64ToArrayBuffer(envAsset.data)
        : envAsset.data;
    const file = new File([data], fileName, { type: mime });
    await loadEnvironmentFromFile(file);
    return file;
  }

  function refreshCustomEnvironment() {
    if (!customEnvObjectUrl && !currentEnvPath) return;
    if (customEnvObjectUrl) {
      applyCustomEnvTransform();
      scene.backgroundBlurriness = params.bgBlur;
      return;
    }
    scene.backgroundBlurriness = params.bgBlur;
    applyCustomEnvTransform();
  }

  function clearEnvironment() {
    scene.environment = null;
    scene.background = new THREE.Color(0x0a0a0c);
    currentEnvPath = null;
    disposeCustomEnvUrl();
    clearCustomEnvSource();
    if (scene.environmentRotation) scene.environmentRotation.set(0, 0, 0);
    if (scene.backgroundRotation) scene.backgroundRotation.set(0, 0, 0);
    scene.backgroundIntensity = 1;
    if (currentEnvMap) {
      currentEnvMap.dispose();
      currentEnvMap = null;
    }
    if (currentEnvEquirect) {
      currentEnvEquirect.dispose();
      currentEnvEquirect = null;
    }
  }

  const postProcessing = createPostProcessing({ renderer, scene, camera, params });

  const vr = createVrSystem({
    renderer,
    scene,
    camera,
    controls,
    mount: container,
    getFocusMesh,
  });

  function resize() {
    // WebXR owns the drawing buffer size while presenting.
    if (renderer.xr.isPresenting) return;
    const { clientWidth: w, clientHeight: h } = container;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    postProcessing.setSize(w, h);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  return {
    scene,
    camera,
    renderer,
    controls,
    light,
    ambient,
    vr,
    render() {
      syncLights();
      // EffectComposer is not WebXR-safe; fall back to stereo render in VR.
      if (renderer.xr.isPresenting) {
        renderer.render(scene, camera);
        return;
      }
      postProcessing.render();
    },
    setAnimationLoop(cb) {
      renderer.setAnimationLoop(cb);
    },
    loadEnvironment,
    loadEnvironmentFromFile,
    loadEnvAssetFromOrganism,
    getEnvAssetForSave,
    refreshCustomEnvironment,
    clearEnvironment,
    hasCustomEnvironment: () => !!customEnvObjectUrl,
    getEnvironmentEquirect: () => currentEnvEquirect,
    rebuildGrid,
    rebuildAxes,
    resize,
    dispose() {
      ro.disconnect();
      vr?.dispose?.();
      postProcessing.dispose();
      pmrem.dispose();
      renderer.setAnimationLoop(null);
      renderer.dispose();
    },
  };
}
