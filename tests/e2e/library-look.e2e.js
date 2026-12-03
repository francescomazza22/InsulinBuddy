// 2.106.0: every food list shares the Calculator's look: a food icon tile per row (matched to the food or its category),
// one grouped glass list, full names. Covers Settings > Library (foods and recipes) and the Calculator's Browse sheet.
// SHOTS=<dir> saves screenshots (LOOK_TAG names them).
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker(); const sleep = ms => new Promise(r => setTimeout(r, ms));
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({});
blob.library.push(
  { id: "oats", name: "Oats", category: "grains", carbs: 60, kcal: 370, usageCount: 3, favorite: true, notes: "Porridge, made with water" },
  { id: "pasta", name: "Pasta di semola", category: "grains", carbs: 70, kcal: 350, usageCount: 40, gi: 50 },
  { id: "mela", name: "Mela", category: "fruits", carbs: 12, kcal: 52, usageCount: 6 },
  { id: "vino", name: "Vino Bianco", category: "beverages", carbs: 2.6, kcal: 83, usageCount: 2, source: "estimate" },
  { id: "bread", name: "Toast slice", category: "grains", carbs: 48, kcal: 260, usageCount: 12, unitBased: true, unitLabel: "slice", gramsPerUnit: 30 },
  { id: "salmone", name: "Salmone Fresco", category: "protein", carbs: 0, kcal: 208, usageCount: 1 },
  { id: "mystery", name: "Sanape", category: "snacks", carbs: 55, kcal: 450 }
);
blob.recipes = [{ id: "r1", name: "Lasagne della nonna", category: "other", finalWeight: 1800, slices: 8, usageCount: 9, items: [{ foodId: "pasta", name: "Pasta di semola", grams: 500, carbsPer100g: 70, kcalPer100g: 350 }] },
  { id: "r2", name: "Torta di mele", category: "snacks", finalWeight: 900, usageCount: 2, favorite: true, items: [{ foodId: "mela", name: "Mela", grams: 500, carbsPer100g: 12, kcalPer100g: 52 }] }];
const SHOTS = process.env.SHOTS; const TAG = process.env.LOOK_TAG || "look";
const shot = async (dev, name) => { if (SHOTS) await dev.shot(`${SHOTS}/${TAG}-${name}.png`); };
for (const [w, dark] of [[390, false], [390, true], [820, false], [1280, true]]) {
  const tag = `${w}${dark ? "-dark" : ""}`;
  const dev = await openDevice(app, { width: w, height: 1000, mobile: w < 700, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1800 });
  t.section(`LOOK ${tag}`);
  await dev.tab("calculator"); await sleep(300);
  const tiles = await dev.eval(`[...document.querySelectorAll("#cc-food-list .food-pick-item")].map(r => [r.querySelector(".food-pick-item__name").textContent, (r.querySelector(".food-tile") || {}).dataset ? r.querySelector(".food-tile").dataset.icon : ""])`);
  const icon = n => (tiles.find(x => x[0] === n) || [])[1];
  t.check("Calculator rows show a food icon, not a letter", tiles.length > 5 && tiles.every(x => x[1]) && await dev.eval(`![...document.querySelectorAll("#cc-food-list .food-tile")].some(e => /^[A-Z]$/.test(e.textContent.trim()))`), JSON.stringify(tiles));
  t.check("icons match the food (Pasta → pasta, Mela → apple, Vino → wine, Salmone → fish)", icon("Pasta di semola") === "pasta" && icon("Mela") === "apple" && icon("Vino Bianco") === "wine" && icon("Salmone Fresco") === "fish", JSON.stringify(tiles));
  t.check("a name with no match falls back to its category (Sanape, snacks → cookie)", icon("Sanape") === "cookie", icon("Sanape"));
  t.check("a recipe with a matching name gets that icon (Torta di mele → cake)", icon("Torta di mele") === "cake", icon("Torta di mele"));
  await dev.eval(`(() => { const s = document.getElementById("cc-search"); s.scrollIntoView({ block: "start" }); window.scrollBy(0, -60); })()`); await sleep(150);
  await shot(dev, `calc-${tag}`);

  await dev.eval(`document.getElementById("cc-browse-btn").click()`); await sleep(500);
  await dev.eval(`(() => { const b = document.querySelector('#browse-tabs [data-tab="all"]'); if (b) b.click(); })()`); await sleep(250);
  t.check("Browse rows have food icons", await dev.eval(`document.querySelectorAll("#browse-list .browse-item .food-tile").length >= 5`));
  const bover = await dev.eval(`[...document.querySelectorAll("#browse-list .browse-item")].filter(r => r.scrollWidth > r.clientWidth + 1).length`);
  t.check("no Browse row overflows", bover === 0, bover);
  await shot(dev, `browse-${tag}`);
  await dev.eval(`document.getElementById("browse-close").click()`); await sleep(400);

  await dev.tab("library"); await sleep(400);
  t.check("Library food rows have food icons", await dev.eval(`document.querySelectorAll("#lib-foods-list .lib-item .food-tile").length === document.querySelectorAll("#lib-foods-list .lib-item").length && document.querySelectorAll("#lib-foods-list .lib-item").length >= 7`));
  const lover = await dev.eval(`[...document.querySelectorAll("#lib-foods-list .lib-item")].filter(r => r.scrollWidth > r.clientWidth + 1).length`);
  t.check("no Library row overflows", lover === 0, lover);
  t.check("edit, copy and delete are all still there", await dev.eval(`["edit","copy","delete"].every(a => document.querySelector('#lib-foods-list [data-act="' + a + '"]'))`));
  await shot(dev, `lib-foods-${tag}`);
  await dev.eval(`document.querySelector('#lib-segmented [data-seg="recipes"]').click()`); await sleep(300);
  t.check("Library recipe rows have food icons", await dev.eval(`document.querySelectorAll("#lib-recipes-list .lib-item .food-tile").length >= 2 && document.querySelectorAll("#lib-recipes-list .lib-item .food-tile").length === document.querySelectorAll("#lib-recipes-list .lib-item").length`));
  await shot(dev, `lib-recipes-${tag}`);
  const errs = [...dev.errors, ...(await dev.eval(`window.__errs || []`))];
  t.check("no page errors", !errs.length, errs.join(" | "));
  dev.close();
}
await app.close(); process.exit(t.summary() ? 0 : 1);
