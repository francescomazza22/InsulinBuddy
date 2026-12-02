// 2.100.0: the time-based ratios as a 24-hour dial (arcs per range, hand at now, the ratio in use in the middle, day chips to
// preview another day) and rows with Now, delete moved into the edit panel with a check and Undo. Env: RD_WIDTH, SHOTS.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.RD_WIDTH || 390), SHOTS = process.env.SHOTS;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const now = new Date(), today = now.getDay(), other = (today + 3) % 7;
const hm = m => `${String(Math.floor(((m + 1440) % 1440) / 60)).padStart(2, "0")}:${String(((m % 60) + 60) % 60).padStart(2, "0")}`;
const nowMin = now.getHours() * 60 + now.getMinutes();
// "Now" covers the current time; "Rest" the other hours; "Special" only on another day, over the same hours as Now
const timeRatios = [
  { id: "now", name: "Current", start: hm(nowMin - 60), end: hm(nowMin + 60), ratio: 11, color: "#248A3D" },
  { id: "rest", name: "Rest", start: hm(nowMin + 60), end: hm(nowMin - 60), ratio: 14, color: "#0071E3" },
  { id: "special", name: "Special", start: hm(nowMin - 60), end: hm(nowMin + 60), ratio: 9, color: "#D70015", days: [other] }
];
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ history: [], settings: { timeRatios, activityRatios: [{ id: "ar-run", name: "Running", ratio: 20, color: "#FF9500" }] } }))} }`, wait: 1500 });
await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(400);
const svgText = () => dev.eval(`document.querySelector("#timeline-bar .rdial__svg").textContent`);
const side = () => dev.text("#timeline-bar .rdial-now");

t.section(`DIAL (${W}px)`);
t.check("an arc per range in force today (not the other day's)", (await dev.eval(`document.querySelectorAll("#timeline-bar .rdial__seg").length`)) === 2);
t.check("the middle shows Now and the ratio in use", /Now\s*1u:11g\s*Current/.test(await svgText()), await svgText());
t.check("the hand is drawn on today", await dev.eval(`!!document.querySelector("#timeline-bar .rdial__hand")`));
t.check("beside it: in use, until, then", /In use now[\s\S]*Current\s*1u:11g[\s\S]*until[\s\S]*Then Rest\s*1u:14g/.test(await side()), await side());
t.check("the range in use is drawn thicker", await dev.eval(`document.querySelector("#timeline-bar .rdial__seg.is-now").getAttribute("stroke") === "#248A3D"`));
t.check("its row is marked Now", await dev.eval(`document.querySelector('[data-toggle="now"]').closest(".ratio-row").classList.contains("is-now") && !!document.querySelector('[data-toggle="now"] .ratio-row__now')`));
t.check("the day with its own range has a dot", await dev.eval(`!!document.querySelector('[data-dial-day="${other}"] .rdial-day__dot')`));
if (SHOTS) await dev.shot(`${SHOTS}/ratio-dial-${W}.png`);
await dev.click(`[data-dial-day="${other}"]`); await sleep(200);
t.check("another day: its own range shows, no hand", (await dev.eval(`document.querySelectorAll("#timeline-bar .rdial__seg").length`)) === 2 && /Special|1u:9g/.test(await dev.eval(`[...document.querySelectorAll("#timeline-bar .rdial__seg title")].map(x => x.textContent).join(" ")`)) && !(await dev.eval(`!!document.querySelector("#timeline-bar .rdial__hand")`)));
await dev.click(`[data-dial-day="${today}"]`); await sleep(200);
t.check("back to today", !!(await dev.eval(`document.querySelector("#timeline-bar .rdial__hand")`)));

t.section("ROWS: delete in the edit panel, with a check and Undo");
t.check("no delete button in the closed rows", (await dev.eval(`[...document.querySelectorAll("#time-ratio-list [data-del]")].every(b => !b.offsetParent)`)));
await dev.click('[data-toggle="rest"]'); await sleep(200);
t.check("the edit panel opens with From / To and Delete this range", /From[\s\S]*To[\s\S]*Delete this range/.test(await dev.text("#edit-rest")) && (await dev.eval(`document.querySelector('[data-toggle="rest"]').getAttribute("aria-expanded")`)) === "true");
await dev.click('#edit-rest [data-del="rest"]'); await sleep(300);
t.check("asks first", /Delete Rest/.test(await dev.text(".dialog-backdrop")));
await dev.eval(`[...document.querySelectorAll(".dialog-backdrop button")].find(b => /^Delete$/.test(b.textContent.trim())).click()`); await sleep(300);
t.check("deleted", !(await localState(dev)).settings.timeRatios.some(r => r.id === "rest"));
await dev.click("#undo-toast-btn"); await sleep(300);
t.check("Undo brings it back", (await localState(dev)).settings.timeRatios.some(r => r.id === "rest"));
await dev.eval(`(() => { const i = document.querySelector('#edit-rest [data-field="start"]'); if (!i) return; i.value = "${hm(nowMin + 30)}"; i.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
t.section("ACTIVITY RATIOS (2.100.1): same rows, tap to edit");
t.check("row shows name and ratio, no fields while closed", /Running[\s\S]*1u:20g/.test(await dev.text('[data-atoggle="ar-run"]')) && (await dev.eval(`[...document.querySelectorAll("#activity-ratio-list input")].every(i => !i.offsetParent)`)));
await dev.click('[data-atoggle="ar-run"]'); await sleep(200);
t.check("edit panel: Name, ratio, Delete", /Name[\s\S]*1 unit per[\s\S]*Delete this activity/.test(await dev.text("#aedit-ar-run")));
await dev.eval(`(() => { const i = document.querySelector('#aedit-ar-run [data-field="ratio"]'); i.focus(); i.value = "18"; i.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
t.check("ratio saved and the row updates in place, field kept", (await localState(dev)).settings.activityRatios[0].ratio === 18 && /1u:18g/.test(await dev.text('[data-atoggle="ar-run"]')) && (await dev.eval(`document.activeElement === document.querySelector('#aedit-ar-run [data-field="ratio"]')`)));
await dev.click('#aedit-ar-run [data-del="ar-run"]'); await sleep(300);
t.check("delete asks first", /Delete Running/.test(await dev.text(".dialog-backdrop")));
await dev.eval(`[...document.querySelectorAll(".dialog-backdrop button")].find(b => /^Delete$/.test(b.textContent.trim())).click()`); await sleep(300);
t.check("deleted", (await localState(dev)).settings.activityRatios.length === 0);
await dev.click("#undo-toast-btn"); await sleep(300);
t.check("Undo brings it back", (await localState(dev)).settings.activityRatios.length === 1);
t.check("sections use the full width (no side line or indent)", await dev.eval(`[...document.querySelectorAll(".dose-sec__body")].every(b => { const c = getComputedStyle(b); return parseFloat(c.borderLeftWidth) === 0 && parseFloat(c.paddingLeft) === 0 && parseFloat(c.marginLeft) === 0; })`));
if (SHOTS) { await dev.click('[data-atoggle="ar-run"]'); await sleep(200); await dev.eval(`document.getElementById("activity-ratio-list").scrollIntoView({block:"center"})`); await sleep(200); await dev.shot(`${SHOTS}/activity-${W}.png`); }
t.check("no sideways scroll", await dev.eval(`document.documentElement.scrollWidth <= innerWidth + 1`));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
