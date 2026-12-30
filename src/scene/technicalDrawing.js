/**
 * CAD-style hidden-line view. Live orbiting uses filled faces in the
 * background colour plus depth-tested edges, matching FreeCAD Hidden Line.
 * SVG export runs three-edge-projection so visible (and optional draw-through)
 * edges are true vector hidden-line segments.
 */
import * as THREE from "three";

export const TECHNICAL_DRAWING_DEFAULTS = {
  background: "#f3f3f1",
  lineColor: "#1c9ad6",
  hiddenColor: "#c5c5c5",
  drawThrough: false,
  edges: "mesh",
  creaseAngle: 20,
  includeIntersections: true,
};

const CAMERA_TO_Y = new THREE.Matrix4().makeRotationX(-Math.PI / 2);

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function yieldToUi() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function serializeMesh(mesh) {
  const position = mesh.geometry.attributes.position;
  const index = mesh.geometry.index;
  return {
    position: position.array.slice(),
    index: index ? index.array.slice() : null,
  };
}

function runProjectionWorker(payload, onProgress) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./technicalDrawingWorker.js", import.meta.url), {
      type: "module",
    });
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const finish = (fn, value) => {
      worker.terminate();
      fn(value);
    };
    worker.onmessage = (event) => {
      const data = event.data || {};
      if (data.id !== id) return;
      if (data.type === "progress") {
        onProgress?.(data.percent, data.message);
        return;
      }
      if (data.type === "done") {
        finish(resolve, data);
        return;
      }
      finish(reject, new Error(data.message || "Drawing projection failed."));
    };
    worker.onerror = (event) => {
      finish(reject, new Error(event.message || "Drawing worker failed."));
    };
    worker.postMessage({ id, ...payload });
  });
}

function disposeObject(root) {
  root.traverse((obj) => {
    obj.geometry?.dispose?.();
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) mat?.dispose?.();
  });
}

function edgeGeometry(geometry, params) {
  if (params.edges === "crease") {
    return new THREE.EdgesGeometry(geometry, params.creaseAngle);
  }
  return new THREE.WireframeGeometry(geometry);
}

function drawingKey(meshes, params, noiseStamp) {
  return [
    params.edges,
    params.creaseAngle,
    noiseStamp,
    ...meshes.map((mesh) =>
      [
        mesh.userData.sourceUuid,
        mesh.userData.geometryUuid,
        mesh.userData.positionVersion,
        mesh.position.toArray().join(","),
        mesh.quaternion.toArray().join(","),
        mesh.scale.toArray().join(","),
      ].join(":")
    ),
  ].join("|");
}

function segmentsFromPositions(positions) {
  const lines = [];
  if (!positions?.length) return lines;
  for (let i = 0; i + 5 < positions.length; i += 6) {
    lines.push({
      x1: positions[i],
      y1: positions[i + 2],
      x2: positions[i + 3],
      y2: positions[i + 5],
    });
  }
  return lines;
}

async function pathFromLines(lines, onChunk) {
  const parts = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    parts.push(
      `M${line.x1.toFixed(4)} ${line.y1.toFixed(4)}L${line.x2.toFixed(4)} ${line.y2.toFixed(4)}`
    );
    if (i > 0 && i % 2500 === 0) {
      onChunk?.(i / lines.length);
      await yieldToUi();
    }
  }
  return parts.join("");
}

async function svgFromSegments({
  visible,
  hidden,
  background,
  lineColor,
  hiddenColor,
  drawThrough,
  onProgress,
}) {
  const all = drawThrough ? visible.concat(hidden) : visible;
  if (!all.length) {
    throw new Error("No edges to export.");
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const line of all) {
    minX = Math.min(minX, line.x1, line.x2);
    minY = Math.min(minY, line.y1, line.y2);
    maxX = Math.max(maxX, line.x1, line.x2);
    maxY = Math.max(maxY, line.y1, line.y2);
  }
  const pad = Math.max(maxX - minX, maxY - minY, 1) * 0.06;
  minX -= pad;
  minY -= pad;
  maxX += pad;
  maxY += pad;
  const width = maxX - minX;
  const height = maxY - minY;
  const stroke = Math.max(width, height) * 0.0015;

  const hiddenMarkup =
    drawThrough && hidden.length
      ? `<path d="${await pathFromLines(hidden, (t) => onProgress?.(0.9 + t * 0.04))}" fill="none" stroke="${hiddenColor}" stroke-width="${stroke.toFixed(
          4
        )}" stroke-linecap="round"/>`
      : "";

  const visiblePath = await pathFromLines(visible, (t) => onProgress?.(0.94 + t * 0.05));

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX.toFixed(4)} ${minY.toFixed(4)} ${width.toFixed(
    4
  )} ${height.toFixed(4)}" width="${Math.round(width * 120)}" height="${Math.round(height * 120)}">
  <rect x="${minX.toFixed(4)}" y="${minY.toFixed(4)}" width="${width.toFixed(4)}" height="${height.toFixed(
    4
  )}" fill="${background}"/>
  ${hiddenMarkup}
  <path d="${visiblePath}" fill="none" stroke="${lineColor}" stroke-width="${stroke.toFixed(
    4
  )}" stroke-linecap="round"/>
</svg>
`;
}

function phaseProgress(percent, message) {
  const text = String(message || "");
  if (/intersect/i.test(text)) return null;
  if (/extract/i.test(text)) return 0.08;
  if (/filter/i.test(text)) return 0.28;
  if (/clip/i.test(text)) return 0.35 + Math.max(0, Math.min(1, percent || 0)) * 0.5;
  return Number.isFinite(percent) ? percent : null;
}

export function createTechnicalDrawing({
  scene,
  camera,
  renderer,
  morphSystem,
  loading,
} = {}) {
  const params = { ...TECHNICAL_DRAWING_DEFAULTS };
  const overlay = new THREE.Group();
  overlay.name = "technical-drawing";
  overlay.visible = false;
  scene.add(overlay);

  const fillMaterial = new THREE.MeshBasicMaterial({
    color: params.background,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const lineMaterial = new THREE.LineBasicMaterial({
    color: params.lineColor,
    toneMapped: false,
    depthWrite: false,
  });
  const hiddenMaterial = new THREE.LineBasicMaterial({
    color: params.hiddenColor,
    toneMapped: false,
    depthWrite: false,
    depthFunc: THREE.GreaterDepth,
  });

  let active = false;
  let exporting = false;
  let lastKey = "";
  let savedBackground = null;
  let savedToneMapping = null;
  let savedClear = null;
  const hiddenRoots = [];

  function applyColors() {
    fillMaterial.color.set(params.background);
    lineMaterial.color.set(params.lineColor);
    hiddenMaterial.color.set(params.hiddenColor);
    if (active) {
      scene.background = new THREE.Color(params.background);
      renderer.setClearColor(params.background, 1);
    }
  }

  function clearOverlay() {
    while (overlay.children.length) {
      const child = overlay.children[0];
      overlay.remove(child);
      disposeObject(child);
    }
  }

  function hideSceneRoots() {
    for (const child of scene.children) {
      if (child === overlay) continue;
      if (!hiddenRoots.some((entry) => entry.child === child)) {
        hiddenRoots.push({ child, visible: child.visible });
      }
      child.visible = false;
    }
  }

  function restoreSceneRoots() {
    for (const entry of hiddenRoots) {
      entry.child.visible = entry.visible;
    }
    hiddenRoots.length = 0;
  }

  function rebuildOverlay() {
    const meshes = morphSystem.captureDrawingMeshes?.() ?? [];
    const noiseStamp = `${morphSystem.getNoiseMix?.() ?? 0}:${morphSystem.getSculptRevision?.() ?? 0}`;
    const key = drawingKey(meshes, params, noiseStamp);
    if (key === lastKey && overlay.children.length) {
      for (const mesh of meshes) mesh.geometry.dispose();
      return;
    }
    lastKey = key;
    clearOverlay();
    for (const mesh of meshes) {
      const group = new THREE.Group();
      group.position.copy(mesh.position);
      group.quaternion.copy(mesh.quaternion);
      group.scale.copy(mesh.scale);
      const fill = new THREE.Mesh(mesh.geometry, fillMaterial);
      fill.renderOrder = 0;
      const edges = edgeGeometry(mesh.geometry, params);
      const hidden = new THREE.LineSegments(edges, hiddenMaterial);
      hidden.visible = params.drawThrough;
      hidden.renderOrder = 1;
      const visible = new THREE.LineSegments(edges.clone(), lineMaterial);
      visible.renderOrder = 2;
      group.add(hidden, fill, visible);
      overlay.add(group);
    }
  }

  function setActive(next) {
    const on = Boolean(next);
    if (on === active) return active;
    active = on;
    overlay.visible = on;
    if (on) {
      savedBackground = scene.background;
      savedToneMapping = renderer.toneMapping;
      savedClear = renderer.getClearColor(new THREE.Color()).getHex();
      renderer.toneMapping = THREE.NoToneMapping;
      hideSceneRoots();
      applyColors();
      lastKey = "";
      rebuildOverlay();
    } else {
      restoreSceneRoots();
      clearOverlay();
      lastKey = "";
      scene.background = savedBackground;
      if (savedToneMapping != null) renderer.toneMapping = savedToneMapping;
      if (savedClear != null) renderer.setClearColor(savedClear, 0);
    }
    return active;
  }

  function update() {
    if (!active) return;
    hideSceneRoots();
    overlay.visible = true;
    if (exporting) return;
    rebuildOverlay();
    applyColors();
    overlay.traverse((obj) => {
      if (obj.isLineSegments && obj.material === hiddenMaterial) {
        obj.visible = params.drawThrough;
      }
    });
  }

  function render() {
    renderer.render(scene, camera);
  }

  function setParam(key, value) {
    if (!(key in params)) return;
    params[key] = value;
    if (key === "background" || key === "lineColor" || key === "hiddenColor") {
      applyColors();
    }
    if (key === "edges" || key === "creaseAngle") {
      lastKey = "";
    }
    if (key === "drawThrough") {
      overlay.traverse((obj) => {
        if (obj.isLineSegments && obj.material === hiddenMaterial) {
          obj.visible = params.drawThrough;
        }
      });
    }
  }

  async function exportSvg({ filename = "musgo-drawing.svg" } = {}) {
    if (exporting) return { ok: false, reason: "Export already running." };
    exporting = true;
    loading?.begin("drawing");
    const baked = [];
    try {
      await yieldToUi();
      const meshes = morphSystem.captureDrawingMeshes?.({ worldSpace: true }) ?? [];
      baked.push(...meshes);
      if (!meshes.length) {
        throw new Error("No organism mesh to draw.");
      }

      camera.updateMatrixWorld();
      const toProjection = new THREE.Matrix4()
        .copy(CAMERA_TO_Y)
        .multiply(camera.matrixWorldInverse);

      const payload = [];
      for (const mesh of meshes) {
        mesh.geometry.applyMatrix4(toProjection);
        payload.push(serializeMesh(mesh));
        await yieldToUi();
      }

      const result = await runProjectionWorker(
        {
          meshes: payload,
          angleThreshold: params.edges === "crease" ? params.creaseAngle : 0.1,
          includeIntersectionEdges: Boolean(params.includeIntersections),
        },
        (percent, message) => {
          loading?.setProgress?.(phaseProgress(percent, message));
          if (message) loading?.setLabel?.(message);
        }
      );

      loading?.setLabel?.("Writing SVG");
      loading?.setProgress?.(0.9);
      const visible = segmentsFromPositions(result.visible);
      const hidden = params.drawThrough ? segmentsFromPositions(result.hidden) : [];
      const svg = await svgFromSegments({
        visible,
        hidden,
        background: params.background,
        lineColor: params.lineColor,
        hiddenColor: params.hiddenColor,
        drawThrough: params.drawThrough,
        onProgress: (value) => loading?.setProgress?.(value),
      });
      loading?.setProgress?.(1);
      downloadBlob(new Blob([svg], { type: "image/svg+xml" }), filename);
      return { ok: true, visible: visible.length, hidden: hidden.length };
    } finally {
      exporting = false;
      loading?.end("drawing");
      for (const mesh of baked) mesh.geometry?.dispose?.();
    }
  }

  return {
    params,
    isActive: () => active,
    isExporting: () => exporting,
    setActive,
    toggle: () => setActive(!active),
    setParam,
    update,
    render,
    exportSvg,
    dispose() {
      if (active) setActive(false);
      scene.remove(overlay);
      fillMaterial.dispose();
      lineMaterial.dispose();
      hiddenMaterial.dispose();
    },
  };
}
