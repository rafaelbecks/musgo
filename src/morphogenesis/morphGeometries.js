import * as THREE from "three";
import { morphParams } from "./morphParams.js";
import { createGielisGeometry, updateGielisGeometry } from "./gielis.js";
import { createCatenoidsGeometry } from "./catenoids.js";
import { createBaschetLeafGeometry, updateBaschetLeafGeometry } from "./baschetLeaf/index.js";
import { createLSystemGeometry } from "./lsystem/index.js";
import { createDlaGeometry, updateDlaGeometry } from "./dla/index.js";
import { createLeniaGeometry } from "./lenia/index.js";
import { createMssgGeometry } from "./mssg/index.js";
import { createRibsGeometry } from "./ribs/index.js";

export function createMorphGeometry(shape, extent, params = morphParams) {
  const segments = Math.max(16, Math.floor(params.shapeSegments));

  const size = extent * params.envelopeRadius;

  switch (shape) {
    case "plane":
      return new THREE.PlaneGeometry(size, size, segments, segments);

    case "cube": {
      const seg = Math.max(1, Math.floor(segments / 16));
      return new THREE.BoxGeometry(size, size, size, seg, seg, seg);
    }

    case "circle":
      return new THREE.CircleGeometry(
        size * 0.5,
        Math.max(3, Math.floor(params.circleVertices ?? 32))
      );

    case "uvSphere":
      return new THREE.SphereGeometry(
        size * 0.5,
        segments,
        Math.max(2, Math.floor(params.sphereRings ?? 16))
      );

    case "cylinder": {
      const radius = size * 0.5 * (params.cylinderRadius ?? 1);
      const depth = size * (params.cylinderDepth ?? 2) * 0.5;
      const radial = Math.max(3, Math.floor(params.cylinderVertices ?? 32));
      const heightSeg = Math.max(1, Math.floor(segments / 16));
      return new THREE.CylinderGeometry(radius, radius, depth, radial, heightSeg);
    }

    case "cone": {
      const radiusBottom = size * 0.5 * (params.coneRadius1 ?? 1);
      const radiusTop = size * 0.5 * (params.coneRadius2 ?? 0);
      const depth = size * (params.coneDepth ?? 2) * 0.5;
      const radial = Math.max(3, Math.floor(params.coneVertices ?? 32));
      const heightSeg = Math.max(1, Math.floor(segments / 16));
      return new THREE.CylinderGeometry(radiusTop, radiusBottom, depth, radial, heightSeg);
    }

    case "torus": {
      const major = size * 0.5;
      const tube = major * params.torusTube;
      return new THREE.TorusGeometry(
        major,
        tube,
        Math.max(8, Math.floor(segments * 0.5)),
        segments
      );
    }

    case "torusknot": {
      const scale = extent * params.envelopeRadius * 0.5;
      return new THREE.TorusKnotGeometry(
        scale * params.torusKnotRadius,
        scale * params.torusKnotTube,
        Math.max(3, Math.floor(params.torusKnotTubularSegments)),
        Math.max(3, Math.floor(params.torusKnotRadialSegments)),
        Math.max(1, Math.floor(params.torusKnotP)),
        Math.max(1, Math.floor(params.torusKnotQ))
      );
    }

    case "catenoids":
      return createCatenoidsGeometry(extent, params);

    case "gielis":
      return createGielisGeometry(extent, params);

    case "baschetLeaf":
      return createBaschetLeafGeometry(extent, params);

    case "lsystem":
      return createLSystemGeometry(extent, params);

    case "dla":
      return createDlaGeometry(extent, params);

    case "lenia":
      return createLeniaGeometry(extent, params);

    case "mssg":
      return createMssgGeometry(extent, params);

    case "ribs":
      return createRibsGeometry(extent, params);

    default:
      return new THREE.TorusGeometry(1, 0.35, 16, 64);
  }
}

/** Rewrite base positions when only live deform params changed. */
export function updateMorphGeometry(geometry, shape, extent, params = morphParams) {
  switch (shape) {
    case "gielis":
      return updateGielisGeometry(geometry, extent, params);
    case "baschetLeaf":
      return updateBaschetLeafGeometry(geometry, extent, params);
    case "dla":
      return updateDlaGeometry(geometry, extent, params);
    default:
      return false;
  }
}

export function getMorphSide(side) {
  switch (side) {
    case "inside":
      return THREE.BackSide;
    case "double":
      return THREE.DoubleSide;
    default:
      return THREE.FrontSide;
  }
}
