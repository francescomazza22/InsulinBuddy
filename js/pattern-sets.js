// More abstract backgrounds (2.111.0; redesigned in 2.112.0), drawn in code for the actual screen, like Doodles and Abstract
// (js/doodle-field.js, js/abstract-field.js): nothing tiles or repeats, and the same screen size always gets the same picture.
//
// Colours come only from classes, which style.css (PATTERN-SETS) maps onto the chosen theme:
//   r0..r4   fill, a five-step ramp from --acc-1 (r0) to --acc-2 (r4)      sr0..sr4  the same ramp as a stroke
//   g0..g4   the same ramp as gradient stops                                k         the ink, as a fill
// In Mono the ramp becomes five strengths of the ink. The page fades the whole layer as one.
// Static SVG, drawn once per screen size: no animation, no filters (blur), nothing that keeps the phone busy.
import { rnd } from "./doodle-field.js";

export const PATTERN_SETS = [
  { id: "contours", label: "Contours" },
  { id: "pebbles", label: "Pebbles" },
  { id: "shapes", label: "Mosaic" },
  { id: "glow", label: "Aurora" },
  { id: "terrazzo", label: "Terrazzo" },
  { id: "halftone", label: "Halftone" }
];
export const PATTERN_SET_IDS = PATTERN_SETS.map(p => p.id);

const fmt = n => Math.round(n * 10) / 10;
const clamp = (lo, v, hi) => Math.min(hi, Math.max(lo, v));
// 2.111.1 made everything about a third smaller (Francesco found 2.111.0's Small too big); the redesign keeps that scale.
const SIZE_K = { small: 0.7, medium: 1, large: 1.45 };
/** How big a pattern is drawn: grows gently with the screen, like the other two, then by the Small / Medium / Large choice. */
export function setScale(width, size) {
  const base = Math.min(1.25, Math.max(0.9, 0.85 + width / 3000));
  return base * (SIZE_K[size] || 1);
}

// ---------------------------------------------------------------- noise
function vnoise(x, y, salt) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const e = t => t * t * t * (t * (t * 6 - 15) + 10);           // quintic ease: no creases where the grid cells meet
  const u = e(xf), v = e(yf);
  const a = rnd(xi, yi, salt), b = rnd(xi + 1, yi, salt), c = rnd(xi, yi + 1, salt), d = rnd(xi + 1, yi + 1, salt);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, salt, oct = 3) {
  let s = 0, amp = 0.55, tot = 0, f = 1;
  for (let o = 0; o < oct; o++) { s += amp * vnoise(x * f + o * 13.7, y * f - o * 7.3, salt + o); tot += amp; amp *= 0.5; f *= 2.03; }
  return s / tot;
}
/** Domain-warped noise: the field is pushed around by another field, which gives the folded, organic look of real terrain. */
function warped(x, y, salt) {
  const qx = fbm(x + 1.7, y + 9.2, salt + 10), qy = fbm(x + 8.3, y + 2.8, salt + 20);
  return fbm(x + 1.1 * qx, y + 1.1 * qy, salt, 2);
}
const seq = (i, salt) => rnd(i, i * 31 + 7, salt);

// ---------------------------------------------------------------- shared shape helpers
function smoothClosed(pts) {
  const n = pts.length; let d = `M${fmt(pts[0][0])} ${fmt(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${fmt(p1[0] + (p2[0] - p0[0]) / 6)} ${fmt(p1[1] + (p2[1] - p0[1]) / 6)} ${fmt(p2[0] - (p3[0] - p1[0]) / 6)} ${fmt(p2[1] - (p3[1] - p1[1]) / 6)} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }
  return d + "Z";
}
/** Where a point sits on the screen's diagonal, 0 (top left) to 4 (bottom right), bent by noise: picks the ramp colour. */
function rampAt(x, y, w, h, k, salt) {
  const t = (x / w) * 0.45 + (y / h) * 0.55 + (fbm(x / (420 * k), y / (420 * k), salt) - 0.5) * 0.7;
  return clamp(0, Math.floor(clamp(0, t, 0.999) * 5), 4);
}
/**
 * Packs circles of several sizes without overlap: biggest first, then smaller ones into the gaps (like stones laid by hand).
 * tiers: [{ r: [min, max], tries }]. Every choice comes from a fixed hash, so the same screen gives the same packing.
 */
function pack(w, h, tiers, gap, salt) {
  const placed = [], cell = Math.max(...tiers.map(t => t.r[1])) * 2 + gap, grid = new Map();
  const keyOf = (x, y) => Math.floor(x / cell) + "," + Math.floor(y / cell);
  tiers.forEach((t, ti) => {
    for (let i = 0; i < t.tries; i++) {
      const x = -t.r[1] + seq(i, salt + ti * 3) * (w + 2 * t.r[1]), y = -t.r[1] + seq(i, salt + ti * 3 + 1) * (h + 2 * t.r[1]);
      const r = t.r[0] + seq(i, salt + ti * 3 + 2) * (t.r[1] - t.r[0]);
      const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      let ok = true;
      for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) {
        for (const p of grid.get((cx + a) + "," + (cy + b)) || []) { if (Math.hypot(p.x - x, p.y - y) < p.r + r + gap) { ok = false; break; } }
      }
      if (!ok) continue;
      const p = { x, y, r, tier: ti, i: placed.length };
      placed.push(p);
      const kk = keyOf(x, y); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(p);
    }
  });
  return placed;
}

// ---------------------------------------------------------------- Contours
// A topographic map on folded (domain-warped) terrain. Each height is drawn in its own step of the colour ramp, low ground in
// one theme colour climbing to the other, with every fifth line heavier, as on a real survey map.
function contours(w, h, k) {
  const step = 8, scale = 520 * k;
  const nx = Math.ceil(w / step) + 1, ny = Math.ceil(h / step) + 1;
  const f = [];
  for (let j = 0; j <= ny; j++) { const row = new Float32Array(nx + 1); for (let i = 0; i <= nx; i++) row[i] = warped(i * step / scale, j * step / scale, 71); f.push(row); }
  let lo = 1, hi = 0; for (const row of f) for (const v of row) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const N = 15, out = [];
  for (let li = 1; li < N; li++) {
    const lv = lo + (hi - lo) * (li / N);
    const segs = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = f[j][i], b = f[j][i + 1], c = f[j + 1][i + 1], e = f[j + 1][i];
      const x = i * step, y = j * step, t = (p, q) => (lv - p) / (q - p);
      const pts = [];
      if ((a < lv) !== (b < lv)) pts.push([x + t(a, b) * step, y]);
      if ((b < lv) !== (c < lv)) pts.push([x + step, y + t(b, c) * step]);
      if ((e < lv) !== (c < lv)) pts.push([x + t(e, c) * step, y + step]);
      if ((a < lv) !== (e < lv)) pts.push([x, y + t(a, e) * step]);
      if (pts.length === 2) segs.push(pts); else if (pts.length === 4) { segs.push([pts[0], pts[1]]); segs.push([pts[2], pts[3]]); }
    }
    const key = p => Math.round(p[0] * 8) + "," + Math.round(p[1] * 8);
    const ends = new Map(); segs.forEach((s, i) => { for (const p of s) { const kk = key(p); if (!ends.has(kk)) ends.set(kk, []); ends.get(kk).push(i); } });
    const used = new Uint8Array(segs.length);
    const walk = (line, from) => { for (;;) { const nxt = (ends.get(key(from)) || []).find(i => !used[i]); if (nxt === undefined) return; used[nxt] = 1; const s = segs[nxt]; from = key(s[0]) === key(from) ? s[1] : s[0]; line.push(from); } };
    let d = "";
    segs.forEach((s, i) => {
      if (used[i]) return; used[i] = 1;
      const fwd = [s[1]]; walk(fwd, s[1]); const back = [s[0]]; walk(back, s[0]);
      const line = [...back.reverse(), ...fwd];
      if (line.length < 5) return;
      // smooth the marching-squares zigzag: draw through the midpoints with the points as Bézier handles
      const closed = key(line[0]) === key(line[line.length - 1]);
      let p = `M${fmt(line[0][0])} ${fmt(line[0][1])}`;
      for (let q = 1; q < line.length - 1; q++) { const m = [(line[q][0] + line[q + 1][0]) / 2, (line[q][1] + line[q + 1][1]) / 2]; p += `Q${fmt(line[q][0])} ${fmt(line[q][1])} ${fmt(m[0])} ${fmt(m[1])}`; }
      p += `L${fmt(line[line.length - 1][0])} ${fmt(line[line.length - 1][1])}${closed ? "Z" : ""}`;
      d += p;
    });
    if (!d) continue;
    const ramp = Math.min(4, Math.floor((li / N) * 5)), index = li % 5 === 0;
    out.push(`<path class="sr${ramp} ct${index ? " ct--index" : ""}" d="${d}"/>`);
  }
  return out.join("");
}

// ---------------------------------------------------------------- Pebbles
// River stones packed by hand: a few big ones, smaller ones filling the gaps, all with the same narrow gap between them.
// Each is a soft, slightly flattened oval, coloured by where it lies, so the theme's colours drift across the screen.
function pebbles(w, h, k) {
  const area = (w * h) / 10000;
  const stones = pack(w, h, [
    { r: [24 * k, 34 * k], tries: Math.round(area * 3) },
    { r: [14 * k, 22 * k], tries: Math.round(area * 8) },
    { r: [7 * k, 12 * k], tries: Math.round(area * 16) },
    { r: [3 * k, 5 * k], tries: Math.round(area * 20) }
  ], 5 * k, 81);
  let out = "";
  for (const s of stones) {
    if (s.tier === 3 && seq(s.i, 82) < 0.35) continue;            // leave some of the smallest gaps open, so it breathes
    const ramp0 = clamp(0, rampAt(s.x, s.y, w, h, k, 86) + (seq(s.i, 87) < 0.2 ? (seq(s.i, 88) < 0.5 ? -1 : 1) : 0), 4);
    if (s.tier >= 2) {                                             // small stones: a plain oval is indistinguishable, and far lighter
      const cls = s.tier === 3 && seq(s.i, 89) < 0.5 ? "k" : "r" + ramp0;
      out += `<ellipse class="${cls}" cx="${fmt(s.x)}" cy="${fmt(s.y)}" rx="${fmt(s.r)}" ry="${fmt(s.r * (0.72 + seq(s.i, 84) * 0.25))}" transform="rotate(${Math.round(seq(s.i, 83) * 180)} ${fmt(s.x)} ${fmt(s.y)})"/>`;
      continue;
    }
    const n = 7, rot = seq(s.i, 83) * Math.PI, sq = 0.72 + seq(s.i, 84) * 0.25, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, rr = s.r * (0.93 + seq(s.i * 9 + i, 85) * 0.12);
      const lx = Math.cos(a) * rr, ly = Math.sin(a) * rr * sq;
      pts.push([s.x + lx * Math.cos(rot) - ly * Math.sin(rot), s.y + lx * Math.sin(rot) + ly * Math.cos(rot)]);
    }
    out += `<path class="r${ramp0}" d="${smoothClosed(pts)}"/>`;
  }
  return out;
}

// ---------------------------------------------------------------- Mosaic (id "shapes")
// A mid-century geometric print: a square grid where most cells hold one piece (a quarter disc, a half disc, a full disc,
// a square with a bite, a diagonal half, a quarter ring, a dot), turned so neighbouring pieces link into larger arcs.
function shapes(w, h, k) {
  const c = 44 * k, cols = Math.ceil(w / c) + 1, rows = Math.ceil(h / c) + 1;
  let out = "";
  const r = fmt(c), hf = fmt(c / 2);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * c, y = j * c;
    // calmer patches: a slow field decides where the print is full and where it thins out to the bare page
    const dens = fbm(x / (360 * k), y / (360 * k), 91, 2);
    if (rnd(i, j, 92) > dens * 0.95 - 0.05) continue;
    const kind = Math.floor(rnd(i, j, 93) * 7), turn = Math.floor(rnd(i, j, 94) * 4) * 90;
    const ramp = rampAt(x + c / 2, y + c / 2, w, h, k, 95), cls = rnd(i, j, 96) < 0.12 ? "k" : "r" + ramp;
    const g = body => `<g transform="translate(${fmt(x + c / 2)} ${fmt(y + c / 2)}) rotate(${turn})">${body}</g>`;
    if (kind === 0) out += g(`<path class="${cls}" d="M${-hf} ${-hf}H${hf}A${r} ${r} 0 0 1 ${-hf} ${hf}Z"/>`);
    else if (kind === 1) out += g(`<path class="${cls}" d="M${-hf} ${-hf}H${hf}A${hf} ${hf} 0 0 1 ${-hf} ${-hf}Z"/>`);
    else if (kind === 2) out += g(`<circle class="${cls}" r="${fmt(c * 0.42)}"/>`);
    else if (kind === 3) out += g(`<path class="${cls}" fill-rule="evenodd" d="M${-hf} ${-hf}H${hf}V${hf}H${-hf}ZM${-hf} ${-hf}V${fmt(c * 0.1)}A${fmt(c * 0.6)} ${fmt(c * 0.6)} 0 0 0 ${fmt(c * 0.1)} ${-hf}Z"/>`);
    else if (kind === 4) out += g(`<path class="${cls}" d="M${-hf} ${-hf}H${hf}L${-hf} ${hf}Z"/>`);
    else if (kind === 5) out += g(`<path class="${cls}" d="M${-hf} ${-hf}A${r} ${r} 0 0 1 ${hf} ${hf}H${fmt(c * 0.15)}A${fmt(c * 0.65)} ${fmt(c * 0.65)} 0 0 0 ${-hf} ${fmt(-c * 0.15)}Z"/>`);
    else out += g(`<circle class="${cls}" r="${fmt(c * 0.18)}"/>`);
  }
  return out;
}

// ---------------------------------------------------------------- Aurora (id "glow")
// Soft light behind the frosted glass: the whole screen gets a gentle wash from one theme colour to the other, with long,
// curving bands of light across it (wide ellipses with a soft edge, turned to follow one sweep).
function glow(w, h, k, uid) {
  const big = Math.hypot(w, h);
  let defs = `<linearGradient id="${uid}-base" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${fmt(w)}" y2="${fmt(h)}"><stop offset="0" class="g0" stop-opacity="0.35"/><stop offset="0.5" class="g2" stop-opacity="0.12"/><stop offset="1" class="g4" stop-opacity="0.35"/></linearGradient>`;
  let out = `<rect width="${fmt(w)}" height="${fmt(h)}" fill="url(#${uid}-base)"/>`;
  const bands = Math.max(4, Math.round(big / (260 * Math.sqrt(k))));
  for (let i = 0; i < bands; i++) {
    const t = (i + 0.5) / bands;
    // the bands march down the screen along a gentle S, each leaning a little more than the last
    const cx = w * (0.5 + 0.38 * Math.sin(t * Math.PI * 1.6 + 0.6)) + (seq(i, 101) - 0.5) * w * 0.15;
    const cy = h * t + (seq(i, 102) - 0.5) * h / bands * 0.5;
    const rx = big * (0.32 + seq(i, 103) * 0.18), ry = (60 + seq(i, 104) * 70) * k;
    const rot = fmt(-28 + Math.sin(t * Math.PI * 2) * 16 + (seq(i, 105) - 0.5) * 10);
    const ramp = clamp(0, Math.round(t * 4 + (seq(i, 106) - 0.5)), 4);
    defs += `<radialGradient id="${uid}-b${i}"><stop offset="0" class="g${ramp}" stop-opacity="0.95"/><stop offset="0.45" class="g${ramp}" stop-opacity="0.5"/><stop offset="1" class="g${ramp}" stop-opacity="0"/></radialGradient>`;
    out += `<ellipse fill="url(#${uid}-b${i})" cx="${fmt(cx)}" cy="${fmt(cy)}" rx="${fmt(rx)}" ry="${fmt(ry)}" transform="rotate(${rot} ${fmt(cx)} ${fmt(cy)})"/>`;
  }
  return `<defs>${defs}</defs>${out}`;
}

// ---------------------------------------------------------------- Terrazzo
// A polished terrazzo floor: a few large broken chips, a scatter of medium ones and lots of fine flecks, none touching,
// cut with straight broken edges and turned every which way.
function terrazzo(w, h, k) {
  const area = (w * h) / 10000;
  const chips = pack(w, h, [
    { r: [20 * k, 28 * k], tries: Math.round(area * 1.2) },
    { r: [10 * k, 15 * k], tries: Math.round(area * 5) },
    { r: [4.5 * k, 7 * k], tries: Math.round(area * 12) },
    { r: [1.6 * k, 2.6 * k], tries: Math.round(area * 18) }
  ], 7 * k, 111);
  let out = "";
  for (const s of chips) {
    if (s.tier === 0 && seq(s.i, 112) < 0.25) continue;
    const n = s.tier === 3 ? 4 : 5 + Math.floor(seq(s.i, 113) * 3), a0 = seq(s.i, 114) * Math.PI * 2, pts = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * Math.PI * 2 + (seq(s.i * 11 + i, 115) - 0.5) * 0.9;
      const rr = s.r * (0.55 + seq(s.i * 11 + i, 116) * 0.5) * (i % 2 ? 1 : 0.85 + 0.3 * seq(s.i, 117));
      pts.push(`${fmt(s.x + Math.cos(a) * rr)} ${fmt(s.y + Math.sin(a) * rr)}`);
    }
    const pick = seq(s.i, 118), base = rampAt(s.x, s.y, w, h, k, 119);
    const cls = pick < 0.22 ? "k" : "r" + (pick > 0.85 ? 4 - base : base);       // a few chips in the opposite colour, for contrast
    out += `<path class="${cls}" d="M${pts.join("L")}Z"/>`;
  }
  return out;
}

// ---------------------------------------------------------------- Halftone
// A printer's halftone on a 15-degree screen. The dots swell into two soft clouds at opposite corners and shrink to
// nothing across the middle, where the content sits, and shade from one theme colour to the other.
function halftone(w, h, k, uid) {
  const pitch = 11 * Math.sqrt(k), ang = 15 * Math.PI / 180, ca = Math.cos(ang), sa = Math.sin(ang);
  const R = Math.hypot(w, h) / 2 + pitch * 2, cxs = w / 2, cys = h / 2;
  let dots = "";
  for (let v = -R; v <= R; v += pitch) for (let u = -R; u <= R; u += pitch) {
    const x = cxs + u * ca - v * sa, y = cys + u * sa + v * ca;
    if (x < -pitch || y < -pitch || x > w + pitch || y > h + pitch) continue;
    // distance to the two corner clouds (top right, bottom left), bent by noise so the edges are soft and uneven
    const span = Math.max(w, h) * 0.5 + 120;                      // each cloud's reach in px
    const d1 = Math.hypot(x - w, y) / span, d2 = Math.hypot(x, y - h) / span;
    const n = (fbm(x / (240 * k), y / (240 * k), 122) - 0.5) * 0.35;
    const t = clamp(0, 1 - (Math.min(d1, d2) + n) / 0.85, 1);
    const r = pitch * 0.5 * Math.pow(t, 1.15);
    if (r < pitch * 0.06) continue;
    dots += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(r)}"/>`;
  }
  return `<defs><linearGradient id="${uid}-half" gradientUnits="userSpaceOnUse" x1="${fmt(w)}" y1="0" x2="0" y2="${fmt(h)}"><stop offset="0" class="g0"/><stop offset="0.5" class="g2"/><stop offset="1" class="g4"/></linearGradient></defs><g fill="url(#${uid}-half)">${dots}</g>`;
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
