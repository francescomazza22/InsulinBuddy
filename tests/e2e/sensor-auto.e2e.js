// 2.121.0: the sensor start found by itself: from a "Sensor Change" in Nightscout (applied, with Undo), else a warm-up gap in the
// stored readings (offered on the Calculator). Env: SA_WIDTH (default 390), SHOTS=<dir>.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
import { entriesToGlucoseRows } from "../../js/nightscout.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.SA_WIDTH || 390), SHOTS = process.env.SHOTS;
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const now = Date.now(), H = 3600000, D = 24 * H;
const NS = "https://demo.ns.example.com/?token=tok-abcdef-123456";
const supplies = { enabled: true, places: [{ id: "london", name: "London" }, { id: "bologna", name: "Bologna" }, { id: "travel", name: "Travel kit" }], active: "london",
  usedFrom: [{ at: now - 30 * D, place: "london" }], holiday: null, boxes: [{ id: "sx1", place: "london", item: "sensors", insulin: "libre3", count: 3, expiry: null, addedAt: now - 20 * D }], events: [] };
const changeAt = Math.floor((now - 2 * D) / 60000) * 60000;
const seed = sensorStartedAt => {
  be.reset();
  be.row = { user_id: "user-1", data: stateBlob({ settings: { nightscoutUrl: NS, sensor: { enabled: true, type: "libre3", startedAt: sensorStartedAt }, supplies } }), updated_at: be.stamp() };
};
const appState = async dev => JSON.parse(await dev.eval(`localStorage.getItem("insulinBuddy.v2")`));
const goSensor = async dev => { await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(400); };

t.section("NIGHTSCOUT HAS A SENSOR CHANGE");
seed(now - 20 * D);
be.ns.treatments.push({ _id: "srv-sens1", eventType: "Sensor Change", created_at: new Date(changeAt).toISOString() }, { _id: "srv-meal", eventType: "Meal Bolus", created_at: new Date(now - H).toISOString() });
let dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
await sleep(9500);   // the first check runs 8 s after opening
let st = await appState(dev);
t.check("start taken from Nightscout", st.settings.sensor.startedAt === changeAt, `${st.settings.sensor.startedAt} vs ${changeAt}`);
t.check("toast says so, with Undo", /New sensor found in Nightscout: started/.test(await dev.text("#undo-toast-message")), await dev.text("#undo-toast-message"));
t.check("one Libre 3 sensor left the supplies", st.settings.supplies.events.some(e => e.type === "pen" && e.item === "sensors" && e.insulin === "libre3" && e.at === changeAt));
await goSensor(dev);
t.check("status: 12 days left", /^1[12] days( \d+ h)? left\.$/.test(await dev.text("#sensor-status")), await dev.text("#sensor-status"));
t.check("Settings says where it came from", /Nightscout's latest sensor change:/.test(await dev.text("#sensor-auto-status")), await dev.text("#sensor-auto-status"));
if (SHOTS) { await dev.eval(`document.getElementById("sensor-card").scrollIntoView({ block: "start" })`); await sleep(300); await dev.shot(`${SHOTS}/sensor-auto-${W}.png`); }
await dev.click("#undo-toast-btn"); await sleep(300);
st = await appState(dev);
t.check("Undo puts the old start back", st.settings.sensor.startedAt === now - 20 * D);
await dev.click("#sensor-check"); await sleep(1500);
st = await appState(dev);
t.check("an undone Nightscout change isn't used again by itself", st.settings.sensor.startedAt === now - 20 * D);
dev.close();

t.section("NO SENSOR CHANGES IN NIGHTSCOUT: A WARM-UP GAP IS OFFERED");
seed(now - 14 * D - 5 * H);   // ended 5 h ago
be.mode.nsNoSensor = true;
const gapStart = Math.floor((now - 3 * H) / 300000) * 300000;
const entries = [];
for (let at = now - 3 * D; at < now; at += 5 * 60000) if (at <= gapStart || at >= gapStart + 65 * 60000) entries.push({ sgv: 120, date: Math.round(at), direction: "Flat" });
be.glucose = entriesToGlucoseRows(entries, "user-1");
be.ns.entries = entries.filter(e => e.date > now - 8 * H);
dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
await sleep(9500);
const notice = () => dev.text("#cc-pen-notice");
t.check("Calculator asks: New sensor?", /New sensor\?/.test(await notice()) && /paused for 70 min/.test(await notice()), await notice());
t.check("a Nightscout without sensor changes doesn't flag sync as failing", !(await dev.eval(`/fail|problem/i.test(document.querySelector(".sync-chip") ? document.querySelector(".sync-chip").className : "")`)));
if (SHOTS) await dev.shot(`${SHOTS}/sensor-gap-${W}.png`);
await dev.click('#cc-pen-notice [data-sensor-use]'); await sleep(400);
st = await appState(dev);
t.check("Yes: the gap's start becomes the sensor's start", Math.abs(st.settings.sensor.startedAt - gapStart) <= 5 * 60000, `${st.settings.sensor.startedAt} vs ${gapStart}`);
t.check("the question is gone", !/New sensor\?/.test(await notice()));
dev.close();

t.section("TURNING ONE DOWN");
seed(now - 14 * D - 5 * H);
be.mode.nsNoSensor = true;
be.glucose = entriesToGlucoseRows(entries, "user-1");
be.ns.entries = entries.filter(e => e.date > now - 8 * H);
dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
await sleep(9500);
await dev.click('#cc-pen-notice [data-sensor-decline]'); await sleep(300);
t.check("No hides it", !/New sensor\?/.test(await notice()));
await goSensor(dev); await dev.click("#sensor-check"); await sleep(2000); await dev.tab("calculator"); await sleep(300);
t.check("and it isn't asked again", !/New sensor\?/.test(await notice()), await notice());
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
