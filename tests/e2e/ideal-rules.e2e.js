// 2.130.0: Settings > Dosing > "Ratio suggestions in Trends" and its link from the Trends card.
// IR_WIDTH (default 390), IR_DARK=1, SHOTS=<dir> for screenshots. No Nightscout here, so readings are "none": the card
// works out without waiting, and the caption says no readings could be checked.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const W = Number(process.env.IR_WIDTH || 390), dark = process.env.IR_DARK === "1", SHOTS = process.env.SHOTS || "";
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const DAY = 86400000, H = 3600000, now = Date.now();
const settings = { units: "mmol", darkMode: dark, timeRatios: [{ id: "a", name: "Morning", color: "#C93400", ratio: 10, start: "00:00", end: "23:59" }], activityRatios: [] };
const e = (i, ts, extra = {}) => ({ id: "h-" + i, ts, mealType: "breakfast", items: [{ refType: "food", refId: "s1", name: "Toast", grams: 100, carbs: 50 }],
  totalCarbs: 50, totalKcal: 240, mealDose: 5, correctionDose: 0, noInsulin: false, glucose: null, ratioLabel: "Morning", ratioValue: 10, ...extra });
const base = now - 3 * DAY;
const history = [e(1, base), e(2, base + 1 * H, { noInsulin: true, mealDose: 0, totalCarbs: 15, mealType: "snack", items: [] }), e(3, base + DAY), e(4, base + 2 * DAY)];
const dev = await openDevice(app, { width: W, height: 860, mobile: W < 700, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ history, settings }))} }`, wait: 1800 });
const saved = () => dev.eval(`JSON.parse(localStorage.getItem("insulinBuddy.v2") || "{}")`).then(s => (s.settings || (s.state && s.state.settings) || {}).idealRule || null).catch(() => null);

t.section("TRENDS card: caption and link");
await dev.tab("history"); await dev.click('[data-seg="trends"]'); await sleep(600);
const txt = await dev.text("#trend-card-ideal");
t.check("the card shows a figure (no readings to wait for)", /Ideal/.test(txt) && !/Checking your glucose/.test(txt), txt.slice(0, 200));
t.check("the caption names the low check and that no readings could be checked", /only when glucose was 4\.5 mmol\/L or lower in the 20 min before/.test(txt) && /No glucose readings could be checked, so every one is counted as a low/.test(txt), txt.slice(-700));
t.check("with no readings, the low still counts (mean of 1u:13g, 1u:10g, 1u:10g = 1u:11g, as before)", /Ideal\s*1u:11g/.test(txt), txt.slice(0, 400));
await dev.eval(`document.querySelector("#trend-card-ideal .idr__how").open = true; document.getElementById("idr-rules-btn").click()`); await sleep(700);
t.check("Change these assumptions opens Settings > Dosing at the card", await dev.eval(`!document.getElementById("panel-ratios").hidden && document.getElementById("ideal-rule-card").offsetParent !== null`));

t.section("SETTINGS card");
t.check("defaults shown: Only when glucose was low, 4.5 mmol/L, 20 min, Count it as a low, all switches on, 3 / 5 / 15",
  await dev.eval(`document.querySelector('#ideal-rule-lowcheck .is-active').dataset.lowcheck === "glucose" && document.getElementById("ideal-rule-below").value === "4.5" && document.getElementById("ideal-rule-below-unit").textContent === "mmol/L" && document.getElementById("ideal-rule-look").value === "20" && document.querySelector('#ideal-rule-noreading .is-active').dataset.noreading === "count" && ["ideal-rule-corr","ideal-rule-nextcorr","ideal-rule-extras"].every(id => document.getElementById(id).checked) && document.getElementById("ideal-rule-min").value === "3" && document.getElementById("ideal-rule-close").value === "5" && document.getElementById("ideal-rule-step").value === "15" && document.getElementById("ideal-rule-reset").hidden`));
if (SHOTS) { await dev.eval(`document.getElementById("ideal-rule-card").scrollIntoView({block:"start"})`); await sleep(300); await dev.shot(`${SHOTS}/ideal-rule-settings-${W}${dark ? "-dark" : ""}.png`); }
await dev.eval(`{ const f = document.getElementById("ideal-rule-below"); f.value = "4,0"; f.dispatchEvent(new Event("change", { bubbles: true })) }`); await sleep(200);
let r = await saved();
t.check("4,0 mmol/L (decimal comma) is saved as 72 mg/dL and shown as 4", r && r.lowBelowMgdl === 72 && (await dev.eval(`document.getElementById("ideal-rule-below").value`)) === "4", JSON.stringify(r));
await dev.eval(`{ const f = document.getElementById("ideal-rule-look"); f.value = "500"; f.dispatchEvent(new Event("change", { bubbles: true })) }`); await sleep(200);
t.check("a look-back past the limit is held at 60 min", (await saved()).lookBeforeMin === 60 && (await dev.eval(`document.getElementById("ideal-rule-look").value`)) === "60");
await dev.eval(`{ const f = document.getElementById("ideal-rule-min"); f.value = "abc"; f.dispatchEvent(new Event("change", { bubbles: true })) }`); await sleep(200);
t.check("text that isn't a number keeps what is saved", (await saved()).minMeals === 3 && (await dev.eval(`document.getElementById("ideal-rule-min").value`)) === "3");
await dev.eval(`document.querySelector('#ideal-rule-noreading [data-noreading="skip"]').click()`); await sleep(200);
t.check("Leave it out is saved", (await saved()).noReading === "skip");
await dev.eval(`document.querySelector('#ideal-rule-lowcheck [data-lowcheck="all"]').click()`); await sleep(200);
t.check("Always hides the glucose fields and is saved", (await saved()).lowCheck === "all" && await dev.eval(`document.getElementById("ideal-rule-glucose-fields").hidden`));
await dev.eval(`document.querySelector('#ideal-rule-lowcheck [data-lowcheck="glucose"]').click()`); await sleep(200);
await dev.eval(`document.getElementById("ideal-rule-corr").click()`); await sleep(200);
t.check("the corrections switch is saved", (await saved()).countCorrections === false);
t.check("Back to the defaults shows once something differs", await dev.eval(`!document.getElementById("ideal-rule-reset").hidden`));

t.section("TRENDS follows the settings");
await dev.tab("history"); await dev.click('[data-seg="trends"]'); await sleep(600);
const txt2 = await dev.text("#trend-card-ideal");
t.check("with no reading and Leave it out, the low isn't counted (back to 1u:10g)", /Ideal\s*1u:10g/.test(txt2), txt2.slice(0, 300));
t.check("the caption says the corrections aren't counted and that these are his own settings", /Not counted, as you chose: standalone corrections/.test(txt2) && /These are your own settings/.test(txt2) && /4\.0 mmol\/L|4 mmol\/L/.test(txt2), txt2.slice(-600));
if (SHOTS) { await dev.eval(`document.querySelector("#trend-card-ideal .idr__how").open = true; document.getElementById("trend-card-ideal").scrollIntoView({block:"start"})`); await sleep(300); await dev.shot(`${SHOTS}/ideal-rule-trends-${W}${dark ? "-dark" : ""}.png`); }

t.section("RESET");
await dev.eval(`document.querySelector("#trend-card-ideal .idr__how").open = true; document.getElementById("idr-rules-btn").click()`); await sleep(600);
await dev.eval(`document.getElementById("ideal-rule-reset").click()`); await sleep(400);
await dev.eval(`document.querySelector(".dialog .dialog__btn--primary").click()`); await sleep(400);
r = await saved();
t.check("Back to the defaults (asked first) puts every value back", r && r.lowBelowMgdl === 81 && r.noReading === "count" && r.countCorrections === true && await dev.eval(`document.getElementById("ideal-rule-reset").hidden`), JSON.stringify(r));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
