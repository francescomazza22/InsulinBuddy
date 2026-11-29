// The 2.111.0 backgrounds: picked in Settings, drawn for the screen in the theme's colours, redrawn on resize, swapped cleanly.
// SHOTS=<dir> saves the calculator with each one (phone and wide, light and dark).
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";
import { PATTERN_SET_IDS } from "../../js/pattern-sets.js";
const DIR = new URL("../..", import.meta.url).pathname;
const SHOTS = process.env.SHOTS || "";
const t = makeChecker(); const sleep = ms => new Promise(r => setTimeout(r, ms));
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob();
const dev = await openDevice(app, { width: 390, height: 844, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1800 });
const info = () => dev.eval(`(() => { const h = document.getElementById("bg-set"); const s = h && h.querySelector("svg"); const cs = h && getComputedStyle(h);
  const c1 = h && h.querySelector(".c1, .sp-c1"); const acc = getComputedStyle(document.documentElement).getPropertyValue("--acc-1").trim();
  return { has: !!s, cls: h && h.className, w: s ? +s.getAttribute("width") : 0, pos: cs && cs.position, z: cs && cs.zIndex, op: cs && +cs.opacity,
    c1: c1 ? (getComputedStyle(c1).fill !== "none" && c1.tagName !== "stop" ? getComputedStyle(c1).fill : getComputedStyle(c1).stopColor) : null, acc,
    others: ["bg-doodles", "bg-abstract"].filter(id => document.getElementById(id)), flag: document.documentElement.getAttribute("data-pattern-field") }; })()`);
const rgb = h => { const n = parseInt(h.replace("#", ""), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };

await dev.tab("settings"); await sleep(250);
await dev.eval(`document.querySelector('#settings-segmented [data-seg="general"]').click()`); await sleep(300);
t.section("PICKER: the six new cards, each with its own drawn preview");
const cards = await dev.eval(`[...document.querySelectorAll("#bg-pattern-grid .pattern-card")].map(c => ({ id: c.dataset.pattern, name: c.textContent.trim(), svg: !!c.querySelector(".pattern-card__preview svg") }))`);
t.check("nine choices: Plain, Doodles, Abstract and the six new ones", cards.length === 9 && PATTERN_SET_IDS.every(id => cards.some(c => c.id === id)), JSON.stringify(cards.map(c => c.id)));
t.check("each new card has a drawn preview", cards.filter(c => PATTERN_SET_IDS.includes(c.id)).every(c => c.svg));

await dev.click('#bg-pattern-grid [data-pattern="abstract"]'); await sleep(300);
for (const id of PATTERN_SET_IDS) {
  t.section(id.toUpperCase());
  await dev.click(`#bg-pattern-grid [data-pattern="${id}"]`); await sleep(350);
  const a = await info();
  t.check("drawn behind the app, full width, the old layer gone", a.has && a.pos === "fixed" && a.z === "-1" && a.w === 390 && !a.others.length && a.flag === id && a.cls.includes(`pattern-set--${id}`), JSON.stringify(a));
  t.check("faded as a layer", a.op > 0.1 && a.op <= 0.2, String(a.op));
  if (a.c1) t.check("coloured from the theme", a.c1 === rgb(a.acc), `${a.c1} vs ${a.acc}`);
  const saved = (await localState(dev)).settings.backgroundPattern;
  t.check("the choice is saved", saved === id, saved);
  if (SHOTS) { await dev.tab("calculator"); await sleep(300); await dev.shot(`${SHOTS}/${id}-phone-light.png`); }
  await dev.eval(`document.documentElement.setAttribute("data-theme","dark")`); await sleep(150);
  const d = await info();
  t.check("night mode: the theme's night colour, a touch stronger fade", (!d.c1 || d.c1 === rgb(d.acc)) && d.op >= a.op, JSON.stringify({ c1: d.c1, acc: d.acc, op: d.op }));
  if (SHOTS) { await dev.shot(`${SHOTS}/${id}-phone-dark.png`); }
  await dev.eval(`document.documentElement.setAttribute("data-theme","light")`);
  if (SHOTS) {
    await dev.resize(1280, 820); await sleep(600); await dev.shot(`${SHOTS}/${id}-wide-light.png`);
    await dev.eval(`document.documentElement.setAttribute("data-theme","dark")`); await sleep(150); await dev.shot(`${SHOTS}/${id}-wide-dark.png`);
    await dev.eval(`document.documentElement.setAttribute("data-theme","light")`);
    await dev.resize(390, 844); await sleep(600);
  }
  await dev.tab("settings"); await sleep(200);
  await dev.eval(`document.querySelector('#settings-segmented [data-seg="general"]').click()`); await sleep(250);
}

t.section("RESIZE, THEME, SIZE");
await dev.resize(1024, 768); await sleep(700);
let r = await info();
t.check("resizing redraws it for the new width", r.w === 1024, String(r.w));
await dev.eval(`document.documentElement.setAttribute("data-palette","greenMint")`); await sleep(100);
r = await info();
t.check("changing theme recolours it straight away (no redraw needed)", !r.c1 || r.c1 === rgb(r.acc), JSON.stringify(r));
const n0 = await dev.eval(`document.querySelectorAll("#bg-set circle").length`);
await dev.click('#bg-pattern-size [data-size="large"]'); await sleep(350);
const n1 = await dev.eval(`document.querySelectorAll("#bg-set circle").length`);
t.check("Large draws fewer, bigger dots", n1 < n0 * 0.7, `${n0} -> ${n1}`);
t.section("COLOR / MONO");
await dev.click('#bg-pattern-grid [data-pattern="pebbles"]'); await sleep(350);
const tone = () => dev.eval(`(() => { const c1 = document.querySelector("#bg-set .c1"), pv = document.querySelector('#bg-pattern-grid [data-pattern="pebbles"] .c1'); const box = document.getElementById("bg-pattern-tone");
  return { hidden: box.hidden, active: (box.querySelector(".is-active") || {}).dataset?.tone, fill: c1 && getComputedStyle(c1).fill, pv: pv && getComputedStyle(pv).fill, attr: document.documentElement.getAttribute("data-bg-pattern-tone") }; })()`);
let tc = await tone();
t.check("the Color / Mono switch shows for these patterns, on Color by default", !tc.hidden && tc.active === "color" && tc.attr === "color", JSON.stringify(tc));
const colourFill = tc.fill;
await dev.click('#bg-pattern-tone [data-tone="mono"]'); await sleep(300);
tc = await tone();
const ink = await dev.eval(`getComputedStyle(document.documentElement).getPropertyValue("--ink").trim()`);
const grey = f => { const m = /(\d+(?:\.\d+)?)[ ,]+(\d+(?:\.\d+)?)[ ,]+(\d+(?:\.\d+)?)/.exec(f || ""); return m && Math.abs(m[1] - m[2]) < 2 && Math.abs(m[2] - m[3]) < 2; };
t.check("Mono turns the shapes to the ink (grey), no redraw needed", tc.attr === "mono" && tc.active === "mono" && tc.fill !== colourFill && grey(tc.fill), JSON.stringify({ tc, ink, colourFill }));
t.check("the Settings preview turns Mono too", grey(tc.pv), String(tc.pv));
t.check("the choice is saved", (await localState(dev)).settings.backgroundPatternTone === "mono");
await dev.click('#bg-pattern-grid [data-pattern="doodles"]'); await sleep(300);
tc = await tone();
t.check("no switch for Doodles (already one colour)", tc.hidden, JSON.stringify(tc));
await dev.click('#bg-pattern-grid [data-pattern="pebbles"]'); await sleep(300);
await dev.click('#bg-pattern-tone [data-tone="color"]'); await sleep(300);
tc = await tone();
t.check("back to Color brings the theme colour back", tc.fill === colourFill && tc.attr === "color", JSON.stringify(tc));
await dev.click('#bg-pattern-grid [data-pattern="none"]'); await sleep(300);
r = await info();
t.check("Plain removes it", !r.has && r.flag === null, JSON.stringify(r));
t.check("no JS or CSP errors", dev.errors.length === 0, JSON.stringify(dev.errors));
dev.close(); await app.close(); process.exit(0);
