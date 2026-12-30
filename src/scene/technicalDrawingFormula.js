/**
 * Live specimen formulae for the technical-drawing panel.
 * Parametric shapes get the sampled surface equation. Noise is a seeded
 * displacement on that surface. Compose / array are rigid placements of
 * those surfaces, not a new combined formula.
 */
import { morphParams, SHAPE_LABELS } from "../morphogenesis/morphParams.js";
import { sceneState } from "../morphogenesis/sceneMode.js";
import { resolveLSystemGrammar } from "../morphogenesis/lsystem/grammars.js";

function n(value, digits = 3) {
  const x = Number(value);
  if (!Number.isFinite(x)) return "?";
  const text = x.toFixed(digits).replace(/\.?0+$/, "");
  return text === "-0" ? "0" : text;
}

function displayMath(lines) {
  return ["$$", ...lines, "$$"].join("\n");
}

function envelope(family, angle) {
  if (family === "superrose") return `\\cos(2.5 ${angle})`;
  if (family === "superspiral") return `e^{0.1 ${angle}}`;
  return "1";
}

function gielisRadius(set, angle) {
  const env = envelope(set.family, angle);
  const body =
    `\\left(\\left|\\frac{\\cos(${n(set.m)}${angle}/4)}{${n(set.a)}}\\right|^{${n(set.n2)}}` +
    `+\\left|\\frac{\\sin(${n(set.m)}${angle}/4)}{${n(set.b)}}\\right|^{${n(set.n3)}}\\right)^{-1/${n(set.n1)}}`;
  return env === "1" ? body : `${env}\\,${body}`;
}

function gielisSet(params, index) {
  const i = String(index);
  return {
    a: params[`gielisA${i}`] ?? 1,
    b: params[`gielisB${i}`] ?? 1,
    m: params[`gielisM${i}`] ?? 0,
    n1: params[`gielisN${i}1`] ?? 1,
    n2: params[`gielisN${i}2`] ?? 1,
    n3: params[`gielisN${i}3`] ?? 1,
    family: params[`gielisFamily${i}`] ?? "superellipse",
  };
}

function fbmNote(seed, octaves) {
  return [
    `Seed $${seed}$ shuffles the Perlin permutation with the Park–Miller LCG $s\\leftarrow 16807\\,s\\bmod(2^{31}-1)$.`,
    displayMath([
      `\\mathrm{fbm}_{${seed}}^{${octaves}}(\\mathbf{q})=\\frac{\\sum_{o=0}^{${octaves - 1}}2^{-o}N_{${seed}}(2^{o}\\mathbf{q})}{\\sum_{o=0}^{${octaves - 1}}2^{-o}}`,
    ]),
  ].join("\n\n");
}

function noiseBlock(params, mix) {
  if (!params.noiseEnabled || mix <= 0.0001) return "";
  const seed = Math.abs(Math.floor(params.noiseSeed)) || 1;
  const octaves = Math.max(1, Math.floor(params.noiseOctaves ?? 3));
  const freq = n((params.noiseScale ?? 1.5) * 0.08, 4);
  const amp = n(params.noiseAmplitude ?? 0.25);
  const mixText = n(mix);
  const freqNote = params.noiseScaleModEnabled
    ? `Frequency $f$ is LFO-modulated around $${n(params.noiseScale ?? 1.5)}$. The live drawing uses the current value.`
    : `Frequency scale is $0.08\\times${n(params.noiseScale ?? 1.5)}=${freq}$.`;

  if (params.noiseTarget === "element") {
    return [
      "Noise moves each element as a rigid piece. $R$ is the bounding-sphere radius of the undeformed mesh.",
      displayMath([
        "\\begin{aligned}",
        `\\mathbf{d}&=R\\,${amp}\\,${mixText}\\,(n_x,n_y,n_z)\\\\`,
        `s&=1+n_s\\,${amp}\\,${mixText}\\,0.45\\\\`,
        `\\mathbf{p}'&=\\mathbf{c}+\\mathbf{d}+s(\\mathbf{p}-\\mathbf{c})`,
        "\\end{aligned}",
      ]),
      `Each $n$ is $\\mathrm{fbm}_{${seed}}^{${octaves}}$ sampled at the element centre, with seed offsets on the three axes and a fourth sample for scale. ${freqNote}`,
      fbmNote(seed, octaves),
    ].join("\n\n");
  }

  return [
    "Noise is seeded fractal Perlin displacement along the surface normal. $R$ is the bounding-sphere radius of the undeformed mesh.",
    displayMath([
      `\\mathbf{p}'=\\mathbf{p}+\\hat{\\mathbf{n}}(\\mathbf{p})\\,R\\,${amp}\\,${mixText}\\,\\mathrm{fbm}_{${seed}}^{${octaves}}(${freq}\\,\\mathbf{p})`,
    ]),
    freqNote,
    fbmNote(seed, octaves),
  ].join("\n\n");
}

function sceneBlock() {
  if (!sceneState.enabled) return "";
  if (sceneState.mode === "array") {
    return `Array places $${sceneState.count}$ rigid copies of this surface on a ${sceneState.layout}. The formula stays the same; only the copy transforms change.`;
  }
  const lines = sceneState.instances.map((inst, i) => {
    const shape = inst.id === sceneState.activeId ? morphParams.shape : inst.params?.shape || morphParams.shape;
    const label = SHAPE_LABELS[shape] || shape;
    const active = inst.id === sceneState.activeId ? " (active)" : "";
    return `${i + 1}. ${inst.name || label}${active}: ${label}`;
  });
  return [
    "Compose is a union of organisms, each with its own formula and transform. The drawing shows all of them; the equation below is the active organism.",
    ...lines,
  ].join("\n\n");
}

function primitiveSize(params) {
  return (params.extent ?? 3) * (params.envelopeRadius ?? 1);
}

function shapeFormula(params) {
  const size = primitiveSize(params);
  switch (params.shape) {
    case "gielis": {
      const s = size * 0.35;
      const r1 = gielisRadius(gielisSet(params, 1), "\\theta");
      const r2 = gielisRadius(gielisSet(params, 2), "\\phi");
      const phiDomain =
        params.gielisPhiMode === "full"
          ? "$\\phi$ covers the full closing span of the second superformula"
          : "$\\phi\\in[-\\pi/2,\\pi/2]$";
      return {
        title: "Gielis superformula",
        body: [
          `Spherical product of two superformulas. ${phiDomain}.`,
          displayMath([`r_1(\\theta)=${r1}`]),
          displayMath([`r_2(\\phi)=${r2}`]),
          displayMath([
            "\\begin{aligned}",
            `x&=${n(s)}\\, r_1(\\theta)\\, r_2(\\phi)\\,\\cos\\theta\\,\\cos\\phi\\\\`,
            `y&=${n(s)}\\, r_1(\\theta)\\, r_2(\\phi)\\,\\sin\\theta\\,\\cos\\phi\\\\`,
            `z&=${n(s)}\\, r_2(\\phi)\\,\\sin\\phi`,
            "\\end{aligned}",
          ]),
        ].join("\n\n"),
      };
    }
    case "torus": {
      const R = size * 0.5;
      const r = R * (params.torusTube ?? 0.35);
      return {
        title: "Torus",
        body: displayMath([
          "\\begin{aligned}",
          `x&=(${n(R)}+${n(r)}\\cos v)\\cos u\\\\`,
          `y&=(${n(R)}+${n(r)}\\cos v)\\sin u\\\\`,
          `z&=${n(r)}\\sin v`,
          "\\end{aligned}",
        ]),
      };
    }
    case "torusknot": {
      const scale = size * 0.5;
      const radius = scale * (params.torusKnotRadius ?? 1);
      const tube = scale * (params.torusKnotTube ?? 0.35);
      const p = Math.max(1, Math.floor(params.torusKnotP ?? 2));
      const q = Math.max(1, Math.floor(params.torusKnotQ ?? 3));
      return {
        title: "Torus knot",
        body: [
          `Three.js $(p,q)=(${p},${q})$ knot. The tube of radius $${n(tube)}$ is swept in the Frenet frame of the centre curve.`,
          displayMath([
            "\\begin{aligned}",
            `x&=${n(radius)}(2+\\cos(${q}t/${p}))\\cos t\\,/\\,2\\\\`,
            `y&=${n(radius)}(2+\\cos(${q}t/${p}))\\sin t\\,/\\,2\\\\`,
            `z&=${n(radius)}\\sin(${q}t/${p})\\,/\\,2`,
            "\\end{aligned}",
          ]),
        ].join("\n\n"),
      };
    }
    case "uvSphere":
      return {
        title: "Sphere",
        body: displayMath([
          "\\begin{aligned}",
          `x&=${n(size * 0.5)}\\sin v\\cos u\\\\`,
          `y&=${n(size * 0.5)}\\cos v\\\\`,
          `z&=${n(size * 0.5)}\\sin v\\sin u`,
          "\\end{aligned}",
        ]),
      };
    case "catenoids": {
      const scale = size * 0.22;
      const deform = params.catenoidDeform ?? 0.35;
      const twist = params.catenoidTwist ?? 0;
      const stacked = (params.catenoidMode ?? "catenoid") === "stacked";
      return {
        title: stacked ? "Stacked catenoids" : "Catenoid",
        body: [
          stacked
            ? `A chain of $${Math.round(params.catenoidStackCount ?? 3)}$ catenoid bells, each using the same López-Ros surface.`
            : "Catenary of revolution with López-Ros deform and twist.",
          displayMath([
            "\\begin{aligned}",
            "a&=\\cos u\\,\\cosh v\\,\\cosh d+\\cos u\\,\\sinh v\\,\\sinh d\\\\",
            "b&=\\sin u\\,\\cosh v\\,\\cosh d+\\sin u\\,\\sinh v\\,\\sinh d\\\\",
            `x&=${n(scale)}(\\cos\\tau\\, a-\\sin\\tau\\, b)\\\\`,
            `y&=${n(scale)}(\\sin\\tau\\, a+\\cos\\tau\\, b)\\\\`,
            `z&=${n(scale)}\\, v`,
            "\\end{aligned}",
          ]),
          `Here $d=${n(deform)}$, $\\tau=${n(twist)}$, and $v\\in[-${n(params.catenoidSpan ?? 1.2)},${n(params.catenoidSpan ?? 1.2)}]$.`,
        ].join("\n\n"),
      };
    }
    case "baschetLeaf": {
      const radius = (params.leafRadius ?? 1) * size;
      return {
        title: "Baschet leaf",
        body: [
          "Almond outline with a spine fold. $v\\in[0,1]$ runs tip to tip, $u\\in[-1,1]$ across the sheet. The mesh is then centred on the outline.",
          displayMath([
            `y(v)=(v-1/2)\\,2\\,${n(radius)}\\,${n(params.leafHeightScale ?? 1.85)}`,
          ]),
          displayMath([
            `w(v)=${n(radius)}\\,${n(params.leafWidthScale ?? 0.55)}\\,\\sin(\\pi\\,\\tilde v)^{${n(params.leafExponent ?? 0.85)}}\\,\\mathrm{pinch}(v)`,
          ]),
          displayMath([
            `z=-${n(params.leafFoldDepth ?? 0.28)}\\,${n(radius)}\\,|u|^{${n(params.leafFoldPower ?? 1.15)}}\\sin(\\pi v)`,
          ]),
          `$\\tilde v$ remaps height so the widest point sits at bulge $${n(params.leafBulge ?? 0.58)}$.`,
        ].join("\n\n"),
      };
    }
    case "plane":
      return {
        title: "Plane",
        body: displayMath([`x,y\\in[-${n(size / 2)},${n(size / 2)}],\\quad z=0`]),
      };
    case "cube":
      return {
        title: "Cube",
        body: `Axis-aligned cube of side $${n(size)}$.`,
      };
    case "circle":
      return {
        title: "Circle",
        body: displayMath([
          `x=${n(size * 0.5)}\\cos u,\\quad y=${n(size * 0.5)}\\sin u,\\quad z=0`,
        ]),
      };
    case "cylinder": {
      const radius = size * 0.5 * (params.cylinderRadius ?? 1);
      const depth = size * (params.cylinderDepth ?? 2) * 0.5;
      return {
        title: "Cylinder",
        body: displayMath([
          `x=${n(radius)}\\cos u,\\quad z=${n(radius)}\\sin u,\\quad y\\in[-${n(depth / 2)},${n(depth / 2)}]`,
        ]),
      };
    }
    case "cone": {
      const bottom = size * 0.5 * (params.coneRadius1 ?? 1);
      const top = size * 0.5 * (params.coneRadius2 ?? 0);
      const depth = size * (params.coneDepth ?? 2) * 0.5;
      return {
        title: "Cone",
        body: `Frustum from radius $${n(bottom)}$ to $${n(top)}$, height $${n(depth)}$.`,
      };
    }
    case "lsystem": {
      const grammar = resolveLSystemGrammar(params.lsystemPreset || "shrimp", params);
      const angle =
        params.lsystemAngle != null && params.lsystemAngle > 0
          ? params.lsystemAngle
          : grammar.angle;
      const rules = Object.entries(grammar.rules || {})
        .map(([from, to]) => `- \`${from} → ${to}\``)
        .join("\n");
      return {
        title: "L-system",
        body: [
          "This organism is a rewritten string, then a turtle of tapered tubes. The generating system is:",
          `Axiom \`${grammar.axiom}\`, angle $${n(angle)}^\\circ$, iterations $${Math.round(params.lsystemIterations ?? 3)}$.`,
          rules,
        ].join("\n\n"),
      };
    }
    case "dla":
      return {
        title: "DLA",
        body: `Diffusion-limited aggregation from seed $${Math.round(params.dlaSeed ?? 42)}$ on a ${params.dlaSeedMode || "point"} seed. Each specimen is one stochastic run, so there is no closed surface equation.`,
      };
    case "lenia":
      return {
        title: "Lenia",
        body: `Continuous cellular automaton (${params.leniaPreset || "orbium"}). The body is a meshed field after the Lenia update, not a parametric surface.`,
      };
    case "mssg":
      return {
        title: "Minimal surface",
        body: [
          `MSSG surface from the ${params.mssgPreset || "gyroid"} skeletal graphs.`,
          displayMath(["d(\\mathbf{p},A)-w\\,d(\\mathbf{p},B)=0"]),
          "The mesh is the marching-cubes zero set of that distance field.",
        ].join("\n\n"),
      };
    case "ribs":
      return {
        title: "Rib layout",
        body: "Ribs are tubes along a host graph. The drawing is that network, not a single closed formula.",
      };
    case "model":
      return {
        title: "Imported model",
        body: "Imported meshes keep triangles only. There is no generating equation unless the file came from analytic CAD.",
      };
    default:
      return {
        title: SHAPE_LABELS[params.shape] || params.shape || "Organism",
        body: "No closed formula is stored for this shape.",
      };
  }
}

function toLatexDocument(title, markdown) {
  const body = markdown
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\$\$\n([\s\S]*?)\n\$\$/g, (_, eq) => `\\[\n${eq}\n\\]`)
    .replace(/`([^`]+)`/g, "\\texttt{$1}")
    .replace(/^- /gm, "");
  return [`% MUSGO technical drawing`, `% ${title}`, "", body].join("\n");
}

export function buildTechnicalDrawingFormula({
  params = morphParams,
  noiseMix = 0,
  sculptRevision = 0,
} = {}) {
  const formula = shapeFormula(params);
  const parts = [`**${formula.title}**`, formula.body];
  const noise = noiseBlock(params, noiseMix);
  if (noise) parts.push(noise);
  if (sculptRevision > 0) {
    parts.push(
      `Sculpt has edited $${sculptRevision}$ revision${sculptRevision === 1 ? "" : "s"} of vertices. The formula is the cage before those strokes.`
    );
  }
  const scene = sceneBlock();
  if (scene) parts.push(scene);
  const markdown = parts.join("\n\n");
  return {
    title: formula.title,
    markdown,
    latex: toLatexDocument(formula.title, markdown),
  };
}

export function formulaStamp({ params = morphParams, noiseMix = 0, sculptRevision = 0 } = {}) {
  return JSON.stringify({
    shape: params.shape,
    extent: params.extent,
    envelopeRadius: params.envelopeRadius,
    gielis: [
      params.gielisA1,
      params.gielisB1,
      params.gielisM1,
      params.gielisN11,
      params.gielisN12,
      params.gielisN13,
      params.gielisFamily1,
      params.gielisA2,
      params.gielisB2,
      params.gielisM2,
      params.gielisN21,
      params.gielisN22,
      params.gielisN23,
      params.gielisFamily2,
      params.gielisPhiMode,
    ],
    torusTube: params.torusTube,
    torusKnot: [
      params.torusKnotRadius,
      params.torusKnotTube,
      params.torusKnotP,
      params.torusKnotQ,
    ],
    catenoid: [
      params.catenoidMode,
      params.catenoidSpan,
      params.catenoidDeform,
      params.catenoidTwist,
      params.catenoidStackCount,
    ],
    leaf: [
      params.leafRadius,
      params.leafWidthScale,
      params.leafHeightScale,
      params.leafExponent,
      params.leafFoldDepth,
      params.leafFoldPower,
      params.leafBulge,
    ],
    cylinder: [params.cylinderRadius, params.cylinderDepth],
    cone: [params.coneRadius1, params.coneRadius2, params.coneDepth],
    noiseEnabled: params.noiseEnabled,
    noiseAmplitude: params.noiseAmplitude,
    noiseScale: params.noiseScale,
    noiseScaleModEnabled: params.noiseScaleModEnabled,
    noiseSeed: params.noiseSeed,
    noiseOctaves: params.noiseOctaves,
    noiseTarget: params.noiseTarget,
    noiseMix: Math.round(noiseMix * 100) / 100,
    sculptRevision,
    scene: sceneState.enabled
      ? [
          sceneState.mode,
          sceneState.count,
          sceneState.layout,
          sceneState.activeId,
          sceneState.instances.map((inst) => [inst.id, inst.name, inst.params?.shape]),
        ]
      : null,
    lsystem: [params.lsystemPreset, params.lsystemIterations, params.lsystemAngle, params.lsystemSegments],
    dlaSeed: params.dlaSeed,
    dlaSeedMode: params.dlaSeedMode,
    leniaPreset: params.leniaPreset,
    mssgPreset: params.mssgPreset,
  });
}
