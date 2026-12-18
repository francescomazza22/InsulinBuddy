// 2.95.0: the glucose sensor being worn (days left, dial, Calculator warning, New sensor from the supplies) and sensors as a
// supply. Env: SEN_WIDTH (default 390), SEN_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.SEN_WIDTH || 390), DARK = process.env.SEN_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const now = Date.now(), H = 3600000, D = 24 * H;
const iso = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const sensor = { enabled: true, type: "libre3", wearDays: 15, graceHours: 0, startedAt: now - 14 * D - 10 * H };   // 14 h left (a 15-day sensor, 2.98.0)
const supplies = { enabled: true, places: [{ id: "london", name: "London" }, { id: "bologna", name: "Bologna" }, { id: "travel", name: "Travel kit" }], active: "london",
  usedFrom: [{ at: now - 20 * D, place: "london" }], holiday: null,
  boxes: [{ id: "sx-early", place: "london", item: "sensors", count: 2, expiry: iso(now + 100 * D), addedAt: now - 5 * D }, { id: "sx-late", place: "london", item: "sensors", count: 1, expiry: iso(now + 300 * D), addedAt: now - 5 * D }], events: [] };
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ history: [], settings: { sensor, supplies } }))} }`, wait: 1500 });
const goDosing = async () => { await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(400); };
const saved = async () => (await localState(dev)).settings;
const notice = () => dev.text("#cc-pen-notice");

t.section(`CALCULATOR (${W}px${DARK ? ", dark" : ""})`);
await dev.tab("calculator"); await sleep(300);
t.check("last day: have a new one ready", /Sensor ends in 1[34] h: have a new one ready/.test(await notice()) && /Start new sensor/.test(await notice()), await notice());
if (SHOTS) await dev.shot(`${SHOTS}/sensor-notice-${sfx}.png`);

t.section("SETTINGS");
await goDosing();
t.check("section summary", /^Libre 3s, 1[34] h left$/.test(await dev.text("#dose-sum-sensor")), await dev.text("#dose-sum-sensor"));
t.check("status and detail", /^1[34] h left\.$/.test(await dev.text("#sensor-status")) && /FreeStyle Libre 3s, day 15 of 15\. Ends /.test(await dev.text("#sensor-detail")), (await dev.text("#sensor-status")) + " | " + (await dev.text("#sensor-detail")));
await sleep(1200);
const arc = await dev.eval(`(() => { const a = document.querySelector("#sensor-dial .sensor-svg__arc"); return [Number(a.dataset.c), parseFloat(a.style.strokeDashoffset)]; })()`);
t.check("dial arc shows about 4% left", Math.abs(1 - arc[1] / arc[0] - (14 / (15 * 24))) < 0.01, JSON.stringify(arc));
t.check("dial in amber (last day)", await dev.eval(`document.getElementById("sensor-dial").classList.contains("sensor-dial--soon")`));
t.check("one tick per day", (await dev.eval(`document.querySelectorAll("#sensor-dial .sensor-svg__tick").length`)) === 15);
await dev.eval(`document.getElementById("sensor-card").scrollIntoView({ block: "start" })`); await sleep(300);
if (SHOTS) await dev.shot(`${SHOTS}/sensor-settings-${sfx}.png`);

t.section("NEW SENSOR: from the box expiring first");
await dev.click("#sensor-new"); await sleep(400);
t.check("sheet lists both boxes, the earlier one first", /Use first[\s\S]*2 sensors left in this box, London[\s\S]*1 sensor left in this box, London[\s\S]*Not from my supplies/.test(await dev.text(".supply-picks")), await dev.text(".supply-picks"));
if (SHOTS) await dev.shot(`${SHOTS}/sensor-sheet-${sfx}.png`);
await dev.click("#supsens-save"); await sleep(400);
t.check("toast: ends in 15 days, 1 left in that box", /New sensor started: ends .*, 1 left in that box/.test(await dev.text("#undo-toast-message")), await dev.text("#undo-toast-message"));
let st = await saved();
t.check("sensor restarted now", Math.abs(st.sensor.startedAt - Date.now()) < 120000);
t.check("status: 15 days left", /^15 days left\.$|^14 days 23 h left\.$/.test(await dev.text("#sensor-status")), await dev.text("#sensor-status"));
t.check("London: 2 spare sensors", /Sensors\s*2 spare/.test(await dev.text('[data-supply-place="london"]')), await dev.text('[data-supply-place="london"]'));
await dev.click("#undo-toast-btn"); await sleep(300);
st = await saved();
t.check("undo: old sensor and box back", st.sensor.startedAt === sensor.startedAt && /Sensors\s*3 spare/.test(await dev.text('[data-supply-place="london"]')));

t.section("TYPE: Dexcom G7 has a grace period");
await dev.eval(`(() => { const s = document.getElementById("sensor-type"); s.value = "g7"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(300);
t.check("14.4 days into a 10-day sensor: ended", /^Ended\.$/.test(await dev.text("#sensor-status")) && await dev.eval(`document.getElementById("sensor-dial").classList.contains("sensor-dial--ended")`), await dev.text("#sensor-status"));
await dev.tab("calculator"); await sleep(300);
t.check("Calculator says it ended", /Sensor ended: start a new one/.test(await notice()), await notice());
await dev.click('#cc-pen-notice [data-sensor-dismiss]'); await sleep(200);
t.check("Dismiss hides it", !/Sensor/.test(await notice()));
await goDosing();
await dev.eval(`(() => { const s = document.getElementById("sensor-type"); s.value = "other"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
await dev.eval(`(() => { const i = document.getElementById("sensor-days"); i.value = "16"; i.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(300);
t.check("Other, 16 days: 1 day 14 h left", (await saved()).sensor.wearDays === 16 && /^1 day 1[34] h left\.$/.test(await dev.text("#sensor-status")), await dev.text("#sensor-status"));

t.section("SUPPLIES: sensors as boxes");
await dev.click('[data-supply-place="london"]'); await sleep(500);
t.check("a Sensors group with one disc per sensor", /Sensors\s*3 sensors, 2 boxes/.test(await dev.text("#supplace-lots")) && (await dev.eval(`document.querySelectorAll(".lot-tone--sensors .sensor-glyph.is-full").length`)) === 3, await dev.text("#supplace-lots"));
if (SHOTS) await dev.shot(`${SHOTS}/sensor-boxes-${sfx}.png`);
await dev.click("#supplace-close"); await sleep(300);
await dev.click('#supply-kit [data-kit="pack"]'); await sleep(400);
await dev.eval(`(() => { const i = document.getElementById("suptake-days"); i.value = "20"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(200);
const packedSensors = () => dev.eval(`[...document.querySelectorAll(".take-group.lot-tone--sensors [data-take-n]")].reduce((t, i) => t + Number(i.value), 0)`);
t.check("the travel kit packs sensors: 20 days of 16-day sensors, twice = 3", (await packedSensors()) === 3, await packedSensors());
await dev.click("#suptake-cancel"); await sleep(300);

t.section("LIBRE 2 AND LIBRE 3 KEPT APART");
await dev.eval(`(() => { const s = document.getElementById("sensor-type"); s.value = "libre3"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
await dev.click("#supply-add"); await sleep(400);
await dev.click('[data-sup-item="sensors"]'); await sleep(100);
t.check("a sensor box asks which sensor, set to the one you wear", !(await dev.eval(`document.getElementById("supbox-sen-field").hidden`)) && (await dev.eval(`document.getElementById("supbox-sen").value`)) === "libre3");
await dev.eval(`(() => { const s = document.getElementById("supbox-sen"); s.value = "libre2"; s.dispatchEvent(new Event("change", { bubbles: true })); const c = document.getElementById("supbox-count"); c.value = "2"; c.dispatchEvent(new Event("input", { bubbles: true })); })()`);
await dev.click("#supbox-save"); await sleep(400);
t.check("toast names the type", /Added 2 Libre 2s sensors in London/.test(await dev.text("#undo-toast-message")), await dev.text("#undo-toast-message"));
t.check("London lists Libre 2 apart from the untyped ones", /Libre 2s sensors\s*2 spare/.test(await dev.text('[data-supply-place="london"]')) && /Sensors\s*3 spare/.test(await dev.text('[data-supply-place="london"]')), await dev.text('[data-supply-place="london"]'));
await dev.click("#sensor-new"); await sleep(400);
t.check("wearing Libre 3: the Libre 2 box is offered only as a backup, not picked", /Backup: another sensor[\s\S]*2 Libre 2s sensors left in this box, London, backup/.test(await dev.text(".supply-picks")) && !(await dev.eval(`/Libre 2/.test(document.querySelector(".supply-pick.is-active").textContent)`)), await dev.text(".supply-picks"));
t.check("London marks the Libre 2 as backup", /Libre 2s sensors\s*2 spare\s*backup/.test(await dev.text('[data-supply-place="london"]')), await dev.text('[data-supply-place="london"]'));
const l2 = await dev.eval(`[...document.querySelectorAll("[data-pen-lot]")].find(b => /Libre 2/.test(b.textContent)).dataset.penLot`);
await dev.click(`[data-pen-lot="${l2}"]`); await dev.click("#supsens-save"); await sleep(400);
t.check("picking the backup makes the new sensor a Libre 2", (await saved()).sensor.type === "libre2" && /FreeStyle Libre 2s, day 1 of 15/.test(await dev.text("#sensor-detail")), await dev.text("#sensor-detail"));
t.check("taken from the Libre 2 box", /Libre 2s sensors\s*1 spare/.test(await dev.text('[data-supply-place="london"]')), await dev.text('[data-supply-place="london"]'));
await dev.click('[data-supply-place="london"]'); await sleep(500);
t.check("boxes sheet: the Libre 2s in its own colour (now the one worn), the untyped ones apart", /Libre 2s sensors\s*1 sensor, 1 box/.test(await dev.text("#supplace-lots")) && (await dev.eval(`document.querySelectorAll(".shelf.lot-tone--sensors").length`)) === 2, await dev.text("#supplace-lots"));
if (SHOTS) await dev.shot(`${SHOTS}/sensor-types-${sfx}.png`);
await dev.click("#supplace-close"); await sleep(300);

t.check("no sideways scroll", await dev.eval(`document.documentElement.scrollWidth <= innerWidth + 1`));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
