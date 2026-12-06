// Glucose kept on the device (2.114.0): the first look at 30 days downloads them in pages; the next opening of the app only
// asks for readings added since, and shows the new one. The Next 2 hours range is the same either way.
// Env: GK_WIDTH (default 390).
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";
import { entriesToGlucoseRows } from "../../js/nightscout.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.GK_WIDTH || 390);
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });

// The same 20 days as forecast.e2e.js: lunch at 13:00 local, today's 70 minutes ago.
const MIN = 60000, DAY = 86400000;
const nowMs = Math.floor(Date.now() / (5 * MIN)) * 5 * MIN;
const lunchToday = nowMs - 70 * MIN;
const lunches = Array.from({ length: 21 }, (_, d) => lunchToday - (20 - d) * DAY);
const glucoseAt = at => {
  let g = 110 + 8 * Math.sin(at / (5 * 3600000));
  for (const l of lunches) { const m = (at - l) / MIN; if (m > 0 && m < 210) g += m < 60 ? 100 * (m / 60) : 100 * (1 - (m - 60) / 150); }
  return Math.round(g + 4 * Math.sin(at / 700000));
};
const entries = [];
for (let at = nowMs - 20 * DAY; at <= nowMs - 2 * MIN; at += 5 * MIN) entries.push({ sgv: glucoseAt(at), date: at, direction: "Flat" });
be.glucose = entriesToGlucoseRows(entries, "user-1").map(r => ({ ...r, inserted_at: new Date(Date.parse(r.at) + MIN).toISOString() }));   // each saved a minute after it was read
be.ns.entries = entries.filter(e => e.date > nowMs - 8 * 3600000);
const history = lunches.map((ts, i) => meal("lunch" + i, ts, { totalCarbs: 60, mealDose: 6, ratioValue: 10 }));
be.row = { user_id: "user-1", data: stateBlob({ history, settings: { units: "mgdl", isf: 50, target: 110, nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456" } }), updated_at: be.stamp() };

const gluSelects = () => be.log.filter(l => l.kind === "db" && l.table === "glucose_readings" && l.op === "select" && /inserted_at/.test(l.cols || ""));
const profile = `/tmp/ib-glucose-keep-${Date.now()}`;
const openNow = async () => {
  const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, profile, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
  await dev.click(".active-panel"); await sleep(400);
  await dev.waitFor(`/usually between/.test(document.getElementById("aiog-content").textContent)`, 60000, 300);
  return dev;
};

t.section(`FIRST OPENING (${W}px)`);
let dev = await openNow();
const first = gluSelects();
t.check("the 30 days were downloaded in pages", first.filter(l => l.range && !l.gtes.includes("inserted_at")).length >= 5, JSON.stringify(first.length));
t.check("Next 2 hours shown", /usually between/.test(await dev.text("#aiog-content")));
await sleep(1500); await dev.close(); await sleep(400);

t.section("NEXT OPENING");
// A new reading arrives in the database while the app is closed (another device, or the Nightscout catch-up).
be.glucose.push({ ...entriesToGlucoseRows([{ sgv: 287, date: nowMs, direction: "Flat" }], "user-1")[0], inserted_at: be.stamp() });
be.log = [];
dev = await openNow();
const second = gluSelects();
const full2 = second.filter(l => l.range && !l.gtes.includes("inserted_at"));
const delta2 = second.filter(l => l.gtes.includes("inserted_at"));
t.check("no full download again", full2.length === 0, JSON.stringify(second));
t.check("only what was added was asked for", delta2.length >= 1 && delta2.length <= 3, JSON.stringify(second));
// The new reading reaches the screens: Insights > Glucose shows the latest from the stored copy.
const kept = await dev.eval(`new Promise(res => { const r = indexedDB.open("insulinBuddyGlucose", 1); r.onsuccess = () => { const q = r.result.transaction("cache").objectStore("cache").get("history"); q.onsuccess = () => res(q.result ? q.result.readings.length + ":" + q.result.readings.at(-1).mgdl : "none"); }; r.onerror = () => res("err"); })`);
t.check("the device copy holds every reading plus the new one", kept === `${entries.length + 1}:287`, kept);
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, JSON.stringify(dev.errors).slice(0, 300));

t.section("SIGNING OUT CLEARS IT");
await dev.eval(`(async () => { const b = document.getElementById("btn-sign-out"); if (b) b.click(); })()`);
await dev.tab("settings"); await dev.click('[data-seg="sync"]'); await sleep(300);
await dev.eval(`document.getElementById("btn-sign-out") && document.getElementById("btn-sign-out").click()`); await sleep(1200);
const after = await dev.eval(`new Promise(res => { const r = indexedDB.open("insulinBuddyGlucose", 1); r.onsuccess = () => { const q = r.result.transaction("cache").objectStore("cache").get("history"); q.onsuccess = () => res(q.result ? "kept" : "gone"); }; })`);
t.check("the device copy is gone after signing out", after === "gone", after);
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
