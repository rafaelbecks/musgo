import {
  morphParams,
  SHAPE_LABELS,
} from "./morphParams.js";
import { applyPrimitivePreset } from "./primitivePresets.js";
import { MSSG_PRESET_LABELS } from "./mssg/skeletons.js";
import { MSSG_MODE_LABELS } from "./mssg/constants.js";
import { RIBS_HOST_LABELS, RIBS_MODE_LABELS, RIBS_CREDIT } from "./ribs/constants.js";
import { resetRibNodes } from "./ribs/index.js";
import { isExperimental } from "../features.js";
import { sceneState } from "./sceneMode.js";
import { LSYSTEM_PRESET_LABELS } from "./lsystem/index.js";
import {
  DLA_SEED_MODE_LABELS,
  DLA_LAUNCH_MODE_LABELS,
  DLA_CONNECTIVITY_LABELS,
  DLA_ELEMENT_SHAPE_LABELS,
  NOISE_TARGET_LABELS,
} from "./dla/constants.js";
import {
  LENIA_PRESET_LABELS,
  hatchLenia,
  varyLenia,
} from "./lenia/index.js";
import {
  loadModelCatalog,
  modelsToOptions,
} from "./modelCatalog.js";
import { pickModelFile } from "../ui/modelFilePicker.js";
import {
  saveOrganism,
  pickOrganismFile,
  readOrganismFile,
  adoptLoadedOrganism,
  markOrganismClean,
  syncOrganismDirty,
  installOrganismSaveShortcut,
  applyOrganismMidi,
  createNewOrganism,
  confirmDiscardUnsavedChanges,
  markOrganismBaseline,
  setOrganismModelAssetHooks,
  setOrganismTextureAssetHooks,
  applyOrganismState,
} from "./organismState.js";
import {
  anchorOrganismHistory,
  commitOrganismHistoryNow,
  realignOrganismHistoryCursor,
  runWithoutOrganismHistory,
  setOrganismHistoryApply,
} from "./organismHistory.js";
import { pickImageFile } from "../ui/imageFilePicker.js";
import * as TweakpaneRotationInputPlugin from "@0b5vr/tweakpane-plugin-rotation";

const SIDE_OPTIONS = { outside: "outside", inside: "inside", double: "double" };

const CUSTOM_TEXTURE_ROLE_OPTIONS = {
  "color map": "color",
  "normal map": "normal",
  "color + normal": "color+normal",
};

const TEXTURE_WRAP_OPTIONS = {
  repeat: "repeat",
  "clamp to edge": "clamp",
};

const GIELIS_FAMILY_OPTIONS = {
  superellipse: "superellipse",
  superrose: "superrose",
  superspiral: "superspiral",
};

const CATENOID_MODE_OPTIONS = {
  catenoid: "catenoid",
  "stacked catenoids": "stacked",
};

const GIELIS_PHI_MODE_OPTIONS = {
  "latitude (−π/2…π/2)": "latitude",
  "full period": "full",
};

const LSYSTEM_PRESET_OPTIONS = Object.fromEntries(
  Object.entries(LSYSTEM_PRESET_LABELS).map(([id, label]) => [label, id])
);

const DLA_SEED_MODE_OPTIONS = Object.fromEntries(
  Object.entries(DLA_SEED_MODE_LABELS).map(([id, label]) => [label, id])
);

const DLA_LAUNCH_MODE_OPTIONS = Object.fromEntries(
  Object.entries(DLA_LAUNCH_MODE_LABELS).map(([id, label]) => [label, id])
);

const DLA_CONNECTIVITY_OPTIONS = Object.fromEntries(
  Object.entries(DLA_CONNECTIVITY_LABELS).map(([id, label]) => [label, id])
);

const DLA_ELEMENT_SHAPE_OPTIONS = Object.fromEntries(
  Object.entries(DLA_ELEMENT_SHAPE_LABELS).map(([id, label]) => [label, id])
);

const NOISE_TARGET_OPTIONS = Object.fromEntries(
  Object.entries(NOISE_TARGET_LABELS).map(([id, label]) => [label, id])
);

const LENIA_PRESET_OPTIONS = Object.fromEntries(
  Object.entries(LENIA_PRESET_LABELS).map(([id, label]) => [label, id])
);

const MSSG_PRESET_OPTIONS = Object.fromEntries(
  Object.entries(MSSG_PRESET_LABELS).map(([id, label]) => [label, id])
);

const MSSG_MODE_OPTIONS = Object.fromEntries(
  Object.entries(MSSG_MODE_LABELS).map(([id, label]) => [label, id])
);

const MSSG_DOMAIN_OPTIONS = { box: "box", sphere: "sphere", cylinder: "cylinder" };

const MSSG_CREDIT = { method: "DART Lab · skeletal graphs" };

const RIBS_HOST_OPTIONS = Object.fromEntries(
  Object.entries(RIBS_HOST_LABELS).map(([id, label]) => [label, id])
);

const RIBS_MODE_OPTIONS = Object.fromEntries(
  Object.entries(RIBS_MODE_LABELS).map(([id, label]) => [label, id])
);

const RIBS_CREDIT_FIELD = { method: RIBS_CREDIT };

function bind(folder, obj, key, opts, onChange) {
  const input = folder.addBinding(obj, key, opts);
  input.on("change", () => onChange?.());
  return input;
}

export async function setupMorphUI(
  container,
  morphSystem,
  onChange,
  { onGlassEnable, onOrganismLoaded, onPickPrimitive, refreshPane, pane } = {}
) {
  const folder = container;
  if (pane) {
    pane.registerPlugin(TweakpaneRotationInputPlugin);
    pane.on("change", () => {
      syncOrganismDirty();
    });
  }
  installOrganismSaveShortcut();
  setOrganismModelAssetHooks({
    getForSave: () => morphSystem.getModelAssetForSave?.() ?? null,
  });
  setOrganismTextureAssetHooks({
    getForSave: () => morphSystem.getTextureAssetForSave?.() ?? null,
  });
  const models = await loadModelCatalog();
  const importedModels = [];
  let modelFolder = null;
  let modelInput = null;
  let modelImportButton = null;
  let segmentsInput = null;
  let noiseTargetInput = null;
  let syncModelTextureFolder = () => {};

  function allModels() {
    const extra = importedModels.filter((path) => !models.includes(path));
    return [...models, ...extra];
  }

  function disposeModelControls() {
    modelInput?.dispose();
    modelImportButton?.dispose();
    modelInput = null;
    modelImportButton = null;
  }

  function buildModelControls() {
    disposeModelControls();
    if (!modelFolder) return;

    if (
      morphParams.modelFile?.startsWith("imported/") &&
      !importedModels.includes(morphParams.modelFile)
    ) {
      importedModels.push(morphParams.modelFile);
    }
    if (!allModels().includes(morphParams.modelFile)) {
      morphParams.modelFile = models[0];
    }

    modelInput = modelFolder.addBinding(morphParams, "modelFile", {
      label: "model",
      options: modelsToOptions(allModels()),
    });
    modelInput.on("change", async () => {
      await onChange?.();
      morphSystem.preferTexturedModelView();
      syncModelTextureFolder?.();
    });

    modelImportButton = modelFolder.addButton({ title: "Import GLB / OBJ / USDZ / STL…" });
    modelImportButton.on("click", async () => {
      try {
        await importModelFile();
      } catch (err) {
        if (err?.message !== "File picker cancelled.") {
          console.error("[morph] failed to import model", err);
          window.alert(err?.message || "Failed to import model.");
        }
      }
    });
  }

  async function importModelFile(file = null, format = null) {
    const picked = file ?? (await pickModelFile(format));
    const { modelFile } = await morphSystem.loadModelFromFile(picked);
    if (!importedModels.includes(modelFile)) {
      importedModels.push(modelFile);
    }
    morphParams.shape = "model";
    morphParams.modelFile = modelFile;
    syncPrimitivePick();
    buildModelControls();
    syncShapeFolders();
    await onChange?.();
    morphSystem.preferTexturedModelView();
    syncModelTextureFolder?.();
    syncOrganismDirty();
    return modelFile;
  }

  const shapeFolders = {};
  let syncLeniaRingVisibility = () => {};

  function syncShapeFolders() {
    const shape = morphParams.shape;
    const isModel = shape === "model";
    shapeFolders.circle.hidden = shape !== "circle";
    shapeFolders.uvSphere.hidden = shape !== "uvSphere";
    shapeFolders.cylinder.hidden = shape !== "cylinder";
    shapeFolders.cone.hidden = shape !== "cone";
    shapeFolders.torus.hidden = shape !== "torus";
    shapeFolders.knot.hidden = shape !== "torusknot";
    shapeFolders.catenoids.hidden = shape !== "catenoids";
    shapeFolders.gielis.hidden = shape !== "gielis";
    shapeFolders.leaf.hidden = shape !== "baschetLeaf";
    shapeFolders.lsystem.hidden = shape !== "lsystem";
    shapeFolders.lsystemSegments.hidden =
      shape !== "lsystem" || morphParams.lsystemPreset !== "shrimp";
    shapeFolders.dla.hidden = shape !== "dla";
    shapeFolders.lenia.hidden = !isExperimental() || shape !== "lenia";
    shapeFolders.mssg.hidden = shape !== "mssg";
    shapeFolders.mssgDomain.hidden = morphParams.mssgMode === "wall";
    shapeFolders.mssgThickness.hidden = morphParams.mssgMode !== "shell";
    shapeFolders.ribs.hidden = shape !== "ribs";
    const stacked = morphParams.catenoidMode === "stacked";
    shapeFolders.catenoidStackCount.hidden = !stacked;
    shapeFolders.catenoidStackSpacing.hidden = !stacked;
    if (modelFolder) modelFolder.hidden = !isModel;
    if (segmentsInput) {
      segmentsInput.hidden =
        isModel ||
        shape === "lsystem" ||
        shape === "dla" ||
        shape === "lenia" ||
        shape === "mssg" ||
        shape === "ribs" ||
        shape === "circle" ||
        shape === "cylinder" ||
        shape === "cone";
    }
    if (noiseTargetInput) noiseTargetInput.hidden = shape !== "dla";
    syncLeniaRingVisibility?.();
    syncModelTextureFolder?.();
  }

  let syncingSceneUi = false;
  const primitiveFolder = folder.addFolder({ title: "Primitive", expanded: true });
  const primitiveButton = primitiveFolder
    .addButton({ title: SHAPE_LABELS[morphParams.shape] ?? morphParams.shape, label: "primitive" })
    .on("click", () => onPickPrimitive?.());

  function syncPrimitivePick() {
    primitiveButton.title = SHAPE_LABELS[morphParams.shape] ?? morphParams.shape;
  }

  modelFolder = folder.addFolder({ title: "Model collection", expanded: true });
  buildModelControls();

  bind(folder, morphParams, "extent", { label: "extent", min: 0.5, max: 10, step: 0.1 }, onChange);

  segmentsInput = bind(
    folder,
    morphParams,
    "shapeSegments",
    { label: "segments", min: 16, max: 256, step: 1 },
    onChange
  );

  bind(
    folder,
    morphParams,
    "envelopeRadius",
    { label: "radius scale", min: 0.3, max: 3, step: 0.05 },
    onChange
  );

  shapeFolders.circle = folder.addFolder({ title: "Circle", expanded: true });
  bind(
    shapeFolders.circle,
    morphParams,
    "circleVertices",
    { label: "vertices", min: 3, max: 128, step: 1 },
    onChange
  );

  shapeFolders.uvSphere = folder.addFolder({ title: "UV sphere", expanded: true });
  bind(
    shapeFolders.uvSphere,
    morphParams,
    "sphereRings",
    { label: "rings", min: 2, max: 64, step: 1 },
    onChange
  );

  shapeFolders.cylinder = folder.addFolder({ title: "Cylinder", expanded: true });
  bind(
    shapeFolders.cylinder,
    morphParams,
    "cylinderRadius",
    { label: "radius", min: 0.05, max: 3, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.cylinder,
    morphParams,
    "cylinderDepth",
    { label: "depth", min: 0.05, max: 6, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.cylinder,
    morphParams,
    "cylinderVertices",
    { label: "vertices", min: 3, max: 128, step: 1 },
    onChange
  );

  shapeFolders.cone = folder.addFolder({ title: "Cone", expanded: true });
  bind(
    shapeFolders.cone,
    morphParams,
    "coneRadius1",
    { label: "radius 1", min: 0.05, max: 3, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.cone,
    morphParams,
    "coneRadius2",
    { label: "radius 2", min: 0, max: 3, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.cone,
    morphParams,
    "coneDepth",
    { label: "depth", min: 0.05, max: 6, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.cone,
    morphParams,
    "coneVertices",
    { label: "vertices", min: 3, max: 128, step: 1 },
    onChange
  );

  shapeFolders.torus = folder.addFolder({ title: "Torus", expanded: true });
  bind(
    shapeFolders.torus,
    morphParams,
    "torusTube",
    { label: "tube", min: 0.05, max: 0.8, step: 0.01 },
    onChange
  );

  shapeFolders.knot = folder.addFolder({ title: "Torus knot", expanded: true });
  bind(
    shapeFolders.knot,
    morphParams,
    "torusKnotRadius",
    { label: "radius", min: 0.2, max: 2, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.knot,
    morphParams,
    "torusKnotTube",
    { label: "tube", min: 0.05, max: 0.8, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.knot,
    morphParams,
    "torusKnotTubularSegments",
    { label: "tubular segs", min: 16, max: 512, step: 1 },
    onChange
  );
  bind(
    shapeFolders.knot,
    morphParams,
    "torusKnotRadialSegments",
    { label: "radial segs", min: 4, max: 64, step: 1 },
    onChange
  );
  bind(shapeFolders.knot, morphParams, "torusKnotP", { label: "p", min: 1, max: 12, step: 1 }, onChange);
  bind(shapeFolders.knot, morphParams, "torusKnotQ", { label: "q", min: 1, max: 12, step: 1 }, onChange);

  shapeFolders.catenoids = folder.addFolder({ title: "Catenoids", expanded: true });
  bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidVSegments",
    { label: "v segments", min: 16, max: 256, step: 1 },
    onChange
  );
  bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidMode",
    { label: "mode", options: CATENOID_MODE_OPTIONS },
    (ev) => {
      syncShapeFolders();
      onChange?.(ev);
    }
  );
  bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidSpan",
    { label: "span", min: 0.4, max: 2.5, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidDeform",
    { label: "deform", min: -0.8, max: 0.8, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidTwist",
    { label: "twist", min: -Math.PI, max: Math.PI, step: 0.01 },
    onChange
  );
  shapeFolders.catenoidStackCount = bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidStackCount",
    { label: "stack count", min: 2, max: 7, step: 1 },
    onChange
  );
  shapeFolders.catenoidStackSpacing = bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidStackSpacing",
    { label: "neck span", min: 0.35, max: 5, step: 0.05 },
    onChange
  );

  shapeFolders.gielis = folder.addFolder({ title: "Gielis superformula", expanded: true });
  bind(
    shapeFolders.gielis,
    morphParams,
    "gielisPhiMode",
    { label: "φ range", options: GIELIS_PHI_MODE_OPTIONS },
    onChange
  );
  bind(
    shapeFolders.gielis,
    morphParams,
    "gielisVSegments",
    { label: "φ segments", min: 16, max: 256, step: 1 },
    onChange
  );

  const gielisTheta = shapeFolders.gielis.addFolder({ title: "θ set (longitude)", expanded: true });
  bind(gielisTheta, morphParams, "gielisFamily1", { label: "family", options: GIELIS_FAMILY_OPTIONS }, onChange);
  bind(gielisTheta, morphParams, "gielisA1", { label: "a", min: 0.05, max: 4, step: 0.05 }, onChange);
  bind(gielisTheta, morphParams, "gielisB1", { label: "b", min: 0.05, max: 4, step: 0.05 }, onChange);
  bind(gielisTheta, morphParams, "gielisM1", { label: "m", min: 0, max: 20, step: 0.1 }, onChange);
  bind(gielisTheta, morphParams, "gielisN11", { label: "n1", min: -20, max: 40, step: 0.1 }, onChange);
  bind(gielisTheta, morphParams, "gielisN12", { label: "n2", min: -20, max: 40, step: 0.1 }, onChange);
  bind(gielisTheta, morphParams, "gielisN13", { label: "n3", min: -20, max: 40, step: 0.1 }, onChange);

  const gielisPhi = shapeFolders.gielis.addFolder({ title: "φ set (latitude)", expanded: true });
  bind(gielisPhi, morphParams, "gielisFamily2", { label: "family", options: GIELIS_FAMILY_OPTIONS }, onChange);
  bind(gielisPhi, morphParams, "gielisA2", { label: "a", min: 0.05, max: 4, step: 0.05 }, onChange);
  bind(gielisPhi, morphParams, "gielisB2", { label: "b", min: 0.05, max: 4, step: 0.05 }, onChange);
  bind(gielisPhi, morphParams, "gielisM2", { label: "m", min: 0, max: 20, step: 0.1 }, onChange);
  bind(gielisPhi, morphParams, "gielisN21", { label: "n1", min: -20, max: 40, step: 0.1 }, onChange);
  bind(gielisPhi, morphParams, "gielisN22", { label: "n2", min: -20, max: 40, step: 0.1 }, onChange);
  bind(gielisPhi, morphParams, "gielisN23", { label: "n3", min: -20, max: 40, step: 0.1 }, onChange);

  shapeFolders.leaf = folder.addFolder({ title: "Leaf", expanded: true });
  bind(shapeFolders.leaf, morphParams, "leafRadius", { label: "radius", min: 0.1, max: 3, step: 0.05 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafWidthScale", { label: "widthScale", min: 0.1, max: 2, step: 0.05 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafHeightScale", { label: "heightScale", min: 0.2, max: 3, step: 0.05 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafExponent", { label: "exponent", min: 0.1, max: 5, step: 0.05 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafAsymmetry", { label: "asymmetry", min: -0.8, max: 0.8, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafTopPinch", { label: "topPinch", min: 0, max: 0.9, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafBottomPinch", { label: "bottomPinch", min: 0, max: 0.9, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafSkew", { label: "skew", min: -1, max: 1, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafBulge", { label: "bulge", min: 0.2, max: 0.8, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafFoldDepth", { label: "fold", min: 0, max: 1, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafFoldPower", { label: "fold curve", min: 0.3, max: 2.5, step: 0.05 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafResolution", { label: "resolution", min: 8, max: 256, step: 1 }, onChange);

  shapeFolders.lsystem = folder.addFolder({ title: "L-system organism", expanded: true });
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemPreset",
    { label: "grammar", options: LSYSTEM_PRESET_OPTIONS },
    (ev) => {
      syncShapeFolders();
      onChange?.(ev);
    }
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemIterations",
    { label: "iterations", min: 1, max: 20, step: 1 },
    onChange
  );
  shapeFolders.lsystemSegments = bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemSegments",
    { label: "segments/step", min: 1, max: 6, step: 1 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemAngle",
    { label: "angle° (0=auto)", min: 0, max: 90, step: 0.5 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemStep",
    { label: "step", min: 0.05, max: 1.2, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemTubeRadius",
    { label: "tube radius", min: 0.01, max: 0.2, step: 0.005 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemBranchTaper",
    { label: "branch taper", min: 0.4, max: 1, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemTaper",
    { label: "radius taper (!)", min: 0.5, max: 0.99, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemLengthDecay",
    { label: "length decay", min: 0.7, max: 1, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemRadialSegments",
    { label: "radial segs", min: 3, max: 16, step: 1 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemTubularDetail",
    { label: "tube detail", min: 1, max: 6, step: 1 },
    onChange
  );

  shapeFolders.dla = folder.addFolder({ title: "DLA (moss / coral)", expanded: true });
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaParticleCount",
    { label: "particles", min: 50, max: 8000, step: 50 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaGridSize",
    { label: "grid size", min: 32, max: 128, step: 4 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaSeed",
    { label: "seed", min: 0, max: 99999, step: 1 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaSeedMode",
    { label: "seed structure", options: DLA_SEED_MODE_OPTIONS },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaLaunchMode",
    { label: "launch", options: DLA_LAUNCH_MODE_OPTIONS },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaConnectivity",
    { label: "neighbors", options: DLA_CONNECTIVITY_OPTIONS },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaStickiness",
    { label: "stickiness", min: 0.01, max: 1, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaMinNeighbors",
    { label: "min neighbors", min: 1, max: 8, step: 1 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaHitsRequired",
    { label: "hits to stick", min: 1, max: 40, step: 1 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaUpBias",
    { label: "up bias", min: -1, max: 1, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaOutwardBias",
    { label: "outward bias", min: -1, max: 1, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaNoiseBias",
    { label: "noise flow", min: 0, max: 1, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaNoiseScale",
    { label: "noise scale", min: 0.02, max: 2, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaParticleRadius",
    { label: "blob radius", min: 0.3, max: 1.4, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaElementShape",
    { label: "element", options: DLA_ELEMENT_SHAPE_OPTIONS },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaOrientRandom",
    { label: "orient random", min: 0, max: 1, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaMeshDetail",
    { label: "mesh detail", min: 0, max: 2, step: 1 },
    onChange
  );

  shapeFolders.lenia = folder.addFolder({
    title: "Lenia creature",
    expanded: true,
  });
  const leniaRingInputs = [];

  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaPreset",
    { label: "species", options: LENIA_PRESET_OPTIONS },
    async () => {
      hatchLenia(morphParams);
      syncLeniaRingVisibility();
      await onChange?.();
    }
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaStatus",
    { label: "status", readonly: true },
    null
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaAlive",
    { label: "alive" },
    async () => {
      if (morphParams.leniaAlive) {
        morphSystem.resumeLeniaLife?.();
      } else {
        morphParams.leniaStatus = "paused";
      }
      await onChange?.();
    }
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaGridSize",
    { label: "grid", min: 64, max: 256, step: 64 },
    onChange
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaMu",
    { label: "μ growth", min: 0.01, max: 0.5, step: 0.001 },
    onChange
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaSigma",
    { label: "σ growth", min: 0.001, max: 0.12, step: 0.0005 },
    onChange
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaR",
    { label: "R radius", min: 3, max: 48, step: 1 },
    onChange
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaT",
    { label: "T time", min: 1, max: 64, step: 1 },
    onChange
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaRingCount",
    { label: "rings", min: 1, max: 4, step: 1 },
    async () => {
      syncLeniaRingVisibility();
      await onChange?.();
    }
  );
  for (let i = 0; i < 4; i++) {
    leniaRingInputs.push(
      bind(
        shapeFolders.lenia,
        morphParams,
        `leniaRing${i}`,
        { label: `β${i + 1}`, min: 0, max: 1, step: 0.01 },
        onChange
      )
    );
  }
  syncLeniaRingVisibility = () => {
    const n = Math.max(1, Math.min(4, Math.round(morphParams.leniaRingCount ?? 1)));
    for (let i = 0; i < 4; i++) {
      if (leniaRingInputs[i]) leniaRingInputs[i].hidden = i >= n;
    }
  };
  syncLeniaRingVisibility();
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaThreshold",
    { label: "mesh threshold", min: 0.01, max: 0.4, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaThickness",
    { label: "thickness", min: 0.05, max: 1.5, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaSpeed",
    { label: "speed", min: 0.1, max: 4, step: 0.1 },
    onChange
  );
  shapeFolders.lenia.addButton({ title: "Hatch" }).on("click", async () => {
    hatchLenia(morphParams);
    syncLeniaRingVisibility();
    shapeFolders.lenia.refresh?.();
    await onChange?.();
  });
  shapeFolders.lenia.addButton({ title: "Vary" }).on("click", async () => {
    varyLenia(morphParams);
    syncLeniaRingVisibility();
    await onChange?.();
  });

  shapeFolders.mssg = folder.addFolder({
    title: "Minimal surface (MSSG)",
    expanded: true,
  });
  const mssg = shapeFolders.mssg;
  bind(mssg, MSSG_CREDIT, "method", { label: "method", readonly: true }, null);
  bind(mssg, morphParams, "mssgPreset", { label: "skeleton", options: MSSG_PRESET_OPTIONS }, onChange);
  bind(mssg, morphParams, "mssgCells", { label: "cells / count", min: 1, max: 4, step: 1 }, onChange);
  bind(
    mssg,
    morphParams,
    "mssgMode",
    { label: "surface", options: MSSG_MODE_OPTIONS },
    async () => {
      syncShapeFolders();
      await onChange?.();
    }
  );
  shapeFolders.mssgDomain = bind(
    mssg,
    morphParams,
    "mssgDomain",
    { label: "domain", options: MSSG_DOMAIN_OPTIONS },
    onChange
  );
  bind(mssg, morphParams, "mssgIso", { label: "iso τ", min: -0.6, max: 0.6, step: 0.005 }, onChange);
  bind(mssg, morphParams, "mssgWeight", { label: "B weight", min: 0.5, max: 2, step: 0.01 }, onChange);
  bind(mssg, morphParams, "mssgNormalize", { label: "normalized field" }, onChange);
  shapeFolders.mssgThickness = bind(
    mssg,
    morphParams,
    "mssgThickness",
    { label: "shell thickness", min: 0.01, max: 0.4, step: 0.005 },
    onChange
  );
  bind(mssg, morphParams, "mssgResolution", { label: "resolution", min: 16, max: 96, step: 4 }, onChange);
  bind(mssg, morphParams, "mssgSigma", { label: "field smoothing", min: 0, max: 3, step: 0.05 }, onChange);
  bind(mssg, morphParams, "mssgSmooth", { label: "mesh smoothing", min: 0, max: 4, step: 1 }, onChange);
  bind(mssg, morphParams, "mssgShowSkeleton", { label: "show skeleton" }, null);
  bind(mssg, morphParams, "mssgStatus", { label: "status", readonly: true }, null);

  const mssgMotion = mssg.addFolder({ title: "Skeleton motion", expanded: true });
  bind(mssgMotion, morphParams, "mssgShift", { label: "shift B", min: -0.5, max: 0.5, step: 0.005 }, onChange);
  bind(mssgMotion, morphParams, "mssgRotate", { label: "rotate B", min: -Math.PI, max: Math.PI, step: 0.01 }, onChange);
  bind(mssgMotion, morphParams, "mssgTwist", { label: "twist", min: -Math.PI * 2, max: Math.PI * 2, step: 0.01 }, onChange);
  bind(mssgMotion, morphParams, "mssgWaveAmp", { label: "counter-wave", min: 0, max: 0.25, step: 0.005 }, onChange);
  bind(mssgMotion, morphParams, "mssgWaveFreq", { label: "wave freq", min: 0.25, max: 4, step: 0.05 }, onChange);
  bind(mssgMotion, morphParams, "mssgWavePhase", { label: "wave phase", min: 0, max: Math.PI * 2, step: 0.01 }, onChange);
  bind(mssgMotion, morphParams, "mssgNoiseAmp", { label: "drift", min: 0, max: 0.3, step: 0.005 }, onChange);
  bind(mssgMotion, morphParams, "mssgNoiseScale", { label: "drift scale", min: 0.2, max: 4, step: 0.05 }, onChange);
  bind(mssgMotion, morphParams, "mssgFlow", { label: "flow", min: 0, max: 3, step: 0.05 }, null);
  bind(mssgMotion, morphParams, "mssgStill", { label: "still skeleton" }, onChange);

  shapeFolders.ribs = folder.addFolder({
    title: "Rib layout",
    expanded: true,
  });
  const ribs = shapeFolders.ribs;
  bind(ribs, RIBS_CREDIT_FIELD, "method", { label: "method", readonly: true }, null);
  bind(ribs, morphParams, "ribsHost", { label: "host", options: RIBS_HOST_OPTIONS }, onChange);
  bind(ribs, morphParams, "ribsMode", { label: "display", options: RIBS_MODE_OPTIONS }, onChange);
  bind(ribs, morphParams, "ribsResolution", { label: "resolution", min: 16, max: 96, step: 4 }, onChange);
  bind(ribs, morphParams, "ribsIsoSpacing", { label: "iso spacing", min: 0.04, max: 0.4, step: 0.005 }, onChange);
  bind(ribs, morphParams, "ribsAgents", { label: "agents / support", min: 4, max: 48, step: 1 }, onChange);
  bind(ribs, morphParams, "ribsWidth", { label: "rib width", min: 0.004, max: 0.08, step: 0.001 }, onChange);
  bind(ribs, morphParams, "ribsShowIso", { label: "isocurves" }, onChange);
  bind(ribs, morphParams, "ribsShowAgents", { label: "agent curves" }, onChange);
  bind(ribs, morphParams, "ribsShowSeams", { label: "seams" }, onChange);
  bind(ribs, morphParams, "ribsShowHost", { label: "show host" }, onChange);
  bind(ribs, morphParams, "ribsShowNetwork", { label: "show network" }, null);
  bind(ribs, morphParams, "ribsPlaceNodes", { label: "click to place nodes" }, null);
  bind(ribs, morphParams, "ribsColor", { label: "tube color" }, onChange);
  bind(ribs, morphParams, "ribsUseInstances", { label: "use scene instances" }, onChange);
  bind(ribs, morphParams, "ribsStatus", { label: "status", readonly: true }, null);
  ribs.addButton({ title: "Reset nodes" }).on("click", async () => {
    resetRibNodes(morphParams);
    await onChange?.();
  });

  const rotFolder = folder.addFolder({ title: "Rotation", expanded: true });

  const modelRotation = {
    euler: {
      x: morphParams.rotationX,
      y: morphParams.rotationY,
      z: morphParams.rotationZ,
    },
  };

  function syncRotationBinding() {
    modelRotation.euler.x = morphParams.rotationX;
    modelRotation.euler.y = morphParams.rotationY;
    modelRotation.euler.z = morphParams.rotationZ;
    rotationInput?.refresh();
  }

  const rotationInput = rotFolder.addBinding(modelRotation, "euler", {
    label: "model",
    view: "rotation",
    rotationMode: "euler",
    order: "XYZ",
    unit: "rad",
    picker: "inline",
    expanded: true,
  });
  rotationInput.on("change", () => {
    morphParams.rotationX = modelRotation.euler.x;
    morphParams.rotationY = modelRotation.euler.y;
    morphParams.rotationZ = modelRotation.euler.z;
    onChange?.();
  });

  const sceneFolder = folder.addFolder({ title: "Scene", expanded: true });
  let instanceInput = null;
  let layoutInput = null;
  let countInput = null;
  let proximityInput = null;
  let rangeInput = null;
  let scaleInput = null;
  let addInstanceButton = null;
  let moveInput = null;
  const moveToggle = { move: false };

  function syncSceneControls() {
    const compose = sceneState.mode === "compose";
    const showMove = isExperimental() && sceneState.enabled;
    sceneFolder.hidden = !isExperimental();
    if (moveInput) moveInput.hidden = !showMove;
    if (!showMove && moveToggle.move) {
      moveToggle.move = false;
      moveInput?.refresh?.();
      morphSystem.setMoveEnabled?.(false);
    }
    if (layoutInput) layoutInput.hidden = compose;
    if (countInput) countInput.hidden = compose;
    if (proximityInput) proximityInput.hidden = compose;
    if (rangeInput) rangeInput.hidden = compose;
    if (scaleInput) scaleInput.hidden = compose;
    if (addInstanceButton) addInstanceButton.hidden = !compose;
    if (instanceInput) instanceInput.hidden = true;
  }

  function rebuildInstanceInput() {
    instanceInput?.dispose();
    instanceInput = null;
    if (!sceneState.instances.length) {
      syncSceneControls();
      return;
    }
    const options = {};
    for (const inst of sceneState.instances) options[inst.name] = inst.id;
    if (!sceneState.instances.some((inst) => inst.id === sceneState.activeId)) {
      sceneState.activeId = sceneState.instances[0].id;
    }
    instanceInput = sceneFolder.addBinding(sceneState, "activeId", {
      label: "active",
      options,
    });
    instanceInput.on("change", () => {
      if (syncingSceneUi) return;
      void morphSystem.activateInstance(sceneState.activeId);
    });
    syncSceneControls();
  }

  sceneFolder.addBinding(sceneState, "enabled", { label: "enabled" }).on("change", async () => {
    if (sceneState.enabled && sceneState.mode === "compose") {
      morphSystem.ensureComposeInstances?.();
      rebuildInstanceInput();
    }
    syncSceneControls();
    await onChange?.();
  });
  sceneFolder.addBinding(sceneState, "mode", {
    label: "mode",
    options: { copies: "array", compose: "compose" },
  }).on("change", async () => {
    if (sceneState.enabled && sceneState.mode === "compose") {
      morphSystem.ensureComposeInstances?.();
    }
    rebuildInstanceInput();
    syncSceneControls();
    await onChange?.();
  });
  moveInput = sceneFolder.addBinding(moveToggle, "move", { label: "move" });
  moveInput.on("change", () => {
    morphSystem.setMoveEnabled?.(moveToggle.move);
  });
  morphSystem.setMoveListener?.((on) => {
    if (moveToggle.move === on) return;
    moveToggle.move = on;
    moveInput?.refresh?.();
  });
  layoutInput = bind(
    sceneFolder,
    sceneState,
    "layout",
    { label: "layout", options: { line: "line", circle: "circle", torus: "torus" } },
    onChange
  );
  countInput = bind(
    sceneFolder,
    sceneState,
    "count",
    { label: "count", min: 1, max: 36, step: 1 },
    onChange
  );
  proximityInput = bind(
    sceneFolder,
    sceneState,
    "proximity",
    { label: "proximity", min: 0.05, max: 8, step: 0.05 },
    onChange
  );
  rangeInput = bind(
    sceneFolder,
    sceneState,
    "range",
    { label: "range", min: 0.1, max: 20, step: 0.05 },
    onChange
  );
  scaleInput = bind(
    sceneFolder,
    sceneState,
    "scale",
    { label: "scale", min: 0.2, max: 3, step: 0.05 },
    onChange
  );
  addInstanceButton = sceneFolder.addButton({ title: "Add organism" });
  addInstanceButton.on("click", () => {
    morphSystem.addComposeInstance?.();
    syncingSceneUi = true;
    rebuildInstanceInput();
    syncShapeFolders();
    syncRotationBinding();
    refreshPane?.();
    syncingSceneUi = false;
  });
  syncSceneControls();

  function applyFeatureFlag() {
    if (!isExperimental() && (morphParams.shape === "lenia" || morphParams.shape === "ribs")) {
      morphParams.shape = "torus";
    }
    syncPrimitivePick();
    syncShapeFolders();
    syncSceneControls();
    refreshPane?.();
  }

  morphSystem.setSceneListener?.(() => {
    syncingSceneUi = true;
    syncPrimitivePick();
    syncShapeFolders();
    syncRotationBinding();
    rebuildInstanceInput();
    syncSceneControls();
    refreshPane?.();
    syncingSceneUi = false;
  });

  bind(folder, morphParams, "side", { label: "side", options: SIDE_OPTIONS }, onChange);
  bind(folder, morphParams, "color", { label: "color" }, onChange);

  const textureFolder = folder.addFolder({ title: "Texture", expanded: true });

  const glassFolder = textureFolder.addFolder({ title: "Material texture", expanded: false });
  const glassBindings = [];
  let syncGlassFolder = null;

  const glassEnabledInput = glassFolder.addBinding(morphParams, "glassEnabled", {
    label: "material texture",
  });
  glassEnabledInput.on("change", () => {
    if (morphParams.glassEnabled) {
      onGlassEnable?.();
    }
    syncGlassFolder?.();
    onChange?.();
  });

  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassMetalness",
      { label: "metalness", min: 0, max: 1, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassRoughness",
      { label: "roughness", min: 0, max: 1, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassTransmission",
      { label: "transmission", min: 0, max: 1, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassIor",
      { label: "index of reflection", min: 1, max: 2.33, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassThickness",
      { label: "thickness", min: 0, max: 5, step: 0.1 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassEnvMapIntensity",
      { label: "env intensity", min: 0, max: 3, step: 0.1 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassClearcoat",
      { label: "clearcoat", min: 0, max: 1, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassClearcoatRoughness",
      { label: "clearcoat rough", min: 0, max: 1, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassNormalScale",
      { label: "normal scale", min: 0, max: 5, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassClearcoatNormalScale",
      { label: "coat normal", min: 0, max: 5, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassNormalRepeat",
      { label: "normal repeat", min: 1, max: 8, step: 1 },
      onChange
    )
  );

  syncGlassFolder = () => {
    const show = morphParams.glassEnabled;
    for (const binding of glassBindings) {
      binding.hidden = !show;
    }
  };
  syncGlassFolder();

  const modelTexFolder = textureFolder.addFolder({
    title: "Model texture",
    expanded: false,
  });
  const modelTexBindings = [];
  const modelTexInfo = { labels: "" };

  modelTexBindings.push(
    bind(
      modelTexFolder,
      morphParams,
      "modelUseOriginalTexture",
      { label: "original texture" },
      () => {
        morphSystem.preferTexturedModelView();
        syncModelTextureFolder();
        morphSystem.applyMaterial();
        onChange?.();
      }
    )
  );
  modelTexBindings.push(
    bind(
      modelTexFolder,
      morphParams,
      "modelTextureIntensity",
      { label: "surface mix", min: 0, max: 1, step: 0.01 },
      () => {
        morphSystem.applyMaterial();
        onChange?.();
      }
    )
  );
  const modelTexLabelsBinding = modelTexFolder.addBinding(modelTexInfo, "labels", {
    label: "materials",
    readonly: true,
  });
  modelTexBindings.push(modelTexLabelsBinding);

  syncModelTextureFolder = () => {
    const isModel = morphParams.shape === "model";
    const hasTexture = morphSystem.hasModelTexture();
    const labels = morphSystem.getModelTextureLabels?.() ?? [];
    modelTexInfo.labels =
      labels.length > 1
        ? `${labels.length} slots: ${labels.join(", ")}`
        : labels[0] ?? "";
    modelTexLabelsBinding.refresh();
    modelTexFolder.hidden = !isModel || !hasTexture;
    for (const binding of modelTexBindings) {
      if (binding === modelTexBindings[0]) {
        binding.hidden = !isModel || !hasTexture;
      } else if (binding === modelTexLabelsBinding) {
        binding.hidden = !isModel || !hasTexture || labels.length < 2;
      } else {
        binding.hidden = !isModel || !hasTexture || !morphParams.modelUseOriginalTexture;
      }
    }
  };

  const customTexFolder = textureFolder.addFolder({
    title: "Image texture",
    expanded: false,
  });
  const customTexBindings = [];
  let customTexFileBinding = null;

  customTexFolder.addButton({ title: "Load image…" }).on("click", async () => {
    try {
      const file = await pickImageFile();
      await morphSystem.loadCustomTexture(file);
      morphParams.customTextureRole = "color";
      morphSystem.refreshCustomTexture();
      customTexFileBinding?.refresh();
      syncCustomTexFolder();
      refreshPane?.();
      onChange?.();
    } catch (err) {
      if (err?.message !== "File picker cancelled.") {
        console.error(err);
      }
    }
  });

  customTexFolder.addButton({ title: "Clear image" }).on("click", () => {
    morphSystem.clearCustomTexture();
    customTexFileBinding?.refresh();
    syncCustomTexFolder();
    refreshPane?.();
    onChange?.();
  });

  customTexFileBinding = customTexFolder.addBinding(morphParams, "customTextureFileName", {
    label: "file",
    readonly: true,
  });

  customTexBindings.push(
    bind(
      customTexFolder,
      morphParams,
      "customTextureIntensity",
      { label: "surface mix", min: 0, max: 1, step: 0.01 },
      () => {
        morphSystem.refreshCustomTexture();
        onChange?.();
      }
    )
  );
  customTexBindings.push(
    bind(
      customTexFolder,
      morphParams,
      "customTextureRole",
      { label: "role", options: CUSTOM_TEXTURE_ROLE_OPTIONS },
      () => {
        morphSystem.refreshCustomTexture();
        onChange?.();
      }
    )
  );
  customTexBindings.push(
    bind(
      customTexFolder,
      morphParams,
      "customTextureRepeatU",
      { label: "repeat U", min: 0.01, max: 32, step: 0.01 },
      () => {
        morphSystem.refreshCustomTexture();
        onChange?.();
      }
    )
  );
  customTexBindings.push(
    bind(
      customTexFolder,
      morphParams,
      "customTextureRepeatV",
      { label: "repeat V", min: 0.01, max: 32, step: 0.01 },
      () => {
        morphSystem.refreshCustomTexture();
        onChange?.();
      }
    )
  );
  customTexBindings.push(
    bind(
      customTexFolder,
      morphParams,
      "customTextureOffsetU",
      { label: "offset U", min: -1, max: 1, step: 0.01 },
      () => {
        morphSystem.refreshCustomTexture();
        onChange?.();
      }
    )
  );
  customTexBindings.push(
    bind(
      customTexFolder,
      morphParams,
      "customTextureOffsetV",
      { label: "offset V", min: -1, max: 1, step: 0.01 },
      () => {
        morphSystem.refreshCustomTexture();
        onChange?.();
      }
    )
  );
  customTexBindings.push(
    bind(
      customTexFolder,
      morphParams,
      "customTextureRotation",
      { label: "rotation °", min: 0, max: 360, step: 1 },
      () => {
        morphSystem.refreshCustomTexture();
        onChange?.();
      }
    )
  );
  customTexBindings.push(
    bind(
      customTexFolder,
      morphParams,
      "customTextureWrap",
      { label: "wrap", options: TEXTURE_WRAP_OPTIONS },
      () => {
        morphSystem.refreshCustomTexture();
        onChange?.();
      }
    )
  );

  const syncCustomTexFolder = () => {
    const show = morphParams.customTextureEnabled;
    for (const binding of customTexBindings) {
      binding.hidden = !show;
    }
    customTexFileBinding.hidden = !show;
  };
  syncCustomTexFolder();

  const noiseFolder = folder.addFolder({ title: "Noise deformation", expanded: true });
  bind(noiseFolder, morphParams, "noiseEnabled", { label: "enabled" }, onChange);
  noiseTargetInput = bind(
    noiseFolder,
    morphParams,
    "noiseTarget",
    { label: "target", options: NOISE_TARGET_OPTIONS },
    onChange
  );
  bind(
    noiseFolder,
    morphParams,
    "noiseAmplitude",
    { label: "amplitude", min: 0, max: 1, step: 0.01 },
    onChange
  );
  bind(
    noiseFolder,
    morphParams,
    "noiseScale",
    { label: "frequency", min: 0.1, max: 5, step: 0.05 },
    onChange
  );
  bind(noiseFolder, morphParams, "noiseSeed", { label: "seed", min: 0, max: 9999, step: 1 }, onChange);
  bind(noiseFolder, morphParams, "noiseOctaves", { label: "octaves", min: 1, max: 5, step: 1 }, onChange);
  bind(
    noiseFolder,
    morphParams,
    "noiseMorphSpeed",
    { label: "morph speed", min: 0.5, max: 10, step: 0.1 },
    onChange
  );
  bind(noiseFolder, morphParams, "animateNoise", { label: "animate freq" }, onChange);

  const modFolder = noiseFolder.addFolder({ title: "Frequency LFO", expanded: false });
  bind(modFolder, morphParams, "noiseScaleModEnabled", { label: "enabled" }, onChange);
  bind(
    modFolder,
    morphParams,
    "noiseScaleModRate",
    { label: "rate Hz", min: 0.01, max: 2, step: 0.01 },
    onChange
  );
  bind(
    modFolder,
    morphParams,
    "noiseScaleModAmount",
    { label: "depth", min: 0, max: 2, step: 0.05 },
    onChange
  );

  async function refreshOrganismControls(
    state,
    { resetMissingAssets = false, sculptSnapshot = null } = {}
  ) {
    if (state?.modelAsset) {
      try {
        const { modelFile } = await morphSystem.loadModelAssetFromOrganism(
          state.modelAsset
        );
        if (!importedModels.includes(modelFile)) {
          importedModels.push(modelFile);
        }
        morphParams.modelFile = modelFile;
        morphParams.shape = "model";
      } catch (err) {
        console.error("[organism] failed to load embedded model", err);
        window.alert(err?.message || "Failed to load embedded model from organism.");
      }
    }

    if (state?.textureAsset) {
      try {
        await morphSystem.loadTextureAssetFromOrganism(state.textureAsset);
      } catch (err) {
        console.error("[organism] failed to load embedded texture", err);
        window.alert(err?.message || "Failed to load embedded texture from organism.");
      }
    } else if (resetMissingAssets || !state) {
      // New / opened file without an image — drop previous session bytes.
      // Undo/redo keeps the in-memory texture (mementos omit the blob), same as models.
      morphSystem.clearCustomTexture();
    }
    try {
      await morphSystem.prepareInstanceTextures?.();
    } catch (err) {
      console.error("[organism] failed to prepare instance textures", err);
    }

    buildModelControls();
    syncPrimitivePick();
    syncShapeFolders();
    syncSceneControls();
    rebuildInstanceInput();
    syncGlassFolder();
    syncCustomTexFolder();
    syncModelTextureFolder();
    syncRotationBinding();
    refreshPane?.();
    await applyOrganismMidi(state);
    await onOrganismLoaded?.(state ?? null, {
      resetMissingAssets: resetMissingAssets || !state,
    });
    await onChange?.();
    // Sculpt can change the mesh after the water object is already placed.
    if (sculptSnapshot) {
      morphSystem.applySculptSnapshot?.(sculptSnapshot);
    } else if (state?.sculpt) {
      const ok = morphSystem.applySculptFromOrganism?.(state.sculpt);
      if (!ok) {
        console.warn("[organism] sculpt cage could not be restored (vertex count mismatch?)");
      }
    }
    await onOrganismLoaded?.(state ?? null, { afterMorph: true });
  }

  async function applyLoadedOrganism({ state, file, fileHandle = null }) {
    commitOrganismHistoryNow();
    await runWithoutOrganismHistory(async () => {
      adoptLoadedOrganism({ state, file, fileHandle });
      try {
        await refreshOrganismControls(state, { resetMissingAssets: true });
      } finally {
        // Re-baseline after async env/pane side-effects so we don't stay dirty
        markOrganismClean();
        anchorOrganismHistory("Abierto");
      }
    });
    console.info(`[organism] loaded ${file?.name ?? state.id}`);
  }

  async function openOrganism() {
    if (!confirmDiscardUnsavedChanges()) return;
    const { state, file, fileHandle } = await pickOrganismFile();
    await applyLoadedOrganism({ state, file, fileHandle });
  }

  async function newOrganism() {
    commitOrganismHistoryNow();
    if (!confirmDiscardUnsavedChanges()) return false;
    await runWithoutOrganismHistory(async () => {
      await createNewOrganism();
      try {
        await refreshOrganismControls(null, { resetMissingAssets: true });
      } finally {
        markOrganismBaseline();
        anchorOrganismHistory("Nuevo", { replace: true });
      }
    });
    console.info("[organism] new specimen");
    return true;
  }

  async function saveOrganismFile({ forcePicker = false } = {}) {
    const result = await saveOrganism({ forcePicker });
    console.info(`[organism] saved ${result.filename} (${result.method})`);
    return result;
  }

  setOrganismHistoryApply(async (state, { sculptSnapshot } = {}) => {
    applyOrganismState(state);
    await refreshOrganismControls(state, { sculptSnapshot });
    syncOrganismDirty();
    realignOrganismHistoryCursor();
  });

  syncShapeFolders();

  return {
    setGlassEnabled(enabled) {
      morphParams.glassEnabled = enabled;
      glassEnabledInput.refresh();
      syncGlassFolder();
    },
    refreshLocal() {
      buildModelControls();
      syncPrimitivePick();
      syncShapeFolders();
      syncSceneControls();
      rebuildInstanceInput();
      syncGlassFolder();
      syncModelTextureFolder();
      syncRotationBinding();
      syncOrganismDirty();
    },
    applyFeatureFlag,
    async selectShape(shape) {
      applyPrimitivePreset(morphParams, shape);
      morphParams.shape = shape;
      syncPrimitivePick();
      syncShapeFolders();
      refreshPane?.();
      await onChange?.();
      if (shape === "model") {
        morphSystem.preferTexturedModelView();
        syncModelTextureFolder?.();
      }
    },
    refreshModelTexture: () => syncModelTextureFolder(),
    openOrganism,
    newOrganism,
    saveOrganism: () => saveOrganismFile(),
    saveOrganismAs: () => saveOrganismFile({ forcePicker: true }),
    importModel: (file = null, format = null) => importModelFile(file, format),
    async loadOrganismFile(file, { fileHandle = null, confirmDiscard = false } = {}) {
      if (confirmDiscard && !confirmDiscardUnsavedChanges()) {
        throw new Error("Cancelled.");
      }
      const state = await readOrganismFile(file);
      await applyLoadedOrganism({ state, file, fileHandle });
      return state;
    },
  };
}
