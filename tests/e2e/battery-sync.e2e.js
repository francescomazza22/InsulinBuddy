// 2.129.1 battery: one shared timer, Nightscout asked only once a newer reading could exist, a full day re-read only when there
// is a hole, readings sent to the database once, and a Nightscout delivery receipt riding along with the next cloud upload.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob, logMeal } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NS_URL = "https://demo.ns.example.com/?token=tok-abcdef-123456";
const T0 = Date.now();
const GAP = 180000;
// A 3-minute sensor: 26 hours of readings, the newest one minute old.
const reading = at => ({ date: at, sgv: 110, direction: "Flat", type: "sgv" });
const entries = []; for (let at = T0 - 60000; at > T0 - 26 * 3600_000; at -= GAP) entries.push(reading(at));

const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS });
be.ns.entries = entries.slice();
be.row = { user_id: "user-1", data: stateBlob({ settings: { nightscoutUrl: NS_URL } }), updated_at: be.stamp() };
const spy = `window.__off = 0; { const real = Date.now.bind(Date); Date.now = () => real() + window.__off; }
  window.__timers = []; { const si = window.setInterval.bind(window); window.setInterval = (f, ms, ...a) => { window.__timers.push({ f, ms }); return si(f, ms, ...a); }; }`;
const dev = await openDevice(app, { height: 1000, inject: spy + fakeSupabaseSource({ userId: "user-1", delayMs: 300 }) });
await dev.waitFor(`document.getElementById("cc-food-list").children.length > 0`, 20000);
await sleep(3000);
const nsReads = () => be.log.filter(l => l.kind === "ns" && l.action === "read").length;
const gluUpserts = () => be.log.filter(l => l.kind === "db" && l.table === "glucose_readings" && l.op === "upsert").length;
const uploads = () => be.log.filter(l => l.kind === "db" && l.table === "app_state" && l.op === "upsert").length;
const tick = async (offMs) => { await dev.eval(`window.__off = ${offMs}; window.__timers.filter(x => x.ms === 30000).forEach(x => x.f())`); await sleep(1500); };

t.section("one timer");
const repeating = await dev.eval(`window.__timers.map(x => x.ms)`);
t.check("exactly one repeating timer (was five)", repeating.length === 1 && repeating[0] === 30000, JSON.stringify(repeating));

t.section("Nightscout is asked only once a newer reading could exist");
t.check("start-up read the readings", (await dev.eval(`JSON.parse(localStorage.getItem("insulinBuddy.glucoseRecent2") || "{}").entries.length`)) > 400);
let before = nsReads();
await tick(60000);   // the newest reading is now 2 minutes old; the sensor reads every 3
t.check("2 min after a reading from a 3-minute sensor: no request", nsReads() === before, `${before} -> ${nsReads()}`);
be.ns.entries.unshift(reading(T0 - 60000 + GAP));   // the next reading arrives
await tick(150000);  // 3.5 minutes: a newer reading can exist now
t.check("once a newer reading could exist: one request", nsReads() === before + 1, `${before} -> ${nsReads()}`);
t.check("and the new reading shows", (await dev.eval(`JSON.parse(localStorage.getItem("insulinBuddy.liveGlucose")).at`)) === T0 - 60000 + GAP);

t.section("readings go to the database once");
const ups = gluUpserts();
await tick(155000);   // a request that brings nothing new
t.check("a request with nothing new sends nothing to the database", gluUpserts() === ups, `${ups} -> ${gluUpserts()}`);

t.section("the whole day is not re-read when it has no hole");
for (let at = T0 - 60000 + 2 * GAP; at < T0 + 25 * 60000 - 60000; at += GAP) be.ns.entries.unshift(reading(at));
before = nsReads();
await tick(25 * 60000);   // 25 minutes later (the old rule re-read all 26 hours every 20 minutes)
const last = be.log.filter(l => l.kind === "ns" && l.action === "read").slice(before);
t.check("a request went out (the sensor is due)", last.length >= 1);
t.check("…asking only for what is newer, not the whole day", (await dev.eval(`(() => { const s = JSON.parse(localStorage.getItem("insulinBuddy.glucoseRecent2")); return Date.now() - s.fullAt > 20 * 60000; })()`)));

t.section("a Nightscout receipt rides along with the next upload");
await dev.eval(`window.__off = 0`);
be.mode.nsDelayMs = 1500;   // Nightscout answers after the meal's own upload has started (as through the real proxy)
const up0 = uploads();
await logMeal(dev, 0, 100);
await sleep(4500);
const sent = be.ns.treatments.length;
t.check("the meal went to Nightscout", sent >= 1, String(sent));
t.check("one cloud upload for the meal, not a second one for its receipt", uploads() === up0 + 1, `${up0} -> ${uploads()}`);
const cloudNs = () => { const h = (be.row.data.history || []); const m = h.length && h.reduce((a, b) => (a.ts > b.ts ? a : b)); return m && m.ns && m.ns.status; };
t.check("…the receipt is waiting on the phone", (await dev.eval(`(() => { const s = JSON.parse(localStorage.getItem("insulinBuddy.v2")); const m = s.history.reduce((a, b) => (a.ts > b.ts ? a : b)); return m.ns && m.ns.status; })()`)) === "synced");
await dev.eval(`Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); document.dispatchEvent(new Event("visibilitychange"))`);
await sleep(2500);
t.check("leaving the app sends it straight away", uploads() === up0 + 2 && cloudNs() === "synced", `${uploads() - up0} uploads, cloud status ${cloudNs()}`);

t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
