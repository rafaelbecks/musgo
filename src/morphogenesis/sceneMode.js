/**
 * Scene layout and compose-instance snapshots. No three.js import so node
 * can check line / circle / torus placement directly.
 */
import { DEFAULT_MORPH_PARAMS, MORPH_PARAM_KEYS } from "./morphParams.js";

export const SCENE_MODES = ["array", "compose"];
export const SCENE_LAYOUTS = ["line", "circle", "torus"];
export const SCENE_COUNT_MAX = 36;
export const SCENE_PROXIMITY_DEFAULT = 1;

const SNAPSHOT_SKIP = new Set(["leniaStatus", "mssgStatus", "ribsStatus"]);

export function createSceneState() {
  return {
    enabled: false,
    mode: "array",
    layout: "line",
    count: 3,
    proximity: SCENE_PROXIMITY_DEFAULT,
    range: 4,
    scale: 1,
    activeId: null,
    instances: [],
    copyNames: [],
  };
}

export const sceneState = createSceneState();

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function newInstanceId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  }
  return Math.random().toString(16).slice(2, 10);
}

export function clampSceneState(state = sceneState) {
  if (!SCENE_MODES.includes(state.mode)) state.mode = "array";
  if (!SCENE_LAYOUTS.includes(state.layout)) state.layout = "line";
  state.enabled = Boolean(state.enabled);
  state.count = Math.max(1, Math.min(SCENE_COUNT_MAX, Math.round(Number(state.count) || 1)));
  state.proximity = clampNumber(state.proximity, 0.05, 12, SCENE_PROXIMITY_DEFAULT);
  state.range = clampNumber(state.range, 0.05, 40, 4);
  state.scale = clampNumber(state.scale, 0.05, 4, 1);
  if (!Array.isArray(state.instances)) state.instances = [];
  if (state.instances.length > SCENE_COUNT_MAX) {
    state.instances.length = SCENE_COUNT_MAX;
  }
  if (state.activeId != null && !state.instances.some((item) => item.id === state.activeId)) {
    state.activeId = state.instances[0]?.id ?? null;
  }
  return state;
}

export function resetSceneState() {
  const next = createSceneState();
  sceneState.enabled = next.enabled;
  sceneState.mode = next.mode;
  sceneState.layout = next.layout;
  sceneState.count = next.count;
  sceneState.proximity = next.proximity;
  sceneState.range = next.range;
  sceneState.scale = next.scale;
  sceneState.activeId = next.activeId;
  sceneState.instances = [];
  sceneState.copyNames = [];
}

function normalizePosition(position) {
  if (!Array.isArray(position) || position.length < 3) return [0, 0, 0];
  return [0, 1, 2].map((i) => {
    const n = Number(position[i]);
    return Number.isFinite(n) ? n : 0;
  });
}

export function snapshotMorphParams(source = DEFAULT_MORPH_PARAMS) {
  const params = {};
  for (const key of MORPH_PARAM_KEYS) {
    if (SNAPSHOT_SKIP.has(key)) continue;
    if (source[key] !== undefined) params[key] = source[key];
  }
  return params;
}

export function createSceneInstance({ id, name, position, params } = {}) {
  return {
    id: typeof id === "string" && id ? id : newInstanceId(),
    name: typeof name === "string" && name ? name : "organism",
    position: normalizePosition(position),
    params: snapshotMorphParams(params || {}),
  };
}

export function applySceneState(data) {
  resetSceneState();
  if (!data || typeof data !== "object") return sceneState;
  if (typeof data.enabled === "boolean") sceneState.enabled = data.enabled;
  if (SCENE_MODES.includes(data.mode)) sceneState.mode = data.mode;
  if (SCENE_LAYOUTS.includes(data.layout)) sceneState.layout = data.layout;
  if (data.count !== undefined) sceneState.count = data.count;
  if (data.proximity !== undefined) sceneState.proximity = data.proximity;
  if (data.range !== undefined) sceneState.range = data.range;
  if (data.scale !== undefined) sceneState.scale = data.scale;
  if (Array.isArray(data.instances)) {
    sceneState.instances = data.instances.slice(0, SCENE_COUNT_MAX).map((raw, index) => {
      if (!raw || typeof raw !== "object") return null;
      const inst = createSceneInstance({
        id: raw.id,
        name: raw.name || `organism ${index + 1}`,
        position: raw.position,
        params: raw.params,
      });
      inst.textureSerial = Number(raw.textureSerial) || 0;
      if (raw.nameCustom && typeof raw.name === "string" && raw.name.trim()) {
        inst.name = raw.name.trim().slice(0, 80);
        inst.nameCustom = true;
      }
      if (raw.modulation && typeof raw.modulation === "object") {
        inst.modulation = raw.modulation;
      }
      return inst;
    }).filter(Boolean);
  }
  if (Array.isArray(data.copyNames)) {
    sceneState.copyNames = data.copyNames.slice(0, SCENE_COUNT_MAX).map((name) =>
      typeof name === "string" ? name.trim().slice(0, 80) : ""
    );
  }
  sceneState.activeId =
    typeof data.activeId === "string" ? data.activeId : sceneState.instances[0]?.id ?? null;
  return clampSceneState(sceneState);
}

export function serializeSceneState() {
  clampSceneState(sceneState);
  return {
    enabled: sceneState.enabled,
    mode: sceneState.mode,
    layout: sceneState.layout,
    count: sceneState.count,
    proximity: sceneState.proximity,
    range: sceneState.range,
    scale: sceneState.scale,
    activeId: sceneState.activeId,
    copyNames: Array.isArray(sceneState.copyNames) ? sceneState.copyNames.slice() : [],
    instances: sceneState.instances.map((inst) => ({
      id: inst.id,
      name: inst.name,
      nameCustom: Boolean(inst.nameCustom),
      position: normalizePosition(inst.position),
      textureSerial: Number(inst.textureSerial) || 0,
      modulation: inst.modulation || null,
      params: snapshotMorphParams(inst.params),
    })),
  };
}

/**
 * Copies of one organism.
 * Line: at the default proximity the endpoints span `range`; proximity
 * scales the gap, so range and proximity both change the result.
 * Circle: radius is `range`, grown when the chord would be shorter than
 * `proximity`.
 * Torus: major radius `range`, tube radius `proximity`.
 */
export function layoutCopyPositions({
  count = 1,
  proximity = SCENE_PROXIMITY_DEFAULT,
  range = 4,
  layout = "line",
} = {}) {
  const n = Math.max(1, Math.min(SCENE_COUNT_MAX, Math.round(Number(count) || 1)));
  const gap = clampNumber(proximity, 0, 80, SCENE_PROXIMITY_DEFAULT);
  const spanBase = clampNumber(range, 0, 80, 4);
  const positions = [];

  if (layout === "circle") {
    let radius = spanBase;
    if (n > 1) {
      const chordFactor = 2 * Math.sin(Math.PI / n);
      const minRadius = chordFactor > 1e-6 ? gap / chordFactor : 0;
      if (radius < minRadius) radius = minRadius;
    }
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * Math.PI * 2;
      positions.push([Math.cos(angle) * radius, 0, Math.sin(angle) * radius]);
    }
    return positions;
  }

  if (layout === "torus") {
    const major = Math.max(0, spanBase);
    const tube = Math.max(0, gap);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const theta = ((i + 0.5) / n) * Math.PI * 2;
      const phi = i * golden;
      const radial = major + tube * Math.cos(phi);
      positions.push([
        radial * Math.cos(theta),
        tube * Math.sin(phi),
        radial * Math.sin(theta),
      ]);
    }
    return positions;
  }

  const span = n > 1 ? spanBase * (gap / SCENE_PROXIMITY_DEFAULT) : 0;
  const step = n > 1 ? span / (n - 1) : 0;
  const start = -span / 2;
  for (let i = 0; i < n; i++) {
    positions.push([start + i * step, 0, 0]);
  }
  return positions;
}
