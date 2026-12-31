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
import { bindPoint2 } from "../ui/pointBindings.js";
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
  {
    onGlassEnable,
    onOrganismLoaded,
    onPickPrimitive,
    refreshPane,
    pane,
    materialTab,
    deformTab,
  } = {}
) {
  const folder = container;
  const materialRoot = materialTab ?? folder;
  const deformRoot = deformTab ?? folder;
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
      label: "Model",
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
    .addButton({ title: SHAPE_LABELS[morphParams.shape] ?? morphParams.shape, label: "Primitive" })
    .on("click", () => onPickPrimitive?.());

  function syncPrimitivePick() {
    primitiveButton.title = SHAPE_LABELS[morphParams.shape] ?? morphParams.shape;
  }

  modelFolder = folder.addFolder({ title: "Model collection", expanded: true });
  buildModelControls();

  bind(folder, morphParams, "extent", { label: "Extent", min: 0.5, max: 10, step: 0.1 }, onChange);

  segmentsInput = bind(
    folder,
    morphParams,
    "shapeSegments",
    { label: "Segments", min: 16, max: 256, step: 1 },
    onChange
  );

  bind(
    folder,
    morphParams,
    "envelopeRadius",
    { label: "Radius scale", min: 0.3, max: 3, step: 0.05 },
    onChange
  );

  shapeFolders.circle = folder.addFolder({ title: "Circle", expanded: true });
  bind(
    shapeFolders.circle,
    morphParams,
    "circleVertices",
    { label: "Vertices", min: 3, max: 128, step: 1 },
    onChange
  );

  shapeFolders.uvSphere = folder.addFolder({ title: "UV sphere", expanded: true });
  bind(
    shapeFolders.uvSphere,
    morphParams,
    "sphereRings",
    { label: "Rings", min: 2, max: 64, step: 1 },
    onChange
  );

  shapeFolders.cylinder = folder.addFolder({ title: "Cylinder", expanded: true });
  bind(
    shapeFolders.cylinder,
    morphParams,
    "cylinderRadius",
    { label: "Radius", min: 0.05, max: 3, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.cylinder,
    morphParams,
    "cylinderDepth",
    { label: "Depth", min: 0.05, max: 6, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.cylinder,
    morphParams,
    "cylinderVertices",
    { label: "Vertices", min: 3, max: 128, step: 1 },
    onChange
  );

  shapeFolders.cone = folder.addFolder({ title: "Cone", expanded: true });
  bind(
    shapeFolders.cone,
    morphParams,
    "coneRadius1",
    { label: "Radius 1", min: 0.05, max: 3, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.cone,
    morphParams,
    "coneRadius2",
    { label: "Radius 2", min: 0, max: 3, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.cone,
    morphParams,
    "coneDepth",
    { label: "Depth", min: 0.05, max: 6, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.cone,
    morphParams,
    "coneVertices",
    { label: "Vertices", min: 3, max: 128, step: 1 },
    onChange
  );

  shapeFolders.torus = folder.addFolder({ title: "Torus", expanded: true });
  bind(
    shapeFolders.torus,
    morphParams,
    "torusTube",
    { label: "Tube", min: 0.05, max: 0.8, step: 0.01 },
    onChange
  );

  shapeFolders.knot = folder.addFolder({ title: "Torus knot", expanded: true });
  bind(
    shapeFolders.knot,
    morphParams,
    "torusKnotRadius",
    { label: "Radius", min: 0.2, max: 2, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.knot,
    morphParams,
    "torusKnotTube",
    { label: "Tube", min: 0.05, max: 0.8, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.knot,
    morphParams,
    "torusKnotTubularSegments",
    { label: "Tubular segs", min: 16, max: 512, step: 1 },
    onChange
  );
  bind(
    shapeFolders.knot,
    morphParams,
    "torusKnotRadialSegments",
    { label: "Radial segs", min: 4, max: 64, step: 1 },
    onChange
  );
  bind(shapeFolders.knot, morphParams, "torusKnotP", { label: "P", min: 1, max: 12, step: 1 }, onChange);
  bind(shapeFolders.knot, morphParams, "torusKnotQ", { label: "Q", min: 1, max: 12, step: 1 }, onChange);

  shapeFolders.catenoids = folder.addFolder({ title: "Catenoids", expanded: true });
  bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidVSegments",
    { label: "V segments", min: 16, max: 256, step: 1 },
    onChange
  );
  bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidMode",
    { label: "Mode", options: CATENOID_MODE_OPTIONS },
    (ev) => {
      syncShapeFolders();
      onChange?.(ev);
    }
  );
  bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidSpan",
    { label: "Span", min: 0.4, max: 2.5, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidDeform",
    { label: "Deform", min: -0.8, max: 0.8, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidTwist",
    { label: "Twist", min: -Math.PI, max: Math.PI, step: 0.01 },
    onChange
  );
  shapeFolders.catenoidStackCount = bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidStackCount",
    { label: "Stack count", min: 2, max: 7, step: 1 },
    onChange
  );
  shapeFolders.catenoidStackSpacing = bind(
    shapeFolders.catenoids,
    morphParams,
    "catenoidStackSpacing",
    { label: "Neck span", min: 0.35, max: 5, step: 0.05 },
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
  bind(gielisTheta, morphParams, "gielisFamily1", { label: "Family", options: GIELIS_FAMILY_OPTIONS }, onChange);
  bind(gielisTheta, morphParams, "gielisA1", { label: "A", min: 0.05, max: 4, step: 0.05 }, onChange);
  bind(gielisTheta, morphParams, "gielisB1", { label: "B", min: 0.05, max: 4, step: 0.05 }, onChange);
  bind(gielisTheta, morphParams, "gielisM1", { label: "M", min: 0, max: 20, step: 0.1 }, onChange);
  bind(gielisTheta, morphParams, "gielisN11", { label: "N1", min: -20, max: 40, step: 0.1 }, onChange);
  bind(gielisTheta, morphParams, "gielisN12", { label: "N2", min: -20, max: 40, step: 0.1 }, onChange);
  bind(gielisTheta, morphParams, "gielisN13", { label: "N3", min: -20, max: 40, step: 0.1 }, onChange);

  const gielisPhi = shapeFolders.gielis.addFolder({ title: "φ set (latitude)", expanded: true });
  bind(gielisPhi, morphParams, "gielisFamily2", { label: "Family", options: GIELIS_FAMILY_OPTIONS }, onChange);
  bind(gielisPhi, morphParams, "gielisA2", { label: "A", min: 0.05, max: 4, step: 0.05 }, onChange);
  bind(gielisPhi, morphParams, "gielisB2", { label: "B", min: 0.05, max: 4, step: 0.05 }, onChange);
  bind(gielisPhi, morphParams, "gielisM2", { label: "M", min: 0, max: 20, step: 0.1 }, onChange);
  bind(gielisPhi, morphParams, "gielisN21", { label: "N1", min: -20, max: 40, step: 0.1 }, onChange);
  bind(gielisPhi, morphParams, "gielisN22", { label: "N2", min: -20, max: 40, step: 0.1 }, onChange);
  bind(gielisPhi, morphParams, "gielisN23", { label: "N3", min: -20, max: 40, step: 0.1 }, onChange);

  shapeFolders.leaf = folder.addFolder({ title: "Leaf", expanded: true });
  bind(shapeFolders.leaf, morphParams, "leafRadius", { label: "Radius", min: 0.1, max: 3, step: 0.05 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafWidthScale", { label: "WidthScale", min: 0.1, max: 2, step: 0.05 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafHeightScale", { label: "HeightScale", min: 0.2, max: 3, step: 0.05 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafExponent", { label: "Exponent", min: 0.1, max: 5, step: 0.05 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafAsymmetry", { label: "Asymmetry", min: -0.8, max: 0.8, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafTopPinch", { label: "TopPinch", min: 0, max: 0.9, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafBottomPinch", { label: "BottomPinch", min: 0, max: 0.9, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafSkew", { label: "Skew", min: -1, max: 1, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafBulge", { label: "Bulge", min: 0.2, max: 0.8, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafFoldDepth", { label: "Fold", min: 0, max: 1, step: 0.01 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafFoldPower", { label: "Fold curve", min: 0.3, max: 2.5, step: 0.05 }, onChange);
  bind(shapeFolders.leaf, morphParams, "leafResolution", { label: "Resolution", min: 8, max: 256, step: 1 }, onChange);

  shapeFolders.lsystem = folder.addFolder({ title: "L-system organism", expanded: true });
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemPreset",
    { label: "Grammar", options: LSYSTEM_PRESET_OPTIONS },
    (ev) => {
      syncShapeFolders();
      onChange?.(ev);
    }
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemIterations",
    { label: "Iterations", min: 1, max: 20, step: 1 },
    onChange
  );
  shapeFolders.lsystemSegments = bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemSegments",
    { label: "Segments/step", min: 1, max: 6, step: 1 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemAngle",
    { label: "Angle° (0=auto)", min: 0, max: 90, step: 0.5 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemStep",
    { label: "Step", min: 0.05, max: 1.2, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemTubeRadius",
    { label: "Tube radius", min: 0.01, max: 0.2, step: 0.005 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemBranchTaper",
    { label: "Branch taper", min: 0.4, max: 1, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemTaper",
    { label: "Radius taper (!)", min: 0.5, max: 0.99, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemLengthDecay",
    { label: "Length decay", min: 0.7, max: 1, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemRadialSegments",
    { label: "Radial segs", min: 3, max: 16, step: 1 },
    onChange
  );
  bind(
    shapeFolders.lsystem,
    morphParams,
    "lsystemTubularDetail",
    { label: "Tube detail", min: 1, max: 6, step: 1 },
    onChange
  );

  shapeFolders.dla = folder.addFolder({ title: "DLA (moss / coral)", expanded: true });
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaParticleCount",
    { label: "Particles", min: 50, max: 8000, step: 50 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaGridSize",
    { label: "Grid size", min: 32, max: 128, step: 4 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaSeed",
    { label: "Seed", min: 0, max: 99999, step: 1 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaSeedMode",
    { label: "Seed structure", options: DLA_SEED_MODE_OPTIONS },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaLaunchMode",
    { label: "Launch", options: DLA_LAUNCH_MODE_OPTIONS },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaConnectivity",
    { label: "Neighbors", options: DLA_CONNECTIVITY_OPTIONS },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaStickiness",
    { label: "Stickiness", min: 0.01, max: 1, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaMinNeighbors",
    { label: "Min neighbors", min: 1, max: 8, step: 1 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaHitsRequired",
    { label: "Hits to stick", min: 1, max: 40, step: 1 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaUpBias",
    { label: "Up bias", min: -1, max: 1, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaOutwardBias",
    { label: "Outward bias", min: -1, max: 1, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaNoiseBias",
    { label: "Noise flow", min: 0, max: 1, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaNoiseScale",
    { label: "Noise scale", min: 0.02, max: 2, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaParticleRadius",
    { label: "Blob radius", min: 0.3, max: 1.4, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaElementShape",
    { label: "Element", options: DLA_ELEMENT_SHAPE_OPTIONS },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaOrientRandom",
    { label: "Orient random", min: 0, max: 1, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.dla,
    morphParams,
    "dlaMeshDetail",
    { label: "Mesh detail", min: 0, max: 2, step: 1 },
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
    { label: "Species", options: LENIA_PRESET_OPTIONS },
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
    { label: "Status", readonly: true },
    null
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaAlive",
    { label: "Alive" },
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
    { label: "Grid", min: 64, max: 256, step: 64 },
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
    { label: "Rings", min: 1, max: 4, step: 1 },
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
    { label: "Mesh threshold", min: 0.01, max: 0.4, step: 0.01 },
    onChange
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaThickness",
    { label: "Thickness", min: 0.05, max: 1.5, step: 0.05 },
    onChange
  );
  bind(
    shapeFolders.lenia,
    morphParams,
    "leniaSpeed",
    { label: "Speed", min: 0.1, max: 4, step: 0.1 },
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
  bind(mssg, MSSG_CREDIT, "method", { label: "Method", readonly: true }, null);
  bind(mssg, morphParams, "mssgPreset", { label: "Skeleton", options: MSSG_PRESET_OPTIONS }, onChange);
  bind(mssg, morphParams, "mssgCells", { label: "Cells / count", min: 1, max: 4, step: 1 }, onChange);
  bind(
    mssg,
    morphParams,
    "mssgMode",
    { label: "Surface", options: MSSG_MODE_OPTIONS },
    async () => {
      syncShapeFolders();
      await onChange?.();
    }
  );
  shapeFolders.mssgDomain = bind(
    mssg,
    morphParams,
    "mssgDomain",
    { label: "Domain", options: MSSG_DOMAIN_OPTIONS },
    onChange
  );
  bind(mssg, morphParams, "mssgIso", { label: "Iso τ", min: -0.6, max: 0.6, step: 0.005 }, onChange);
  bind(mssg, morphParams, "mssgWeight", { label: "B weight", min: 0.5, max: 2, step: 0.01 }, onChange);
  bind(mssg, morphParams, "mssgNormalize", { label: "Normalized field" }, onChange);
  shapeFolders.mssgThickness = bind(
    mssg,
    morphParams,
    "mssgThickness",
    { label: "Shell thickness", min: 0.01, max: 0.4, step: 0.005 },
    onChange
  );
  bind(mssg, morphParams, "mssgResolution", { label: "Resolution", min: 16, max: 96, step: 4 }, onChange);
  bind(mssg, morphParams, "mssgSigma", { label: "Field smoothing", min: 0, max: 3, step: 0.05 }, onChange);
  bind(mssg, morphParams, "mssgSmooth", { label: "Mesh smoothing", min: 0, max: 4, step: 1 }, onChange);
  bind(mssg, morphParams, "mssgShowSkeleton", { label: "Show skeleton" }, null);
  bind(mssg, morphParams, "mssgStatus", { label: "Status", readonly: true }, null);

  const mssgMotion = mssg.addFolder({ title: "Skeleton motion", expanded: true });
  bind(mssgMotion, morphParams, "mssgShift", { label: "Shift B", min: -0.5, max: 0.5, step: 0.005 }, onChange);
  bind(mssgMotion, morphParams, "mssgRotate", { label: "Rotate B", min: -Math.PI, max: Math.PI, step: 0.01 }, onChange);
  bind(mssgMotion, morphParams, "mssgTwist", { label: "Twist", min: -Math.PI * 2, max: Math.PI * 2, step: 0.01 }, onChange);
  bind(mssgMotion, morphParams, "mssgWaveAmp", { label: "Counter-wave", min: 0, max: 0.25, step: 0.005 }, onChange);
  bind(mssgMotion, morphParams, "mssgWaveFreq", { label: "Wave freq", min: 0.25, max: 4, step: 0.05 }, onChange);
  bind(mssgMotion, morphParams, "mssgWavePhase", { label: "Wave phase", min: 0, max: Math.PI * 2, step: 0.01 }, onChange);
  bind(mssgMotion, morphParams, "mssgNoiseAmp", { label: "Drift", min: 0, max: 0.3, step: 0.005 }, onChange);
  bind(mssgMotion, morphParams, "mssgNoiseScale", { label: "Drift scale", min: 0.2, max: 4, step: 0.05 }, onChange);
  bind(mssgMotion, morphParams, "mssgFlow", { label: "Flow", min: 0, max: 3, step: 0.05 }, null);
  bind(mssgMotion, morphParams, "mssgStill", { label: "Still skeleton" }, onChange);

  shapeFolders.ribs = folder.addFolder({
    title: "Rib layout",
    expanded: true,
  });
  const ribs = shapeFolders.ribs;
  bind(ribs, RIBS_CREDIT_FIELD, "method", { label: "Method", readonly: true }, null);
  bind(ribs, morphParams, "ribsHost", { label: "Host", options: RIBS_HOST_OPTIONS }, onChange);
  bind(ribs, morphParams, "ribsMode", { label: "Display", options: RIBS_MODE_OPTIONS }, onChange);
  bind(ribs, morphParams, "ribsResolution", { label: "Resolution", min: 16, max: 96, step: 4 }, onChange);
  bind(ribs, morphParams, "ribsIsoSpacing", { label: "Iso spacing", min: 0.04, max: 0.4, step: 0.005 }, onChange);
  bind(ribs, morphParams, "ribsAgents", { label: "Agents / support", min: 4, max: 48, step: 1 }, onChange);
  bind(ribs, morphParams, "ribsWidth", { label: "Rib width", min: 0.004, max: 0.08, step: 0.001 }, onChange);
  bind(ribs, morphParams, "ribsShowIso", { label: "Isocurves" }, onChange);
  bind(ribs, morphParams, "ribsShowAgents", { label: "Agent curves" }, onChange);
  bind(ribs, morphParams, "ribsShowSeams", { label: "Seams" }, onChange);
  bind(ribs, morphParams, "ribsShowHost", { label: "Show host" }, onChange);
  bind(ribs, morphParams, "ribsShowNetwork", { label: "Show network" }, null);
  bind(ribs, morphParams, "ribsPlaceNodes", { label: "Click to place nodes" }, null);
  bind(ribs, morphParams, "ribsColor", { label: "Tube color" }, onChange);
  bind(ribs, morphParams, "ribsUseInstances", { label: "Use scene instances" }, onChange);
  bind(ribs, morphParams, "ribsStatus", { label: "Status", readonly: true }, null);
  ribs.addButton({ title: "Reset nodes" }).on("click", async () => {
    resetRibNodes(morphParams);
    await onChange?.();
  });

  const rotFolder = folder.addFolder({ title: "Transform", expanded: true });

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
    label: "Rotation",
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

  const sceneFolder = folder.addFolder({ title: "Scene", expanded: false });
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
      label: "Active",
      options,
    });
    instanceInput.on("change", () => {
      if (syncingSceneUi) return;
      void morphSystem.activateInstance(sceneState.activeId);
    });
    syncSceneControls();
  }

  sceneFolder.addBinding(sceneState, "enabled", { label: "Enabled" }).on("change", async () => {
    if (sceneState.enabled && sceneState.mode === "compose") {
      morphSystem.ensureComposeInstances?.();
      rebuildInstanceInput();
    }
    syncSceneControls();
    await onChange?.();
  });
  sceneFolder.addBinding(sceneState, "mode", {
    label: "Mode",
    options: { copies: "array", compose: "compose" },
  }).on("change", async () => {
    if (sceneState.enabled && sceneState.mode === "compose") {
      morphSystem.ensureComposeInstances?.();
    }
    rebuildInstanceInput();
    syncSceneControls();
    await onChange?.();
  });
  moveInput = sceneFolder.addBinding(moveToggle, "move", { label: "Move" });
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
    { label: "Layout", options: { line: "line", circle: "circle", torus: "torus" } },
    onChange
  );
  countInput = bind(
    sceneFolder,
    sceneState,
    "count",
    { label: "Count", min: 1, max: 36, step: 1 },
    onChange
  );
  proximityInput = bind(
    sceneFolder,
    sceneState,
    "proximity",
    { label: "Proximity", min: 0.05, max: 8, step: 0.05 },
    onChange
  );
  rangeInput = bind(
    sceneFolder,
    sceneState,
    "range",
    { label: "Range", min: 0.1, max: 20, step: 0.05 },
    onChange
  );
  scaleInput = bind(
    sceneFolder,
    sceneState,
    "scale",
    { label: "Scale", min: 0.2, max: 3, step: 0.05 },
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

  bind(materialRoot, morphParams, "side", { label: "Side", options: SIDE_OPTIONS }, onChange);
  bind(materialRoot, morphParams, "color", { label: "Color" }, onChange);

  const textureFolder = materialRoot.addFolder({ title: "Texture", expanded: true });

  const glassFolder = textureFolder.addFolder({ title: "Material texture", expanded: false });
  const glassBindings = [];
  let syncGlassFolder = null;

  const glassEnabledInput = glassFolder.addBinding(morphParams, "glassEnabled", {
    label: "Material texture",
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
      { label: "Metalness", min: 0, max: 1, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassRoughness",
      { label: "Roughness", min: 0, max: 1, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassTransmission",
      { label: "Transmission", min: 0, max: 1, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassIor",
      { label: "Index of reflection", min: 1, max: 2.33, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassThickness",
      { label: "Thickness", min: 0, max: 5, step: 0.1 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassEnvMapIntensity",
      { label: "Env intensity", min: 0, max: 3, step: 0.1 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassClearcoat",
      { label: "Clearcoat", min: 0, max: 1, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassClearcoatRoughness",
      { label: "Clearcoat rough", min: 0, max: 1, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassNormalScale",
      { label: "Normal scale", min: 0, max: 5, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassClearcoatNormalScale",
      { label: "Coat normal", min: 0, max: 5, step: 0.01 },
      onChange
    )
  );
  glassBindings.push(
    bind(
      glassFolder,
      morphParams,
      "glassNormalRepeat",
      { label: "Normal repeat", min: 1, max: 8, step: 1 },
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
      { label: "Original texture" },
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
      { label: "Surface mix", min: 0, max: 1, step: 0.01 },
      () => {
        morphSystem.applyMaterial();
        onChange?.();
      }
    )
  );
  const modelTexLabelsBinding = modelTexFolder.addBinding(modelTexInfo, "labels", {
    label: "Materials",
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
  let customTexRepeat = null;
  let customTexOffset = null;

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
    label: "File",
    readonly: true,
  });

  customTexBindings.push(
    bind(
      customTexFolder,
      morphParams,
      "customTextureIntensity",
      { label: "Surface mix", min: 0, max: 1, step: 0.01 },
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
      { label: "Role", options: CUSTOM_TEXTURE_ROLE_OPTIONS },
      () => {
        morphSystem.refreshCustomTexture();
        onChange?.();
      }
    )
  );
  customTexRepeat = bindPoint2(
    customTexFolder,
    morphParams,
    { x: "customTextureRepeatU", y: "customTextureRepeatV" },
    {
      label: "Repeat",
      x: { min: 0.01, max: 32, step: 0.01 },
      y: { min: 0.01, max: 32, step: 0.01 },
    },
    () => {
      morphSystem.refreshCustomTexture();
      onChange?.();
    }
  );
  customTexBindings.push(customTexRepeat.binding);
  customTexOffset = bindPoint2(
    customTexFolder,
    morphParams,
    { x: "customTextureOffsetU", y: "customTextureOffsetV" },
    {
      label: "Offset",
      x: { min: -1, max: 1, step: 0.01 },
      y: { min: -1, max: 1, step: 0.01 },
    },
    () => {
      morphSystem.refreshCustomTexture();
      onChange?.();
    }
  );
  customTexBindings.push(customTexOffset.binding);
  customTexBindings.push(
    bind(
      customTexFolder,
      morphParams,
      "customTextureRotation",
      { label: "Rotation °", min: 0, max: 360, step: 1 },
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
      { label: "Wrap", options: TEXTURE_WRAP_OPTIONS },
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

  const noiseFolder = deformRoot.addFolder({ title: "Noise deformation", expanded: true });
  bind(noiseFolder, morphParams, "noiseEnabled", { label: "Enabled" }, onChange);
  noiseTargetInput = bind(
    noiseFolder,
    morphParams,
    "noiseTarget",
    { label: "Target", options: NOISE_TARGET_OPTIONS },
    onChange
  );
  bind(
    noiseFolder,
    morphParams,
    "noiseAmplitude",
    { label: "Amplitude", min: 0, max: 1, step: 0.01 },
    onChange
  );
  bind(
    noiseFolder,
    morphParams,
    "noiseScale",
    { label: "Frequency", min: 0.1, max: 5, step: 0.05 },
    onChange
  );
  bind(noiseFolder, morphParams, "noiseSeed", { label: "Seed", min: 0, max: 9999, step: 1 }, onChange);
  bind(noiseFolder, morphParams, "noiseOctaves", { label: "Octaves", min: 1, max: 5, step: 1 }, onChange);
  bind(
    noiseFolder,
    morphParams,
    "noiseMorphSpeed",
    { label: "Morph speed", min: 0.5, max: 10, step: 0.1 },
    onChange
  );
  bind(noiseFolder, morphParams, "animateNoise", { label: "Animate freq" }, onChange);

  const modFolder = noiseFolder.addFolder({ title: "Frequency LFO", expanded: false });
  bind(modFolder, morphParams, "noiseScaleModEnabled", { label: "Enabled" }, onChange);
  bind(
    modFolder,
    morphParams,
    "noiseScaleModRate",
    { label: "Rate Hz", min: 0.01, max: 2, step: 0.01 },
    onChange
  );
  bind(
    modFolder,
    morphParams,
    "noiseScaleModAmount",
    { label: "Depth", min: 0, max: 2, step: 0.05 },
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
    customTexRepeat?.sync();
    customTexOffset?.sync();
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
      syncCustomTexFolder();
      customTexRepeat?.sync();
      customTexOffset?.sync();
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
