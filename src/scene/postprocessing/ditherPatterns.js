/**
 * Threshold tiles for the GPU dither pass.
 *
 * Bayer is dispersed: midtones form a cross grid.
 * Dot patterns are clustered: pixels turn on in rings around a center,
 * so the same step prints round halftone dots.
 */

export const DITHER_PATTERN_OPTIONS = {
  "Bayer (cross grid)": "bayer",
  "Large round dot": "dot",
  "Dot screen": "dotGrid",
  "Diagonal dots": "dot45",
};

const PATTERNS = new Set(Object.values(DITHER_PATTERN_OPTIONS));

function latticeCenters(size, ax, ay, bx, by, ox, oy) {
  const centers = [];
  const seen = new Set();
  for (let i = -size; i <= size; i++) {
    for (let j = -size; j <= size; j++) {
      let x = ox + i * ax + j * bx;
      let y = oy + i * ay + j * by;
      x -= Math.round(x / size) * size;
      y -= Math.round(y / size) * size;
      if (x < 0) x += size;
      if (y < 0) y += size;
      const key = `${x.toFixed(3)},${y.toFixed(3)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      centers.push([x, y]);
    }
  }
  return centers;
}

function clusteredDotMatrix(size, centers) {
  const cells = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let best = Infinity;
      let dx = 0;
      let dy = 0;
      for (const [cx, cy] of centers) {
        let ox = px - cx;
        let oy = py - cy;
        ox -= Math.round(ox / size) * size;
        oy -= Math.round(oy / size) * size;
        const d = ox * ox + oy * oy;
        if (d < best) {
          best = d;
          dx = ox;
          dy = oy;
        }
      }
      cells.push({ x, y, d: best, a: Math.atan2(dy, dx) });
    }
  }

  cells.sort((p, q) => q.d - p.d || p.a - q.a || p.y - q.y || p.x - q.x);
  const matrix = Array.from({ length: size }, () => Array(size).fill(0));
  cells.forEach((cell, index) => {
    matrix[cell.y][cell.x] = index;
  });
  return matrix;
}

const MATRICES = {
  dot: clusteredDotMatrix(16, [[7.5, 7.5]]),
  dotGrid: clusteredDotMatrix(16, latticeCenters(16, 8, 0, 0, 8, 3.5, 3.5)),
  dot45: clusteredDotMatrix(16, latticeCenters(16, 8, 8, -8, 8, 4, 4)),
};

export function clampDitherPattern(id) {
  return PATTERNS.has(id) ? id : "bayer";
}

export function getPatternMatrix(id) {
  return MATRICES[clampDitherPattern(id)] ?? null;
}

export function getPatternSize(id) {
  const matrix = getPatternMatrix(id);
  return matrix ? matrix.length : 0;
}
