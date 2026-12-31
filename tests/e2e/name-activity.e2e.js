// Naming workouts that arrive as just "other" (2.158.0). NAME_WIDTH (default 390), NAME_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";
import { makeActivityEntry } from "../../js/activity.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "", W = Number(process.env.NAME_WIDTH || 390), dark = process.env.NAME_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
const day = new Date(); day.setDate(day.getDate() - 1);
const at = (h, m) => new Date(day).setHours(h, m, 0, 0);
const act = (id, ts, minutes, name, over = {}) => ({ ...makeActivityEntry({ type: "other", name, minutes, intensity: "moderate", ts, note: "From Apple Health \u00b7 308 kcal (intensity estimated)" }), id, source: "appleHealth", ...over });
const history = [act("hk-c", at(15, 58), 50, "Other"), act("hk-b", at(11, 31), 85, "Other"), act("hk-a", at(11, 13), 15, "Other"),
  act("hk-old", at(11, 0) - 86400000, 30, "Other"), act("hand", at(9, 0), 20, "Climbing", { source: undefined, note: "" })];
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ settings: { darkMode: dark, darkModeAuto: false }, history });
const dev = await openDevice(app, { width: W, height: 860, mobile: W < 1000, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
const types = async () => Object.fromEntries((await localState(dev)).history.map(e => [e.id, e.activityName || e.activityType]));
const ask = id => dev.eval(`(() => { const b = document.querySelector('[data-nameactivity="${id}"]'); if (!b) return false; b.click(); return true; })()`);

t.section(`NAMING (${tag})`);
await dev.tab("history"); await sleep(700);
t.check("asked on the four unnamed imports only", (await dev.eval(`document.querySelectorAll("[data-nameactivity]").length`)) === 4);
if (SHOTS) { await dev.eval(`document.querySelector('[data-nameactivity="hk-b"]').scrollIntoView({ block: "center" })`); await sleep(200); await dev.shot(`${SHOTS}/name-log-${tag}.png`); }
await ask("hk-b"); await sleep(500);
t.check("the sheet offers all 3 from that day, and a name used before", await dev.eval(`/Name all 3/.test(document.querySelector(".activity-sheet").textContent) && !!document.querySelector('[data-name="Climbing"]')`));
t.check("no sideways overflow", await dev.eval(`(() => { const s = document.querySelector(".activity-sheet"); return s.scrollWidth <= s.clientWidth + 1; })()`));
if (SHOTS) await dev.shot(`${SHOTS}/name-sheet-${tag}.png`);
await dev.click('[data-pick="ski"]'); await sleep(600);
let n = await types();
t.check("one tap names that day's three", n["hk-a"] === "ski" && n["hk-b"] === "ski" && n["hk-c"] === "ski", JSON.stringify(n));
t.check("the day before and the hand-logged one are untouched", n["hk-old"] === "Other" && n.hand === "Climbing");
const b = (await localState(dev)).history.find(e => e.id === "hk-b");
t.check("time, length, intensity and calories unchanged", b.ts === at(11, 31) && b.durationMin === 85 && b.intensity === "moderate" && /308 kcal/.test(b.note));
t.check("the log says Skiing", await dev.eval(`/Skiing/.test(document.querySelector('.history-entry--activity[data-id="hk-b"]').textContent)`));
await dev.eval(`document.querySelector("#undo-toast button").click()`); await sleep(500);
n = await types();
t.check("undo puts them back", n["hk-a"] === "Other" && n["hk-b"] === "Other" && n["hk-c"] === "Other", JSON.stringify(n));
await ask("hk-c"); await sleep(500);
await dev.click(".name-act-all"); await sleep(150);
await dev.eval(`(() => { const i = document.getElementById("name-act-name"); i.value = "Snowboarding"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
await dev.click("#name-act-save"); await sleep(600);
n = await types();
t.check("unticked: only that one, with a typed name", n["hk-c"] === "Snowboarding" && n["hk-a"] === "Other" && n["hk-b"] === "Other", JSON.stringify(n));
t.check("no JS errors", (await dev.eval("window.__errs ? window.__errs.length : 0")) === 0 && dev.errors.length === 0);
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
