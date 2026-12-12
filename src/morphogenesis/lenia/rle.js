/**
 * Decode Chan's Lenia RLE cell strings (animals.json).
 * `.` = 0, `A`–`X` = 1–24, `pA`–`yO` = 25–255 (two letters).
 * Digits before a symbol repeat it; `$` ends a row; `!` ends the pattern.
 * Values are divided by 255.
 */

function ch2val(c) {
  if (c === "." || c === "b") return 0;
  if (c === "o") return 255;
  if (c.length === 1) return c.charCodeAt(0) - "A".charCodeAt(0) + 1;
  return (
    (c.charCodeAt(0) - "p".charCodeAt(0)) * 24 +
    (c.charCodeAt(1) - "A".charCodeAt(0) + 25)
  );
}

/**
 * @param {string} st
 * @returns {number[][]} rows of values in [0, 1]
 */
export function decodeLeniaRle(st) {
  const rows = [];
  let row = [];
  let last = "";
  let count = "";
  const src = String(st || "").replace(/!$/, "") + "$";

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch >= "0" && ch <= "9") {
      count += ch;
      continue;
    }
    if ("pqrstuvwxy@".includes(ch)) {
      last = ch;
      continue;
    }
    if (ch === "$") {
      const n = count === "" ? 1 : parseInt(count, 10);
      rows.push(row);
      for (let r = 1; r < n; r++) rows.push([]);
      row = [];
      last = "";
      count = "";
      continue;
    }
    const val = ch2val(last + ch) / 255;
    const n = count === "" ? 1 : parseInt(count, 10);
    for (let k = 0; k < n; k++) row.push(val);
    last = "";
    count = "";
  }

  // Drop trailing empty row from the forced `$`
  while (rows.length && rows[rows.length - 1].length === 0) rows.pop();

  const width = rows.reduce((m, r) => Math.max(m, r.length), 0);
  for (const r of rows) {
    while (r.length < width) r.push(0);
  }
  return rows;
}

/**
 * Stamp a decoded pattern into the center of a flat Float32Array grid.
 * @param {Float32Array} field
 * @param {number} size
 * @param {number[][]} pattern
 */
export function stampPattern(field, size, pattern) {
  field.fill(0);
  if (!pattern?.length) return;
  const h = pattern.length;
  const w = pattern[0]?.length ?? 0;
  const ox = Math.floor((size - w) / 2);
  const oy = Math.floor((size - h) / 2);
  for (let y = 0; y < h; y++) {
    const row = pattern[y];
    const gy = oy + y;
    if (gy < 0 || gy >= size) continue;
    for (let x = 0; x < w; x++) {
      const gx = ox + x;
      if (gx < 0 || gx >= size) continue;
      field[gy * size + gx] = row[x] || 0;
    }
  }
}
