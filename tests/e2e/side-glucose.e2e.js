// Last 3 hours beside the dose (2.114.0): on an iPad on its side or a computer the empty column under the dose shows glucose
// with meals and doses marked; on a phone or an upright iPad it stays hidden. Env: SHOTS=<dir>.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";
import { makeBasalEntry } from "../../js/history.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS;
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const MIN = 60000, now = Date.now();
const entries = [];
for (let at = now - 8 * 60 * MIN; at <= now - MIN; at += 5 * MIN) entries.push({ sgv: Math.round(140 + 40 * Math.sin(at / 3600000)), date: at, direction: "Flat" });
const history = [
  meal("lunch", now - 75 * MIN, { totalCarbs: 52, mealDose: 4.5, correctionDose: 0.5, ratioValue: 10 }),
  meal("low", now - 40 * MIN, { totalCarbs: 15, mealDose: 0, noInsulin: true }),
  meal("old", now - 5 * 60 * MIN, { totalCarbs: 80, mealDose: 8 }),
  makeBasalEntry({ units: 10, ts: now - 30 * MIN, slot: "am", now })
];
const box = dev => dev.eval(`(() => { const b = document.getElementById("cc-side-glucose"); return { hidden: b.hidden, shown: !!b.offsetParent, text: b.textContent.replace(/\\s+/g, " ").trim(), label: b.getAttribute("aria-label") || "" }; })()`);

for (const [name, w, h, mobile, dark, mmol] of [["computer", 1280, 800, false, false, false], ["computer dark mmol/L", 1440, 900, false, true, true], ["iPad on its side", 1180, 820, true, false, false], ["iPad upright", 820, 1180, true, false, false], ["phone", 390, 844, true, false, false]]) {
  t.section(name.toUpperCase());
  be.ns.entries = entries.slice();
  be.row = { user_id: "user-1", data: stateBlob({ history, settings: { darkMode: dark, units: mmol ? "mmol" : "mgdl", nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456" } }), updated_at: be.stamp() };
  const dev = await openDevice(app, { width: w, height: h, mobile, dark, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
  await dev.tab("calculator");
  if (w >= 1000) {
    await dev.waitFor(`!document.getElementById("cc-side-glucose").hidden && /Last 3 hours/.test(document.getElementById("cc-side-glucose").textContent) && document.querySelector("#cc-side-glucose path[stroke='#3B82F6']")`, 20000, 250).catch(() => {});
    const b = await box(dev);
    t.check("shown under the dose", b.shown, JSON.stringify(b));
    t.check("the meal is marked with its carbs and insulin (meal + correction), the low with its carbs", /52 g · 5 u/.test(b.text) && /15 g/.test(b.text), b.text);
    t.check("older meals and the basal are left out", !/80 g/.test(b.text) && !/10 u/.test(b.text), b.text);
    t.check("totals in words with units", /67 g carbs · 5 u insulin in the last 3 hours/.test(b.text), b.text);
    t.check("latest glucose with its unit", mmol ? /\d+(\.\d)?mmol\/L/.test(b.text) : /\d+mg\/dL/.test(b.text), b.text);
    t.check("a glucose line is drawn", await dev.eval(`!!document.querySelector("#cc-side-glucose path[stroke='#3B82F6']")`));
    t.check("described for VoiceOver", /Glucose over the last 3 hours/.test(b.label) && /Opens the glucose details/.test(b.label), b.label);
    const fits = await dev.eval(`(() => { const s = document.querySelector(".calc-side").getBoundingClientRect(), c = document.getElementById("cc-side-glucose").getBoundingClientRect(); return c.left >= s.left - 1 && c.right <= s.right + 1 && document.documentElement.scrollWidth <= innerWidth + 1; })()`);
    t.check("fits its column, no sideways scroll", fits);
    if (SHOTS) await dev.shot(`${SHOTS}/side-glucose-${w}${dark ? "-dark" : ""}.png`);
    await dev.click("#cc-side-glucose"); await sleep(600);
    t.check("tapping it opens the glucose details", await dev.eval(`!!document.getElementById("aiog-content") && document.getElementById("aiog-content").dataset.tab === "glucose"`));
  } else {
    await sleep(1500);
    const b = await box(dev);
    t.check("hidden: this layout is unchanged", !b.shown, JSON.stringify(b));
  }
  t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, JSON.stringify(dev.errors).slice(0, 300));
  dev.close();
}
await app.close();
process.exit(t.summary() ? 0 : 1);
