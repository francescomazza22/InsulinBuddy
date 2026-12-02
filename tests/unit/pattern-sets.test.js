// The 2.88.0 backgrounds (js/pattern-sets.js): each draws for the screen, the same way every time, in the theme's colours.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PATTERN_SETS, PATTERN_SET_IDS, patternSetSvg, setScale } from "../../js/pattern-sets.js";

const root = new URL("../../", import.meta.url).pathname;
const read = f => fs.readFileSync(root + f, "utf8");
const noIds = s => s.replace(/pg\d+-/g, "pg-");

test("six distinct patterns, each with a name", () => {
  assert.deepEqual(PATTERN_SET_IDS, ["contours", "pebbles", "shapes", "glow", "terrazzo", "halftone"]);   // ids kept from 2.88.0 so saved choices still work
  assert.deepEqual(PATTERN_SETS.map(p => p.label), ["Contours", "Pebbles", "Mosaic", "Aurora", "Terrazzo", "Halftone"]);
  assert.equal(new Set(PATTERN_SETS.map(p => p.label)).size, 6);
});

test("each draws an SVG exactly the size of the screen, with something in it, and the same picture every time", () => {
  for (const id of PATTERN_SET_IDS) for (const [w, h] of [[390, 844], [820, 1180], [1440, 900]]) {
    const a = patternSetSvg(id, w, h), b = patternSetSvg(id, w, h);
    assert.match(a, new RegExp(`^<svg [^>]*width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"`), `${id} ${w}x${h}`);
    assert.ok(/<(path|circle|ellipse|rect)\b/.test(a), `${id} draws nothing`);
    assert.equal(noIds(a), noIds(b), `${id} changes between draws`);
    assert.ok(a.length < 220 * 1024, `${id} ${w}x${h} is ${Math.round(a.length / 1024)} KB`);
  }
});

test("bigger sizes draw fewer, bigger pieces", () => {
  const count = s => (s.match(/<(path|circle|rect|g transform)\b/g) || []).length;
  for (const id of ["pebbles", "shapes", "terrazzo", "halftone"]) {
    const sm = count(patternSetSvg(id, 1000, 900, "small")), lg = count(patternSetSvg(id, 1000, 900, "large"));
    assert.ok(lg < sm * 0.7, `${id}: small ${sm}, large ${lg}`);
  }
  assert.ok(setScale(390, "large") > setScale(390, "medium") && setScale(390, "medium") > setScale(390, "small"));
});

test("colours come only from the theme (classes), never fixed colours, and gradient ids never clash", () => {
  for (const id of PATTERN_SET_IDS) {
    const s = patternSetSvg(id, 600, 800);
    assert.ok(!/#[0-9a-f]{3,6}\b|rgb\(/i.test(s.replace(/url\(#[^)]+\)/g, "")), `${id} has a fixed colour`);
  }
  const g1 = patternSetSvg("glow", 300, 300), g2 = patternSetSvg("glow", 300, 300);
  const ids = s => [...s.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids(g1).filter(i => ids(g2).includes(i)).length, 0);
});

test("no animation or blur filters (battery)", () => {
  const src = read("js/pattern-sets.js");
  assert.ok(!/<animate|<filter|feGaussianBlur|requestAnimationFrame|setInterval/.test(src));
});

test("wired into the app, the page styles and the offline cache", () => {
  const app = read("app.js"), css = read("style.css"), sw = read("sw.js");
  assert.match(app, /import \{ PATTERN_SETS, PATTERN_SET_IDS, patternSetSvg \} from "\.\/js\/pattern-sets\.js";/);
  assert.match(app, /patternSetSvg\(pattern, w, h, size\)/);
  assert.match(sw, /"js\/pattern-sets\.js"/);
  for (const c of ["r0", "r4", "sr0", "sr4", "g0", "g4", "k", "ct", "ct--index"]) assert.ok(css.includes(`.pattern-set .${c} {`), c);
  assert.match(css, /#bg-set \{ opacity: 0\.16; \}/);
  assert.match(css, /html\[data-theme="dark"\] #bg-set \{ opacity: 0\.2; \}/);
});

test("READABILITY: grey text 3:1 by day (4.5:1 at night), main text 9:1, on the strongest theme colour behind it, every theme, every background you can pick", () => {
  const tokenCss = read("tokens.css"), css = read("style.css"), app = read("app.js");
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const blend = (fg, bg, a) => fg.map((c, i) => c * a + bg[i] * (1 - a));
  const rootBlock = tokenCss.slice(0, tokenCss.indexOf('[data-theme="dark"]')), darkAt = tokenCss.indexOf('html[data-theme="dark"] {'), darkBlock = tokenCss.slice(darkAt, darkAt + 900);
  const v = (block, name) => hex(new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(block)[1]);
  const presets = [...app.slice(app.indexOf("const BG_PRESETS"), app.indexOf("const BG_PRESETS") + 400).matchAll(/#[0-9A-Fa-f]{6}/g)].map(m => hex(m[0]));
  const pals = (dark) => [...tokenCss.matchAll(dark ? /html\[data-theme="dark"\]\[data-palette="(\w+)"\][^{]*\{([^}]*)\}/g : /^html\[data-palette="(\w+)"\][^{]*\{([^}]*)\}/gm)]
    .map(m => { const [a1, a2] = ["--acc-1", "--acc-2"].map(n => v(m[2], n)); return { name: m[1], cols: [1, 0.75, 0.5, 0.25, 0].map(t => blend(a1, a2, t)) }; });   // the five-step ramp
  const op = (re) => +re.exec(css)[1];
  const opac = {
    light: { all: op(/#bg-set \{ opacity: ([\d.]+); \}/), glow: op(/#bg-set\.pattern-set--glow \{ opacity: ([\d.]+); \}/) },
    dark: { all: op(/html\[data-theme="dark"\] #bg-set \{ opacity: ([\d.]+); \}/), glow: op(/html\[data-theme="dark"\] #bg-set\.pattern-set--glow \{ opacity: ([\d.]+); \}/) }
  };
  const cases = [
    { name: "light", pals: pals(false), bgs: [v(rootBlock, "--paper"), ...presets], ink: v(rootBlock, "--ink"), soft: v(rootBlock, "--ink-soft"), floor: 3.0, o: opac.light },
    { name: "dark", pals: pals(true), bgs: [v(darkBlock, "--paper")], ink: v(darkBlock, "--ink"), soft: v(darkBlock, "--ink-soft"), floor: 4.5, o: opac.dark }
  ];
  for (const c of cases) {
    assert.ok(c.pals.length >= 6, `${c.name}: themes not found`);
    // Color: the ramp at full strength (Aurora's wash and bands can add up to the full colour), the ink chips at 55%.
    // Mono: the ink at most 70%, Aurora included.
    for (const p of c.pals) for (const bg of c.bgs)
    for (const [cols, a, inkAt] of [[[...p.cols, c.ink], c.o.all, 0.7], [[...p.cols, c.ink], c.o.glow, 0.7]]) for (const col of cols) {
      const alpha = col === c.ink ? a * inkAt : a;
      const worst = blend(col, bg, alpha);
      assert.ok(contrast(c.ink, worst) >= 9, `${c.name} ${p.name} bg ${bg} col ${col} @${a}: main text ${contrast(c.ink, worst).toFixed(1)}:1`);
      assert.ok(contrast(c.soft, worst) >= c.floor, `${c.name} ${p.name} bg ${bg} col ${col} @${a}: grey text ${contrast(c.soft, worst).toFixed(2)}:1`);
    }
  }
});

test("Color / Mono: a saved choice (default Color), the switch only for these six, and Mono is pure CSS over the ink", () => {
  const app = read("app.js"), css = read("style.css"), html = read("index.html");
  assert.match(app, /backgroundPatternTone: "color",/);
  assert.match(app, /function patternToneOf\(settings\) \{ return settings\.backgroundPatternTone === "mono" \? "mono" : "color"; \}/);
  assert.match(app, /toneBox\.hidden = !PATTERN_SET_IDS\.includes\(pattern\);/);
  assert.match(html, /id="bg-pattern-tone"[\s\S]*data-tone="color"[\s\S]*data-tone="mono"/);
  for (const c of ["r0", "r1", "r2", "r3", "r4", "sr0", "sr4", "g0", "g4"]) assert.match(css, new RegExp(`html\\[data-bg-pattern-tone="mono"\\] \\.pattern-set \\.${c} \\{[^}]*var\\(--ink\\)`), c);
  assert.ok(!/data-bg-pattern-tone="mono"\][^{]*\{[^}]*--acc/.test(css), "Mono must not use the theme colours");
});
