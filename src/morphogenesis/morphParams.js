import { LSYSTEM_PRESETS } from "./lsystem/grammars.js";
import {
  DLA_SEED_MODES,
  DLA_LAUNCH_MODES,
  DLA_CONNECTIVITY,
  DLA_ELEMENT_SHAPES,
  NOISE_TARGETS,
} from "./dla/constants.js";
import { LENIA_PRESET_IDS } from "./lenia/presets.js";
import { MSSG_PRESETS } from "./mssg/skeletons.js";
import { MSSG_MODES, MSSG_DOMAINS } from "./mssg/constants.js";
import { RIBS_HOSTS, RIBS_MODES } from "./ribs/constants.js";
import { isExperimental } from "../features.js";

/** Blender mesh primitives Three.js can build, plus the existing torus knot. Suzanne is omitted. */
export const SHAPE_PRIMITIVES = [
  "plane",
  "cube",
  "circle",
  "uvSphere",
  "cylinder",
  "cone",
  "torus",
  "torusknot",
];

export const SYSTEM_PRIMITIVES = [
  "catenoids",
  "gielis",
  "baschetLeaf",
  "lsystem",
  "dla",
  "lenia",
  "mssg",
  "ribs",
  "model",
];

export const MORPH_SHAPES = [...SHAPE_PRIMITIVES, ...SYSTEM_PRIMITIVES];

export const SHAPE_CATEGORY = Object.fromEntries([
  ...SHAPE_PRIMITIVES.map((id) => [id, "shapes"]),
  ...SYSTEM_PRIMITIVES.map((id) => [id, "systems"]),
]);

export const SHAPE_LABELS = {
  plane: "plane",
  cube: "cube",
  circle: "circle",
  uvSphere: "UV sphere",
  cylinder: "cylinder",
  cone: "cone",
  torus: "torus",
  torusknot: "torus knot",
  catenoids: "catenoids",
  gielis: "Gielis superformula",
  baschetLeaf: "Baschet leaf",
  lsystem: "L-system organism",
  dla: "DLA (moss / coral)",
  lenia: "Lenia creature",
  mssg: "minimal surface (MSSG)",
  ribs: "rib layout",
  model: "model collection",
};

export function shapesInCategory(category, { experimental = isExperimental() } = {}) {
  const list = category === "systems" ? SYSTEM_PRIMITIVES : SHAPE_PRIMITIVES;
  if (experimental) return list.slice();
  return list.filter((id) => id !== "lenia" && id !== "ribs");
}

export const morphParams = {
  shape: "torus",
  modelFile: "cosos/pututu",
  extent: 3,
  shapeSegments: 128,
  envelopeRadius: 1,
  torusTube: 0.35,
  circleVertices: 32,
  sphereRings: 16,
  cylinderRadius: 1,
  cylinderDepth: 2,
  cylinderVertices: 32,
  coneRadius1: 1,
  coneRadius2: 0,
  coneDepth: 2,
  coneVertices: 32,
  torusKnotRadius: 1,
  torusKnotTube: 0.35,
  torusKnotTubularSegments: 512,
  torusKnotRadialSegments: 64,
  torusKnotP: 2,
  torusKnotQ: 3,
  catenoidVSegments: 64,
  catenoidSpan: 1.2,
  catenoidDeform: 0.35,
  catenoidTwist: 0,
  catenoidMode: "catenoid",
  catenoidStackCount: 3,
  catenoidStackSpacing: 1.0,
  gielisA1: 1,
  gielisB1: 1,
  gielisM1: 6,
  gielisN11: 1,
  gielisN12: 1,
  gielisN13: 1,
  gielisFamily1: "superellipse",
  gielisA2: 1,
  gielisB2: 1,
  gielisM2: 3,
  gielisN21: 1,
  gielisN22: 1,
  gielisN23: 1,
  gielisFamily2: "superellipse",
  gielisPhiMode: "latitude",
  gielisVSegments: 64,
  leafRadius: 1,
  leafWidthScale: 0.55,
  leafHeightScale: 1.85,
  leafExponent: 0.85,
  leafAsymmetry: 0,
  leafTopPinch: 0.08,
  leafBottomPinch: 0.12,
  leafSkew: 0,
  leafResolution: 64,
  leafFoldDepth: 0.28,
  leafFoldPower: 1.15,
  leafBulge: 0.58,
  lsystemPreset: "shrimp",
  lsystemIterations: 3,
  lsystemAngle: 0,
  lsystemStep: 0.35,
  lsystemTubeRadius: 0.05,
  lsystemTaper: 0.9,
  lsystemBranchTaper: 0.78,
  lsystemLengthDecay: 0.94,
  lsystemSegments: 1,
  lsystemRadialSegments: 6,
  lsystemTubularDetail: 2,
  dlaParticleCount: 1200,
  dlaGridSize: 64,
  dlaSeed: 42,
  dlaSeedMode: "point",
  dlaLaunchMode: "sphere",
  dlaStickiness: 1,
  dlaMinNeighbors: 1,
  dlaHitsRequired: 1,
  dlaConnectivity: "full",
  dlaUpBias: 0,
  dlaOutwardBias: 0,
  dlaNoiseBias: 0,
  dlaNoiseScale: 0.15,
  dlaParticleRadius: 0.85,
  dlaMeshDetail: 1,
  dlaElementShape: "sphere",
  dlaOrientRandom: 1,
  leniaPreset: "orbium",
  leniaGridSize: 128,
  leniaR: 13,
  leniaT: 10,
  leniaMu: 0.15,
  leniaSigma: 0.015,
  leniaKn: 1,
  leniaGn: 1,
  leniaRingCount: 1,
  leniaRing0: 1,
  leniaRing1: 0,
  leniaRing2: 0,
  leniaRing3: 0,
  leniaThreshold: 0.08,
  leniaThickness: 0.45,
  leniaSpeed: 1,
  leniaRemeshEvery: 2,
  leniaAlive: true,
  leniaStatus: "idle",
  mssgPreset: "gyroid",
  mssgCells: 2,
  mssgResolution: 40,
  mssgMode: "wall",
  mssgDomain: "box",
  mssgIso: 0,
  mssgWeight: 1,
  mssgNormalize: false,
  mssgThickness: 0.08,
  mssgSigma: 1,
  mssgSmooth: 1,
  mssgShift: 0,
  mssgRotate: 0,
  mssgTwist: 0,
  mssgWaveAmp: 0,
  mssgWaveFreq: 1,
  mssgWavePhase: 0,
  mssgNoiseAmp: 0,
  mssgNoiseScale: 1,
  mssgFlow: 1,
  mssgStill: false,
  mssgShowSkeleton: true,
  mssgStatus: "",
  ribsHost: "plane",
  ribsMode: "both",
  ribsResolution: 48,
  ribsIsoSpacing: 0.12,
  ribsAgents: 18,
  ribsWidth: 0.018,
  ribsShowIso: true,
  ribsShowAgents: true,
  ribsShowSeams: true,
  ribsShowHost: true,
  ribsShowNetwork: true,
  ribsPlaceNodes: false,
  ribsColor: "#7dbeff",
  ribsUseInstances: false,
  ribsNodes: [],
  ribsStatus: "",
  rotationX: 0,
  rotationY: 0,
  rotationZ: 0,
  side: "double",
  color: "#7dbeff",
  glassEnabled: false,
  glassMetalness: 0,
  glassRoughness: 0.2,
  glassTransmission: 1,
  glassIor: 1.5,
  glassThickness: 2.5,
  glassEnvMapIntensity: 1.5,
  glassClearcoat: 1,
  glassClearcoatRoughness: 0.1,
  glassNormalScale: 0.3,
  glassClearcoatNormalScale: 0.2,
  glassNormalRepeat: 3,
  glassTransparent: true,
  customTextureEnabled: false,
  customTextureFileName: "",
  customTextureRole: "color",
  customTextureRepeatU: 1,
  customTextureRepeatV: 1,
  customTextureOffsetU: 0,
  customTextureOffsetV: 0,
  customTextureRotation: 0,
  customTextureWrap: "repeat",
  customTextureIntensity: 1,
  modelUseOriginalTexture: true,
  modelTextureIntensity: 1,
  noiseEnabled: false,
  noiseAmplitude: 0.25,
  noiseScale: 1.5,
  noiseScaleModEnabled: false,
  noiseScaleModRate: 0.25,
  noiseScaleModAmount: 0.5,
  noiseSeed: 42,
  noiseOctaves: 3,
  noiseMorphSpeed: 3,
  animateNoise: true,
  noiseTarget: "whole",
};

/** Frozen snapshot of factory morph defaults (for clean organism loads). */
export const DEFAULT_MORPH_PARAMS = Object.freeze({ ...morphParams });

export const MORPH_PARAM_KEYS = Object.keys(morphParams);

export function clampMorphParams() {
  if (morphParams.shape === "lopezros") {
    morphParams.shape = "catenoids";
  }
  if (morphParams.shape === "grid") morphParams.shape = "plane";
  if (morphParams.shape === "icosphere") morphParams.shape = "uvSphere";
  if (!isExperimental() && (morphParams.shape === "lenia" || morphParams.shape === "ribs")) {
    morphParams.shape = "torus";
  }
  if (!MORPH_SHAPES.includes(morphParams.shape)) {
    morphParams.shape = "torus";
  }
  migrateLegacyCatenoidParams();
  morphParams.noiseOctaves = Math.max(1, Math.min(5, Math.round(morphParams.noiseOctaves)));
  morphParams.torusKnotP = Math.max(1, Math.round(morphParams.torusKnotP));
  morphParams.torusKnotQ = Math.max(1, Math.round(morphParams.torusKnotQ));
  morphParams.circleVertices = Math.max(3, Math.min(128, Math.round(morphParams.circleVertices)));
  morphParams.sphereRings = Math.max(2, Math.min(64, Math.round(morphParams.sphereRings)));
  morphParams.cylinderRadius = Math.max(0.05, Math.min(3, morphParams.cylinderRadius));
  morphParams.cylinderDepth = Math.max(0.05, Math.min(6, morphParams.cylinderDepth));
  morphParams.cylinderVertices = Math.max(
    3,
    Math.min(128, Math.round(morphParams.cylinderVertices))
  );
  morphParams.coneRadius1 = Math.max(0.05, Math.min(3, morphParams.coneRadius1));
  morphParams.coneRadius2 = Math.max(0, Math.min(3, morphParams.coneRadius2));
  morphParams.coneDepth = Math.max(0.05, Math.min(6, morphParams.coneDepth));
  morphParams.coneVertices = Math.max(3, Math.min(128, Math.round(morphParams.coneVertices)));
  if (!["catenoid", "stacked"].includes(morphParams.catenoidMode)) {
    morphParams.catenoidMode =
      morphParams.catenoidMode === "stacked catenoids" ? "stacked" : "catenoid";
  }
  morphParams.catenoidStackCount = Math.max(
    2,
    Math.min(7, Math.round(morphParams.catenoidStackCount))
  );
  morphParams.catenoidStackSpacing = Math.max(0.35, morphParams.catenoidStackSpacing);
  morphParams.catenoidVSegments = Math.max(
    12,
    Math.min(256, Math.round(morphParams.catenoidVSegments))
  );
  for (const i of ["1", "2"]) {
    if (morphParams[`gielisA${i}`] === 0) morphParams[`gielisA${i}`] = 1e-3;
    if (morphParams[`gielisB${i}`] === 0) morphParams[`gielisB${i}`] = 1e-3;
    if (morphParams[`gielisN${i}1`] === 0) morphParams[`gielisN${i}1`] = 1e-3;
  }
  if (!["superellipse", "superrose", "superspiral"].includes(morphParams.gielisFamily1)) {
    morphParams.gielisFamily1 = "superellipse";
  }
  if (!["superellipse", "superrose", "superspiral"].includes(morphParams.gielisFamily2)) {
    morphParams.gielisFamily2 = "superellipse";
  }
  if (!["latitude", "full"].includes(morphParams.gielisPhiMode)) {
    morphParams.gielisPhiMode = "latitude";
  }
  morphParams.gielisVSegments = Math.max(16, Math.min(256, Math.round(morphParams.gielisVSegments)));
  morphParams.leafRadius = Math.max(0.05, morphParams.leafRadius);
  morphParams.leafWidthScale = Math.max(0.05, morphParams.leafWidthScale);
  morphParams.leafHeightScale = Math.max(0.05, morphParams.leafHeightScale);
  morphParams.leafExponent = Math.max(0.05, morphParams.leafExponent);
  morphParams.leafTopPinch = Math.max(0, Math.min(0.95, morphParams.leafTopPinch));
  morphParams.leafBottomPinch = Math.max(0, Math.min(0.95, morphParams.leafBottomPinch));
  morphParams.leafResolution = Math.max(8, Math.min(256, Math.round(morphParams.leafResolution)));
  morphParams.leafFoldDepth = Math.max(0, Math.min(1.5, morphParams.leafFoldDepth));
  morphParams.leafFoldPower = Math.max(0.2, Math.min(3, morphParams.leafFoldPower));
  morphParams.leafBulge = Math.max(0.15, Math.min(0.85, morphParams.leafBulge));
  if (!LSYSTEM_PRESETS.includes(morphParams.lsystemPreset)) {
    morphParams.lsystemPreset = "shrimp";
  }
  morphParams.lsystemIterations = Math.max(
    1,
    Math.min(20, Math.round(morphParams.lsystemIterations))
  );
  morphParams.lsystemAngle = Math.max(0, Math.min(90, morphParams.lsystemAngle));
  morphParams.lsystemStep = Math.max(0.05, Math.min(1.5, morphParams.lsystemStep));
  morphParams.lsystemTubeRadius = Math.max(
    0.005,
    Math.min(0.25, morphParams.lsystemTubeRadius)
  );
  morphParams.lsystemTaper = Math.max(0.5, Math.min(0.99, morphParams.lsystemTaper));
  morphParams.lsystemBranchTaper = Math.max(
    0.4,
    Math.min(1, morphParams.lsystemBranchTaper)
  );
  morphParams.lsystemLengthDecay = Math.max(
    0.7,
    Math.min(1, morphParams.lsystemLengthDecay)
  );
  morphParams.lsystemSegments = Math.max(
    1,
    Math.min(6, Math.round(morphParams.lsystemSegments))
  );
  morphParams.lsystemRadialSegments = Math.max(
    3,
    Math.min(16, Math.round(morphParams.lsystemRadialSegments))
  );
  morphParams.lsystemTubularDetail = Math.max(
    1,
    Math.min(6, Math.round(morphParams.lsystemTubularDetail))
  );
  if (!DLA_SEED_MODES.includes(morphParams.dlaSeedMode)) {
    morphParams.dlaSeedMode = "point";
  }
  if (!DLA_LAUNCH_MODES.includes(morphParams.dlaLaunchMode)) {
    morphParams.dlaLaunchMode = "sphere";
  }
  if (!DLA_CONNECTIVITY.includes(morphParams.dlaConnectivity)) {
    morphParams.dlaConnectivity = "full";
  }
  morphParams.dlaParticleCount = Math.max(
    50,
    Math.min(8000, Math.round(morphParams.dlaParticleCount))
  );
  morphParams.dlaGridSize = Math.max(
    32,
    Math.min(128, Math.round(morphParams.dlaGridSize))
  );
  morphParams.dlaSeed = Math.max(0, Math.min(99999, Math.round(morphParams.dlaSeed)));
  morphParams.dlaStickiness = Math.max(0.01, Math.min(1, morphParams.dlaStickiness));
  morphParams.dlaMinNeighbors = Math.max(
    1,
    Math.min(8, Math.round(morphParams.dlaMinNeighbors))
  );
  morphParams.dlaHitsRequired = Math.max(
    1,
    Math.min(40, Math.round(morphParams.dlaHitsRequired))
  );
  morphParams.dlaUpBias = Math.max(-1, Math.min(1, morphParams.dlaUpBias));
  morphParams.dlaOutwardBias = Math.max(-1, Math.min(1, morphParams.dlaOutwardBias));
  morphParams.dlaNoiseBias = Math.max(0, Math.min(1, morphParams.dlaNoiseBias));
  morphParams.dlaNoiseScale = Math.max(0.02, Math.min(2, morphParams.dlaNoiseScale));
  morphParams.dlaParticleRadius = Math.max(
    0.3,
    Math.min(1.4, morphParams.dlaParticleRadius)
  );
  morphParams.dlaMeshDetail = Math.max(
    0,
    Math.min(2, Math.round(morphParams.dlaMeshDetail))
  );
  if (!DLA_ELEMENT_SHAPES.includes(morphParams.dlaElementShape)) {
    morphParams.dlaElementShape = "sphere";
  }
  morphParams.dlaOrientRandom = Math.max(0, Math.min(1, morphParams.dlaOrientRandom));
  if (!LENIA_PRESET_IDS.includes(morphParams.leniaPreset)) {
    morphParams.leniaPreset = "orbium";
  }
  morphParams.leniaGridSize = Math.max(
    64,
    Math.min(256, Math.round(morphParams.leniaGridSize))
  );
  morphParams.leniaR = Math.max(3, Math.min(48, Math.round(morphParams.leniaR)));
  morphParams.leniaT = Math.max(1, Math.min(64, morphParams.leniaT));
  morphParams.leniaMu = Math.max(0.01, Math.min(0.5, morphParams.leniaMu));
  morphParams.leniaSigma = Math.max(0.001, Math.min(0.12, morphParams.leniaSigma));
  morphParams.leniaKn = Math.max(1, Math.min(4, Math.round(morphParams.leniaKn)));
  morphParams.leniaGn = Math.max(1, Math.min(3, Math.round(morphParams.leniaGn)));
  morphParams.leniaRingCount = Math.max(
    1,
    Math.min(4, Math.round(morphParams.leniaRingCount))
  );
  for (let i = 0; i < 4; i++) {
    const key = `leniaRing${i}`;
    morphParams[key] = Math.max(0, Math.min(1, morphParams[key] ?? 0));
  }
  morphParams.leniaThreshold = Math.max(0.01, Math.min(0.5, morphParams.leniaThreshold));
  morphParams.leniaThickness = Math.max(0.05, Math.min(1.5, morphParams.leniaThickness));
  morphParams.leniaSpeed = Math.max(0.1, Math.min(4, morphParams.leniaSpeed));
  morphParams.leniaRemeshEvery = Math.max(
    1,
    Math.min(8, Math.round(morphParams.leniaRemeshEvery))
  );
  if (!MSSG_PRESETS.includes(morphParams.mssgPreset)) morphParams.mssgPreset = "gyroid";
  if (!MSSG_MODES.includes(morphParams.mssgMode)) morphParams.mssgMode = "wall";
  if (!MSSG_DOMAINS.includes(morphParams.mssgDomain)) morphParams.mssgDomain = "box";
  morphParams.mssgCells = Math.max(1, Math.min(4, Math.round(morphParams.mssgCells)));
  morphParams.mssgResolution = Math.max(
    16,
    Math.min(96, Math.round(morphParams.mssgResolution))
  );
  morphParams.mssgIso = Math.max(-0.6, Math.min(0.6, morphParams.mssgIso));
  morphParams.mssgWeight = Math.max(0.5, Math.min(2, morphParams.mssgWeight));
  morphParams.mssgThickness = Math.max(0.01, Math.min(0.4, morphParams.mssgThickness));
  morphParams.mssgSigma = Math.max(0, Math.min(3, morphParams.mssgSigma));
  morphParams.mssgSmooth = Math.max(0, Math.min(4, Math.round(morphParams.mssgSmooth)));
  morphParams.mssgShift = Math.max(-0.5, Math.min(0.5, morphParams.mssgShift));
  morphParams.mssgWaveAmp = Math.max(0, Math.min(0.25, morphParams.mssgWaveAmp));
  morphParams.mssgWaveFreq = Math.max(0.25, Math.min(4, morphParams.mssgWaveFreq));
  morphParams.mssgNoiseAmp = Math.max(0, Math.min(0.3, morphParams.mssgNoiseAmp));
  morphParams.mssgNoiseScale = Math.max(0.2, Math.min(4, morphParams.mssgNoiseScale));
  morphParams.mssgFlow = Math.max(0, Math.min(3, morphParams.mssgFlow));
  if (!RIBS_HOSTS.includes(morphParams.ribsHost)) morphParams.ribsHost = "plane";
  if (!RIBS_MODES.includes(morphParams.ribsMode)) morphParams.ribsMode = "both";
  morphParams.ribsResolution = Math.max(16, Math.min(96, Math.round(morphParams.ribsResolution)));
  morphParams.ribsIsoSpacing = Math.max(0.04, Math.min(0.4, morphParams.ribsIsoSpacing));
  morphParams.ribsAgents = Math.max(4, Math.min(48, Math.round(morphParams.ribsAgents)));
  morphParams.ribsWidth = Math.max(0.004, Math.min(0.08, morphParams.ribsWidth));
  if (!Array.isArray(morphParams.ribsNodes)) morphParams.ribsNodes = [];
  if (!NOISE_TARGETS.includes(morphParams.noiseTarget)) {
    morphParams.noiseTarget = "whole";
  }
  morphParams.customTextureRepeatU = Math.max(0.01, morphParams.customTextureRepeatU);
  morphParams.customTextureRepeatV = Math.max(0.01, morphParams.customTextureRepeatV);
  morphParams.customTextureOffsetU = Math.max(-1, Math.min(1, morphParams.customTextureOffsetU));
  morphParams.customTextureOffsetV = Math.max(-1, Math.min(1, morphParams.customTextureOffsetV));
  morphParams.customTextureRotation = ((morphParams.customTextureRotation % 360) + 360) % 360;
  morphParams.customTextureIntensity = Math.max(
    0,
    Math.min(1, morphParams.customTextureIntensity)
  );
  morphParams.modelTextureIntensity = Math.max(
    0,
    Math.min(1, morphParams.modelTextureIntensity)
  );
  morphParams.customTextureRole = normalizeCustomTextureRole(morphParams.customTextureRole);
  morphParams.customTextureWrap = normalizeCustomTextureWrap(morphParams.customTextureWrap);
}

function normalizeCustomTextureRole(role) {
  if (role === "color map" || role === "color") return "color";
  if (role === "normal map" || role === "normal") return "normal";
  if (role === "color + normal" || role === "color+normal") return "color+normal";
  return "color";
}

function normalizeCustomTextureWrap(wrap) {
  if (wrap === "clamp to edge" || wrap === "clamp") return "clamp";
  return "repeat";
}

function migrateLegacyCatenoidParams() {
  const legacy = [
    ["catenoidVSegments", "minimalVSegments"],
    ["catenoidSpan", "lopezRosSpan"],
    ["catenoidDeform", "lopezRosDeform"],
    ["catenoidTwist", "lopezRosTwist"],
    ["catenoidMode", "lopezRosMode"],
    ["catenoidStackCount", "lopezRosStackCount"],
    ["catenoidStackSpacing", "lopezRosStackSpacing"],
  ];
  for (const [next, prev] of legacy) {
    if (morphParams[prev] !== undefined) {
      morphParams[next] = morphParams[prev];
    }
  }
}
