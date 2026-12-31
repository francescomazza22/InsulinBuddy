// Draws EAN-13 / EAN-8 bars for the barcode tests (written apart from the reader, so the two check each other).
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const R = L.map(s => [...s].map(c => (c === "1" ? "0" : "1")).join("")), G = R.map(s => [...s].reverse().join(""));
const P = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
export function eanBits(code) {
  const d = [...code].map(Number);
  if (d.length === 8) return "101" + d.slice(0, 4).map(n => L[n]).join("") + "01010" + d.slice(4).map(n => R[n]).join("") + "101";
  return "101" + d.slice(1, 7).map((n, i) => (P[d[0]][i] === "L" ? L : G)[n]).join("") + "01010" + d.slice(7).map(n => R[n]).join("") + "101";
}
/** A grey picture w x h with the bars in the middle, `px` pixels a bar; blur averages neighbours, noise is +/- that much. */
export function eanGray(code, { w = 1000, h = 560, px = 4, blur = 0, noise = 0, dark = 40, light = 210 } = {}) {
  const bits = eanBits(code), x0 = Math.round((w - bits.length * px) / 2), row = new Float64Array(w).fill(light);
  [...bits].forEach((b, i) => { if (b === "1") for (let k = 0; k < px; k++) row[x0 + i * px + k] = dark; });
  const soft = row.map((_, x) => { let s = 0, n = 0; for (let k = -blur; k <= blur; k++) if (x + k >= 0 && x + k < w) { s += row[x + k]; n++; } return s / n; });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const g = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = (y > h * 0.25 && y < h * 0.75 ? soft[x] : light) + rnd() * 2 * noise;
  return { gray: g, w, h };
}
