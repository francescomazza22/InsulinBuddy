// 2.87.0: insulin pens. Units left in the bolus and basal pens, from the log, in Settings > Dosing, the basal sheet,
// the toast after logging and a notice on the Calculator when a pen runs low.
// Env: PEN_WIDTH (default 390), PEN_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.PEN_WIDTH || 390), DARK = process.env.PEN_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const now = Date.now(), H = 3600000, D = 24 * H;
const slot = new Date(now).getHours() < 14 ? "am" : "pm";
const basal = (id, ago, units) => ({ id, ts: now - ago, entryType: "basal", mealType: "basal", periodName: "evening", basalDose: units, basalSlot: slot,
  items: [], totalCarbs: 0, totalKcal: 0, mealDose: 0, correctionDose: 0, noInsulin: false, glucose: null });
const meal = (id, ago, dose, corr = 0, extra = {}) => ({ id, ts: now - ago, mealType: "lunch", periodName: "Lunch", items: [{ refType: "food", refId: "s1", name: "Pane comune", grams: 60, carbs: 39, kcal: 180 }],
  totalCarbs: 39, totalKcal: 180, mealDose: dose, correctionDose: corr, noInsulin: false, glucose: null, ratioLabel: "Lunch", ratioValue: 10, ...extra });
const hist = [
  meal("m1", 2 * D, 5), meal("m2", D, 4, 1), meal("m3", 3 * H, 6), meal("low", 2 * H, 0, 0, { noInsulin: true }),
  basal("b1", 2 * D, 14), basal("b2", D, 14), basal("b0", 5 * D, 14)   // b0 is before the basal pen started
];
const pens = {
  bolus: { enabled: true, capacity: 300, prime: 2, startedAt: now - 3 * D, startUnits: null, discardDays: null },
  basal: { enabled: false, capacity: 300, prime: 2, startedAt: null, startUnits: null, discardDays: null }
};
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ history: hist, settings: { pens } }))} }`, wait: 1500 });
const goSettings = async () => { await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(300); };
const setBox = (id, v) => dev.eval(`(() => { const e = document.getElementById(${JSON.stringify(id)}); e.focus(); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); e.blur(); })()`);
const saved = async () => (await localState(dev)).settings.pens;
const val = id => dev.eval(`document.getElementById(${JSON.stringify(id)}).value`);

t.section(`SETTINGS (${W}px${DARK ? ", dark" : ""}): bolus pen counted from the log`);
await goSettings();
// 5 + 5 + 6 = 16u in 3 injections (the treated low takes nothing); 2.93.1: no priming counted, even with an old saved 2u -> 284u
t.check("bolus status: 284u left", /^284u left/.test(await dev.text("#pen-bolus-status")), await dev.text("#pen-bolus-status"));
t.check("detail lists injections and insulin, no priming", /3 injections, 16u of insulin\./.test(await dev.text("#pen-bolus-detail")) && !/priming/i.test(await dev.text("#pen-bolus-detail")), await dev.text("#pen-bolus-detail"));
t.check("basal pen off: its fields hidden", await dev.eval(`document.getElementById("pen-basal-fields").hidden`));
t.check("no priming field any more", !(await dev.eval(`!!document.getElementById("pen-bolus-prime") || !!document.getElementById("pen-basal-prime")`)));

t.section("SETTINGS: switching the basal pen on starts a full pen now");
await dev.click("#pen-basal-toggle"); await sleep(250);
let p = await saved();
t.check("basal on, started now, full", p.basal.enabled && Math.abs(p.basal.startedAt - Date.now()) < 120000 && p.basal.startUnits === null, JSON.stringify(p.basal));
t.check("status 300u left (earlier doses were another pen)", /^300u left/.test(await dev.text("#pen-basal-status")), await dev.text("#pen-basal-status"));
await dev.eval(`(() => { const s = document.getElementById("pen-basal-size"); s.value = "450"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
t.check("pen size 450", (await saved()).basal.capacity === 450 && /^450u left/.test(await dev.text("#pen-basal-status")), await dev.text("#pen-basal-status"));
await dev.eval(`(() => { const s = document.getElementById("pen-basal-size"); s.value = "other"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
t.check("Other size shows the box", !(await dev.eval(`document.getElementById("pen-basal-other-field").hidden`)));
await setBox("pen-basal-other", "320"); await sleep(200);
t.check("other size saved", (await saved()).basal.capacity === 320);
// Move the start back so the logged basal doses count: b1 and b2 (14u each)
const back = new Date(now - 3 * D);
const pad = n => String(n).padStart(2, "0");
await setBox("pen-basal-started", `${back.getFullYear()}-${pad(back.getMonth() + 1)}-${pad(back.getDate())}T${pad(back.getHours())}:${pad(back.getMinutes())}`); await sleep(200);
t.check("start moved back: 320 − 28 = 292u left", /^292u left/.test(await dev.text("#pen-basal-status")), await dev.text("#pen-basal-status"));
if (SHOTS) { await dev.eval(`document.getElementById("pen-bolus-card").scrollIntoView({ block: "start" })`); await sleep(200); await dev.shot(`${SHOTS}/pens-settings-${sfx}.png`); }

t.section("SET UNITS LEFT, with undo");
await dev.click("#pen-basal-set"); await sleep(300);
await dev.eval(`(() => { const i = document.querySelector(".dialog-backdrop input"); i.value = "20"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
await dev.eval(`(() => { const b = [...document.querySelectorAll(".dialog-backdrop button")].find(b => /save/i.test(b.textContent)); b.click(); })()`); await sleep(300);
p = await saved();
t.check("20u left now", p.basal.startUnits === 20 && /^20u left/.test(await dev.text("#pen-basal-status")), await dev.text("#pen-basal-status"));
t.check("about 2.8 days at 7u a day: marked low", /^20u left, about 2\.8 days/.test(await dev.text("#pen-basal-status")) && await dev.eval(`document.getElementById("pen-basal-status").classList.contains("pen-status--low")`), await dev.text("#pen-basal-status"));

t.section("BASAL SHEET: what this dose leaves");
await dev.tab("history"); await dev.click('[data-seg="log"]'); await sleep(250); await dev.click("#btn-log-basal"); await sleep(500);
const penLine = () => dev.text("#basal-pen");
t.check("says what is left after the dose", /^Pen 20u \u2192 6u$/.test(await penLine()), await penLine());
if (SHOTS) await dev.shot(`${SHOTS}/pens-basal-sheet-${sfx}.png`);
await dev.eval(`(() => { const i = document.getElementById("basal-units"); i.value = "21"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150);
t.check("a dose bigger than what's left warns", /less than this dose\.$/.test(await penLine()) && await dev.eval(`document.getElementById("basal-pen").classList.contains("basal-pen--low")`), await penLine());
await dev.eval(`(() => { const i = document.getElementById("basal-units"); i.value = "14"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(100);
await dev.click("#basal-save"); await sleep(600);
const toast = await dev.text("#undo-toast-message");
t.check("toast after logging says the pen is low (6u left)", /Basal 14u logged, pen low: 6u left/.test(toast), toast);

t.section("CALCULATOR NOTICE");
await dev.tab("calculator"); await sleep(300);
t.check("basal pen notice shows", !(await dev.eval(`document.getElementById("cc-pen-notice").hidden`)) && /Basal pen running low/.test(await dev.text("#cc-pen-notice")), await dev.text("#cc-pen-notice"));
t.check("bolus pen not in it", !/Bolus pen/.test(await dev.text("#cc-pen-notice")));
if (SHOTS) await dev.shot(`${SHOTS}/pens-notice-${sfx}.png`);
await dev.click('#cc-pen-notice [data-pen-dismiss="basal"]'); await sleep(200);
t.check("Dismiss hides it", await dev.eval(`document.getElementById("cc-pen-notice").hidden`));
// Undo the dose: no longer low
await goSettings();
t.check("Settings shows it low", await dev.eval(`document.getElementById("pen-basal-status").classList.contains("pen-status--low")`));
await dev.click("#pen-basal-new"); await sleep(300);
p = await saved();
t.check("New pen: full 320u from now", p.basal.startUnits === null && Math.abs(p.basal.startedAt - Date.now()) < 120000 && /^320u left/.test(await dev.text("#pen-basal-status")), await dev.text("#pen-basal-status"));
await dev.click("#undo-toast-btn"); await sleep(300);
t.check("Undo puts the old pen back", (await saved()).basal.startUnits === 20, JSON.stringify((await saved()).basal));

t.check("bolus pen untouched by the basal work", (await dev.text("#pen-bolus-status")).startsWith("284u left"), await dev.text("#pen-bolus-status"));

t.section("2.124.0: WARN WHEN FEWER THAN N DAYS ARE LEFT");
t.check("alert boxes show the default 3", (await val("pen-bolus-alert")) === "3" && (await val("pen-basal-alert")) === "3", `${await val("pen-bolus-alert")} / ${await val("pen-basal-alert")}`);
await setBox("pen-bolus-alert", "10"); await sleep(200);
t.check("10 is saved for the bolus pen only", (await saved()).bolus.alertDays === 10 && (await saved()).basal.alertDays === 3, JSON.stringify(await saved()));
await setBox("pen-bolus-alert", "0"); await sleep(200);
t.check("0 is saved (days warning off)", (await saved()).bolus.alertDays === 0);
for (const bad of ["31", "2,5", "abc", ""]) {
  await setBox("pen-bolus-alert", bad); await sleep(150);
  t.check(`"${bad}" is refused and the box shows 0 again`, (await saved()).bolus.alertDays === 0 && (await val("pen-bolus-alert")) === "0", await val("pen-bolus-alert"));
}
if (SHOTS) { await dev.eval(`document.getElementById("pen-bolus-alert").scrollIntoView({ block: "center" })`); await sleep(200); await dev.shot(`${SHOTS}/pen-alert-${sfx}.png`); }

t.check("no sideways scroll", await dev.eval(`document.documentElement.scrollWidth <= innerWidth + 1`));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
