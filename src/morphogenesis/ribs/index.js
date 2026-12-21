/**
 * Rib layout / curve network.
 *
 * Port of the geometric core of Rib Layout Generation for Cast Metal Plates
 * by Mania Aghaei Meibodi, DART Laboratory (University of Michigan), with
 * Benjamin Dillenburger (dbt, ETH Zürich), 2021.
 *
 * Supports seed a distance field on a host surface. Isocurves of that field
 * and agent curves that follow its gradient form the network; ribs are tubes
 * along those curves. The host may be a plate, disk, or a curved shape.
 */
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sceneState } from "../sceneMode.js";
import { RIBS_HOSTS, RIBS_MODES } from "./constants.js";
import {
  createHostGeometry,
  defaultSupports,
  normalizeNodes,
  projectPointToHost,
  readRibsHost,
} from "./hosts.js";
import { buildCurveNetwork, polylinesToSegments } from "./network.js";
import { curvesToRibGeometry, hostNormalsForPoints, supportMarkers } from "./tubes.js";

export { RIBS_HOSTS, RIBS_MODES };

export function readRibsParams(params) {
  return {
    host: readRibsHost(params),
    mode: RIBS_MODES.includes(params.ribsMode) ? params.ribsMode : "both",
    resolution: Math.max(16, Math.min(96, Math.round(params.ribsResolution ?? 48))),
    isoSpacing: Math.max(0.02, params.ribsIsoSpacing ?? 0.12),
    agentCount: Math.max(4, Math.min(48, Math.round(params.ribsAgents ?? 18))),
    width: Math.max(0.004, params.ribsWidth ?? 0.018),
    showIso: params.ribsShowIso !== false,
    showAgents: params.ribsShowAgents !== false,
    showSeams: params.ribsShowSeams !== false,
    showHost: params.ribsShowHost !== false,
    useInstances: Boolean(params.ribsUseInstances),
    nodes: normalizeNodes(params.ribsNodes),
  };
}

let buildContext = { instanceId: null, origin: [0, 0, 0] };

/** Set by morphSystem before building a ribs mesh for a compose instance. */
export function setRibsBuildContext(ctx = {}) {
  buildContext = {
    instanceId: ctx.instanceId ?? sceneState.activeId ?? null,
    origin: Array.isArray(ctx.origin) ? ctx.origin : [0, 0, 0],
  };
}

function instanceSupports(params) {
  if (!params.ribsUseInstances) return [];
  if (!sceneState.enabled || sceneState.mode !== "compose") return [];
  const selfId = buildContext.instanceId ?? sceneState.activeId;
  const origin = buildContext.origin ?? [0, 0, 0];
  const points = [];
  for (const inst of sceneState.instances) {
    if (inst.id === selfId) continue;
    points.push([
      inst.position[0] - origin[0],
      inst.position[1] - origin[1],
      inst.position[2] - origin[2],
    ]);
  }
  return points;
}

export function collectSupports(extent, params, hostGeometry) {
  const cfg = readRibsParams(params);
  const raw = [];
  if (cfg.nodes.length) raw.push(...cfg.nodes);
  else raw.push(...defaultSupports(cfg.host, extent, params));
  raw.push(...instanceSupports(params));
  const projected = [];
  for (const p of raw) {
    const q = projectPointToHost(hostGeometry, p);
    const dup = projected.some(
      (o) => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) < 1e-3
    );
    if (!dup) projected.push(q);
  }
  return projected;
}

function overlayFromNetwork(host, network) {
  const iso = [];
  const agents = [];
  const seams = [];
  polylinesToSegments(network.iso, iso);
  polylinesToSegments(network.agents, agents);
  polylinesToSegments(network.seams, seams);
  polylinesToSegments(network.rings, seams);
  const isoPos = new Float32Array(iso);
  const agentPos = new Float32Array(agents);
  const seamPos = new Float32Array(seams);
  return {
    iso: isoPos,
    agents: agentPos,
    seams: seamPos,
    isoNormal: hostNormalsForPoints(host, isoPos),
    agentsNormal: hostNormalsForPoints(host, agentPos),
    seamsNormal: hostNormalsForPoints(host, seamPos),
  };
}

export function createRibsGeometry(extent, params) {
  const t0 = performance.now();
  const cfg = readRibsParams(params);
  const host = createHostGeometry(extent, params);
  if (!host.attributes.normal) host.computeVertexNormals();
  const supports = collectSupports(extent, params, host);
  const size = Math.max(0.1, extent * (params.envelopeRadius ?? 1));
  let network;
  try {
    network = buildCurveNetwork(host, supports, {
      isoSpacing: cfg.isoSpacing * size,
      agentCount: cfg.agentCount,
      showIso: cfg.showIso,
      showAgents: cfg.showAgents,
      showSeams: cfg.showSeams,
    });
  } catch (err) {
    console.error("[ribs] network failed", err);
    params.ribsStatus = "network failed";
    const fallback = host.clone();
    fallback.userData.ribsHost = host;
    fallback.userData.ribsSupports = supports;
    return fallback;
  }

  const ribCurves = [...network.iso, ...network.agents, ...network.seams, ...network.rings];
  const radius = cfg.width * size;
  const ribs = curvesToRibGeometry(host, ribCurves, {
    radius,
    radialSegments: 6,
    lift: radius * 0.15,
  });
  const markers = supportMarkers(host, supports, radius * 1.8);
  markers.deleteAttribute("uv");
  ribs.deleteAttribute("uv");

  const parts = [];
  if (cfg.mode !== "network") {
    if (ribs.attributes.position) parts.push(ribs);
    if (markers.attributes.position) parts.push(markers);
  }

  let geometry;
  if (cfg.mode === "network" || !parts.length) {
    geometry = host.clone();
  } else {
    geometry = mergeGeometries(parts, false);
    if (!geometry) geometry = ribs.attributes.position ? ribs : host.clone();
  }

  for (const part of parts) {
    if (part !== host && part !== geometry) part.dispose();
  }
  if (ribs !== geometry) ribs.dispose();
  if (markers !== geometry) markers.dispose();

  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  geometry.userData.ribsHost = host;
  geometry.userData.ribsOverlay = overlayFromNetwork(host, network);
  geometry.userData.ribsSupports = supports;

  const curves = network.iso.length + network.agents.length + network.seams.length;
  params.ribsStatus = supports.length
    ? `${supports.length} supports · ${curves} curves · ${(performance.now() - t0).toFixed(0)} ms`
    : "add nodes or enable instances";
  return geometry;
}

export function addRibNode(params, point, currentSupports = []) {
  const nodes = normalizeNodes(params.ribsNodes);
  if (!nodes.length && currentSupports.length) {
    for (const p of currentSupports) nodes.push([p[0], p[1], p[2]]);
  }
  nodes.push([point[0], point[1], point[2]]);
  params.ribsNodes = nodes;
}

export function removeNearestRibNode(params, point, maxDist = 0.25) {
  const nodes = normalizeNodes(params.ribsNodes);
  if (!nodes.length) return false;
  let best = -1;
  let bestD = maxDist;
  for (let i = 0; i < nodes.length; i++) {
    const d = Math.hypot(nodes[i][0] - point[0], nodes[i][1] - point[1], nodes[i][2] - point[2]);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  if (best < 0) return false;
  nodes.splice(best, 1);
  params.ribsNodes = nodes;
  return true;
}

export function resetRibNodes(params) {
  params.ribsNodes = [];
}
