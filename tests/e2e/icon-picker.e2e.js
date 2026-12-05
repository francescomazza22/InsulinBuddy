// 2.112.0: pick a food's or recipe's icon by hand in Settings > Library (Edit). The chosen icon shows in the Library, the
// Calculator list and Browse; "Automatic" puts the name/category icon back. SHOTS=<dir> saves screenshots.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker(); const sleep = ms => new Promise(r => setTimeout(r, ms));
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({});
blob.library.push(
  { id: "pasta", name: "Pasta di semola", category: "grains", carbs: 70, kcal: 350, usageCount: 40 },
  { id: "mystery", name: "Sanape", category: "snacks", carbs: 55, kcal: 450, usageCount: 5 }
);
blob.recipes = [{ id: "r1", name: "Lasagne della nonna", category: "other", finalWeight: 1800, usageCount: 9, items: [{ foodId: "pasta", name: "Pasta di semola", grams: 500, carbsPer100g: 70, kcalPer100g: 350 }] }];
const SHOTS = process.env.SHOTS;
const stored = (dev, kind, id) => dev.eval(`(JSON.parse(localStorage.getItem("insulinBuddy.v2"))["${kind}"].find(x => x.id === "${id}") || {}).icon ?? null`);
for (const [w, dark] of [[390, false], [390, true], [1280, false]]) {
  const tag = `${w}${dark ? "-dark" : ""}`;
  const dev = await openDevice(app, { width: w, height: 1000, mobile: w < 700, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1800 });
  t.section(`ICON PICKER ${tag}`);
  await dev.tab("library"); await sleep(400);
  const libIcon = id => dev.eval(`(() => { const b = document.querySelector('#lib-foods-list [data-act="edit"][data-id="${id}"]'); const row = b && b.closest(".lib-item"); return row ? row.querySelector(".food-tile").dataset.icon : null; })()`);
  t.check("Sanape starts automatic (snacks → cookie)", await libIcon("mystery") === "cookie", await libIcon("mystery"));
  await dev.eval(`document.querySelector('#lib-foods-list [data-act="edit"][data-id="mystery"]').click()`); await sleep(400);
  t.check("the Edit food sheet has an Icon row saying Automatic", await dev.eval(`document.querySelector("#fs-icon-btn .icon-field__how").textContent.startsWith("Automatic") && document.querySelector("#fs-icon-btn .food-tile").dataset.icon === "cookie"`));
  t.check("the grid starts closed", await dev.eval(`document.getElementById("fs-icon-grid").hidden`));
  await dev.eval(`document.getElementById("fs-icon-btn").click()`); await sleep(200);
  t.check("tapping opens the grid with Auto plus all 56 icons", await dev.eval(`!document.getElementById("fs-icon-grid").hidden && document.querySelectorAll("#fs-icon-grid .icon-grid__opt").length === 57 && document.getElementById("fs-icon-btn").getAttribute("aria-expanded") === "true"`));
  t.check("Auto is the one marked chosen", await dev.eval(`document.querySelector("#fs-icon-grid .icon-grid__opt--auto").getAttribute("aria-checked") === "true"`));
  const over = await dev.eval(`(() => { const g = document.getElementById("fs-icon-grid"); return g.scrollWidth > g.clientWidth + 1 || [...g.children].some(c => c.getBoundingClientRect().width < 40); })()`);
  t.check("the grid fits the sheet and every button is a fair tap size", !over);
  if (SHOTS) await dev.shot(`${SHOTS}/icon-grid-${tag}.png`);
  await dev.eval(`document.querySelector('#fs-icon-grid [data-icon="berries"]').click()`); await sleep(200);
  t.check("picking closes the grid and the row shows Berries, Your choice", await dev.eval(`document.getElementById("fs-icon-grid").hidden && document.querySelector("#fs-icon-btn .icon-field__name").textContent === "Berries" && document.querySelector("#fs-icon-btn .icon-field__how").textContent === "Your choice"`));
  await dev.eval(`(() => { const n = document.getElementById("fs-name"); n.value = "Sanape pasta"; n.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(100);
  t.check("typing a new name doesn't undo a chosen icon", await dev.eval(`document.querySelector("#fs-icon-btn .food-tile").dataset.icon === "berries"`));
  t.check("…but Auto's preview follows the name (now pasta)", await dev.eval(`document.querySelector("#fs-icon-grid .icon-grid__opt--auto .food-tile").dataset.icon === "pasta"`));
  await dev.eval(`(() => { const n = document.getElementById("fs-name"); n.value = "Sanape"; n.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  if (SHOTS) await dev.shot(`${SHOTS}/icon-row-${tag}.png`);
  await dev.eval(`document.getElementById("fs-save").click()`); await sleep(500);
  t.check("saved on the food", await stored(dev, "library", "mystery") === "berries", await stored(dev, "library", "mystery"));
  t.check("the Library row shows the chosen icon", await libIcon("mystery") === "berries", await libIcon("mystery"));

  await dev.tab("calculator"); await sleep(300);
  t.check("the Calculator list shows it too", await dev.eval(`(() => { const r = [...document.querySelectorAll("#cc-food-list .food-pick-item")].find(r => r.querySelector(".food-pick-item__name").textContent === "Sanape"); return r && r.querySelector(".food-tile").dataset.icon; })()`) === "berries");
  await dev.eval(`document.getElementById("cc-browse-btn").click()`); await sleep(500);
  await dev.eval(`(() => { const b = document.querySelector('#browse-tabs [data-tab="all"]'); if (b) b.click(); })()`); await sleep(250);
  t.check("…and Browse", await dev.eval(`(() => { const r = [...document.querySelectorAll("#browse-list .browse-item")].find(r => r.querySelector(".browse-item__name").textContent.startsWith("Sanape")); return r && r.querySelector(".food-tile").dataset.icon; })()`) === "berries");
  await dev.eval(`document.getElementById("browse-close").click()`); await sleep(400);

  await dev.tab("library"); await sleep(300);
  await dev.eval(`document.querySelector('#lib-foods-list [data-act="edit"][data-id="mystery"]').click()`); await sleep(400);
  t.check("reopening shows the choice", await dev.eval(`document.querySelector('#fs-icon-grid [data-icon="berries"]').getAttribute("aria-checked") === "true"`));
  await dev.eval(`document.getElementById("fs-icon-btn").click()`); await sleep(150);
  await dev.eval(`document.querySelector("#fs-icon-grid .icon-grid__opt--auto").click()`); await sleep(150);
  await dev.eval(`document.getElementById("fs-save").click()`); await sleep(500);
  t.check("Automatic puts the name/category icon back", await stored(dev, "library", "mystery") === null && await libIcon("mystery") === "cookie");

  // recipes save as you go: the icon is picked up by the autosave
  await dev.eval(`document.querySelector('#lib-segmented [data-seg="recipes"]').click()`); await sleep(300);
  await dev.eval(`document.querySelector('#lib-recipes-list [data-act="edit"][data-id="r1"]').click()`); await sleep(500);
  t.check("the recipe sheet has the Icon row (automatic: pasta from the name)", await dev.eval(`document.querySelector("#rs-icon-btn .food-tile").dataset.icon === "pasta"`));
  await dev.eval(`document.getElementById("rs-icon-btn").click()`); await sleep(150);
  await dev.eval(`document.querySelector('#rs-icon-grid [data-icon="pizza"]').click()`); await sleep(1200);
  t.check("the recipe autosaves the chosen icon", await stored(dev, "recipes", "r1") === "pizza", await stored(dev, "recipes", "r1"));
  await dev.eval(`document.getElementById("rs-close").click()`); await sleep(500);
  t.check("the recipe row shows it", await dev.eval(`document.querySelector('#lib-recipes-list [data-act="edit"][data-id="r1"]').closest(".lib-item").querySelector(".food-tile").dataset.icon === "pizza"`));
  // back to automatic so the next width starts clean
  await dev.eval(`document.querySelector('#lib-recipes-list [data-act="edit"][data-id="r1"]').click()`); await sleep(500);
  await dev.eval(`document.getElementById("rs-icon-btn").click()`); await sleep(150);
  await dev.eval(`document.querySelector("#rs-icon-grid .icon-grid__opt--auto").click()`); await sleep(1200);
  t.check("a recipe back on Automatic saves null", await stored(dev, "recipes", "r1") === null);
  await dev.eval(`document.getElementById("rs-close").click()`); await sleep(500);
  const errs = [...dev.errors, ...(await dev.eval(`window.__errs || []`))];
  t.check("no page errors", !errs.length, errs.join(" | "));
  dev.close();
}
await app.close(); process.exit(t.summary() ? 0 : 1);
