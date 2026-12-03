// 2.105.0: the Calculator's food search and list (grouped glass list, tiles, typed text picked out, a message when
// nothing matches). SHOTS=<dir> saves screenshots at 390/820/1280, light and dark.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker(); const sleep = ms => new Promise(r => setTimeout(r, ms));
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({});
blob.library.push(
  { id: "oats", name: "Oats", category: "grains", carbs: 60, kcal: 370, usageCount: 3, notes: "Porridge, made with water" },
  { id: "pasta", name: "Pasta di semola", category: "grains", carbs: 70, kcal: 350, usageCount: 40 },
  { id: "kiwi", name: "Kiwi", category: "fruits", carbs: 10, kcal: 60, usageCount: 6 },
  { id: "bread", name: "Toast slice", category: "grains", carbs: 48, kcal: 260, usageCount: 12, unitBased: true, unitLabel: "slice", gramsPerUnit: 30 }
);
blob.recipes = [{ id: "r1", name: "Lasagne della nonna", finalWeight: 1800, slices: 8, usageCount: 9, items: [{ foodId: "pasta", name: "Pasta di semola", grams: 500, carbsPer100g: 70, kcalPer100g: 350 }] }];
const SHOTS = process.env.SHOTS; const TAG = process.env.LOOK_TAG || "look";
for (const [w, dark] of [[390, false], [390, true], [820, false], [1280, true]]) {
  const dev = await openDevice(app, { width: w, height: 1000, mobile: w < 700, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1800 });
  await dev.tab("calculator"); await sleep(300);
  await dev.eval(`(() => { const s = document.getElementById("cc-search"); s.scrollIntoView({ block: "start" }); window.scrollBy(0, -60); })()`); await sleep(200);
  const n = await dev.eval(`document.querySelectorAll("#cc-food-list .food-pick-item").length`);
  t.check(`${w}px${dark ? " dark" : ""}: the list shows foods`, n > 3, n);
  const over = await dev.eval(`(() => { const L = document.getElementById("cc-food-list"); return [...L.querySelectorAll(".food-pick-item")].filter(r => r.scrollWidth > r.clientWidth + 1).length; })()`);
  t.check(`${w}px${dark ? " dark" : ""}: no row overflows`, over === 0, over);
  if (SHOTS) await dev.shot(`${SHOTS}/${TAG}-${w}${dark ? "-dark" : ""}.png`);
  await dev.eval(`(() => { const s = document.getElementById("cc-search"); s.focus(); s.value = "pa"; s.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(250);
  if (SHOTS) await dev.shot(`${SHOTS}/${TAG}-${w}${dark ? "-dark" : ""}-typed.png`);
  const hits = await dev.eval(`[...document.querySelectorAll("#cc-food-list .food-pick-item__hit")].map(m => m.textContent)`);
  t.check(`${w}px: the typed letters are picked out in the names`, hits.length >= 2 && hits.every(h => h.toLowerCase() === "pa"), hits.join(","));
  t.check(`${w}px: a recipe row has a food icon tile (2.106.0)`, await dev.eval(`!!document.querySelector("#cc-food-list .food-pick-item--recipe .food-tile svg")`));
  await dev.eval(`(() => { const s = document.getElementById("cc-search"); s.value = "zzqx"; s.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(200);
  const none = await dev.eval(`(() => { const e = document.querySelector("#cc-food-list .food-pick-empty"); return e ? e.textContent : ""; })()`);
  t.check(`${w}px: nothing matching says so`, /Nothing matches “zzqx”/.test(none), none);
  await dev.eval(`(() => { const s = document.getElementById("cc-search"); s.value = "<b>x"; s.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150);
  t.check(`${w}px: typed text is never read as HTML`, await dev.eval(`!document.querySelector("#cc-food-list b")`));
  await dev.eval(`(() => { const s = document.getElementById("cc-search"); s.value = "kiw"; s.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150);
  await dev.eval(`document.querySelector("#cc-food-list .food-pick-item").click()`); await sleep(250);
  if (SHOTS) await dev.shot(`${SHOTS}/${TAG}-${w}${dark ? "-dark" : ""}-picked.png`);
  const errs = [...dev.errors, ...(await dev.eval(`window.__errs || []`))];
  t.check("no page errors", !errs.length, errs.join(" | "));
  dev.close();
}
await app.close(); process.exit(t.summary() ? 0 : 1);
