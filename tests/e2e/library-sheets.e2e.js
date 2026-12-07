// 2.119.0: the redesigned food and recipe sheets (Francesco: they were "old, a bit tired and not well laid out").
// Header with icon, name and star; category chips; figures as tiles with an energy bar; By weight / By piece with a live
// example; the recipe's live summary, ingredient carbs and shares, weight tiles; whole rows open the sheet.
// LS_WIDTH (default 390), LS_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.LS_WIDTH || 390), dark = process.env.LS_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
const blob = stateBlob({ settings: { darkMode: dark, darkModeAuto: false } });
blob.library.push(
  { id: "mela", name: "Mela", category: "fruits", carbs: 12, kcal: 52, usageCount: 6, estimated: ["gi"], gi: 38 },
  { id: "zucchero", name: "Zucchero", category: "other", carbs: 100, kcal: 400, usageCount: 2 }
);
blob.recipes = [{ id: "r1", name: "Torta di mele", category: "snacks", rawWeight: 650, finalWeight: 500, slices: 5, usageCount: 3, items: [
  { foodId: "mela", name: "Mela", grams: 500, carbsPer100g: 12, kcalPer100g: 52 }, { foodId: "zucchero", name: "Zucchero", grams: 150, carbsPer100g: 100, kcalPer100g: 400 }] }];
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const dev = await openDevice(app, { width: W, height: 1000, mobile: W < 700, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
const type = (id, v) => dev.eval(`(() => { const i = document.getElementById(${JSON.stringify(id)}); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
const txt = sel => dev.eval(`((document.querySelector(${JSON.stringify(sel)}) || {}).textContent || "").replace(/\\s+/g, " ").trim()`);

t.section(`NEW FOOD (${tag})`);
await dev.tab("library"); await sleep(400);
await dev.click("#lib-add-btn"); await sleep(500);
const hero = await dev.eval(`({ tile: !!document.querySelector(".fd-sheet .fd-hero .food-tile"), cats: document.querySelectorAll(".fd-sheet [data-cat]").length, tiles: document.querySelectorAll(".fd-sheet .fd-num").length, selects: [...document.querySelectorAll(".fd-sheet select")].filter(s => s.getBoundingClientRect().height > 0).length })`);
t.check("header tile, 8 category chips, 6 number tiles, no visible dropdowns", hero.tile && hero.cats === 8 && hero.tiles === 6 && hero.selects === 0, JSON.stringify(hero));
await type("fs-name", "Pane integrale");
await dev.eval(`document.querySelector('.fd-sheet [data-cat="grains"]').click()`); await sleep(100);
t.check("the automatic icon follows the name (bread)", await dev.eval(`document.querySelector(".fd-hero .food-tile").dataset.icon === "bread"`), await dev.eval(`document.querySelector(".fd-hero .food-tile").dataset.icon`));
await type("fs-carbs", "50"); await type("fs-kcal", "300"); await type("fs-protein", "9"); await type("fs-fat", "6");
const split = await txt("#fs-split");
t.check("the energy bar appears with the split (carbs 200 / protein 36 / fat 54 kcal)", /Carbs 69%/.test(split) && /Protein 12%/.test(split) && /Fat 19%/.test(split), split);
t.check("By weight example: 80 g → 40 g carbs", /80 g → 40 g carbs/.test(await txt("#fs-example")), await txt("#fs-example"));
await dev.eval(`document.querySelector('[data-unitmode="unit"]').click()`); await sleep(100);
await type("fs-unit-label", "panino"); await type("fs-grams-per-unit", "40");
t.check("By piece: 1 panino = 40 g → 20 g carbs", /1 panino = 40 g → 20 g carbs/.test(await txt("#fs-example")), await txt("#fs-example"));
await dev.eval(`document.querySelector('.fd-sheet [data-src="label"]').click()`);
await dev.click("#fs-fav-btn");
if (SHOTS) await dev.shot(`${SHOTS}/ls-newfood-${tag}.png`);
await dev.click("#fs-save"); await sleep(500);
let st = await localState(dev), f = st.library.find(x => x.name === "Pane integrale");
t.check("saved with everything set on the new sheet", f && f.category === "grains" && f.carbs === 50 && f.kcal === 300 && f.protein === 9 && f.fat === 6 && f.unitBased && f.unitLabel === "panino" && f.gramsPerUnit === 40 && f.source === "label" && f.favorite === true, JSON.stringify(f));

t.section("EDIT FOOD: tapping the row opens it; the typical value is marked");
await dev.eval(`(() => { const r = [...document.querySelectorAll("#lib-foods-list .lib-item")].find(x => /Mela/.test(x.textContent)); r.querySelector(".lib-item__main").click(); })()`); await sleep(500);
t.check("the whole row opened Mela", (await dev.eval(`document.getElementById("fs-name") && document.getElementById("fs-name").value`)) === "Mela");
t.check("GI is marked ≈ typical, and the note names it", await dev.eval(`!!document.querySelector('.fd-num.is-est #fs-gi')`) && /Filled from typical values: GI/.test(await txt(".fd-sheet")));
await type("fs-gi", "36");
t.check("changing it drops the mark", !(await dev.eval(`!!document.querySelector('.fd-num.is-est #fs-gi')`)));
await dev.click("#fs-save"); await sleep(400);
st = await localState(dev); f = st.library.find(x => x.id === "mela");
t.check("saved: GI 36 and no longer an estimate", f.gi === 36 && !(f.estimated || []).includes("gi"), JSON.stringify(f));

t.section("RECIPE: live summary, ingredient shares, weights");
await dev.eval(`document.querySelector('#lib-segmented [data-seg="recipes"]').click()`); await sleep(300);
await dev.eval(`document.querySelector('#lib-recipes-list [data-act="edit"][data-id="r1"]').closest(".lib-item").querySelector(".lib-item__main").click()`); await sleep(600);
// 500 g apple (60 g carbs) + 150 g sugar (150 g carbs) = 210 g; cooked 500 g → 42 g / 100 g; 5 slices → 42 g each
let sum = await txt("#rs-summary");
t.check("summary: 210 g carbs whole dish, 42 g per 100 g, 42 g per slice", /210\s*g carbs/.test(sum) && /42 g\s*per 100 g/.test(sum) && /42 g\s*per slice/.test(sum), sum);
const shares = await dev.eval(`[...document.querySelectorAll(".rc-ing__carbs")].map(x => x.textContent)`);
t.check("each ingredient shows its carbs and share", shares.join("|") === "60 g carbs · 29%|150 g carbs · 71%", JSON.stringify(shares));
t.check("cooking loss: 150 g (23%) from the raw weight", /Cooking took off 150 g \(23%\)/.test(await txt("#rs-loss")), await txt("#rs-loss"));
await dev.eval(`(() => { const i = document.querySelector('#rs-ing-list .ingredient-row__input[data-gidx="1"]'); i.value = "100"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(100);
sum = await txt("#rs-summary");
t.check("changing grams updates it live (160 g, 32 g per 100 g)", /160\s*g carbs/.test(sum) && /32 g\s*per 100 g/.test(sum), sum);
await type("rs-final-weight", "");
t.check("no cooked weight: says so", /Add the cooked weight/.test(await txt("#rs-summary")));
await type("rs-final-weight", "400");
if (SHOTS) await dev.shot(`${SHOTS}/ls-recipe-${tag}.png`);
const fits = await dev.eval(`(() => { const sh = document.querySelector(".rc-sheet").getBoundingClientRect(); return [...document.querySelectorAll(".rc-sheet .fd-num, .rc-sheet .rc-ing, .rc-sheet .rc-stat")].every(e => { const r = e.getBoundingClientRect(); return r.right <= sh.right + 1 && r.left >= sh.left - 1; }); })()`);
t.check("tiles, rows and stats stay inside the sheet", fits);
await dev.click("#rs-save"); await sleep(600);
st = await localState(dev); const r = st.recipes.find(x => x.id === "r1");
t.check("autosave kept the new grams and weight", r.items[1].grams === 100 && r.finalWeight === 400, JSON.stringify(r).slice(0, 200));

t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
