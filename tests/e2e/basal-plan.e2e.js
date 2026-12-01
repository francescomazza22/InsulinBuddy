// 2.112.0: basal insulin type and schedule. Levemir twice a day -> Lantus twice a day -> Lantus once a day.
// Env: BP_WIDTH (default 390), BP_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.BP_WIDTH || 390), DARK = process.env.BP_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const now = Date.now(), H = 3600000, D = 24 * H;
const slot = new Date(now).getHours() < 14 ? "am" : "pm", name = slot === "am" ? "morning" : "evening";
const basal = (id, ago, units, s) => ({ id: `h-${now - ago}`, ts: now - ago, entryType: "basal", mealType: "basal", periodName: s === "am" ? "morning" : "evening", basalDose: units, basalSlot: s,
  items: [], totalCarbs: 0, totalKcal: 0, mealDose: 0, correctionDose: 0, noInsulin: false, glucose: null });
const hist = [basal("old", D, 12, slot)];   // logged before any insulin was chosen
const pens = { bolus: { enabled: false }, basal: { enabled: true, capacity: 300, prime: 2, startedAt: now - 2 * D, startUnits: null, discardDays: null, insulin: null } };
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ history: hist, settings: { pens } }))} }`, wait: 1500 });
const goSettings = async () => { await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(300); };
const plan = async () => (await localState(dev)).settings.basalPlan;
const pickInsulin = async v => { await dev.eval(`(() => { const s = document.getElementById("basal-plan-insulin"); s.value = ${JSON.stringify(v)}; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(350); };
const dialogText = () => dev.eval(`(() => { const d = document.querySelector(".dialog-backdrop"); return d ? d.textContent.replace(/\\s+/g, " ") : ""; })()`);
const dialogBtn = re => dev.eval(`(() => { const b = [...document.querySelectorAll(".dialog-backdrop button")].find(b => ${re}.test(b.textContent)); b && b.click(); return !!b; })()`);
const openSheet = async () => { await dev.tab("history"); await dev.click('[data-seg="log"]'); await sleep(250); await dev.click("#btn-log-basal"); await sleep(500); };
const units = () => dev.eval(`document.getElementById("basal-units").value`);
const typeDose = v => dev.eval(`(() => { const i = document.getElementById("basal-units"); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
const newest = async () => (await localState(dev)).history.filter(h => h.entryType === "basal").sort((a, b) => b.ts - a.ts)[0];

t.section(`NOT SET (${W}px${DARK ? ", dark" : ""}): as before`);
await openSheet();
t.check("no insulin row, Morning/Evening shown", !(await dev.eval(`!!document.getElementById("basal-insulin")`)) && !(await dev.eval(`document.querySelector(".basal-slots").hidden`)));
t.check("prefilled from the last dose", (await units()) === "12", await units());
await dev.click("#basal-cancel"); await sleep(300);

t.section("LEVEMIR, twice a day");
await goSettings();
t.check("plan card says not set", /Not set/.test(await dev.text("#basal-plan-status")), await dev.text("#basal-plan-status"));
await pickInsulin("levemir");
const dlg0 = await dialogText();
t.check("asks about a new basal pen (pen tracking is on)", /new Levemir pen now \(300 units\)/.test(dlg0), dlg0);
await dialogBtn("/Not yet/"); await sleep(250);
let p = await plan();
t.check("saved: Levemir, twice, and older doses count as Levemir", p.insulin === "levemir" && p.perDay === 2 && p.legacyInsulin === "levemir", JSON.stringify(p));
t.check("pen left as it was", (await localState(dev)).settings.pens.basal.insulin === null);
if (SHOTS) { await dev.eval(`document.getElementById("basal-plan-card").scrollIntoView({ block: "start" })`); await sleep(200); await dev.shot(`${SHOTS}/basal-plan-settings-${sfx}.png`); }
await openSheet();
t.check("sheet shows the insulin, Levemir selected", (await dev.eval(`document.getElementById("basal-insulin").value`)) === "levemir");
t.check("starts from the old (untyped) dose: 12", (await units()) === "12", await units());
if (SHOTS) await dev.shot(`${SHOTS}/basal-plan-sheet-${sfx}.png`);
await typeDose("13"); await dev.click("#basal-save"); await sleep(600);
let e = await newest();
t.check("logged dose saved as Levemir, twice a day", e.basalDose === 13 && e.basalInsulin === "levemir" && e.basalPerDay === 2, JSON.stringify(e));
t.check("log row says Levemir", /Levemir · long-acting/.test(await dev.text(`[data-id="${e.id}"]`)), await dev.text(`[data-id="${e.id}"]`));

t.section("SWITCH TO LANTUS, twice a day");
await goSettings();
await pickInsulin("lantus");
t.check("asks about a new Lantus pen", /new Lantus pen now \(300 units\)/.test(await dialogText()), await dialogText());
await dialogBtn("/Start new pen/"); await sleep(300);
let pen = (await localState(dev)).settings.pens.basal;
t.check("new basal pen of Lantus, full", pen.insulin === "lantus" && pen.startUnits === null && Date.now() - pen.startedAt < 120000, JSON.stringify(pen));
p = await plan();
t.check("legacy stays Levemir", p.insulin === "lantus" && p.legacyInsulin === "levemir");
await openSheet();
t.check("no Lantus dose yet: empty, not the Levemir 13", (await units()) === "", await units());
t.check("hint says no Lantus dose yet", new RegExp(`No Lantus ${name} dose logged yet`).test(await dev.text("#basal-hint")), await dev.text("#basal-hint"));
// On the day of the switch: one more Levemir dose from the old pen, picked on the sheet
await dev.eval(`(() => { const s = document.getElementById("basal-insulin"); s.value = "levemir"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
t.check("picking Levemir on the sheet starts from the last Levemir dose", (await units()) === "13", await units());
await dev.eval(`(() => { const s = document.getElementById("basal-insulin"); s.value = "lantus"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
await typeDose("9"); await dev.click("#basal-save"); await sleep(500);
const big = await dialogText();
t.check("9u of Lantus isn't flagged against 13u of Levemir", !/Check this dose/.test(big), big);
if (big) await dialogBtn("/Log it|Save/");
await sleep(400);
e = await newest();
t.check("saved as Lantus", e.basalInsulin === "lantus" && e.basalDose === 9, JSON.stringify(e));
await goSettings();
t.check("Lantus pen counts only the Lantus dose: 300 − 9 = 291u (no priming)", /^291u left/.test(await dev.text("#pen-basal-status")), await dev.text("#pen-basal-status"));

t.section("ONCE A DAY");
await dev.click('#basal-plan-perday [data-perday="1"]'); await sleep(300);
t.check("time choice appears", !(await dev.eval(`document.getElementById("basal-plan-once-field").hidden`)));
const other = slot === "am" ? "pm" : "am";
await dev.click(`#basal-plan-once [data-once="${other}"]`); await sleep(300);
p = await plan();
t.check("saved: once a day at the other time", p.perDay === 1 && p.onceSlot === other, JSON.stringify(p));
t.check("usual doses: only that one shown", await dev.eval(`document.getElementById("basal-usual-${slot}").closest(".field").hidden && !document.getElementById("basal-usual-${other}").closest(".field").hidden`));
await openSheet();
t.check("no Morning/Evening buttons; says once a day", await dev.eval(`document.querySelector(".basal-slots").hidden`) && /Once a day/.test(await dev.text("#basal-once")), await dev.text("#basal-once"));
await typeDose("18"); await dev.click("#basal-save"); await sleep(600);
t.check("no time-of-day question", !(await dialogText()), await dialogText());
await sleep(200);
e = await newest();
t.check("saved once a day in the chosen slot", e.basalPerDay === 1 && e.basalSlot === other && e.basalDose === 18, JSON.stringify(e));
t.check("log row says once a day", /Lantus · once a day/.test(await dev.text(`[data-id="${e.id}"]`)), await dev.text(`[data-id="${e.id}"]`));
if (SHOTS) await dev.shot(`${SHOTS}/basal-plan-log-${sfx}.png`);

t.check("no sideways scroll", await dev.eval(`document.documentElement.scrollWidth <= innerWidth + 1`));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
