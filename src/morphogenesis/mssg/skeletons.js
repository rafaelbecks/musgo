/**
 * Skeletal graph pairs for MSSG, in lattice units (unit cell edge a = 1).
 *
 * Each preset returns two curve families (A and B) and the sampling box.
 * Curves are polylines stored as flat [x, y, z, x, y, z, …] arrays.
 * Schwarz P and Schoen F-RD follow the benchmark graphs of the MSSG paper
 * (Aghaei Meibodi, DART Laboratory); D and G use the diamond and srs
 * labyrinth nets of the corresponding TPMS.
 */

export const MSSG_PRESETS = [
  "schwarzP",
  "schwarzD",
  "gyroid",
  "frd",
  "scherk",
  "helices",
  "rings",
  "knot",
];

export const MSSG_PRESET_LABELS = {
  schwarzP: "Schwarz P",
  schwarzD: "Schwarz D (diamond)",
  gyroid: "Schoen gyroid (srs)",
  frd: "Schoen F-RD",
  scherk: "skew-line tower",
  helices: "double helix",
  rings: "rings + axis",
  knot: "torus knot + core",
};

/** Presets built from a periodic lattice; `count` is the tiling per axis. */
export const MSSG_LATTICE_PRESETS = new Set(["schwarzP", "schwarzD", "gyroid", "frd"]);

const FCC = [
  [0, 0, 0],
  [0, 0.5, 0.5],
  [0.5, 0, 0.5],
  [0.5, 0.5, 0],
];

const DIAMOND = [...FCC, ...FCC.map(([x, y, z]) => [x + 0.25, y + 0.25, z + 0.25])];

const SRS = [
  [1 / 8, 1 / 8, 1 / 8],
  [3 / 8, 7 / 8, 5 / 8],
  [7 / 8, 5 / 8, 3 / 8],
  [5 / 8, 3 / 8, 7 / 8],
].flatMap(([x, y, z]) => [
  [x, y, z],
  [(x + 0.5) % 1, (y + 0.5) % 1, (z + 0.5) % 1],
]);

function shiftBasis(basis, [sx, sy, sz]) {
  return basis.map(([x, y, z]) => [
    (((x + sx) % 1) + 1) % 1,
    (((y + sy) % 1) + 1) % 1,
    (((z + sz) % 1) + 1) % 1,
  ]);
}

function mirrorBasis(basis) {
  return basis.map(([x, y, z]) => [(1 - x) % 1, (1 - y) % 1, (1 - z) % 1]);
}

/**
 * Periodic net: basis sites repeated over the tiling, joined where two sites
 * sit exactly one bond apart. Bonds leaving the box are kept so the field
 * near the walls sees the neighbouring cells.
 */
function latticeNet(basis, bond, cells) {
  const lo = -bond - 1e-6;
  const hi = cells + bond + 1e-6;
  const nodes = [];
  for (let i = -1; i <= cells; i++) {
    for (let j = -1; j <= cells; j++) {
      for (let k = -1; k <= cells; k++) {
        for (const [bx, by, bz] of basis) {
          const x = i + bx;
          const y = j + by;
          const z = k + bz;
          if (x < lo || y < lo || z < lo || x > hi || y > hi || z > hi) continue;
          nodes.push([x, y, z]);
        }
      }
    }
  }

  const inside = (p) =>
    p[0] >= -1e-6 && p[1] >= -1e-6 && p[2] >= -1e-6 &&
    p[0] <= cells + 1e-6 && p[1] <= cells + 1e-6 && p[2] <= cells + 1e-6;
  const tol = bond * 1e-3;
  const curves = [];
  for (let i = 0; i < nodes.length; i++) {
    const p = nodes[i];
    for (let j = i + 1; j < nodes.length; j++) {
      const q = nodes[j];
      const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      if (Math.abs(d - bond) > tol) continue;
      if (!inside(p) && !inside(q)) continue;
      curves.push([p[0], p[1], p[2], q[0], q[1], q[2]]);
    }
  }
  return curves;
}

function cubeBox(cells) {
  return { min: [0, 0, 0], max: [cells, cells, cells] };
}

function schwarzP(cells) {
  const a = latticeNet([[0, 0, 0]], 1, cells);
  const b = latticeNet([[0.5, 0.5, 0.5]], 1, cells);
  return { a, b, box: cubeBox(cells) };
}

/** Diamond nets placed so the box frames the cell of cos·cos·cos − sin·sin·sin = 0. */
function schwarzD(cells) {
  const bond = Math.sqrt(3) / 4;
  const net = shiftBasis(DIAMOND, [0.25, 0.25, 0.25]);
  const a = latticeNet(net, bond, cells);
  const b = latticeNet(shiftBasis(net, [0.5, 0, 0]), bond, cells);
  return { a, b, box: cubeBox(cells) };
}

function gyroid(cells) {
  const bond = Math.SQRT2 / 4;
  const a = latticeNet(SRS, bond, cells);
  const b = latticeNet(mirrorBasis(SRS), bond, cells);
  return { a, b, box: cubeBox(cells) };
}

/** Schoen F-RD per the MSSG paper: FCC corner–face net vs. body-centre–edge net. */
function frd(cells) {
  const a = [];
  const b = [];
  const seen = new Set();
  const push = (list, p, q) => {
    const k1 = `${p.join(",")}|${q.join(",")}`;
    const k2 = `${q.join(",")}|${p.join(",")}`;
    if (seen.has(k1) || seen.has(k2)) return;
    seen.add(k1);
    list.push([...p, ...q]);
  };
  const corners = [];
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) corners.push([x, y, z]);
  const faces = [
    [0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5],
    [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5],
  ];
  const edges = [
    [0.5, 0, 0], [0.5, 1, 0], [0.5, 0, 1], [0.5, 1, 1],
    [0, 0.5, 0], [1, 0.5, 0], [0, 0.5, 1], [1, 0.5, 1],
    [0, 0, 0.5], [1, 0, 0.5], [0, 1, 0.5], [1, 1, 0.5],
  ];
  for (let cx = 0; cx < cells; cx++) {
    for (let cy = 0; cy < cells; cy++) {
      for (let cz = 0; cz < cells; cz++) {
        const o = [cx, cy, cz];
        const add = (p) => [p[0] + o[0], p[1] + o[1], p[2] + o[2]];
        for (const f of faces) {
          for (const c of corners) {
            const dx = Math.abs(c[0] - f[0]);
            const dy = Math.abs(c[1] - f[1]);
            const dz = Math.abs(c[2] - f[2]);
            const halves = [dx, dy, dz].filter((v) => Math.abs(v - 0.5) < 1e-9).length;
            const zeros = [dx, dy, dz].filter((v) => v < 1e-9).length;
            if (halves === 2 && zeros === 1) push(a, add(f), add(c));
          }
        }
        const centre = add([0.5, 0.5, 0.5]);
        for (const m of edges) push(b, centre, add(m));
      }
    }
  }
  return { a, b, box: cubeBox(cells) };
}

/** Alternating perpendicular lines up the y axis — stacked saddles. */
function scherk(count) {
  const layers = Math.max(2, count * 2);
  const a = [];
  const b = [];
  for (let k = 0; k < layers; k++) {
    const y = -1 + ((k + 0.5) * 2) / layers;
    if (k % 2 === 0) a.push([-1.6, y, 0, 1.6, y, 0]);
    else b.push([0, y, -1.6, 0, y, 1.6]);
  }
  return { a, b, box: { min: [-1, -1, -1], max: [1, 1, 1] } };
}

function helix(radius, phase, turns, y0, y1, samples = 96) {
  const pts = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const ang = phase + t * turns * Math.PI * 2;
    pts.push(Math.cos(ang) * radius, y0 + (y1 - y0) * t, Math.sin(ang) * radius);
  }
  return pts;
}

function circle(radius, y, samples = 96) {
  const pts = [];
  for (let i = 0; i <= samples; i++) {
    const ang = (i / samples) * Math.PI * 2;
    pts.push(Math.cos(ang) * radius, y, Math.sin(ang) * radius);
  }
  return pts;
}

/** Interleaved helices — the wall between strands sweeps like a helicoid. */
function helices(count) {
  const n = Math.max(1, count);
  const a = [];
  const b = [];
  for (let k = 0; k < n; k++) {
    const phase = (k / n) * Math.PI * 2;
    a.push(helix(0.55, phase, 1, -1.3, 1.3));
    b.push(helix(0.55, phase + Math.PI / n, 1, -1.3, 1.3));
  }
  return { a, b, box: { min: [-1, -1, -1], max: [1, 1, 1] } };
}

/** Stacked rings around an axis — an undulating neck chain (unduloid-like). */
function rings(count) {
  const n = Math.max(1, count);
  const a = [];
  for (let k = 0; k <= n; k++) a.push(circle(0.75, -1 + (2 * k) / n));
  const b = [[0, -1.6, 0, 0, 1.6, 0]];
  return { a, b, box: { min: [-1, -1, -1], max: [1, 1, 1] } };
}

/** (2, 2·count+1) torus knot against its core circle and the vertical axis. */
function knot(count) {
  const p = 2;
  const q = 2 * Math.max(1, count) + 1;
  const R = 0.65;
  const r = 0.3;
  const samples = 256;
  const curve = [];
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const rr = R + r * Math.cos(q * t);
    curve.push(rr * Math.cos(p * t), r * Math.sin(q * t), rr * Math.sin(p * t));
  }
  return {
    a: [curve],
    b: [circle(R, 0, 128), [0, -0.9, 0, 0, 0.9, 0]],
    box: { min: [-1.1, -0.6, -1.1], max: [1.1, 0.6, 1.1] },
  };
}

const BUILDERS = { schwarzP, schwarzD, gyroid, frd, scherk, helices, rings, knot };

/**
 * @param {string} preset
 * @param {number} count tiling per axis (lattice presets) or strand / layer count
 * @returns {{ a: number[][], b: number[][], box: { min: number[], max: number[] } }}
 */
export function buildSkeleton(preset, count) {
  const build = BUILDERS[preset] ?? schwarzP;
  return build(Math.max(1, Math.round(count)));
}
