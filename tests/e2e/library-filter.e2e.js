// 2.121.1: Settings > Library filter panel. Francesco, 7 Dec 2026 (screenshot of Recipes with "Most used"): the sort did nothing
// on Recipes (nor did Category), the Favorites box was a plain white native checkbox, and the two dropdowns didn't line up.
// Now: Foods and Recipes both filter by favourite + category and sort by name / most used / carbs per 100 g (ties by name);
// Favorites is the app's switch; both dropdowns share one column, start at the same x and match the row text.
// SHOTS=<dir> saves screenshots.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker(); const sleep = ms => new Promise(r => setTimeout(r, ms));
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({});
blob.library.push(
  { id: "zuc", name: "Zucchine", category: "vegetables", carbs: 2, kcal: 17, usageCount: 2 },
  { id: "ane", name: "Anelli", category: "grains", carbs: 70, kcal: 350, usageCount: 9 },
  { id: "bie", name: "Biete", category: "vegetables", carbs: 2, kcal: 20, usageCount: 9 },
  { id: "mel", name: "Mela", category: "fruits", carbs: 12, kcal: 52, usageCount: 0, favorite: true }
);
const rec = (id, name, cat, uses, carbs, fav) => ({ id, name, category: cat, finalWeight: 1000, usageCount: uses, favorite: !!fav,
  items: [{ foodId: "x", name: "Base", grams: 1000, carbsPer100g: carbs, kcalPer100g: 100 }] });
// Listed in the order an unsorted list would show them: the most used one is NOT first.
blob.recipes = [
  rec("r1", "Apple pie", "snacks", 1, 40, true),
  rec("r2", "Zuppa", "other", 0, 10),
  rec("r3", "Minestrone", "other", 7, 15),
  rec("r4", "Lasagne", "grains", 3, 25),
  rec("r5", "Brodo", "other", 3, 1)
];
const MINE = blob.recipes.map(r => r.name);   // the app also adds its own starter recipes (never used): checked apart
const SHOTS = process.env.SHOTS;
const names = (list) => `[...document.querySelectorAll("#${list} .lib-item .lib-item__name")].map(e => e.textContent)`;
const setSel = (id, v) => `(() => { const s = document.getElementById("${id}"); s.value = "${v}"; s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

for (const [w, dark] of [[390, false], [390, true], [820, false], [1280, true]]) {
  const tag = `${w}${dark ? "-dark" : ""}`;
  const dev = await openDevice(app, { width: w, height: 1000, mobile: w < 700, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1800 });
  t.section(`FILTER ${tag}`);
  await dev.tab("library"); await sleep(400);
  await dev.eval(`document.getElementById("lib-filter-btn").click()`); await sleep(250);

  // ---- look
  const look = await dev.eval(`(() => {
    const fav = document.getElementById("lib-fav-only");
    const cat = document.getElementById("lib-cat-filter"), sort = document.getElementById("lib-sort");
    const rc = cat.getBoundingClientRect(), rs = sort.getBoundingClientRect(), rp = document.getElementById("lib-filter-panel").getBoundingClientRect();
    const lab = document.querySelector('label[for="lib-sort"]');
    return { switchy: !!fav.closest(".switch") && getComputedStyle(fav).opacity === "0",
      track: !!(fav.nextElementSibling && fav.nextElementSibling.classList.contains("switch__track")),
      catX: Math.round(rc.left), sortX: Math.round(rs.left), catW: Math.round(rc.width), sortW: Math.round(rs.width),
      catR: Math.round(rc.right), sortR: Math.round(rs.right), panelR: Math.round(rp.right),
      selFs: parseFloat(getComputedStyle(sort).fontSize), labFs: parseFloat(getComputedStyle(lab).fontSize),
      favFs: parseFloat(getComputedStyle(fav.closest(".toggle-row, .filter-panel__row").querySelector("span, label")).fontSize) };
  })()`);
  t.check("Favorites only is the app's switch, not a bare white checkbox", look.switchy && look.track, JSON.stringify(look));
  t.check("both dropdowns start at the same x", look.catX === look.sortX, `${look.catX} / ${look.sortX}`);
  t.check("both dropdowns are the same width", look.catW === look.sortW, `${look.catW} / ${look.sortW}`);
  t.check("dropdowns stay inside the panel", look.catR <= look.panelR && look.sortR <= look.panelR, JSON.stringify(look));
  t.check("dropdown text is the same size as its label", Math.abs(look.selFs - look.labFs) < 0.6, `${look.selFs} vs ${look.labFs}`);
  t.check("labels are all the same size (Favorites, Category, Sort by)", Math.abs(look.favFs - look.labFs) < 0.6, `${look.favFs} vs ${look.labFs}`);
  if (w < 700) t.check("dropdown text at least 16px on a phone (no iOS zoom)", look.selFs >= 16, look.selFs);
  if (SHOTS) await dev.shot(`${SHOTS}/filter-foods-${tag}.png`);

  // ---- foods
  await dev.eval(setSel("lib-sort", "usage")); await sleep(200);
  const fu = await dev.eval(names("lib-foods-list"));
  const usedFoods = fu.filter(n => ["Anelli", "Biete", "Zucchine", "Mela"].includes(n));
  t.check("Foods, Most used: highest count first, ties by name", eq(usedFoods, ["Anelli", "Biete", "Zucchine", "Mela"]), JSON.stringify(fu));
  await dev.eval(setSel("lib-cat-filter", "vegetables")); await sleep(200);
  t.check("Foods, Category filter still works", eq(await dev.eval(names("lib-foods-list")), ["Biete", "Zucchine"]), JSON.stringify(await dev.eval(names("lib-foods-list"))));
  await dev.eval(setSel("lib-cat-filter", "")); await sleep(150);

  // ---- recipes (keeps the panel's settings)
  await dev.eval(`document.querySelector('#lib-segmented [data-seg="recipes"]').click()`); await sleep(300);
  t.check("Recipes, Most used: Minestrone (7×) first, then Brodo and Lasagne (3×, by name), Apple pie, Zuppa",
    eq((await dev.eval(names("lib-recipes-list"))).filter(n => MINE.includes(n)), ["Minestrone", "Brodo", "Lasagne", "Apple pie", "Zuppa"]), JSON.stringify(await dev.eval(names("lib-recipes-list"))));
  t.check("Recipes, Most used: the most used recipe is first in the whole list", (await dev.eval(names("lib-recipes-list")))[0] === "Minestrone");
  await dev.eval(setSel("lib-sort", "name")); await sleep(200);
  t.check("Recipes, Name: A to Z", eq((await dev.eval(names("lib-recipes-list"))).filter(n => MINE.includes(n)), ["Apple pie", "Brodo", "Lasagne", "Minestrone", "Zuppa"]), JSON.stringify(await dev.eval(names("lib-recipes-list"))));
  await dev.eval(setSel("lib-sort", "carbs")); await sleep(200);
  t.check("Recipes, Carbs per 100g: highest first", eq((await dev.eval(names("lib-recipes-list"))).filter(n => MINE.includes(n)), ["Apple pie", "Lasagne", "Minestrone", "Zuppa", "Brodo"]), JSON.stringify(await dev.eval(names("lib-recipes-list"))));
  await dev.eval(setSel("lib-cat-filter", "other")); await sleep(200);
  t.check("Recipes, Category filter works", eq((await dev.eval(names("lib-recipes-list"))).filter(n => MINE.includes(n)), ["Minestrone", "Zuppa", "Brodo"]), JSON.stringify(await dev.eval(names("lib-recipes-list"))));
  await dev.eval(setSel("lib-cat-filter", "")); await sleep(100);
  await dev.eval(`(() => { const f = document.getElementById("lib-fav-only"); f.click(); })()`); await sleep(200);
  t.check("Recipes, Favorites only (tapping the switch)", eq((await dev.eval(names("lib-recipes-list"))).filter(n => MINE.includes(n)), ["Apple pie"]), JSON.stringify(await dev.eval(names("lib-recipes-list"))));
  if (SHOTS) await dev.shot(`${SHOTS}/filter-recipes-${tag}.png`);
  await dev.eval(`document.getElementById("lib-fav-only").click()`); await sleep(150);

  // ---- the choice sticks after leaving and coming back
  await dev.eval(setSel("lib-sort", "usage")); await sleep(150);
  await dev.tab("calculator"); await sleep(300); await dev.tab("library"); await sleep(300);
  t.check("sort choice kept after switching tabs", await dev.eval(`document.getElementById("lib-sort").value`) === "usage");

  const errs = [...dev.errors, ...(await dev.eval(`window.__errs || []`))];
  t.check("no page errors", !errs.length, errs.join(" | "));
  dev.close();
}
await app.close(); process.exit(t.summary() ? 0 : 1);
