// 2.127.0: the Active insulin & carbs sheet switches glucose between mg/dL and mmol/L. Display only: the dosing unit in
// Settings (which the target and correction factor are stored in) never changes. Env: AU_WIDTH (default 390), AU_DARK=1, SHOTS.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob, meal, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.AU_WIDTH || 390), DARK = process.env.AU_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const MIN = 60000, now = Date.now();
const m = meal("m1", now - 60 * MIN, { totalCarbs: 50, mealDose: 5, ratioValue: 10 });
const entries = [];
for (let mm = -180; mm <= 0; mm += 5) entries.push({ sgv: 150, date: now + mm * MIN - 2 * MIN, direction: "Flat" });
be.ns.entries = entries;
be.row = { user_id: "user-1", data: stateBlob({ history: [m], settings: { units: "mgdl", isf: 54, target: 110, nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456" } }), updated_at: be.stamp() };
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
const content = () => dev.text("#aiog-content");
// 2.129.0: one chip in the sheet's header shows the unit on screen (data-aiog-unit-now); a tap swaps to the other one
const pressed = () => dev.eval(`document.querySelector(".aiog-unit-chip")?.dataset.aiogUnitNow || ""`);

t.section(`GLUCOSE TAB (${W}px${DARK ? ", dark" : ""})`);
await dev.click(".active-panel"); await sleep(400);
t.check("the switch is there, on the Settings unit (mg/dL)", (await pressed()) === "mgdl");
await dev.click('#aiog-tabs [data-tab="glucose"]');
await dev.waitFor(`/150/.test(document.getElementById("aiog-content").textContent)`, 20000, 300);
t.check("banner in mg/dL: 150", /150/.test(await content()) && /mg\/dL/.test(await content()), (await content()).slice(0, 200));
await dev.click('[data-aiog-units="mmol"]'); await sleep(400);
t.check("switched: 8.3 mmol/L, no mg/dL left on the tab", /8\.3/.test(await content()) && /mmol\/L/.test(await content()) && !/mg\/dL/.test(await content()), (await content()).slice(0, 300));
t.check("range key in mmol/L", /3\.9–10 mmol\/L/.test(await content()), await content());
t.check("graph limits in mmol/L, unit on the figure above", await dev.eval(`[...document.querySelectorAll("#aiog-content .day-lim")].map(x => x.textContent).join() === "3.9,10" && /mmol\\/L/.test(document.querySelector("#aiog-content .aiog-tile--big").textContent)`));
t.check("the switch shows mmol/L picked", (await pressed()) === "mmol");
if (SHOTS) await dev.shot(`${SHOTS}/aiog-units-glucose-${sfx}.png`);

t.section("NOW TAB follows the switch");
await dev.click('#aiog-tabs [data-tab="now"]'); await sleep(800);
t.check("Now tab speaks mmol/L", /mmol\/L/.test(await content()) && !/mg\/dL/.test(await content()), (await content()).slice(0, 300));
await dev.eval(`document.querySelector("#aiog-content details.aiog-how").open = true`); await sleep(200);
t.check("the explainer gives the correction factor converted (54 mg/dL -> 3 mmol/L)", /\(3 mmol\/L per unit\)/.test(await content()), (await content()).match(/correction factor \([^)]*\)/)?.[0]);
if (SHOTS) await dev.shot(`${SHOTS}/aiog-units-now-${sfx}.png`);

t.section("DISPLAY ONLY");
const st = await localState(dev);
t.check("Settings unit still mg/dL; target and factor untouched", st.settings.units === "mgdl" && st.settings.isf === 54 && st.settings.target === 110, JSON.stringify({ u: st.settings.units, isf: st.settings.isf, t: st.settings.target }));
await dev.click("#aiog-close"); await sleep(300);
t.check("the Calculator's glucose box still in mg/dL", await dev.eval(`/mg\\/dL/.test(document.body.textContent) `));
await dev.click(".active-panel"); await sleep(400);
t.check("reopened: the sheet remembers mmol/L", (await pressed()) === "mmol");
await dev.click('[data-aiog-units="mgdl"]'); await sleep(400);
t.check("and back to mg/dL", (await pressed()) === "mgdl" && !/mmol\/L/.test(await content()), (await content()).slice(0, 200));
t.check("no JS errors", dev.errors.length === 0, JSON.stringify(dev.errors));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
