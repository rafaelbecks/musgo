import * as THREE from "three";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { OBJExporter } from "three/addons/exporters/OBJExporter.js";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { USDLoader } from "three/addons/loaders/USDLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import {
  morphParams,
  clampMorphParams,
  DEFAULT_MORPH_PARAMS,
  MORPH_PARAM_KEYS,
  SHAPE_LABELS,
} from "./morphParams.js";
import { isExperimental } from "../features.js";
import {
  sceneState,
  clampSceneState,
  layoutCopyPositions,
  createSceneInstance,
  snapshotMorphParams,
} from "./sceneMode.js";
import { setOrganismSceneHooks, syncOrganismDirty } from "./organismState.js";
import { modulationSystem } from "../modulation/modulationSystem.js";
import { resolveModParam } from "../modulation/modulationTargets.js";
import { createMorphGeometry, getMorphSide, updateMorphGeometry } from "./morphGeometries.js";
import {
  applyNoiseDeform,
  captureBaseGeometry,
  restoreBaseGeometry,
  refreshGeometryNormals,
  computePositionSharedNormals,
} from "./noiseDeform.js";
import {
  attachNoiseDeformToMaterial,
  ensureNoiseCenters,
  syncNoiseDeformMaterial,
} from "./noiseShader.js";
import {
  tickLenia,
  freezeLenia,
  resumeLenia,
  isLeniaFrozen,
  getLeniaFieldForSave,
  applyLeniaFieldFromOrganism,
  resetLeniaSession,
  createLeniaGeometry,
} from "./lenia/index.js";
import { tickMssg } from "./mssg/index.js";
import { addRibNode, removeNearestRibNode, setRibsBuildContext } from "./ribs/index.js";
import { projectPointToHost } from "./ribs/hosts.js";
import { modelFileFormat } from "../ui/modelFilePicker.js";
import { imageFileFormat } from "../ui/imageFilePicker.js";

const EXPORT_PARAM_KEYS = [
  "shape",
  "extent",
  "shapeSegments",
  "envelopeRadius",
  "torusTube",
  "circleVertices",
  "sphereRings",
  "cylinderRadius",
  "cylinderDepth",
  "cylinderVertices",
  "coneRadius1",
  "coneRadius2",
  "coneDepth",
  "coneVertices",
  "torusKnotRadius",
  "torusKnotTube",
  "torusKnotTubularSegments",
  "torusKnotRadialSegments",
  "torusKnotP",
  "torusKnotQ",
  "catenoidVSegments",
  "catenoidSpan",
  "catenoidDeform",
  "catenoidTwist",
  "catenoidMode",
  "catenoidStackCount",
  "catenoidStackSpacing",
  "gielisA1",
  "gielisB1",
  "gielisM1",
  "gielisN11",
  "gielisN12",
  "gielisN13",
  "gielisFamily1",
  "gielisA2",
  "gielisB2",
  "gielisM2",
  "gielisN21",
  "gielisN22",
  "gielisN23",
  "gielisFamily2",
  "gielisPhiMode",
  "gielisVSegments",
  "leafRadius",
  "leafWidthScale",
  "leafHeightScale",
  "leafExponent",
  "leafAsymmetry",
  "leafTopPinch",
  "leafBottomPinch",
  "leafSkew",
  "leafResolution",
  "leafFoldDepth",
  "leafFoldPower",
  "leafBulge",
  "lsystemPreset",
  "lsystemIterations",
  "lsystemAngle",
  "lsystemStep",
  "lsystemTubeRadius",
  "lsystemTaper",
  "lsystemBranchTaper",
  "lsystemLengthDecay",
  "lsystemSegments",
  "lsystemRadialSegments",
  "lsystemTubularDetail",
  "dlaParticleCount",
  "dlaGridSize",
  "dlaSeed",
  "dlaSeedMode",
  "dlaLaunchMode",
  "dlaStickiness",
  "dlaMinNeighbors",
  "dlaHitsRequired",
  "dlaConnectivity",
  "dlaUpBias",
  "dlaOutwardBias",
  "dlaNoiseBias",
  "dlaNoiseScale",
  "dlaParticleRadius",
  "dlaMeshDetail",
  "dlaElementShape",
  "dlaOrientRandom",
  "leniaPreset",
  "leniaGridSize",
  "leniaR",
  "leniaT",
  "leniaMu",
  "leniaSigma",
  "leniaKn",
  "leniaGn",
  "leniaRingCount",
  "leniaRing0",
  "leniaRing1",
  "leniaRing2",
  "leniaRing3",
  "leniaThreshold",
  "leniaThickness",
  "mssgPreset",
  "mssgCells",
  "mssgResolution",
  "mssgMode",
  "mssgDomain",
  "mssgIso",
  "mssgWeight",
  "mssgNormalize",
  "mssgThickness",
  "mssgSigma",
  "mssgSmooth",
  "mssgShift",
  "mssgRotate",
  "mssgTwist",
  "mssgWaveAmp",
  "mssgWaveFreq",
  "mssgWavePhase",
  "mssgNoiseAmp",
  "mssgNoiseScale",
  "mssgStill",
  "ribsHost",
  "ribsMode",
  "ribsResolution",
  "ribsIsoSpacing",
  "ribsAgents",
  "ribsWidth",
  "ribsShowIso",
  "ribsShowAgents",
  "ribsShowSeams",
  "ribsShowHost",
  "ribsUseInstances",
  "ribsNodes",
  "modelFile",
  "noiseAmplitude",
  "noiseScale",
  "noiseSeed",
  "noiseOctaves",
  "rotationX",
  "rotationY",
  "rotationZ",
  "side",
];

/** Params that actually change mesh topology / base positions (not noise/rotation). */
const GEOMETRY_PARAM_KEYS = EXPORT_PARAM_KEYS.filter(
  (k) =>
    !k.startsWith("noise") &&
    k !== "rotationX" &&
    k !== "rotationY" &&
    k !== "rotationZ" &&
    k !== "side"
);

function serializeGeometryParam(value) {
  return Array.isArray(value) ? JSON.stringify(value) : value;
}

function geometryConfigKey() {
  let key = GEOMETRY_PARAM_KEYS.map((k) => serializeGeometryParam(morphParams[k])).join("|");
  if (morphParams.shape === "ribs" && morphParams.ribsUseInstances) {
    key +=
      "|" +
      sceneState.instances.map((inst) => `${inst.id}:${inst.position.join(",")}`).join(";");
  }
  return key;
}

const LIVE_DEFORM_KEYS = {
  baschetLeaf: new Set([
    "extent",
    "envelopeRadius",
    "leafRadius",
    "leafWidthScale",
    "leafHeightScale",
    "leafExponent",
    "leafAsymmetry",
    "leafTopPinch",
    "leafBottomPinch",
    "leafSkew",
    "leafFoldDepth",
    "leafFoldPower",
    "leafBulge",
  ]),
  gielis: new Set([
    "extent",
    "envelopeRadius",
    "gielisA1",
    "gielisB1",
    "gielisM1",
    "gielisN11",
    "gielisN12",
    "gielisN13",
    "gielisFamily1",
    "gielisA2",
    "gielisB2",
    "gielisM2",
    "gielisN21",
    "gielisN22",
    "gielisN23",
    "gielisFamily2",
    "gielisPhiMode",
  ]),
  dla: new Set(["extent", "envelopeRadius", "dlaOrientRandom", "dlaParticleRadius"]),
};

function isLiveDeformKey(shape, key) {
  return Boolean(LIVE_DEFORM_KEYS[shape]?.has(key));
}

function geometryTopologyKey(params = morphParams) {
  const merged = params === morphParams ? morphParams : { ...DEFAULT_MORPH_PARAMS, ...params };
  return GEOMETRY_PARAM_KEYS.filter((k) => !isLiveDeformKey(merged.shape, k))
    .map((k) => serializeGeometryParam(merged[k]))
    .join("|");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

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

function sanitizeModelBaseName(name) {
  return (
    String(name ?? "model")
      .replace(/\.(glb|obj|usdz|stl)$/i, "")
      .replace(/[^\w.-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "model"
  );
}

function createGlbLoader() {
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(
    "https://www.gstatic.com/draco/versioned/decoders/1.5.7/"
  );
  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);
  return loader;
}

function extractMaterialTextures(mat) {
  if (!mat) return { name: "Material", map: null, normalMap: null };
  return {
    name: mat.name || "Material",
    map: mat.map || null,
    normalMap: mat.normalMap || null,
  };
}

function cloneModelMaterial(mat) {
  return new THREE.MeshPhysicalMaterial({
    name: mat.name || "Material",
    color: mat.color?.clone?.() ?? new THREE.Color(0xffffff),
    map: mat.map || null,
    normalMap: mat.normalMap || null,
    roughness: mat.roughness ?? 0.5,
    metalness: mat.metalness ?? 0,
    transparent: mat.transparent ?? false,
    opacity: mat.opacity ?? 1,
    alphaMap: mat.alphaMap || null,
    vertexColors: Boolean(mat.vertexColors),
    side: THREE.FrontSide,
  });
}

function wrapStlGeometry(geometry) {
  if (!geometry) {
    throw new Error("No mesh in model file");
  }
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const hasColors = Boolean(geometry.hasColors);
  const alpha = Number.isFinite(geometry.alpha) ? geometry.alpha : 1;
  const material = new THREE.MeshPhysicalMaterial({
    name: "STL",
    color: 0xffffff,
    roughness: 0.5,
    metalness: 0,
    vertexColors: hasColors,
    transparent: hasColors && alpha < 1,
    opacity: hasColors ? alpha : 1,
    side: THREE.FrontSide,
  });
  return new THREE.Mesh(geometry, material);
}

/**
 * USDLoader expands meshes to unique-per-corner vertices (no index).
 * computeVertexNormals() on that is per-face, so photogrammetry USDZ looks
 * faceted vs Blender / Quick Look. Weld shared corners, then smooth.
 */
function prepareImportedGeometry(geometry) {
  if (!geometry?.attributes?.position) return geometry;

  const positionCount = geometry.attributes.position.count;
  const uniqueCorners =
    !geometry.index || geometry.index.count === positionCount;

  let prepared = geometry;
  if (uniqueCorners) {
    geometry.deleteAttribute("normal");
    geometry.computeBoundingBox();
    const size = new THREE.Vector3();
    geometry.boundingBox.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 1e-6);
    prepared = mergeVertices(geometry, Math.max(maxDim * 1e-7, 1e-8));
    if (prepared !== geometry) geometry.dispose();
  }

  const stillUnique =
    !prepared.index ||
    prepared.index.count === prepared.attributes.position.count;

  if (stillUnique) {
    computePositionSharedNormals(prepared);
    prepared.userData.smoothByPosition = true;
  } else if (!prepared.attributes.normal) {
    prepared.computeVertexNormals();
  }

  prepared.computeBoundingBox();
  return prepared;
}

function extractModelAsset(root) {
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((o) => {
    if (o.isMesh && o.geometry) meshes.push(o);
  });
  if (!meshes.length) return null;

  if (meshes.length === 1) {
    const source = meshes[0];
    const geometry = prepareImportedGeometry(
      source.geometry.clone().applyMatrix4(source.matrixWorld)
    );

    const sourceMaterials = Array.isArray(source.material)
      ? source.material
      : [source.material];
    const materials = sourceMaterials.map((mat) => cloneModelMaterial(mat));
    return {
      geometry,
      materials,
      textureSlots: materials.map(extractMaterialTextures),
    };
  }

  const geometries = [];
  const materials = [];
  for (const source of meshes) {
    const geometry = source.geometry.clone();
    geometry.applyMatrix4(source.matrixWorld);
    geometries.push(geometry);
    const sourceMaterials = Array.isArray(source.material)
      ? source.material
      : [source.material];
    for (const mat of sourceMaterials) {
      materials.push(cloneModelMaterial(mat));
    }
  }

  const merged = mergeGeometries(geometries, true);
  if (!merged) return null;
  const geometry = prepareImportedGeometry(merged);
  return {
    geometry,
    materials,
    textureSlots: materials.map(extractMaterialTextures),
  };
}

function fitModelGeometry(geometry, extent, envelopeRadius) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  geometry.translate(-center.x, -center.y, -center.z);

  const maxDim = Math.max(size.x, size.y, size.z, 1e-6);
  const target = Math.max(0.5, extent) * Math.max(0.3, envelopeRadius);
  const scale = target / maxDim;
  geometry.scale(scale, scale, scale);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function ensureGeometryUVs(geometry) {
  if (geometry.attributes.uv) return;

  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();

  const center = geometry.boundingSphere.center;
  const position = geometry.attributes.position;
  const uvs = new Float32Array(position.count * 2);
  const p = new THREE.Vector3();

  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).sub(center).normalize();
    uvs[i * 2] = 0.5 + Math.atan2(p.z, p.x) / (2 * Math.PI);
    uvs[i * 2 + 1] = 0.5 - Math.asin(THREE.MathUtils.clamp(p.y, -1, 1)) / Math.PI;
  }

  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

export function createMorphSystem({
  scene,
  params: viewerParams,
  onViewerChange,
  loading,
  camera = null,
  domElement = null,
  controls = null,
  sculptGate = null,
} = {}) {
  let mesh = null;
  let loadedInstanceId = null;
  let onSceneChange = null;
  let gizmoDragging = false;
  let moveEnabled = false;
  let selectedCopyIndex = 0;
  let selectionActive = true;
  let outlinerKey = "";
  let outlinerListener = null;
  let arrayPlacement = null;
  let arrayLayoutKey = "";
  const arrayCopies = [];
  const sideMeshes = new Map();
  const pointer = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const outputSurface =
    typeof document !== "undefined" && document.body.classList.contains("is-output");
  let builtKey = null;
  let builtTopologyKey = null;
  let liveRemeshedThisFrame = false;
  let noiseMix = 0;
  let elapsed = 0;
  let loadId = 0;
  let sculptRevision = 0;
  const glbLoader = createGlbLoader();
  const modelAssetCache = new Map();
  let activeModelTextureSlots = null;
  let activeModelUsesMultiMaterial = false;
  const normalMapTexture = new THREE.TextureLoader().load(
    "./textures/glass-normal.jpg"
  );
  normalMapTexture.wrapS = THREE.RepeatWrapping;
  normalMapTexture.wrapT = THREE.RepeatWrapping;
  normalMapTexture.colorSpace = THREE.NoColorSpace;

  let customTexture = null;
  let customTextureObjectUrl = null;
  /** @type {{ format: string, fileName: string, mime: string, data: ArrayBuffer, serial: number } | null} */
  let customTextureSource = null;
  let textureSerial = 1;
  let frameBaseParams = null;
  let modulationListener = null;
  /** Per compose instance, so one organism's image does not replace another's. */
  const instanceTextures = new Map();
  const textureLoader = new THREE.TextureLoader();

  function disposeCustomTexture() {
    if (customTexture) {
      customTexture.dispose();
      customTexture = null;
    }
    if (customTextureObjectUrl) {
      URL.revokeObjectURL(customTextureObjectUrl);
      customTextureObjectUrl = null;
    }
    customTextureSource = null;
    morphParams.customTextureFileName = "";
  }

  function applyCustomTextureSettings(texture, params = morphParams) {
    if (!texture) return;
    const wrapMode = params.customTextureWrap;
    const wrap =
      wrapMode === "clamp" || wrapMode === "clamp to edge"
        ? THREE.ClampToEdgeWrapping
        : THREE.RepeatWrapping;
    texture.wrapS = wrap;
    texture.wrapT = wrap;
    texture.repeat.set(params.customTextureRepeatU, params.customTextureRepeatV);
    texture.offset.set(params.customTextureOffsetU, params.customTextureOffsetV);
    texture.rotation = THREE.MathUtils.degToRad(params.customTextureRotation);
    texture.center.set(0.5, 0.5);
    texture.needsUpdate = true;
  }

  let modelTextureSuspendedByWireframe = false;

  function modelHasTexture() {
    return (
      morphParams.shape === "model" &&
      !!activeModelTextureSlots?.some((slot) => slot.map || slot.normalMap)
    );
  }

  function suspendModelTextureForWireframe() {
    if (!modelHasTexture() || !morphParams.modelUseOriginalTexture) return false;
    modelTextureSuspendedByWireframe = true;
    morphParams.modelUseOriginalTexture = false;
    if (mesh) applyMaterialState(mesh.material);
    return true;
  }

  function restoreModelTextureAfterWireframe() {
    if (!modelTextureSuspendedByWireframe) return false;
    modelTextureSuspendedByWireframe = false;
    morphParams.modelUseOriginalTexture = true;
    if (mesh) applyMaterialState(mesh.material);
    return true;
  }

  /**
   * Align model texture with the current wireframe flag.
   * - preferTexture: user picked a textured model → texture wins (wireframe off)
   * - otherwise: respect wireframe (organism / manual toggle)
   */
  function reconcileModelTextureAndWireframe({ preferTexture = false } = {}) {
    if (!modelHasTexture()) {
      if (!viewerParams.wireframe && modelTextureSuspendedByWireframe) {
        restoreModelTextureAfterWireframe();
      }
      return false;
    }

    if (preferTexture) {
      if (viewerParams.wireframe) {
        viewerParams.wireframe = false;
        onViewerChange?.();
      }
      if (modelTextureSuspendedByWireframe) {
        restoreModelTextureAfterWireframe();
      } else if (!morphParams.modelUseOriginalTexture) {
        morphParams.modelUseOriginalTexture = true;
        if (mesh) applyMaterialState(mesh.material);
      }
      return true;
    }

    if (viewerParams.wireframe) {
      return suspendModelTextureForWireframe();
    }
    return restoreModelTextureAfterWireframe();
  }

  function preferTexturedModelView() {
    return reconcileModelTextureAndWireframe({ preferTexture: true });
  }

  async function loadCustomTexture(file) {
    disposeCustomTexture();
    const data = await file.arrayBuffer();
    const format = imageFileFormat(file);
    const fileName = file.name || "image";
    const mime = file.type || mimeFromImageFormat(format, fileName);
    customTextureSource = { format, fileName, mime, data, serial: ++textureSerial };

    const blob = new Blob([data], { type: mime || "application/octet-stream" });
    const objectUrl = URL.createObjectURL(blob);
    customTextureObjectUrl = objectUrl;

    return new Promise((resolve, reject) => {
      textureLoader.load(
        objectUrl,
        (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          applyCustomTextureSettings(texture);
          customTexture = texture;
          morphParams.customTextureEnabled = true;
          morphParams.customTextureFileName = fileName;
          if (viewerParams.wireframe) {
            viewerParams.wireframe = false;
            onViewerChange?.();
          }
          if (mesh) applyMaterialState(mesh.material);
          resolve(texture);
        },
        undefined,
        (err) => {
          disposeCustomTexture();
          reject(err);
        }
      );
    });
  }

  function clearCustomTexture() {
    disposeCustomTexture();
    morphParams.customTextureEnabled = false;
    if (mesh) applyMaterialState(mesh.material);
  }

  /**
   * Embeddable payload for .organism save (imported image textures).
   * @returns {{ format: string, fileName: string, mime: string, encoding: string, data: string } | null}
   */
  function getTextureAssetForSave() {
    if (!morphParams.customTextureEnabled || !customTextureSource?.data) return null;
    return {
      format: customTextureSource.format,
      fileName: customTextureSource.fileName,
      mime: customTextureSource.mime,
      encoding: "base64",
      data: arrayBufferToBase64(customTextureSource.data),
    };
  }

  /**
   * Restore an embedded texture from a .organism `textureAsset` block.
   */
  async function loadTextureAssetFromOrganism(textureAsset) {
    if (!textureAsset?.data) {
      throw new Error("Organism textureAsset is missing data.");
    }
    const format = textureAsset.format || "image";
    const fileName = textureAsset.fileName || "image";
    const mime =
      textureAsset.mime || mimeFromImageFormat(format, fileName);
    const data =
      textureAsset.encoding === "base64"
        ? base64ToArrayBuffer(textureAsset.data)
        : textureAsset.data;
    const file = new File([data], fileName, { type: mime });
    await loadCustomTexture(file);
  }

  function refreshCustomTexture() {
    if (!customTexture) return;
    applyCustomTextureSettings(customTexture);
    if (mesh) applyMaterialState(mesh.material);
  }

  const _surfaceTint = new THREE.Color();

  function disposeMeshMaterials(target) {
    if (!target?.material) return;
    if (Array.isArray(target.material)) {
      for (const mat of target.material) mat.dispose();
    } else {
      target.material.dispose();
    }
  }

  function glassNormalTexture(material, params) {
    if (params === morphParams) return normalMapTexture;
    let clone = material.userData.glassNormal;
    if (!clone) {
      clone = normalMapTexture.clone();
      clone.colorSpace = normalMapTexture.colorSpace;
      clone.wrapS = THREE.RepeatWrapping;
      clone.wrapT = THREE.RepeatWrapping;
      clone.needsUpdate = true;
      material.userData.glassNormal = clone;
    }
    return clone;
  }

  function applyMaterialState(material, params = morphParams, mapTexture = customTexture, modelSlots = undefined) {
    const slots = modelSlots === undefined ? activeModelTextureSlots : modelSlots;
    if (Array.isArray(material)) {
      for (let i = 0; i < material.length; i++) {
        applyMaterialStateSingle(material[i], slots?.[i] ?? null, params, mapTexture);
      }
      return;
    }
    const slot =
      slots?.[0] ??
      (material.map || material.normalMap ? extractMaterialTextures(material) : null);
    applyMaterialStateSingle(material, slot, params, mapTexture);
  }

  function applyMaterialStateSingle(material, modelSlot, params = morphParams, mapTexture = customTexture) {
    const glass = params.glassEnabled;
    const isModel = params.shape === "model";
    const hasCustom = params.customTextureEnabled && mapTexture;
    const role = params.customTextureRole;
    const roleIsColor =
      role === "color" || role === "color map" || role === "color+normal" || role === "color + normal";
    const roleIsNormal =
      role === "normal" || role === "normal map" || role === "color+normal" || role === "color + normal";
    const useCustomColor =
      hasCustom && params.customTextureIntensity > 0 && roleIsColor;
    const useCustomNormal = hasCustom && roleIsNormal;
    const useModelColor =
      isModel &&
      params.modelUseOriginalTexture &&
      modelSlot?.map &&
      params.modelTextureIntensity > 0 &&
      !useCustomColor;
    const useModelNormal =
      isModel &&
      params.modelUseOriginalTexture &&
      modelSlot?.normalMap &&
      !useCustomNormal;
    const surfaceMix = useCustomColor
      ? params.customTextureIntensity
      : useModelColor
        ? params.modelTextureIntensity
        : 0;
    const hasSurfaceMap = useCustomColor || useModelColor;

    material.side = getMorphSide(params.side);
    material.wireframe = viewerParams.wireframe && params.shape !== "ribs";

    _surfaceTint.set(params.shape === "ribs" ? params.ribsColor || params.color : params.color);
    _surfaceTint.lerp(new THREE.Color(0xffffff), surfaceMix);
    material.color.copy(_surfaceTint);

    if (glass) {
      material.metalness = params.glassMetalness;
      material.roughness = params.glassRoughness;
      material.transmission = hasSurfaceMap
        ? THREE.MathUtils.lerp(
            params.glassTransmission,
            Math.min(params.glassTransmission, 0.15),
            surfaceMix
          )
        : params.glassTransmission;
      material.ior = params.glassIor;
      material.thickness = params.glassThickness;
      material.envMapIntensity = params.glassEnvMapIntensity;
      material.clearcoat = params.glassClearcoat;
      material.clearcoatRoughness = params.glassClearcoatRoughness;
      material.transparent = params.glassTransparent;
      const normalTex = useCustomNormal
        ? mapTexture
        : useModelNormal
          ? modelSlot.normalMap
          : glassNormalTexture(material, params);
      if (useCustomNormal) {
        normalTex.repeat.set(params.customTextureRepeatU, params.customTextureRepeatV);
      } else if (!useModelNormal) {
        normalTex.repeat.set(params.glassNormalRepeat, params.glassNormalRepeat);
      }
      material.normalMap = normalTex;
      material.clearcoatNormalMap = normalTex;
      material.normalScale.set(params.glassNormalScale, params.glassNormalScale);
      material.clearcoatNormalScale.set(
        params.glassClearcoatNormalScale,
        params.glassClearcoatNormalScale
      );
    } else {
      material.metalness = viewerParams.metalness;
      material.roughness = viewerParams.roughness;
      material.transmission = 0;
      material.thickness = 0;
      material.ior = 1.5;
      material.envMapIntensity = 1;
      material.clearcoat = 0;
      material.clearcoatRoughness = 0;
      material.transparent = false;
      if (useCustomNormal) {
        material.normalMap = mapTexture;
        material.normalScale.set(params.glassNormalScale || 1, params.glassNormalScale || 1);
      } else if (useModelNormal) {
        material.normalMap = modelSlot.normalMap;
        material.normalScale.set(1, 1);
      } else {
        material.normalMap = null;
        material.normalScale.set(1, 1);
      }
      material.clearcoatNormalMap = null;
      material.clearcoatNormalScale.set(1, 1);
    }

    if (useCustomColor) {
      material.map = mapTexture;
      mapTexture.colorSpace = THREE.SRGBColorSpace;
    } else if (useModelColor) {
      material.map = modelSlot.map;
      if (modelSlot.map) {
        modelSlot.map.colorSpace = THREE.SRGBColorSpace;
      }
    } else {
      material.map = null;
    }

    material.needsUpdate = true;
    attachNoiseDeformToMaterial(material);
  }

  function createMaterial() {
    return new THREE.MeshPhysicalMaterial({
      color: morphParams.color,
      roughness: viewerParams.roughness,
      metalness: viewerParams.metalness,
      side: getMorphSide(morphParams.side),
      wireframe: viewerParams.wireframe && morphParams.shape !== "ribs",
    });
  }

  function prepareBaseGeometry(geometry) {
    captureBaseGeometry(geometry);
    ensureNoiseCenters(geometry);
  }

  function syncGpuNoise(target, params, mix, time) {
    if (!target?.geometry) return;
    // Host-normal tubes need CPU deform so rebuilt normals keep studio lighting.
    if (target.geometry.attributes.hostNormal) {
      bakeCpuNoise(target, params, mix, time);
      return;
    }
    if (target.geometry.userData.cpuNoiseApplied) restoreBaseGeometry(target.geometry);
    syncNoiseDeformMaterial(target.material, target.geometry, params, mix, time);
  }

  function bakeCpuNoise(target, params, mix, time) {
    if (!target?.geometry) return;
    if (!target.geometry.userData.basePosition) prepareBaseGeometry(target.geometry);
    applyNoiseDeform(target.geometry, params, mix, time);
    syncNoiseDeformMaterial(target.material, target.geometry, params, mix, time);
  }

  function applyLiveDeform(target, params) {
    if (!target?.geometry) return false;
    if (!updateMorphGeometry(target.geometry, params.shape, params.extent, params)) return false;
    prepareBaseGeometry(target.geometry);
    return true;
  }

  function assignGeometry(geometry, modelMaterials = null) {
    ensureGeometryUVs(geometry);
    const useModelMaterials =
      morphParams.shape === "model" &&
      Array.isArray(modelMaterials) &&
      modelMaterials.length > 0;

    activeModelUsesMultiMaterial = useModelMaterials && modelMaterials.length > 1;

    if (mesh) {
      mesh.geometry.userData.ribsHost?.dispose?.();
      mesh.geometry.dispose();
      mesh.geometry = geometry;
      if (useModelMaterials) {
        disposeMeshMaterials(mesh);
        mesh.material =
          modelMaterials.length === 1
            ? modelMaterials[0].clone()
            : modelMaterials.map((mat) => mat.clone());
      } else if (!mesh.material || Array.isArray(mesh.material)) {
        disposeMeshMaterials(mesh);
        mesh.material = createMaterial();
      }
      applyMaterialState(mesh.material);
    } else {
      mesh = new THREE.Mesh(
        geometry,
        useModelMaterials
          ? modelMaterials.length === 1
            ? modelMaterials[0].clone()
            : modelMaterials.map((mat) => mat.clone())
          : createMaterial()
      );
      applyMaterialState(mesh.material);
      scene.add(mesh);
    }

    prepareBaseGeometry(mesh.geometry);
    syncGpuNoise(mesh, morphParams, noiseMix, elapsed);
    syncMssgSkeleton();
    syncRibsHelpers();
    updateTransform();
    // New cage — previous sculpt strokes no longer apply.
    sculptRevision = 0;
  }

  /** Swap in a freshly solved MSSG mesh, keeping the material and its textures. */
  function swapLiveGeometry(geometry) {
    if (!mesh) {
      assignGeometry(geometry);
      return;
    }
    ensureGeometryUVs(geometry);
    mesh.geometry.userData.ribsHost?.dispose?.();
    mesh.geometry.dispose();
    mesh.geometry = geometry;
    prepareBaseGeometry(geometry);
    syncGpuNoise(mesh, morphParams, noiseMix, morphParams.animateNoise ? elapsed : 0);
    syncMssgSkeleton();
    syncRibsHelpers();
    updateTransform();
    sculptRevision = 0;
  }

  let mssgSkeletonLines = null;

  /** Skeletal graph overlay (set A red, set B cyan); never exported or picked. */
  function syncMssgSkeleton() {
    const data = morphParams.shape === "mssg" ? mesh?.geometry?.userData?.mssgSkeleton : null;
    if (!data) {
      if (mssgSkeletonLines) {
        mssgSkeletonLines.removeFromParent();
        mssgSkeletonLines.geometry.dispose();
        mssgSkeletonLines.material.dispose();
        mssgSkeletonLines = null;
      }
      return;
    }
    if (!mssgSkeletonLines) {
      mssgSkeletonLines = new THREE.LineSegments(
        new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.9,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
        })
      );
      mssgSkeletonLines.name = "mssgSkeleton";
      mssgSkeletonLines.raycast = () => {};
      mssgSkeletonLines.renderOrder = 2;
    }
    if (mssgSkeletonLines.parent !== mesh) mesh.add(mssgSkeletonLines);
    const count = data.positions.length / 3;
    const colors = new Float32Array(data.positions.length);
    const splitVertex = data.splitA / 3;
    for (let i = 0; i < count; i++) {
      const [r, g, b] = i < splitVertex ? [1, 0.25, 0.25] : [0.1, 0.85, 1];
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }
    const lines = mssgSkeletonLines.geometry;
    lines.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
    lines.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    lines.computeBoundingSphere();
    mssgSkeletonLines.visible = Boolean(morphParams.mssgShowSkeleton);
  }

  let ribsHostMesh = null;
  let ribsOverlay = null;

  function disposeRibsHelpers() {
    if (ribsHostMesh) {
      ribsHostMesh.removeFromParent();
      ribsHostMesh.material?.dispose?.();
      ribsHostMesh = null;
    }
    if (ribsOverlay) {
      ribsOverlay.removeFromParent();
      ribsOverlay.traverse((obj) => {
        obj.geometry?.dispose?.();
        obj.material?.dispose?.();
      });
      ribsOverlay = null;
    }
  }

  function makeOverlayLines(positions, color, hostNormals) {
    const geo = new THREE.BufferGeometry();
    const pairs = [];
    for (let i = 0; i < positions.length; i += 3) pairs.push(positions[i], positions[i + 1], positions[i + 2]);
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pairs, 3));
    if (hostNormals?.length === positions.length) {
      geo.setAttribute("hostNormal", new THREE.BufferAttribute(hostNormals, 3));
      geo.setAttribute("normal", new THREE.BufferAttribute(hostNormals.slice(), 3));
    }
    const lines = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.95,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      })
    );
    geo.computeBoundingSphere();
    lines.name = "ribsOverlayLine";
    lines.raycast = () => {};
    lines.renderOrder = 3;
    lines.frustumCulled = false;
    captureBaseGeometry(geo);
    return lines;
  }

  /** Host pick surface and curve-network overlay; never exported. */
  function syncRibsHelpers() {
    const hostGeo = morphParams.shape === "ribs" ? mesh?.geometry?.userData?.ribsHost : null;
    const overlay = morphParams.shape === "ribs" ? mesh?.geometry?.userData?.ribsOverlay : null;
    if (!hostGeo) {
      disposeRibsHelpers();
      return;
    }
    if (!ribsHostMesh) {
      ribsHostMesh = new THREE.Mesh(
        hostGeo,
        new THREE.MeshBasicMaterial({
          color: 0x8d96a0,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ribsHostMesh.name = "ribsHost";
      ribsHostMesh.renderOrder = 1;
      ribsHostMesh.frustumCulled = false;
    } else {
      ribsHostMesh.geometry = hostGeo;
    }
    if (ribsHostMesh.parent !== mesh) mesh.add(ribsHostMesh);
    if (!ribsHostMesh.geometry.userData.basePosition) captureBaseGeometry(ribsHostMesh.geometry);
    ribsHostMesh.visible = Boolean(morphParams.ribsShowHost) || Boolean(morphParams.ribsPlaceNodes);

    if (ribsOverlay) {
      ribsOverlay.removeFromParent();
      ribsOverlay.traverse((obj) => {
        obj.geometry?.dispose?.();
        obj.material?.dispose?.();
      });
      ribsOverlay = null;
    }
    if (overlay) {
      ribsOverlay = new THREE.Group();
      ribsOverlay.name = "ribsOverlay";
      ribsOverlay.raycast = () => {};
      ribsOverlay.frustumCulled = false;
      if (overlay.iso?.length) ribsOverlay.add(makeOverlayLines(overlay.iso, 0xd8dde6, overlay.isoNormal));
      if (overlay.agents?.length) ribsOverlay.add(makeOverlayLines(overlay.agents, 0x3ee0ff, overlay.agentsNormal));
      if (overlay.seams?.length) ribsOverlay.add(makeOverlayLines(overlay.seams, 0xffffff, overlay.seamsNormal));
      mesh.add(ribsOverlay);
      ribsOverlay.visible = Boolean(morphParams.ribsShowNetwork);
    }
  }

  const objLoader = new OBJLoader();
  const stlLoader = new STLLoader();
  const usdLoader = new USDLoader();
  /** @type {Map<string, { format: string, fileName: string, data: ArrayBuffer }>} */
  const importedSourceStore = new Map();

  function resolveModelAsset(modelFile, asset) {
    modelAssetCache.set(modelFile, {
      geometry: asset.geometry,
      materials: asset.materials.map((mat) => mat.clone()),
      textureSlots: asset.textureSlots,
    });
    return {
      geometry: fitModelGeometry(
        asset.geometry.clone(),
        morphParams.extent,
        morphParams.envelopeRadius
      ),
      materials: asset.materials.map((mat) => mat.clone()),
      textureSlots: asset.textureSlots,
    };
  }

  function loadModelRootFromUrl(url, format) {
    return new Promise((resolve, reject) => {
      const onLoaded = (root) => {
        const asset = extractModelAsset(root);
        if (!asset) {
          reject(new Error("No mesh in model file"));
          return;
        }
        resolve(asset);
      };

      if (format === "obj") {
        objLoader.load(url, onLoaded, undefined, reject);
        return;
      }

      if (format === "stl") {
        stlLoader.load(
          url,
          (geometry) => onLoaded(wrapStlGeometry(geometry)),
          undefined,
          reject
        );
        return;
      }

      if (format === "usdz") {
        usdLoader.load(
          url,
          onLoaded,
          undefined,
          (err) => reject(normalizeUsdzError(err))
        );
        return;
      }

      glbLoader.load(url, (gltf) => onLoaded(gltf.scene), undefined, reject);
    });
  }

  function normalizeUsdzError(err) {
    const msg = String(err?.message || err || "");
    if (
      /Cannot set properties of undefined/i.test(msg) ||
      /Invalid USDZ|Failed to parse root layer|USDC/i.test(msg)
    ) {
      return new Error(
        "Couldn’t load this USDZ (often binary USDC from Object Capture). Try exporting GLB from Blender, or use a newer Three.js USD loader."
      );
    }
    return err instanceof Error ? err : new Error(msg || "USDZ load failed");
  }

  /**
   * Prefer parsing from bytes (needed for reliable USDZ / USDC).
   */
  function loadModelRootFromBuffer(buffer, format) {
    return new Promise((resolve, reject) => {
      const onLoaded = (root) => {
        try {
          const asset = extractModelAsset(root);
          if (!asset) {
            reject(new Error("No mesh in model file"));
            return;
          }
          resolve(asset);
        } catch (err) {
          reject(err);
        }
      };

      try {
        if (format === "obj") {
          const text = new TextDecoder().decode(buffer);
          onLoaded(objLoader.parse(text));
          return;
        }

        if (format === "stl") {
          onLoaded(wrapStlGeometry(stlLoader.parse(buffer)));
          return;
        }

        if (format === "usdz") {
          // three ≥ 0.185: real USDC crate support. Geometry is sync; textures async.
          let group = null;
          let settled = false;
          const finish = (root) => {
            if (settled) return;
            settled = true;
            onLoaded(root);
          };
          group = usdLoader.parse(
            buffer,
            "",
            (g) => finish(g),
            (err) => {
              console.warn("[morph] USDZ texture load issue:", err);
              if (group) finish(group);
              else reject(normalizeUsdzError(err));
            }
          );
          if (!group) {
            reject(new Error("USDLoader returned empty"));
          }
          return;
        }

        glbLoader.parse(buffer, "", (gltf) => onLoaded(gltf.scene), reject);
      } catch (err) {
        reject(format === "usdz" ? normalizeUsdzError(err) : err);
      }
    });
  }

  function loadModelAsset(modelFile) {
    const cached = modelAssetCache.get(modelFile);
    if (cached) {
      return Promise.resolve({
        geometry: fitModelGeometry(
          cached.geometry.clone(),
          morphParams.extent,
          morphParams.envelopeRadius
        ),
        materials: cached.materials.map((mat) => mat.clone()),
        textureSlots: cached.textureSlots,
      });
    }

    const embedded = importedSourceStore.get(modelFile);
    if (embedded) {
      return loadModelRootFromBuffer(embedded.data, embedded.format).then((asset) =>
        resolveModelAsset(modelFile, asset)
      );
    }

    return loadModelRootFromUrl(`./glb/${modelFile}.glb`, "glb").then((asset) =>
      resolveModelAsset(modelFile, asset)
    );
  }

  function storeImportedSource(modelFile, { format, fileName, data }) {
    importedSourceStore.set(modelFile, {
      format,
      fileName,
      data,
    });
  }

  async function loadModelFromFile(file) {
    loading?.begin("model");
    try {
      const format = modelFileFormat(file);
      const baseName = sanitizeModelBaseName(file.name);
      const modelFile = `imported/${baseName}`;
      const data = await file.arrayBuffer();

      const asset = await loadModelRootFromBuffer(data, format);
      storeImportedSource(modelFile, {
        format,
        fileName: file.name || `${baseName}.${format}`,
        data,
      });
      return { modelFile, asset: resolveModelAsset(modelFile, asset) };
    } finally {
      loading?.end("model");
    }
  }

  /**
   * Embeddable payload for .organism save (imported models only).
   * @returns {{ format: string, fileName: string, encoding: string, data: string, modelFile: string } | null}
   */
  function getModelAssetForSave() {
    if (morphParams.shape !== "model") return null;
    const modelFile = morphParams.modelFile;
    if (!modelFile || !String(modelFile).startsWith("imported/")) return null;
    const stored = importedSourceStore.get(modelFile);
    if (!stored?.data) return null;
    return {
      modelFile,
      format: stored.format,
      fileName: stored.fileName,
      encoding: "base64",
      data: arrayBufferToBase64(stored.data),
    };
  }

  /**
   * Restore an embedded model from a .organism `modelAsset` block.
   * @returns {Promise<{ modelFile: string }>}
   */
  async function loadModelAssetFromOrganism(modelAsset) {
    if (!modelAsset?.data) {
      throw new Error("Organism modelAsset is missing data.");
    }
    const format = modelAsset.format || "glb";
    const fileName =
      modelAsset.fileName ||
      `${sanitizeModelBaseName(modelAsset.modelFile || "model")}.${format}`;
    const modelFile =
      modelAsset.modelFile ||
      `imported/${sanitizeModelBaseName(fileName)}`;
    const data =
      modelAsset.encoding === "base64"
        ? base64ToArrayBuffer(modelAsset.data)
        : modelAsset.data;

    storeImportedSource(modelFile, { format, fileName, data });
    // Drop stale geometry so rebuild pulls from the fresh source.
    modelAssetCache.delete(modelFile);
    await loadModelAsset(modelFile);
    return { modelFile };
  }

  async function rebuildGeometry(force = false) {
    const key = geometryConfigKey();
    if (!force && mesh && builtKey === key) return;
    const topologyKey = geometryTopologyKey();
    if (
      !force &&
      mesh &&
      morphParams.shape !== "model" &&
      builtTopologyKey === topologyKey &&
      applyLiveDeform(mesh, morphParams)
    ) {
      builtKey = key;
      syncGpuNoise(mesh, morphParams, noiseMix, morphParams.animateNoise ? elapsed : 0);
      return;
    }

    if (morphParams.shape === "model") {
      const id = ++loadId;
      const modelFile = morphParams.modelFile || "cosos/pututu";
      const needsLoad = !modelAssetCache.has(modelFile);
      if (needsLoad) loading?.begin("model");
      try {
        const { geometry, materials, textureSlots } = await loadModelAsset(modelFile);
        if (id !== loadId) return;
        activeModelTextureSlots = textureSlots;
        assignGeometry(geometry, materials);
        reconcileModelTextureAndWireframe();
        builtKey = key;
        builtTopologyKey = geometryTopologyKey();
      } catch (err) {
        if (id !== loadId) return;
        activeModelTextureSlots = null;
        activeModelUsesMultiMaterial = false;
        console.error("[morph] failed to load model", modelFile, err);
      } finally {
        if (needsLoad) loading?.end("model");
      }
      return;
    }

    activeModelTextureSlots = null;
    activeModelUsesMultiMaterial = false;

    if (morphParams.shape === "ribs") {
      const active = instanceById(loadedInstanceId);
      setRibsBuildContext({
        instanceId: loadedInstanceId,
        origin: active?.position ?? (mesh ? [mesh.position.x, mesh.position.y, mesh.position.z] : [0, 0, 0]),
      });
    }
    const geometry = createMorphGeometry(morphParams.shape, morphParams.extent, morphParams);
    assignGeometry(geometry);
    builtKey = key;
    builtTopologyKey = geometryTopologyKey();
  }

  function sceneLive() {
    return isExperimental() && sceneState.enabled;
  }

  function usingArray() {
    return sceneLive() && sceneState.mode === "array";
  }

  function usingCompose() {
    return sceneLive() && sceneState.mode === "compose";
  }

  function instanceById(id) {
    return sceneState.instances.find((item) => item.id === id) || null;
  }

  function disposeInstanceTexture(id) {
    const entry = instanceTextures.get(id);
    if (!entry) return;
    entry.texture?.dispose();
    instanceTextures.delete(id);
  }

  function cloneLiveTexture() {
    if (!customTexture) return null;
    const clone = customTexture.clone();
    clone.colorSpace = customTexture.colorSpace;
    clone.needsUpdate = true;
    return clone;
  }

  function commitActiveInstance() {
    if (activating) return;
    if (sceneState.mode !== "compose") return;
    const inst = instanceById(loadedInstanceId);
    if (!inst) return;
    inst.params = snapshotMorphParams(frameBaseParams || morphParams);
    inst.modulation = modulationSystem.serializeOrganismModulators();
    if (mesh) inst.position = [mesh.position.x, mesh.position.y, mesh.position.z];
    if (morphParams.customTextureEnabled && customTextureSource && customTexture) {
      inst.textureSerial = customTextureSource.serial;
      const prev = instanceTextures.get(inst.id);
      if (!prev || prev.serial !== customTextureSource.serial) {
        prev?.texture?.dispose();
        const texture = cloneLiveTexture();
        applyCustomTextureSettings(texture, inst.params);
        instanceTextures.set(inst.id, {
          serial: customTextureSource.serial,
          source: customTextureSource,
          texture,
        });
      } else if (prev.texture) {
        applyCustomTextureSettings(prev.texture, inst.params);
        prev.source = customTextureSource;
      }
    } else {
      inst.textureSerial = 0;
      disposeInstanceTexture(inst.id);
    }
  }

  function textureEntryFor(inst) {
    return instanceTextures.get(inst?.id) || null;
  }

  async function decodeTexture(source) {
    const blob = new Blob([source.data], { type: source.mime || "application/octet-stream" });
    const objectUrl = URL.createObjectURL(blob);
    try {
      const texture = await new Promise((resolve, reject) => {
        textureLoader.load(objectUrl, resolve, undefined, reject);
      });
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
      return texture;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function loadCustomTextureFromSource(source) {
    if (customTexture) {
      customTexture.dispose();
      customTexture = null;
    }
    if (customTextureObjectUrl) {
      URL.revokeObjectURL(customTextureObjectUrl);
      customTextureObjectUrl = null;
    }
    customTextureSource = source;
    const texture = await decodeTexture(source);
    applyCustomTextureSettings(texture);
    customTexture = texture;
    morphParams.customTextureEnabled = true;
    morphParams.customTextureFileName = source.fileName || "";
    if (mesh) applyMaterialState(mesh.material);
    return texture;
  }

  async function adoptInstanceTexture(inst) {
    const entry = textureEntryFor(inst);
    if (!inst?.params?.customTextureEnabled || !entry?.source?.data) {
      if (customTexture || morphParams.customTextureEnabled) clearCustomTexture();
      return;
    }
    if (customTextureSource?.serial === entry.serial && customTexture) {
      applyCustomTextureSettings(customTexture, inst.params);
      if (mesh) applyMaterialState(mesh.material);
      return;
    }
    await loadCustomTextureFromSource(entry.source);
  }

  function resetInstanceTextures() {
    for (const id of instanceTextures.keys()) disposeInstanceTexture(id);
  }

  async function prepareInstanceTextures() {
    const jobs = [];
    for (const [id, entry] of instanceTextures) {
      if (entry.texture || !entry.source?.data) continue;
      jobs.push(
        decodeTexture(entry.source).then((texture) => {
          const inst = instanceById(id);
          applyCustomTextureSettings(texture, inst?.params || morphParams);
          entry.texture = texture;
        })
      );
    }
    await Promise.all(jobs);
    if (!customTexture || !customTextureSource) return;
    for (const inst of sceneState.instances) {
      if (inst.id === loadedInstanceId) continue;
      if (!inst.params?.customTextureEnabled) continue;
      if (instanceTextures.has(inst.id)) continue;
      const source = {
        ...customTextureSource,
        data: customTextureSource.data.slice(0),
        serial: ++textureSerial,
      };
      const texture = cloneLiveTexture();
      if (!texture) continue;
      applyCustomTextureSettings(texture, inst.params);
      inst.textureSerial = source.serial;
      instanceTextures.set(inst.id, { serial: source.serial, source, texture });
    }
    const active = instanceById(loadedInstanceId);
    if (active && !instanceTextures.has(active.id) && morphParams.customTextureEnabled) {
      commitActiveInstance();
    }
  }

  function attachInstanceTextures(scene) {
    if (!scene?.instances) return;
    for (const inst of scene.instances) {
      const entry = instanceTextures.get(inst.id);
      if (!entry?.source?.data) continue;
      inst.texture = {
        format: entry.source.format,
        fileName: entry.source.fileName,
        mime: entry.source.mime,
        encoding: "base64",
        serial: entry.serial,
        data: arrayBufferToBase64(entry.source.data),
      };
    }
  }

  function hydrateInstanceTextures(scene) {
    resetInstanceTextures();
    if (!scene?.instances) return;
    for (const raw of scene.instances) {
      if (!raw?.id || !raw.texture?.data) continue;
      const data =
        raw.texture.encoding === "base64" ? base64ToArrayBuffer(raw.texture.data) : raw.texture.data;
      const serial = Number(raw.texture.serial) || ++textureSerial;
      if (serial > textureSerial) textureSerial = serial;
      instanceTextures.set(raw.id, {
        serial,
        source: {
          format: raw.texture.format || "image",
          fileName: raw.texture.fileName || "image",
          mime: raw.texture.mime || "application/octet-stream",
          data,
          serial,
        },
        texture: null,
      });
    }
  }

  function applySnapshot(params) {
    const source = params || {};
    for (const key of MORPH_PARAM_KEYS) {
      morphParams[key] =
        source[key] !== undefined ? source[key] : DEFAULT_MORPH_PARAMS[key];
    }
    clampMorphParams();
  }

  function ensureComposeInstances() {
    clampSceneState();
    if (!sceneState.instances.length) {
      const inst = createSceneInstance({
        name: "organism 1",
        position: [0, 0, 0],
        params: morphParams,
      });
      inst.modulation = modulationSystem.serializeOrganismModulators();
      sceneState.instances.push(inst);
      sceneState.activeId = inst.id;
      loadedInstanceId = inst.id;
      return;
    }
    if (!instanceById(sceneState.activeId)) {
      sceneState.activeId = sceneState.instances[0].id;
    }
    if (!instanceById(loadedInstanceId)) {
      loadedInstanceId = sceneState.activeId;
    }
  }

  function mergedParams(params) {
    return { ...DEFAULT_MORPH_PARAMS, ...params };
  }

  function displayedParams(inst) {
    const params = mergedParams(inst?.params);
    const modulators = inst?.modulation?.modulators;
    if (modulators?.length) {
      const shape = params.shape;
      modulationSystem.applyListedModulators(params, modulators, (category, key) =>
        resolveModParam(category, key, shape)
      );
    }
    return params;
  }

  function adoptInstanceModulation(inst) {
    modulationSystem.setOrganismModulators(inst?.modulation?.modulators || []);
    modulationListener?.();
  }

  function presentSideMesh(obj, inst, delta) {
    const params = displayedParams(inst);
    const key = instanceGeometryKey(params);
    const topologyKey = geometryTopologyKey(params);
    const flowingMssg =
      params.shape === "mssg" && (params.mssgFlow ?? 0) > 0 && !params.mssgStill;
    if (obj.userData.key !== key || !obj.geometry || flowingMssg) {
      const liveOnly =
        obj.geometry &&
        obj.userData.topologyKey === topologyKey &&
        !flowingMssg &&
        applyLiveDeform(obj, params);
      if (!liveOnly) {
        const previous = obj.geometry;
        const geometry = geometryForParams(params, inst);
        ensureGeometryUVs(geometry);
        prepareBaseGeometry(geometry);
        obj.geometry = geometry;
        if (previous && previous !== geometry) previous.dispose();
        obj.userData.noiseMix = params.noiseEnabled ? 1 : 0;
        if (!obj.material) {
          const cached = params.shape === "model" ? modelAssetCache.get(params.modelFile || "") : null;
          obj.material = cached?.materials?.length
            ? cached.materials.map((mat) => mat.clone())
            : new THREE.MeshPhysicalMaterial();
        }
      }
      obj.userData.key = key;
      obj.userData.topologyKey = topologyKey;
    }
    const target = params.noiseEnabled ? 1 : 0;
    obj.userData.noiseMix = THREE.MathUtils.damp(
      obj.userData.noiseMix ?? target,
      target,
      params.noiseMorphSpeed ?? 1,
      delta
    );
    if (!obj.geometry.userData.basePosition) prepareBaseGeometry(obj.geometry);
    const time = params.animateNoise ? elapsed : 0;
    const entry = textureEntryFor(inst);
    const modelSlots =
      params.shape === "model" ? modelAssetCache.get(params.modelFile || "")?.textureSlots : null;
    applyMaterialState(obj.material, params, entry?.texture || null, modelSlots || null);
    syncGpuNoise(obj, params, obj.userData.noiseMix, time);
    obj.rotation.set(params.rotationX || 0, params.rotationY || 0, params.rotationZ || 0);
  }

  function instanceGeometryKey(params) {
    const merged = mergedParams(params);
    let key = GEOMETRY_PARAM_KEYS.map((k) => serializeGeometryParam(merged[k])).join("|");
    if (merged.shape === "ribs" && merged.ribsUseInstances) {
      key +=
        "|" +
        sceneState.instances.map((inst) => `${inst.id}:${inst.position.join(",")}`).join(";");
    }
    return key;
  }

  function geometryForParams(params, inst = null) {
    const merged = mergedParams(params);
    if (merged.shape === "model") {
      const cached = modelAssetCache.get(merged.modelFile || morphParams.modelFile);
      if (cached?.geometry) {
        return fitModelGeometry(
          cached.geometry.clone(),
          merged.extent,
          merged.envelopeRadius
        );
      }
    }
    if (merged.shape === "lenia") {
      return createLeniaGeometry(merged.extent, merged);
    }
    if (merged.shape === "ribs") {
      setRibsBuildContext({
        instanceId: inst?.id ?? sceneState.activeId,
        origin: inst?.position ?? [0, 0, 0],
      });
    }
    return createMorphGeometry(merged.shape, merged.extent, merged);
  }

  function clearArrayCopies() {
    while (arrayCopies.length) scene.remove(arrayCopies.pop());
  }

  function disposeMaterialTree(material) {
    const mats = Array.isArray(material) ? material : [material];
    for (const mat of mats) {
      if (!mat) continue;
      mat.userData?.glassNormal?.dispose();
      mat.dispose();
    }
  }

  function disposeRibsHostOn(obj) {
    const host = obj?.getObjectByName?.("ribsHost");
    if (host) {
      host.removeFromParent();
      host.material?.dispose?.();
    }
    obj?.geometry?.userData?.ribsHost?.dispose?.();
  }

  function attachRibsHost(obj, params) {
    const hostGeo = params?.shape === "ribs" ? obj?.geometry?.userData?.ribsHost : null;
    let host = obj?.getObjectByName?.("ribsHost");
    if (!hostGeo) {
      if (host) {
        host.removeFromParent();
        host.material?.dispose?.();
      }
      return;
    }
    if (!host) {
      host = new THREE.Mesh(
        hostGeo,
        new THREE.MeshBasicMaterial({
          color: 0x8d96a0,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      host.name = "ribsHost";
      host.renderOrder = 1;
      host.frustumCulled = false;
      host.raycast = () => {};
      obj.add(host);
    } else {
      host.geometry = hostGeo;
    }
    host.visible = Boolean(params.ribsShowHost) || Boolean(params.ribsPlaceNodes);
  }

  function clearSideMeshes() {
    for (const obj of sideMeshes.values()) {
      scene.remove(obj);
      disposeRibsHostOn(obj);
      obj.geometry?.dispose();
      disposeMaterialTree(obj.material);
    }
    sideMeshes.clear();
  }

  function refreshSideMeshes() {
    if (!usingCompose()) {
      clearSideMeshes();
      return;
    }
    const keep = new Set();
    for (const inst of sceneState.instances) {
      if (inst.id === loadedInstanceId) {
        const stale = sideMeshes.get(inst.id);
        if (stale) {
          scene.remove(stale);
          stale.geometry?.dispose();
          disposeMaterialTree(stale.material);
          sideMeshes.delete(inst.id);
        }
        continue;
      }
      keep.add(inst.id);
      const merged = displayedParams(inst);
      const key = instanceGeometryKey(merged);
      let obj = sideMeshes.get(inst.id);
      const topologyKey = geometryTopologyKey(merged);
      if (!obj) {
        const geometry = geometryForParams(merged, inst);
        ensureGeometryUVs(geometry);
        prepareBaseGeometry(geometry);
        const cached = merged.shape === "model" ? modelAssetCache.get(merged.modelFile || "") : null;
        const materials = cached?.materials?.length
          ? cached.materials.map((mat) => mat.clone())
          : new THREE.MeshPhysicalMaterial();
        obj = new THREE.Mesh(geometry, materials);
        obj.userData.instanceId = inst.id;
        obj.userData.key = key;
        obj.userData.topologyKey = topologyKey;
        obj.userData.musgoOrganism = true;
        scene.add(obj);
        sideMeshes.set(inst.id, obj);
      } else if (obj.userData.key !== key) {
        const liveOnly =
          obj.userData.topologyKey === topologyKey && applyLiveDeform(obj, merged);
        if (!liveOnly) {
          const geometry = geometryForParams(merged, inst);
          ensureGeometryUVs(geometry);
          prepareBaseGeometry(geometry);
          obj.geometry?.dispose();
          obj.geometry = geometry;
        }
        obj.userData.key = key;
        obj.userData.topologyKey = topologyKey;
      }
      const entry = textureEntryFor(inst);
      const modelSlots =
        merged.shape === "model" ? modelAssetCache.get(merged.modelFile || "")?.textureSlots : null;
      applyMaterialState(obj.material, merged, entry?.texture || null, modelSlots || null);
      attachRibsHost(obj, merged);
      obj.position.set(inst.position[0], inst.position[1], inst.position[2]);
      obj.rotation.set(merged.rotationX || 0, merged.rotationY || 0, merged.rotationZ || 0);
      obj.scale.set(1, 1, 1);
      obj.visible = true;
    }
    for (const [id, obj] of sideMeshes) {
      if (keep.has(id)) continue;
      scene.remove(obj);
      disposeRibsHostOn(obj);
      obj.geometry?.dispose();
      disposeMaterialTree(obj.material);
      sideMeshes.delete(id);
    }
  }

  function arrayLayoutSignature() {
    return `${sceneState.layout}|${sceneState.count}|${sceneState.proximity}|${sceneState.range}`;
  }

  function refreshArrayCopies() {
    if (!usingArray() || !mesh) {
      clearArrayCopies();
      arrayPlacement = null;
      return;
    }
    clampSceneState();
    const signature = arrayLayoutSignature();
    if (signature !== arrayLayoutKey) {
      arrayLayoutKey = signature;
      arrayPlacement = null;
    }
    const positions = layoutCopyPositions(sceneState);
    const extras = Math.max(0, positions.length - 1);
    while (arrayCopies.length < extras) {
      const copy = new THREE.Mesh(mesh.geometry, mesh.material);
      copy.userData.musgoOrganism = true;
      scene.add(copy);
      arrayCopies.push(copy);
    }
    while (arrayCopies.length > extras) scene.remove(arrayCopies.pop());
    if (selectedCopyIndex > extras) selectedCopyIndex = 0;
    const scale = sceneState.scale;
    const place = (obj, pos, index) => {
      const parked = arrayPlacement?.[index];
      const at = parked || pos;
      if (!(gizmoDragging && transformControl?.object === obj)) {
        obj.position.set(at[0], at[1], at[2]);
      }
      obj.rotation.set(morphParams.rotationX, morphParams.rotationY, morphParams.rotationZ);
      obj.scale.set(scale, scale, scale);
      obj.visible = true;
      obj.geometry = mesh.geometry;
      obj.material = mesh.material;
      obj.userData.musgoOrganism = true;
      obj.userData.copyIndex = index;
    };
    place(mesh, positions[0] || [0, 0, 0], 0);
    arrayCopies.forEach((copy, index) => {
      place(copy, positions[index + 1], index + 1);
      attachRibsHost(copy, morphParams);
    });
  }

  function moveTarget() {
    if (!selectionActive || !sceneLive() || !mesh) return null;
    if (usingCompose()) return mesh;
    if (usingArray()) {
      if (selectedCopyIndex <= 0) return mesh;
      return arrayCopies[selectedCopyIndex - 1] || mesh;
    }
    return null;
  }

  function syncSelectionHelper() {
    if (!selectionHelper) return;
    const target = moveTarget();
    if (!target) {
      selectionHelper.visible = false;
      return;
    }
    selectionHelper.setFromObject(target);
    selectionHelper.visible = true;
  }

  function syncGizmo() {
    syncOutliner();
    if (!transformControl) return;
    const blocked = Boolean(sculptGate?.isVisible?.() && sculptGate?.isSculpting?.());
    const target = moveTarget();
    const allow = moveEnabled && !!target && !blocked;
    const helper = transformControl.getHelper();
    helper.visible = allow;
    transformControl.enabled = allow;
    if (allow) {
      if (transformControl.object !== target) transformControl.attach(target);
    } else if (transformControl.object) {
      transformControl.detach();
    }
    syncSelectionHelper();
  }

  let moveListener = null;

  function setMoveEnabled(on) {
    moveEnabled = Boolean(on) && sceneLive();
    moveListener?.(moveEnabled);
    syncGizmo();
  }

  function autoOrganismName(shape, seen) {
    const base = SHAPE_LABELS[shape] || shape || "organism";
    const count = seen.get(base) || 0;
    seen.set(base, count + 1);
    return count ? `${base}.${String(count).padStart(3, "0")}` : base;
  }

  function composeDisplayName(inst, seen) {
    if (inst?.nameCustom && inst.name) return inst.name;
    const shape = inst?.id === loadedInstanceId ? morphParams.shape : inst?.params?.shape;
    return autoOrganismName(shape, seen);
  }

  function copyDisplayName(index, seen) {
    const custom = sceneState.copyNames?.[index];
    if (typeof custom === "string" && custom.trim()) return custom.trim();
    return autoOrganismName(morphParams.shape, seen);
  }

  function composeNameMap() {
    const seen = new Map();
    const names = new Map();
    for (const inst of sceneState.instances) {
      names.set(inst.id, composeDisplayName(inst, seen));
    }
    return names;
  }

  function outlinerSignature() {
    if (!sceneLive()) return "off";
    const move = moveEnabled ? 1 : 0;
    const selected = selectionActive ? 1 : 0;
    if (usingArray()) {
      const names = (sceneState.copyNames || []).join("\u001f");
      return `array|${morphParams.shape}|${sceneState.count}|${selectedCopyIndex}|${selected}|${move}|${names}`;
    }
    const seen = new Map();
    const rows = sceneState.instances
      .map((inst) => {
        const shape = inst.id === loadedInstanceId ? morphParams.shape : inst.params?.shape;
        return `${inst.id}:${shape || ""}:${inst.textureSerial || 0}:${composeDisplayName(inst, seen)}`;
      })
      .join(",");
    return `compose|${rows}|${loadedInstanceId || ""}|${selected}|${move}`;
  }

  function syncOutliner() {
    const key = outlinerSignature();
    if (key === outlinerKey) return;
    outlinerKey = key;
    outlinerListener?.();
  }

  function getOutlinerState() {
    if (!sceneLive()) return { visible: false, items: [] };
    if (usingArray()) {
      const seen = new Map();
      return {
        visible: true,
        items: Array.from({ length: sceneState.count }, (_, index) => {
          const selected = selectionActive && index === selectedCopyIndex;
          return {
            key: `copy:${index}`,
            shape: morphParams.shape,
            name: copyDisplayName(index, seen),
            selected,
            moving: moveEnabled && selected,
          };
        }),
      };
    }
    const names = composeNameMap();
    return {
      visible: true,
      items: sceneState.instances.map((inst) => {
        const selected = selectionActive && inst.id === (loadedInstanceId || sceneState.activeId);
        return {
          key: inst.id,
          shape: inst.id === loadedInstanceId ? morphParams.shape : inst.params?.shape,
          name: names.get(inst.id),
          selected,
          moving: moveEnabled && selected,
        };
      }),
    };
  }

  function selectOutlinerKey(key) {
    if (typeof key !== "string" || !sceneLive()) return;
    selectionActive = true;
    if (key.startsWith("copy:")) {
      if (!usingArray()) return;
      const index = Number(key.slice(5));
      if (!Number.isInteger(index) || index < 0 || index >= sceneState.count) return;
      selectedCopyIndex = index;
      syncGizmo();
      return;
    }
    void activateInstance(key);
  }

  function renameOutlinerKey(key, name) {
    const next = String(name || "").trim().slice(0, 80);
    if (!next || typeof key !== "string" || !sceneLive()) return;
    if (key.startsWith("copy:")) {
      if (!usingArray()) return;
      const index = Number(key.slice(5));
      if (!Number.isInteger(index) || index < 0 || index >= sceneState.count) return;
      if (!Array.isArray(sceneState.copyNames)) sceneState.copyNames = [];
      sceneState.copyNames[index] = next;
    } else {
      const inst = instanceById(key);
      if (!inst) return;
      inst.name = next;
      inst.nameCustom = true;
    }
    outlinerKey = "";
    syncOutliner();
    syncOrganismDirty();
  }

  function deleteOutlinerKey(key) {
    if (typeof key !== "string" || !sceneLive()) return false;
    if (key.startsWith("copy:")) {
      if (!usingArray() || sceneState.count <= 1) return false;
      const index = Number(key.slice(5));
      if (!Number.isInteger(index) || index < 0 || index >= sceneState.count) return false;
      if (Array.isArray(sceneState.copyNames)) sceneState.copyNames.splice(index, 1);
      sceneState.count -= 1;
      if (selectedCopyIndex > index) selectedCopyIndex -= 1;
      else if (selectedCopyIndex === index) {
        selectedCopyIndex = Math.min(index, sceneState.count - 1);
      }
      selectionActive = true;
      updateTransform();
      onSceneChange?.();
      syncOrganismDirty();
      return true;
    }
    if (sceneState.instances.length <= 1) return false;
    const index = sceneState.instances.findIndex((item) => item.id === key);
    if (index < 0) return false;
    const next = sceneState.instances[index === 0 ? 1 : index - 1];
    disposeInstanceTexture(key);
    const side = sideMeshes.get(key);
    if (side) {
      scene.remove(side);
      side.geometry?.dispose();
      disposeMaterialTree(side.material);
      sideMeshes.delete(key);
    }
    const removingLive = key === loadedInstanceId;
    sceneState.instances.splice(index, 1);
    if (removingLive) {
      void loadInstance(next);
      return true;
    }
    if (sceneState.activeId === key) sceneState.activeId = loadedInstanceId;
    outlinerKey = "";
    updateTransform();
    onSceneChange?.();
    syncOrganismDirty();
    return true;
  }

  function toggleMoveForKey(key) {
    if (typeof key !== "string" || !sceneLive()) return;
    const item = getOutlinerState().items.find((row) => row.key === key);
    const turnOff = Boolean(item?.moving);
    selectOutlinerKey(key);
    setMoveEnabled(!turnOff);
  }

  function deselectScene() {
    if (!selectionActive) return;
    if (usingCompose()) commitActiveInstance();
    selectionActive = false;
    syncGizmo();
  }

  function updateTransform() {
    if (!mesh) return;
    if (usingCompose() && !activating) commitActiveInstance();
    const array = usingArray();
    const compose = usingCompose();
    if (composeWasLive && !compose) commitActiveInstance();
    composeWasLive = compose;
    if (array) {
      clearSideMeshes();
      refreshArrayCopies();
    } else if (compose) {
      clearArrayCopies();
      ensureComposeInstances();
      const inst = instanceById(loadedInstanceId);
      if (!gizmoDragging && inst?.position) {
        mesh.position.set(inst.position[0], inst.position[1], inst.position[2]);
      }
      mesh.rotation.set(morphParams.rotationX, morphParams.rotationY, morphParams.rotationZ);
      mesh.scale.set(1, 1, 1);
      mesh.userData.instanceId = loadedInstanceId;
      mesh.userData.musgoOrganism = true;
      mesh.visible = true;
      refreshSideMeshes();
    } else {
      clearArrayCopies();
      clearSideMeshes();
      mesh.position.set(0, 0, 0);
      mesh.rotation.set(morphParams.rotationX, morphParams.rotationY, morphParams.rotationZ);
      mesh.scale.set(1, 1, 1);
      mesh.visible = true;
    }
    syncGizmo();
  }

  let composeWasLive = false;
  let activating = false;
  async function loadInstance(inst) {
    if (!inst) return;
    activating = true;
    selectionActive = true;
    try {
      sceneState.activeId = inst.id;
      loadedInstanceId = inst.id;
      applySnapshot(inst.params);
      adoptInstanceModulation(inst);
      await adoptInstanceTexture(inst);
      builtKey = null;
      builtTopologyKey = null;
      await rebuildGeometry(true);
      if (mesh && inst.position) {
        mesh.position.set(inst.position[0], inst.position[1], inst.position[2]);
      }
      updateTransform();
      onSceneChange?.();
      syncOrganismDirty();
    } finally {
      activating = false;
      commitActiveInstance();
    }
  }

  async function activateInstance(id) {
    if (!usingCompose() || !id || activating) return;
    ensureComposeInstances();
    if (id === loadedInstanceId) {
      selectionActive = true;
      sceneState.activeId = id;
      updateTransform();
      return;
    }
    const inst = instanceById(id);
    if (!inst) return;
    commitActiveInstance();
    await loadInstance(inst);
  }

  function addComposeInstance() {
    if (!isExperimental()) return null;
    sceneState.enabled = true;
    sceneState.mode = "compose";
    ensureComposeInstances();
    commitActiveInstance();
    const index = sceneState.instances.length;
    const inst = createSceneInstance({
      name: `organism ${index + 1}`,
      position: [index * 1.75, 0, 0],
      params: morphParams,
    });
    if (morphParams.customTextureEnabled && customTextureSource && customTexture) {
      const source = {
        ...customTextureSource,
        data: customTextureSource.data.slice(0),
        serial: ++textureSerial,
      };
      const live = cloneLiveTexture();
      const cached = cloneLiveTexture();
      if (live && cached) {
        applyCustomTextureSettings(live, inst.params);
        applyCustomTextureSettings(cached, inst.params);
        inst.textureSerial = source.serial;
        instanceTextures.set(inst.id, { serial: source.serial, source, texture: cached });
        const previousLive = customTexture;
        customTextureSource = source;
        customTexture = live;
        previousLive.dispose();
      }
    }
    sceneState.instances.push(inst);
    sceneState.activeId = inst.id;
    loadedInstanceId = inst.id;
    if (mesh) mesh.position.set(inst.position[0], inst.position[1], inst.position[2]);
    updateTransform();
    onSceneChange?.();
    syncOrganismDirty();
    return inst;
  }

  function userDataOf(object, key) {
    let obj = object;
    while (obj) {
      if (obj.userData && obj.userData[key] != null) return obj.userData[key];
      obj = obj.parent;
    }
    return null;
  }

  function organismMeshes() {
    const list = [];
    if (mesh) list.push(mesh);
    list.push(...arrayCopies);
    for (const obj of sideMeshes.values()) list.push(obj);
    return list;
  }

  function gizmoBlocks(organismHit) {
    if (!moveEnabled || !transformControl?.enabled) return false;
    const helper = transformControl.getHelper();
    if (!helper.visible) return false;
    const hits = raycaster.intersectObject(helper, true).filter((hit) => {
      let obj = hit.object;
      while (obj && obj !== helper) {
        if (!obj.visible) return false;
        obj = obj.parent;
      }
      return true;
    });
    if (!hits.length) return false;
    if (!organismHit) return true;
    return hits[0].distance <= organismHit.distance;
  }

  function withCpuPickGeometry(fn) {
    bakeCpuNoise(mesh, morphParams, noiseMix, morphParams.animateNoise ? elapsed : 0);
    for (const [id, obj] of sideMeshes) {
      const inst = instanceById(id);
      if (!inst) continue;
      const params = displayedParams(inst);
      bakeCpuNoise(
        obj,
        params,
        obj.userData.noiseMix ?? (params.noiseEnabled ? 1 : 0),
        params.animateNoise ? elapsed : 0
      );
    }
    try {
      return fn();
    } finally {
      syncGpuNoise(mesh, morphParams, noiseMix, morphParams.animateNoise ? elapsed : 0);
      for (const [id, obj] of sideMeshes) {
        const inst = instanceById(id);
        if (!inst) continue;
        const params = displayedParams(inst);
        syncGpuNoise(
          obj,
          params,
          obj.userData.noiseMix ?? (params.noiseEnabled ? 1 : 0),
          params.animateNoise ? elapsed : 0
        );
      }
    }
  }

  function pickAt(event) {
    if (!sceneLive() || !camera || !domElement || !mesh) return null;
    const rect = domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = withCpuPickGeometry(
      () => raycaster.intersectObjects(organismMeshes(), true)[0] || null
    );
    if (gizmoBlocks(hit)) return { type: "gizmo" };
    if (!hit) return null;
    if (usingCompose()) {
      const id = userDataOf(hit.object, "instanceId");
      return id ? { type: "instance", id } : null;
    }
    if (usingArray()) {
      const index = userDataOf(hit.object, "copyIndex");
      return Number.isInteger(index) ? { type: "copy", index } : null;
    }
    return null;
  }

  let pickPointer = null;

  function onScenePointerDown(event) {
    pickPointer = null;
    if (!camera || !domElement || !mesh) return;
    if (event.button !== 0 || event.target !== domElement) return;
    if (sculptGate?.isVisible?.() && sculptGate?.isSculpting?.()) return;
    const placingRibs = morphParams.shape === "ribs" && morphParams.ribsPlaceNodes;
    if (!sceneLive() && !placingRibs) return;
    pickPointer = {
      x: event.clientX,
      y: event.clientY,
      pick: sceneLive() ? pickAt(event) : null,
    };
  }

  function hitBelongsToActiveMesh(object) {
    let obj = object;
    while (obj) {
      if (obj === mesh) return true;
      obj = obj.parent;
    }
    return false;
  }

  function tryPlaceRibsNode(event) {
    if (morphParams.shape !== "ribs" || !morphParams.ribsPlaceNodes) return false;
    if (!mesh || !camera || !domElement) return false;
    const rect = domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const targets = [];
    if (ribsHostMesh) targets.push(ribsHostMesh);
    targets.push(mesh);
    const hit = withCpuPickGeometry(() =>
      raycaster.intersectObjects(targets, true).find((item) => hitBelongsToActiveMesh(item.object))
    );
    if (!hit) return false;
    const local = mesh.worldToLocal(hit.point.clone());
    const host = mesh.geometry?.userData?.ribsHost;
    const point = host
      ? projectPointToHost(host, [local.x, local.y, local.z])
      : [local.x, local.y, local.z];
    if (event.shiftKey) {
      removeNearestRibNode(morphParams, point, Math.max(0.2, morphParams.extent * 0.12));
    } else {
      addRibNode(
        morphParams,
        point,
        mesh.geometry?.userData?.ribsSupports ?? []
      );
    }
    void rebuildGeometry(true);
    syncOrganismDirty();
    return true;
  }

  function onScenePointerUp(event) {
    const start = pickPointer;
    pickPointer = null;
    if (!start || gizmoDragging || event.button !== 0) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (dx * dx + dy * dy > 36) return;
    if (tryPlaceRibsNode(event)) return;
    const pick = start.pick;
    if (!pick) {
      deselectScene();
      return;
    }
    if (pick.type === "gizmo") return;
    selectionActive = true;
    if (pick.type === "copy") {
      selectedCopyIndex = pick.index;
      syncGizmo();
      return;
    }
    if (pick.type === "instance" && pick.id !== loadedInstanceId) {
      void activateInstance(pick.id);
      return;
    }
    syncGizmo();
  }

  let transformControl = null;
  let selectionHelper = null;
  if (!outputSurface && camera && domElement) {
    selectionHelper = new THREE.BoxHelper(new THREE.Object3D(), 0x9fd4ff);
    selectionHelper.visible = false;
    selectionHelper.raycast = () => {};
    scene.add(selectionHelper);
    transformControl = new TransformControls(camera, domElement);
    transformControl.setMode("translate");
    transformControl.enabled = false;
    scene.add(transformControl.getHelper());
    transformControl.getHelper().visible = false;
    transformControl.addEventListener("dragging-changed", (event) => {
      gizmoDragging = Boolean(event.value);
      if (controls) controls.enabled = !event.value;
      if (!event.value && usingCompose()) {
        commitActiveInstance();
        syncOrganismDirty();
      }
    });
    transformControl.addEventListener("objectChange", () => {
      const obj = transformControl.object;
      if (!obj) return;
      if (usingCompose()) {
        const inst = instanceById(loadedInstanceId);
        if (!inst || obj !== mesh) return;
        inst.position = [mesh.position.x, mesh.position.y, mesh.position.z];
        return;
      }
      if (!usingArray()) return;
      const index = obj.userData?.copyIndex;
      if (!Number.isInteger(index)) return;
      const laid = layoutCopyPositions(sceneState);
      if (!arrayPlacement || arrayPlacement.length !== laid.length) {
        arrayPlacement = laid.map((p) => [p[0], p[1], p[2]]);
      }
      arrayPlacement[index] = [obj.position.x, obj.position.y, obj.position.z];
    });
    domElement.addEventListener("pointerdown", onScenePointerDown);
    window.addEventListener("pointerup", onScenePointerUp);
  }

  setOrganismSceneHooks({
    commitActive: commitActiveInstance,
    attachTextures: attachInstanceTextures,
    hydrateTextures: hydrateInstanceTextures,
    resetTextures: resetInstanceTextures,
  });

  function disposeMesh() {
    clearArrayCopies();
    clearSideMeshes();
    if (!mesh) return;
    disposeRibsHelpers();
    scene.remove(mesh);
    mesh.geometry.userData.ribsHost?.dispose?.();
    mesh.geometry.dispose();
    disposeMeshMaterials(mesh);
    mesh = null;
    builtKey = null;
    builtTopologyKey = null;
  }

  function dispose() {
    domElement?.removeEventListener("pointerdown", onScenePointerDown);
    window.removeEventListener("pointerup", onScenePointerUp);
    if (selectionHelper) {
      scene.remove(selectionHelper);
      selectionHelper.geometry?.dispose();
      selectionHelper.material?.dispose?.();
      selectionHelper = null;
    }
    if (transformControl) {
      transformControl.detach();
      scene.remove(transformControl.getHelper());
      transformControl.dispose?.();
      transformControl = null;
    }
    disposeMesh();
    resetInstanceTextures();
    disposeCustomTexture();
    normalMapTexture.dispose();
  }

  async function sync() {
    await rebuildGeometry();
    if (!mesh) return;
    mesh.visible = true;
    applyMaterialState(mesh.material);
    noiseMix = morphParams.noiseEnabled ? 1 : 0;
    if (!mesh.geometry.userData.basePosition) prepareBaseGeometry(mesh.geometry);
    syncGpuNoise(
      mesh,
      morphParams,
      noiseMix,
      morphParams.animateNoise ? elapsed : 0
    );
    updateTransform();
  }

  /**
   * Synchronous live update for the modulation render loop.
   * Rebuilds parametric geometry immediately; models rebuild async.
   */
  function applyLiveState() {
    if (morphParams.shape === "model") {
      void rebuildGeometry();
    } else {
      const key = geometryConfigKey();
      const topologyKey = geometryTopologyKey();
      if (!mesh || builtTopologyKey !== topologyKey) {
        if (morphParams.shape === "ribs") {
          const active = instanceById(loadedInstanceId);
          setRibsBuildContext({
            instanceId: loadedInstanceId,
            origin: active?.position ?? (mesh ? [mesh.position.x, mesh.position.y, mesh.position.z] : [0, 0, 0]),
          });
        }
        const geometry = createMorphGeometry(
          morphParams.shape,
          morphParams.extent,
          morphParams
        );
        if (morphParams.shape === "mssg" || morphParams.shape === "ribs") {
          swapLiveGeometry(geometry);
          liveRemeshedThisFrame = true;
        } else {
          assignGeometry(geometry);
        }
        builtKey = key;
        builtTopologyKey = topologyKey;
      } else if (builtKey !== key) {
        if (applyLiveDeform(mesh, morphParams)) {
          builtKey = key;
        } else {
          const geometry = createMorphGeometry(
            morphParams.shape,
            morphParams.extent,
            morphParams
          );
          assignGeometry(geometry);
          builtKey = key;
          builtTopologyKey = topologyKey;
        }
      }
    }
    if (!mesh) return;
    applyMaterialState(mesh.material);
    updateTransform();
  }

  function remeshLeniaCreature() {
    if (morphParams.shape !== "lenia") return;
    const geometry = createLeniaGeometry(
      morphParams.extent,
      morphParams
    );
    assignGeometry(geometry);
    builtKey = geometryConfigKey();
    builtTopologyKey = geometryTopologyKey();
    noiseMix = morphParams.noiseEnabled ? noiseMix : 0;
    if (mesh?.geometry) {
      prepareBaseGeometry(mesh.geometry);
      syncGpuNoise(
        mesh,
        morphParams,
        noiseMix,
        morphParams.animateNoise ? elapsed : 0
      );
    }
    updateTransform();
  }

  function composeMssgTicked(delta) {
    if (tickMssg(morphParams, delta)) return true;
    if (!usingCompose()) return false;
    for (const inst of sceneState.instances) {
      if (inst.id === loadedInstanceId) continue;
      if (tickMssg(displayedParams(inst), delta)) return true;
    }
    return false;
  }

  function update(delta) {
    if (morphParams.shape === "lenia") {
      const needsRemesh = tickLenia(morphParams, delta);
      if (needsRemesh) remeshLeniaCreature();
    }
    if (composeMssgTicked(delta) && !liveRemeshedThisFrame && mesh && morphParams.shape === "mssg") {
      swapLiveGeometry(createMorphGeometry("mssg", morphParams.extent, morphParams));
      builtKey = geometryConfigKey();
      builtTopologyKey = geometryTopologyKey();
    }
    liveRemeshedThisFrame = false;
    if (mssgSkeletonLines) mssgSkeletonLines.visible = Boolean(morphParams.mssgShowSkeleton);
    if (ribsHostMesh) {
      ribsHostMesh.visible = Boolean(morphParams.ribsShowHost) || Boolean(morphParams.ribsPlaceNodes);
    }
    if (ribsOverlay) ribsOverlay.visible = Boolean(morphParams.ribsShowNetwork);

    if (!mesh) return;
    elapsed += delta;

    if (!mesh.geometry.userData.basePosition) {
      prepareBaseGeometry(mesh.geometry);
    }

    const target = morphParams.noiseEnabled ? 1 : 0;
    noiseMix = THREE.MathUtils.damp(
      noiseMix,
      target,
      morphParams.noiseMorphSpeed,
      delta
    );

    const time = morphParams.animateNoise ? elapsed : 0;
    syncGpuNoise(mesh, morphParams, noiseMix, time);
    // deformRibCompanions(mesh, morphParams, noiseMix, time);
    if (usingCompose()) {
      for (const [id, obj] of sideMeshes) {
        const inst = instanceById(id);
        if (inst) presentSideMesh(obj, inst, delta);
      }
    }
    syncGizmo();
  }

  function getAnalysisMesh() {
    return mesh;
  }

  function getSculptRevision() {
    return sculptRevision;
  }

  function bumpSculptRevision() {
    sculptRevision += 1;
    return sculptRevision;
  }

  /** Snapshot of undeformed base positions for undo/redo. */
  function captureSculptSnapshot() {
    if (!mesh?.geometry?.userData?.basePosition) return null;
    return {
      revision: sculptRevision,
      positions: new Float32Array(mesh.geometry.userData.basePosition),
    };
  }

  /**
   * Embeddable sculpt cage for .organism save (only when the user has sculpted).
   * @returns {{ encoding: string, format: string, count: number, revision: number, positions: string } | null}
   */
  function getSculptForSave() {
    if (sculptRevision <= 0) return null;
    const snap = captureSculptSnapshot();
    if (!snap?.positions?.length) return null;
    return {
      encoding: "base64",
      format: "float32",
      count: (snap.positions.length / 3) | 0,
      revision: snap.revision,
      positions: arrayBufferToBase64(snap.positions),
    };
  }

  function decodeSculptPositions(sculpt) {
    if (!sculpt?.positions) return null;
    if (typeof sculpt.positions === "string") {
      const buffer = base64ToArrayBuffer(sculpt.positions);
      return new Float32Array(buffer);
    }
    if (sculpt.positions instanceof Float32Array) return sculpt.positions;
    if (Array.isArray(sculpt.positions)) return new Float32Array(sculpt.positions);
    return null;
  }

  /** Restore sculpt cage from a .organism `sculpt` block (after geometry rebuild). */
  function applySculptFromOrganism(sculpt) {
    const positions = decodeSculptPositions(sculpt);
    if (!positions?.length) return false;
    return applySculptSnapshot({
      revision: typeof sculpt.revision === "number" ? sculpt.revision : 1,
      positions,
    });
  }

  function applySculptSnapshot(snapshot) {
    const positions = snapshot instanceof Float32Array ? snapshot : snapshot?.positions;
    if (!mesh?.geometry || !positions) return false;
    const geometry = mesh.geometry;
    if (!geometry.userData.basePosition) prepareBaseGeometry(geometry);
    const base = geometry.userData.basePosition;
    if (!base || base.length !== positions.length) {
      console.warn(
        `[sculpt] cage size mismatch (mesh ${base?.length ?? 0}, sculpt ${positions.length}); skipped`
      );
      return false;
    }
    base.set(positions);
    if (typeof snapshot?.revision === "number") {
      sculptRevision = snapshot.revision;
    }
    // Rebuild base normals from the restored cage, then re-apply noise.
    const live = geometry.attributes.position;
    live.array.set(base);
    live.needsUpdate = true;
    refreshGeometryNormals(geometry);
    geometry.userData.baseNormal = new Float32Array(geometry.attributes.normal.array);
    geometry.userData.cpuNoiseApplied = false;
    ensureNoiseCenters(geometry);
    syncGpuNoise(mesh, morphParams, noiseMix, elapsed);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return true;
  }

  /**
   * Apply a sculpt deformation to the base cage and refresh the live mesh.
   * @param {(ctx: { basePositions: Float32Array, normals: THREE.BufferAttribute, geometry: THREE.BufferGeometry }) => boolean} deformFn
   */
  function sculptBase(deformFn) {
    if (!mesh?.geometry) return false;
    if (morphParams.shape === "lenia" && !isLeniaFrozen()) {
      freezeLenia();
      morphParams.leniaAlive = false;
      morphParams.leniaStatus = "frozen";
    }
    // A flowing skeleton would remesh over the sculpt on the next frame.
    if (morphParams.shape === "mssg") morphParams.mssgFlow = 0;
    const geometry = mesh.geometry;
    if (!geometry.userData.basePosition) prepareBaseGeometry(geometry);
    restoreBaseGeometry(geometry);
    const basePositions = geometry.userData.basePosition;
    const modified = deformFn({
      basePositions,
      normals: geometry.attributes.normal,
      geometry,
    });
    if (!modified) return false;

    // Keep live positions in sync with base, then re-layer noise.
    const live = geometry.attributes.position;
    live.array.set(basePositions);
    live.needsUpdate = true;
    refreshGeometryNormals(geometry);
    geometry.userData.baseNormal = new Float32Array(geometry.attributes.normal.array);
    geometry.userData.basePosition = new Float32Array(basePositions);
    geometry.userData.cpuNoiseApplied = false;
    ensureNoiseCenters(geometry);
    syncGpuNoise(mesh, morphParams, noiseMix, elapsed);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return true;
  }

  function getNoiseMix() {
    return noiseMix;
  }

  function snapNoiseMix(value) {
    noiseMix = value;
    if (!mesh) return;
    if (!mesh.geometry.userData.basePosition) prepareBaseGeometry(mesh.geometry);
    syncGpuNoise(mesh, morphParams, noiseMix, elapsed);
  }

  function exportBaseName() {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    if (sceneLive()) return `scene-${stamp}`;
    return morphParams.shape === "model"
      ? `${(morphParams.modelFile || "model").replace(/\//g, "-")}-noise-${stamp}`
      : `${morphParams.shape}-noise-${stamp}`;
  }

  function noiseStateForMesh(source) {
    if (source === mesh) {
      return {
        params: morphParams,
        mix: noiseMix,
        time: morphParams.animateNoise ? elapsed : 0,
      };
    }
    const inst = instanceById(source.userData?.instanceId);
    const params = inst ? displayedParams(inst) : morphParams;
    return {
      params,
      mix: source.userData?.noiseMix ?? (params.noiseEnabled ? 1 : 0),
      time: params.animateNoise ? elapsed : 0,
    };
  }

  function bakeDrawingGeometry(source) {
    const geometry = source.geometry.clone();
    const { params, mix, time } = noiseStateForMesh(source);
    if (source.geometry.userData.basePosition && source.geometry.userData.baseNormal) {
      geometry.userData.basePosition = new Float32Array(source.geometry.userData.basePosition);
      geometry.userData.baseNormal = new Float32Array(source.geometry.userData.baseNormal);
      geometry.userData.elementVertsPer = source.geometry.userData.elementVertsPer;
      geometry.userData.elementCount = source.geometry.userData.elementCount;
      geometry.userData.smoothByPosition = source.geometry.userData.smoothByPosition;
      geometry.attributes.position.array.set(geometry.userData.basePosition);
      if (geometry.attributes.normal) {
        geometry.attributes.normal.array.set(geometry.userData.baseNormal);
      }
      applyNoiseDeform(geometry, params, mix, time);
    }
    return geometry;
  }

  /**
   * Cloned organism meshes with noise baked into vertex positions.
   * Local-space copies keep the source transform; world-space copies are
   * flattened for hidden-line projection and SVG export.
   */
  function captureDrawingMeshes({ worldSpace = false } = {}) {
    const list = [];
    for (const source of organismMeshes()) {
      if (!source?.isMesh || !source.geometry) continue;
      source.updateWorldMatrix(true, false);
      const geometry = bakeDrawingGeometry(source);
      const baked = new THREE.Mesh(geometry);
      baked.userData.sourceUuid = source.uuid;
      baked.userData.geometryUuid = source.geometry.uuid;
      baked.userData.positionVersion = source.geometry.attributes.position?.version ?? 0;
      if (worldSpace) {
        geometry.applyMatrix4(source.matrixWorld);
      } else {
        source.matrixWorld.decompose(baked.position, baked.quaternion, baked.scale);
      }
      list.push(baked);
    }
    return list;
  }

  function bakeExportMesh(source, name) {
    source.updateWorldMatrix(true, false);
    const material = Array.isArray(source.material)
      ? source.material.map((mat) => mat.clone())
      : source.material?.clone?.() || source.material;
    const geometry = source.geometry.clone();
    const { params, mix, time } = noiseStateForMesh(source);
    if (source.geometry.userData.basePosition && source.geometry.userData.baseNormal) {
      geometry.userData.basePosition = new Float32Array(source.geometry.userData.basePosition);
      geometry.userData.baseNormal = new Float32Array(source.geometry.userData.baseNormal);
      geometry.userData.elementVertsPer = source.geometry.userData.elementVertsPer;
      geometry.userData.elementCount = source.geometry.userData.elementCount;
      geometry.userData.smoothByPosition = source.geometry.userData.smoothByPosition;
      geometry.attributes.position.array.set(geometry.userData.basePosition);
      if (geometry.attributes.normal) {
        geometry.attributes.normal.array.set(geometry.userData.baseNormal);
      }
      applyNoiseDeform(geometry, params, mix, time);
    }
    const baked = new THREE.Mesh(geometry, material);
    baked.name = name;
    baked.geometry.applyMatrix4(source.matrixWorld);
    baked.position.set(0, 0, 0);
    baked.rotation.set(0, 0, 0);
    baked.scale.set(1, 1, 1);
    return baked;
  }

  function disposeExportObject(root) {
    root.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) mat?.dispose?.();
    });
  }

  function sceneMembers() {
    if (usingCompose()) {
      commitActiveInstance();
      updateTransform();
      const members = [];
      const names = composeNameMap();
      if (mesh) {
        members.push({ mesh, name: names.get(loadedInstanceId) || "organism" });
      }
      for (const [id, obj] of sideMeshes) {
        members.push({ mesh: obj, name: names.get(id) || "organism" });
      }
      return members;
    }
    if (usingArray()) {
      updateTransform();
      const seen = new Map();
      const members = [];
      if (mesh) members.push({ mesh, name: copyDisplayName(0, seen) });
      arrayCopies.forEach((obj, index) => {
        members.push({ mesh: obj, name: copyDisplayName(index + 1, seen) });
      });
      return members;
    }
    return mesh ? [{ mesh, name: morphParams.shape || "organism" }] : [];
  }

  function prepareExportRoot() {
    const members = sceneMembers();
    if (!members.length) return null;
    if (!sceneLive()) {
      return bakeExportMesh(members[0].mesh, members[0].name);
    }
    const group = new THREE.Group();
    group.name = "scene";
    members.forEach((member, index) => {
      group.add(bakeExportMesh(member.mesh, member.name || `organism_${index}`));
    });
    return group;
  }

  function exportSceneDescriptor() {
    if (!sceneLive()) return null;
    if (usingCompose()) {
      commitActiveInstance();
      const names = composeNameMap();
      return {
        mode: "compose",
        instances: sceneState.instances.map((inst) => ({
          id: inst.id,
          name: names.get(inst.id) || inst.name,
          nameCustom: Boolean(inst.nameCustom),
          position: inst.position,
          textureSerial: inst.textureSerial || 0,
          params: snapshotMorphParams(inst.params),
        })),
      };
    }
    return {
      mode: "array",
      layout: sceneState.layout,
      count: sceneState.count,
      proximity: sceneState.proximity,
      range: sceneState.range,
      scale: sceneState.scale,
      params: snapshotMorphParams(morphParams),
      copies: sceneMembers().map((member) => ({
        name: member.name,
        position: [member.mesh.position.x, member.mesh.position.y, member.mesh.position.z],
      })),
    };
  }

  function exportMorphJson() {
    if (!mesh) return { ok: false, reason: "No morphogenesis mesh." };
    const baseName = exportBaseName();
    const config = {
      version: 1,
      type: "morphogenesis",
      noiseMix,
      params: Object.fromEntries(EXPORT_PARAM_KEYS.map((k) => [k, morphParams[k]])),
    };
    const scene = exportSceneDescriptor();
    if (scene) config.scene = scene;
    downloadBlob(
      new Blob([JSON.stringify(config, null, 2)], { type: "application/json" }),
      `${baseName}.json`
    );
    return { ok: true, baseName };
  }

  async function exportMorphGlb() {
    if (!mesh) return { ok: false, reason: "No morphogenesis mesh." };
    const baseName = exportBaseName();
    const exportRoot = prepareExportRoot();
    if (!exportRoot) return { ok: false, reason: "No morphogenesis mesh." };
    const glb = await new Promise((resolve, reject) => {
      new GLTFExporter().parse(
        exportRoot,
        (result) => {
          if (result instanceof ArrayBuffer) resolve(result);
          else reject(new Error("Expected binary GLB"));
        },
        reject,
        { binary: true }
      );
    });
    disposeExportObject(exportRoot);
    downloadBlob(new Blob([glb], { type: "model/gltf-binary" }), `${baseName}.glb`);
    return { ok: true, baseName };
  }

  function exportMorphObj() {
    if (!mesh) return { ok: false, reason: "No morphogenesis mesh." };
    const baseName = exportBaseName();
    const exportRoot = prepareExportRoot();
    if (!exportRoot) return { ok: false, reason: "No morphogenesis mesh." };
    const obj = new OBJExporter().parse(exportRoot);
    disposeExportObject(exportRoot);
    downloadBlob(new Blob([obj], { type: "text/plain" }), `${baseName}.obj`);
    return { ok: true, baseName };
  }

  function exportMorphStl() {
    if (!mesh) return { ok: false, reason: "No morphogenesis mesh." };
    const baseName = exportBaseName();
    const exportRoot = prepareExportRoot();
    if (!exportRoot) return { ok: false, reason: "No morphogenesis mesh." };
    const stl = new STLExporter().parse(exportRoot, { binary: true });
    disposeExportObject(exportRoot);
    downloadBlob(new Blob([stl], { type: "model/stl" }), `${baseName}.stl`);
    return { ok: true, baseName };
  }

  async function exportMorph() {
    const json = exportMorphJson();
    if (!json.ok) return json;
    return exportMorphGlb();
  }

  return {
    sync,
    applyLiveState,
    update,
    remeshLeniaCreature,
    getLeniaFieldForSave,
    applyLeniaFieldFromOrganism: (block) =>
      applyLeniaFieldFromOrganism(block, morphParams),
    resetLeniaSession,
    resumeLeniaLife() {
      resumeLenia(morphParams);
      // Resuming life invalidates any sculpt cage (vertex count will change).
      sculptRevision = 0;
      remeshLeniaCreature();
    },
    applyTransform: updateTransform,
    getOutlinerState,
    selectOutlinerKey,
    renameOutlinerKey,
    deleteOutlinerKey,
    holdParamBase() {
      frameBaseParams = snapshotMorphParams(morphParams);
    },
    releaseParamBase() {
      frameBaseParams = null;
    },
    setModulationListener(fn) {
      modulationListener = fn;
    },
    toggleMoveForKey,
    isMoveEnabled: () => moveEnabled,
    setMoveListener(fn) {
      moveListener = fn;
    },
    setOutlinerListener(fn) {
      outlinerListener = fn;
      outlinerKey = "";
      syncOutliner();
    },
    activateInstance,
    addComposeInstance,
    ensureComposeInstances,
    syncScene() {
      updateTransform();
      syncGizmo();
    },
    setMoveEnabled,
    setSceneListener(fn) {
      onSceneChange = fn;
    },
    applyMaterial: () => {
      if (mesh) applyMaterialState(mesh.material);
    },
    suspendModelTextureForWireframe,
    restoreModelTextureAfterWireframe,
    reconcileModelTextureAndWireframe,
    preferTexturedModelView,
    loadCustomTexture,
    loadModelFromFile,
    loadModelAssetFromOrganism,
    getModelAssetForSave,
    loadTextureAssetFromOrganism,
    getTextureAssetForSave,
    clearCustomTexture,
    prepareInstanceTextures,
    refreshCustomTexture,
    hasCustomTexture: () => !!customTexture,
    hasModelTexture: () =>
      morphParams.shape === "model" &&
      !!activeModelTextureSlots?.some((slot) => slot.map || slot.normalMap),
    getModelTextureLabels: () =>
      activeModelTextureSlots?.map((slot) => slot.name).filter(Boolean) ?? [],
    usesMultiModelMaterial: () => activeModelUsesMultiMaterial,
    dispose,
    getAnalysisMesh,
    getOrganismMeshes: organismMeshes,
    captureDrawingMeshes,
    getSculptRevision,
    bumpSculptRevision,
    captureSculptSnapshot,
    getSculptForSave,
    applySculptFromOrganism,
    applySculptSnapshot,
    sculptBase,
    withCpuPickGeometry,
    getNoiseMix,
    snapNoiseMix,
    exportMorph,
    exportMorphGlb,
    exportMorphObj,
    exportMorphStl,
    exportMorphJson,
    isActive: () => !!mesh,
  };
}
