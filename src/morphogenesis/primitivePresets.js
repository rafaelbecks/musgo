/**
 * Showcase settings applied when a primitive is picked from the wizard.
 * Thumbnails in assets/primitives/ are rendered from these.
 */
export const PRIMITIVE_PRESETS = {
  torusknot: {
    torusKnotP: 3,
    torusKnotQ: 7,
    torusKnotTube: 0.22,
  },
  catenoids: {
    catenoidMode: "stacked",
    catenoidStackCount: 4,
    catenoidTwist: 0.6,
    catenoidDeform: 0.5,
  },
  gielis: {
    gielisPhiMode: "full",
    gielisVSegments: 160,
    gielisFamily1: "superellipse",
    gielisM1: 7,
    gielisN11: 0.2,
    gielisN12: 1.7,
    gielisN13: 1.7,
    gielisFamily2: "superellipse",
    gielisM2: 5,
    gielisN21: 0.6,
    gielisN22: 1,
    gielisN23: 1,
  },
  baschetLeaf: {
    leafHeightScale: 1.15,
    leafWidthScale: 0.7,
  },
  lsystem: {
    lsystemPreset: "plant",
    lsystemIterations: 5,
    lsystemTubeRadius: 0.07,
    lsystemTaper: 0.82,
  },
  dla: {
    dlaParticleCount: 3000,
    dlaUpBias: 0.45,
    dlaOutwardBias: 0.2,
  },
  lenia: {
    leniaPreset: "catenoctenium",
  },
  ribs: {
    ribsHost: "plane",
    ribsMode: "both",
    ribsResolution: 52,
    ribsIsoSpacing: 0.1,
    ribsAgents: 20,
    ribsWidth: 0.016,
    ribsShowHost: true,
    ribsShowNetwork: true,
    ribsPlaceNodes: false,
    ribsColor: "#7dbeff",
    ribsNodes: [],
  },
};

export function applyPrimitivePreset(params, shape) {
  Object.assign(params, PRIMITIVE_PRESETS[shape] ?? {});
}
