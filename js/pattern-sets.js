// More abstract backgrounds (2.111.0), drawn in code for the actual screen, like Doodles and Abstract (js/doodle-field.js,
// js/abstract-field.js): nothing tiles or repeats, and the same screen size always gets the same picture.
// They take their colours from the chosen theme (classes c1 / c2 / c3 / ink, coloured by style.css from --acc-1, --acc-2 and
// --ink), so each one matches whichever theme is picked, day or night. The page fades the whole layer as one.
// Static SVG, drawn once per screen size: no animation, no filters (blur), nothing that keeps the phone busy.
import { rnd } from "./doodle-field.js";

export const PATTERN_SETS = [
  { id: "contours", label: "Contours" },
  { id: "pebbles", label: "Pebbles" },
  { id: "shapes", label: "Shapes" },
  { id: "glow", label: "Glow" },
  { id: "terrazzo", label: "Terrazzo" },
  { id: "halftone", label: "Halftone" }
];
export const PATTERN_SET_IDS = PATTERN_SETS.map(p => p.id);

const fmt = n => Math.round(n * 10) / 10;
// 2.111.1: about a third smaller than 2.111.0 at every size (Francesco found even Small too big). 2.111.0's Small is now Medium.
const SIZE_K = { small: 0.7, medium: 1, large: 1.45 };
/** How big a pattern is drawn: grows gently with the screen, like the other two, then by the Small / Medium / Large choice. */
export function setScale(width, size) {
  const base = Math.min(1.25, Math.max(0.9, 0.85 + width / 3000));
  return base * (SIZE_K[size] || 1);
}

// Smooth value noise in [0,1]: the same hash as the doodles, eased between grid points.
function vnoise(x, y, salt) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const e = t => t * t * (3 - 2 * t);
  const u = e(xf), v = e(yf);
  const a = rnd(xi, yi, salt), b = rnd(xi + 1, yi, salt), c = rnd(xi, yi + 1, salt), d = rnd(xi + 1, yi + 1, salt);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, salt) { return (vnoise(x, y, salt) * 0.68 + vnoise(x * 2.1 + 17, y * 2.1 + 9, salt + 1) * 0.32); }

// A closed, smooth blob through points (Catmull-Rom turned into cubic Béziers).
function smoothClosed(pts) {
  const n = pts.length; let d = `M${fmt(pts[0][0])} ${fmt(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${fmt(p1[0] + (p2[0] - p0[0]) / 6)} ${fmt(p1[1] + (p2[1] - p0[1]) / 6)} ${fmt(p2[0] - (p3[0] - p1[0]) / 6)} ${fmt(p2[1] - (p3[1] - p1[1]) / 6)} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }
  return d + "Z";
}

// A staggered (brick) lattice with a small nudge, so things look placed by hand but never clump: [{ r, c, x, y }].
function lattice(width, height, s, nudge, salt) {
  const rowH = s * Math.sqrt(3) / 2, out = [];
  for (let r = -1; r < Math.ceil(height / rowH) + 2; r++) for (let c = -1; c < Math.ceil(width / s) + 2; c++) {
    out.push({ r, c, x: (c + (r % 2 ? 0.5 : 0)) * s + (rnd(r, c, salt) - 0.5) * 2 * nudge * s, y: r * rowH + (rnd(r, c, salt + 1) - 0.5) * 2 * nudge * s });
  }
  return out;
}
const COLOURS = ["c1", "c2", "c3"];
// A colour for slot (r, c) that its left and upper neighbours don't have.
function pickColour(grid, r, c, salt, pool = COLOURS) {
  const off = r % 2 ? 1 : 0;
  const near = new Set([[r, c - 1], [r - 1, c - 1 + off], [r - 1, c + off]].map(([a, b]) => grid.get(a + "," + b)));
  const free = pool.filter(x => !near.has(x));
  const list = free.length ? free : pool;
  const pick = list[Math.floor(rnd(r, c, salt) * list.length)];
  grid.set(r + "," + c, pick);
  return pick;
}

/* ---- Contours: a topographic map, thin lines only. ---- */
function contours(w, h, k) {
  const step = 9, cell = 260 * k;                       // grid step in px; how big a "hill" is
  const nx = Math.ceil(w / step) + 1, ny = Math.ceil(h / step) + 1;
  const f = []; for (let j = 0; j <= ny; j++) { const row = []; for (let i = 0; i <= nx; i++) row.push(fbm(i * step / cell, j * step / cell, 71)); f.push(row); }
  const levels = []; for (let v = 0.12; v < 0.9; v += 0.06) levels.push(v);
  let d = "";
  levels.forEach((lv, li) => {
    // marching squares: one short segment per crossed cell, then joined end to end into long lines
    const segs = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = f[j][i], b = f[j][i + 1], c = f[j + 1][i + 1], e = f[j + 1][i];
      const x = i * step, y = j * step, t = (p, q) => (lv - p) / (q - p);
      const pts = [];
      if ((a < lv) !== (b < lv)) pts.push([x + t(a, b) * step, y]);
      if ((b < lv) !== (c < lv)) pts.push([x + step, y + t(b, c) * step]);
      if ((e < lv) !== (c < lv)) pts.push([x + t(e, c) * step, y + step]);
      if ((a < lv) !== (e < lv)) pts.push([x, y + t(a, e) * step]);
      if (pts.length === 2) segs.push(pts);
      else if (pts.length === 4) { segs.push([pts[0], pts[1]]); segs.push([pts[2], pts[3]]); }
    }
    const key = p => Math.round(p[0] * 4) + "," + Math.round(p[1] * 4);
    const ends = new Map(); segs.forEach((s, i) => { for (const p of s) { const k2 = key(p); if (!ends.has(k2)) ends.set(k2, []); ends.get(k2).push(i); } });
    const used = new Uint8Array(segs.length);
    const walk = (line, from) => { for (;;) { const nxt = (ends.get(key(from)) || []).find(i => !used[i]); if (nxt === undefined) return; used[nxt] = 1; const s = segs[nxt]; from = key(s[0]) === key(from) ? s[1] : s[0]; line.push(from); } };
    let part = "";
    segs.forEach((s, i) => {
      if (used[i]) return; used[i] = 1;
      const fwd = [s[1]]; walk(fwd, s[1]); const back = [s[0]]; walk(back, s[0]);
      const line = [...back.reverse(), ...fwd];
      if (line.length < 4) return;
      part += "M" + line.map(p => `${fmt(p[0])} ${fmt(p[1])}`).join("L");
    });
    if (part) d += `<path class="${li % 4 === 0 ? "ln ln--bold" : "ln"}" d="${part}"/>`;
  });
  return d;
}

/* ---- Pebbles: soft rounded stones in the theme's colours, evenly spaced. ---- */
function pebbles(w, h, k) {
  const s = 92 * k, grid = new Map(); let out = "";
  for (const p of lattice(w, h, s, 0.12, 81)) {
    if (rnd(p.r, p.c, 83) < 0.12) continue;                                    // a few gaps so it breathes
    const R = s * (0.2 + rnd(p.r, p.c, 84) * 0.15), sq = 0.65 + rnd(p.r, p.c, 85) * 0.35, rot = rnd(p.r, p.c, 86) * Math.PI;
    const n = 7, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, rr = R * (0.88 + rnd(p.r * 7 + i, p.c, 87) * 0.24);
      const lx = Math.cos(a) * rr, ly = Math.sin(a) * rr * sq;
      pts.push([p.x + lx * Math.cos(rot) - ly * Math.sin(rot), p.y + lx * Math.sin(rot) + ly * Math.cos(rot)]);
    }
    out += `<path class="${pickColour(grid, p.r, p.c, 88)}" d="${smoothClosed(pts)}"/>`;
  }
  return out;
}

/* ---- Shapes: calm geometric pieces (circles, half and quarter discs, rings, bars, arcs) on a loose grid. ---- */
function shapes(w, h, k) {
  const s = 104 * k, grid = new Map(), kinds = ["circle", "half", "quarter", "ring", "bar", "arc", "dots"]; let out = "";
  const last = new Map();
  for (const p of lattice(w, h, s, 0.06, 91)) {
    if (rnd(p.r, p.c, 92) < 0.18) continue;
    const off = p.r % 2 ? 1 : 0;
    const near = new Set([[p.r, p.c - 1], [p.r - 1, p.c - 1 + off], [p.r - 1, p.c + off]].map(([a, b]) => last.get(a + "," + b)));
    const pool = kinds.filter(x => !near.has(x));
    const kind = pool[Math.floor(rnd(p.r, p.c, 93) * pool.length)];
    last.set(p.r + "," + p.c, kind);
    const col = pickColour(grid, p.r, p.c, 94), R = s * 0.27, rot = Math.round(rnd(p.r, p.c, 95) * 8) * 45;
    const g = body => `<g transform="translate(${fmt(p.x)} ${fmt(p.y)}) rotate(${rot})">${body}</g>`;
    const r = fmt(R);
    if (kind === "circle") out += g(`<circle class="${col}" r="${r}"/>`);
    else if (kind === "half") out += g(`<path class="${col}" d="M${-r} 0A${r} ${r} 0 0 1 ${r} 0Z"/>`);
    else if (kind === "quarter") out += g(`<path class="${col}" d="M${fmt(-R / 2)} ${fmt(R / 2)}V${fmt(-R * 1.1)}A${fmt(R * 1.6)} ${fmt(R * 1.6)} 0 0 1 ${fmt(R * 1.1)} ${fmt(R / 2)}Z"/>`);
    else if (kind === "ring") out += g(`<circle class="st-${col}" r="${fmt(R * 0.8)}" stroke-width="${fmt(R * 0.28)}"/>`);
    else if (kind === "bar") out += g(`<rect class="${col}" x="${fmt(-R * 1.1)}" y="${fmt(-R * 0.26)}" width="${fmt(R * 2.2)}" height="${fmt(R * 0.52)}" rx="${fmt(R * 0.26)}"/>`);
    else if (kind === "arc") out += g(`<path class="st-${col}" stroke-width="${fmt(R * 0.22)}" d="M${fmt(-R)} ${fmt(R * 0.4)}A${r} ${r} 0 0 1 ${r} ${fmt(R * 0.4)}"/>`);
    else { let dots = ""; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) dots += `<circle cx="${fmt(i * R * 0.6)}" cy="${fmt(j * R * 0.6)}" r="${fmt(R * 0.13)}"/>`; out += g(`<g class="${col}">${dots}</g>`); }
  }
  return out;
}

/* ---- Glow: a few large, soft washes of the theme's two colours, like light through frosted glass. ---- */
function glow(w, h, k, uid) {
  const big = Math.max(w, h), n = Math.max(3, Math.round((w * h) / (520 * 520 * k * k)) + 2);
  let defs = "", out = "";
  for (let i = 0; i < n; i++) {
    // spread evenly down the screen, alternating sides, with a little drift
    const y = ((i + 0.5) / n) * h + (rnd(i, 1, 101) - 0.5) * h / n * 0.6;
    const x = (i % 2 ? 0.78 : 0.22) * w + (rnd(i, 2, 102) - 0.5) * w * 0.35;
    const rx = Math.min(big * 0.6, (240 + rnd(i, 3, 103) * 140) * k), ry = rx * (0.6 + rnd(i, 4, 104) * 0.3);
    const rot = fmt((rnd(i, 5, 105) - 0.5) * 70), col = i % 2 ? "c2" : "c1";
    defs += `<radialGradient id="${uid}-glow${i}"><stop offset="0" class="sp-${col}" stop-opacity="1"/><stop offset="0.55" class="sp-${col}" stop-opacity="0.45"/><stop offset="1" class="sp-${col}" stop-opacity="0"/></radialGradient>`;
    out += `<ellipse fill="url(#${uid}-glow${i})" cx="${fmt(x)}" cy="${fmt(y)}" rx="${fmt(rx)}" ry="${fmt(ry)}" transform="rotate(${rot} ${fmt(x)} ${fmt(y)})"/>`;
  }
  return `<defs>${defs}</defs>${out}`;
}

/* ---- Terrazzo: small stone chips scattered like a polished floor. ---- */
function terrazzo(w, h, k) {
  const s = 38 * k, grid = new Map(); let out = "";
  const pool = ["c1", "c2", "c3", "c3"];
  for (const p of lattice(w, h, s, 0.32, 111)) {
    if (rnd(p.r, p.c, 112) < 0.3) continue;
    const big = rnd(p.r, p.c, 113) < 0.12, R = s * (big ? 0.42 : 0.12 + rnd(p.r, p.c, 114) * 0.14);
    const n = 4 + Math.floor(rnd(p.r, p.c, 115) * 3), a0 = rnd(p.r, p.c, 116) * Math.PI * 2, pts = [];
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI * 2 + (rnd(p.r * 5 + i, p.c, 117) - 0.5) * 0.7, rr = R * (0.7 + rnd(p.r * 5 + i, p.c, 118) * 0.45); pts.push(`${fmt(p.x + Math.cos(a) * rr)} ${fmt(p.y + Math.sin(a) * rr)}`); }
    out += `<path class="${pickColour(grid, p.r, p.c, 119, pool)}" stroke-linejoin="round" d="M${pts.join("L")}Z"/>`;
  }
  return out;
}

/* ---- Halftone: a dot screen that swells and fades in slow waves, shading from one theme colour to the other. ---- */
function halftone(w, h, k, uid) {
  const s = 18 * k, cell = 330 * k; let dots = "";
  for (const p of lattice(w, h, s, 0, 121)) {
    // slow diagonal swells, bent by a little noise so the bands are never ruler-straight
    const v = 0.5 + 0.5 * Math.sin(((p.x * 0.7 + p.y) / cell) * Math.PI * 2 + fbm(p.x / cell, p.y / cell, 122) * 5), t = Math.max(0, (v - 0.25) / 0.75);
    const r = s * 0.46 * Math.min(1, t);
    if (r < s * 0.07) continue;
    dots += `<circle cx="${fmt(p.x)}" cy="${fmt(p.y)}" r="${fmt(r)}"/>`;
  }
  return `<defs><linearGradient id="${uid}-half" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${fmt(w)}" y2="${fmt(h)}"><stop offset="0" class="sp-c1"/><stop offset="1" class="sp-c2"/></linearGradient></defs><g fill="url(#${uid}-half)">${dots}</g>`;
}

// Gradient ids must be unique on the page: the Settings previews and the full background can both be showing.
let drawn = 0;
const DRAW = { contours, pebbles, shapes, glow, terrazzo, halftone };

/** The SVG markup for pattern `id` on a width x height screen. Colours come from the page (see PATTERN-SETS in style.css). */
export function patternSetSvg(id, width, height, size = "small") {
  const draw = DRAW[id];
  if (!draw) throw new Error("unknown pattern " + id);
  const w = Math.max(1, Math.round(width)), h = Math.max(1, Math.round(height));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${draw(w, h, setScale(w, size), `pg${++drawn}`)}</svg>`;
}
