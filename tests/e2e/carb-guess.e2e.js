// Best-guess carbs (2.104.0). Francesco: log a meal "ticking a box saying I'm not sure about the counting", so the stats and
// trends can factor it in. The dose must be exactly what it would be unticked. GUESS_WIDTH (default 390), GUESS_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.GUESS_WIDTH || 390), dark = process.env.GUESS_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ settings: { darkMode: dark, darkModeAuto: false } });
const dev = await openDevice(app, { width: W, height: 1000, mobile: W < 1000, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
await dev.tab("calculator"); await sleep(300);
await dev.waitFor(`document.getElementById("cc-food-list").children.length > 1`, 6000);

const vis = sel => dev.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })()`);
const txt = sel => dev.eval(`((document.querySelector(${JSON.stringify(sel)}) || {}).textContent || "").replace(/\\s+/g, " ").trim()`);
const dose = async () => Number(await txt("#cc-dose-number"));
async function addFood(idx, grams) {
  await dev.eval(`document.getElementById("cc-food-list").children[${idx}].click()`); await sleep(150);
  await dev.eval(`(() => { const g = document.getElementById("cc-grams"); g.value = "${grams}"; g.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await dev.click("#cc-add-btn"); await sleep(200);
}

t.section(`CALCULATOR (${tag}): the tick shows once there is food, and never changes the dose`);
t.check("no tick on an empty calculator", !(await vis("#cc-guess-row")));
await addFood(0, 100);
const base = await dose(), carbsText = await txt("#cc-carbs-pill");
t.check("with food the tick shows, unticked", (await vis("#cc-guess-row")) && !(await dev.eval(`document.getElementById("cc-guess-toggle").checked`)));
const tap = await dev.eval(`(() => { const row = document.getElementById("cc-guess-row"), a = getComputedStyle(row, "::after"); const extra = a.content !== "none" ? -(parseFloat(a.top) || 0) - (parseFloat(a.bottom) || 0) : 0; return { h: Math.round(row.getBoundingClientRect().height + extra), min: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--tap")) || 44 }; })()`);
t.check("the tick is at least one tap target tall (44px on touch, 34px with a mouse)", tap.h >= tap.min, `${tap.h}px vs ${tap.min}px`);
if (SHOTS) await dev.shot(`${SHOTS}/guess-calc-off-${tag}.png`);
await dev.click("#cc-guess-row"); await sleep(200);
t.check("tapping the row ticks it", await dev.eval(`document.getElementById("cc-guess-toggle").checked`));
t.check("the dose is unchanged", (await dose()) === base, `${base} -> ${await dose()}`);
t.check("the carbs pill shows ≈", (await txt("#cc-carbs-pill")) === "≈" + carbsText, await txt("#cc-carbs-pill"));
t.check("the line under it says how it will be logged (read by screen readers)", /best guess/.test(await txt("#cc-guess-sub")));
const quiet = await dev.eval(`(() => { const r = document.getElementById("cc-guess-row"); const b = r.getBoundingClientRect(), card = r.closest(".dose-card").getBoundingClientRect(); return { h: Math.round(b.height), w: Math.round(b.width), card: Math.round(card.width), bg: getComputedStyle(r).backgroundColor }; })()`);
t.check("in the dose card it's a small single line, no panel (2.104.1)", quiet.h <= 24 && quiet.w < quiet.card * 0.75 && /rgba\(0, 0, 0, 0\)|transparent/.test(quiet.bg), JSON.stringify(quiet));
if (SHOTS) { await dev.eval(`document.getElementById("cc-guess-row").scrollIntoView({ block: "center" })`); await dev.shot(`${SHOTS}/guess-calc-${tag}.png`); }

t.section("CALCULATOR: survives the app closing; Eating Out hides it");
await dev.go("index.html", 1800);
await dev.tab("calculator"); await sleep(400);
t.check("after a reload it is still ticked", await dev.eval(`document.getElementById("cc-guess-toggle").checked`) && (await txt("#cc-carbs-pill")).startsWith("≈"));
await dev.click("#cc-mode-btn"); await sleep(150);
await dev.click("#cc-eating-out-toggle"); await sleep(200);
t.check("Eating Out: no tick (its carbs aren't logged at all)", !(await vis("#cc-guess-row")));
await dev.click("#cc-eating-out-toggle"); await sleep(200);
t.check("back to the meal: the tick is back, still ticked", (await vis("#cc-guess-row")) && await dev.eval(`document.getElementById("cc-guess-toggle").checked`));

t.section("LOG: saved with carbsEstimated and the same dose");
await dev.click("#cc-log-btn"); await sleep(500);
let st = await localState(dev); let e = st.history[0];
t.check("saved as a guess", e.carbsEstimated === true, JSON.stringify(e).slice(0, 200));
t.check("saved dose is the dose shown", Math.abs((e.mealDose + e.correctionDose) - base) < 1e-9, `${e.mealDose}+${e.correctionDose} vs ${base}`);
t.check("the calculator starts the next meal unticked", (await dev.eval(`document.getElementById("cc-guess-toggle").checked`)) === false);
await addFood(1, 50);
t.check("next meal: tick shows unticked", (await vis("#cc-guess-row")) && !(await dev.eval(`document.getElementById("cc-guess-toggle").checked`)));
await dev.click("#cc-log-btn"); await sleep(500);
st = await localState(dev);
t.check("the unticked meal has no flag", !("carbsEstimated" in st.history[0]));

t.section("INSIGHTS > MEALS: the guessed meal is marked; Edit can untick it");
await dev.tab("history"); await sleep(600);
const rows = await dev.eval(`[...document.querySelectorAll(".history-entry--meal")].map(r => ({ id: r.dataset.id, chip: !!r.querySelector(".guess-chip"), carbs: (r.querySelector(".stat-grams") || {}).textContent }))`);
const g = rows.find(r => r.id === e.id), other = rows.find(r => r.id !== e.id);
t.check("the guessed meal has a Guess chip and ≈ carbs", g && g.chip && /^≈/.test(g.carbs), JSON.stringify(rows));
t.check("the counted meal has neither", other && !other.chip && !/^≈/.test(other.carbs));
if (SHOTS) await dev.shot(`${SHOTS}/guess-log-${tag}.png`);

t.section("INSIGHTS > TRENDS: the choice shows, and carbs per unit follows it");
await dev.eval(`document.querySelector('#history-segmented [data-seg="trends"], #history-segmented [data-target="trends"], #history-segmented button:nth-child(2)').click()`); await sleep(800);
t.check("the Guessed carbs choice shows", await vis("#trend-card-guess-filter"));
const active = await dev.eval(`[...document.querySelectorAll("#trend-guess-filter [data-guessfilter]")].filter(b => b.classList.contains("is-active")).map(b => b.dataset.guessfilter).join()`);
t.check("Counted carbs is chosen by default", active === "counted", active);
const counts = await txt("#trend-guess-filter");
t.check("the chips count 1 counted meal and 2 with guesses", /Counted carbs 1/.test(counts) && /With guesses 2/.test(counts), counts);
const perUnit = () => dev.eval(`(() => { const tiles = [...document.querySelectorAll("#trend-stats > *")]; const t = tiles.find(x => /Carbs per unit/.test(x.textContent)); return t ? t.textContent.replace(/\\s+/g, " ").trim() : ""; })()`);
const pu1 = await perUnit();
await dev.click('#trend-guess-filter [data-guessfilter="all"]'); await sleep(500);
const pu2 = await perUnit();
t.check("carbs per unit changes when guesses are included", pu1 !== pu2, `${pu1} | ${pu2}`);
t.check("the carbs card says how much was guessed", /best guess/.test(await txt("#trend-chart-carbs")), (await txt("#trend-chart-carbs")).slice(-200));
await dev.click('#trend-guess-filter [data-guessfilter="counted"]'); await sleep(400);
if (SHOTS) { await dev.eval(`document.getElementById("trend-card-guess-filter").scrollIntoView({ block: "start" })`); await dev.shot(`${SHOTS}/guess-trends-${tag}.png`); }

t.section("EDIT MEAL: untick and save");
await dev.eval(`document.querySelector('[data-seg="log"], #history-segmented button:nth-child(1)').click()`); await sleep(400);
await dev.eval(`(() => { const b = document.querySelector('[data-edit="${e.id}"]'); b.click(); })()`); await sleep(500);
t.check("Edit meal shows the tick, ticked", (await vis("#em-guess-row")) && await dev.eval(`document.getElementById("em-guess").checked`));
if (SHOTS) await dev.shot(`${SHOTS}/guess-edit-${tag}.png`);
await dev.click("#em-guess-row"); await sleep(150);
await dev.click("#em-save"); await sleep(500);
st = await localState(dev);
const after = st.history.find(h => h.id === e.id);
t.check("unticked and saved: the flag is gone, the dose unchanged", after && !("carbsEstimated" in after) && Math.abs(after.mealDose - e.mealDose) < 1e-9, JSON.stringify(after).slice(0, 200));

t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
