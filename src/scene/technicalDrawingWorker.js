/**
 * Hidden-line projection runs here so the editor can keep painting the
 * progress overlay. three-edge-projection's intersection pass is synchronous
 * and would otherwise freeze the page until the SVG downloads.
 */
import * as THREE from "https://esm.sh/three@0.185.1";
import { ProjectionGenerator } from "https://esm.sh/gh/gkjohnson/three-edge-projection@v0.0.12/src/index.js?deps=three@0.185.1,three-mesh-bvh@0.10.0";

function yieldToWorker() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function meshFromPayload(item) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(item.position, 3));
  if (item.index) geometry.setIndex(new THREE.BufferAttribute(item.index, 1));
  return new THREE.Mesh(geometry);
}

function positionsFromGeometry(geometry) {
  const attr = geometry?.attributes?.position;
  if (!attr) return new Float32Array(0);
  return attr.array instanceof Float32Array ? attr.array.slice() : new Float32Array(attr.array);
}

self.onmessage = async (event) => {
  const { id, meshes, angleThreshold, includeIntersectionEdges } = event.data || {};
  try {
    const root = new THREE.Group();
    for (const item of meshes || []) root.add(meshFromPayload(item));

    const generator = new ProjectionGenerator();
    generator.angleThreshold = angleThreshold;
    generator.includeIntersectionEdges = Boolean(includeIntersectionEdges);
    generator.iterationTime = 16;

    const task = generator.generate(root, {
      onProgress: (percent, message) => {
        self.postMessage({ id, type: "progress", percent, message });
      },
    });

    let step = task.next();
    while (!step.done) {
      await yieldToWorker();
      step = task.next();
    }

    const visible = positionsFromGeometry(step.value.visibleEdges.getLineGeometry());
    const hidden = positionsFromGeometry(step.value.hiddenEdges.getLineGeometry());
    self.postMessage({ id, type: "done", visible, hidden }, [visible.buffer, hidden.buffer]);

    root.traverse((obj) => obj.geometry?.dispose?.());
  } catch (err) {
    self.postMessage({
      id,
      type: "error",
      message: err?.message || "Drawing projection failed.",
    });
  }
};
