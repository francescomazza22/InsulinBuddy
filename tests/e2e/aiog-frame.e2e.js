// 2.129.0: the Active insulin & carbs sheet has one frame for Now, Today and Glucose: three figures, a row of controls, one
// chart, its key, one sentence and a folded "How this is worked out". The slots sit in the same place on every tab, so
// switching never makes the sheet jump. Env: AF_WIDTH (default 390), AF_DARK=1, SHOTS=<dir>.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";
import { entriesToGlucoseRows } from "../../js/nightscout.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.AF_WIDTH || 390), DARK = process.env.AF_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });

// 20 days of readings (as in forecast.e2e): lunch 60 g / 6 u pushes glucose to ~210 and back. Today's lunch was 70 min ago.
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
be.glucose = entriesToGlucoseRows(entries, "user-1");
be.ns.entries = entries.filter(e => e.date > nowMs - 24 * 3600000);
const history = lunches.map((ts, i) => meal("lunch" + i, ts, { totalCarbs: 60, mealDose: 6, ratioValue: 10 }));
const midnight = new Date(nowMs); midnight.setHours(0, 0, 0, 0);
const todayCarbs = history.filter(e => e.ts >= midnight.getTime()).reduce((s, e) => s + e.totalCarbs, 0);
be.row = { user_id: "user-1", data: stateBlob({ history, settings: { units: "mgdl", isf: 50, target: 110, nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456" } }), updated_at: be.stamp() };

const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
const content = () => dev.text("#aiog-content");
// each slot's top (from the top of the tab's content) and height
const slots = () => dev.eval(`JSON.stringify((() => { const top = document.getElementById("aiog-content").getBoundingClientRect().top; return ["aiog-tiles", "aiog-controls", "aiog-chart", "aiog-legend", "aiog-say"].map(c => { const r = document.querySelector("#aiog-content ." + c)?.getBoundingClientRect(); return r ? [Math.round(r.top - top), Math.round(r.height)] : null; }); })())`).then(JSON.parse);
const whole = () => dev.eval(`[...document.querySelectorAll("#aiog-content .aiog-tile > div")].every(e => e.scrollWidth <= e.clientWidth + 1)`);
const tab = async k => { await dev.click(`#aiog-tabs [data-tab="${k}"]`); await sleep(600); };

t.section(`NOW (${W}px${DARK ? ", dark" : ""})`);
await dev.click(".active-panel"); await sleep(400);
await dev.waitFor(`/usually between/.test(document.getElementById("aiog-content").textContent)`, 60000, 300);
let txt = await content();
t.check("main figure: the likely range by a time, in mg/dL", /Likely by .+?\d+–\d+ mg\/dL/.test(txt), txt.slice(0, 200));
t.check("side figures: insulin and carbs on board with units", /Insulin on board\s*[\d.]+ u/.test(txt) && /Carbs on board\s*\d+ g/.test(txt), txt.slice(0, 300));
t.check("tug of war bar: insulin down, carbs up", await dev.eval(`!!document.querySelector(".aiog-tug .aiog-tug__ins") && /Insulin −\\d+ mg\\/dL/.test(document.querySelector(".aiog-tug").textContent) && /Carbs \\+\\d+ mg\\/dL/.test(document.querySelector(".aiog-tug").textContent)`), await dev.eval(`document.querySelector(".aiog-tug")?.textContent`));
t.check("one chart: the likely range band and its middle line, readings coloured by range", await dev.eval(`document.querySelectorAll("#aiog-content svg:not(svg svg)").length === 1 && !!document.querySelector("#aiog-content path.glu-band") && !!document.querySelector('#aiog-content path[stroke="url(#aiogNowGluZones)"]')`));
t.check("no old 'Still on board' chart or headings", !/Still on board\b(?!:)/.test(txt.split("How this is worked out")[0]) && await dev.eval(`!document.querySelector("#aiog-content .aiog-head, #aiog-content .onboard-net")`));
t.check("one sentence under the chart", /By .+, if you don.t eat or dose again: usually between \d+ and \d+ mg\/dL, middle about \d+\./.test(await dev.text("#aiog-content .aiog-say")), await dev.text("#aiog-content .aiog-say"));
t.check("explanation folded by default", await dev.eval(`!document.querySelector("#aiog-content details.aiog-how").open`));
const nowSlots = await slots(), nowSay = await dev.text("#aiog-content .aiog-say");
t.check("every figure shows whole, unit included", await whole());
await dev.eval(`document.querySelector("#aiog-content details.aiog-how > summary").click()`); await sleep(200);
txt = await dev.text("#aiog-content .aiog-how");
t.check("opened: still on board, method, track record and 'not dosing advice'", /Still on board: [\d.]+ u insulin/.test(txt) && /most similar moments/.test(txt) && /Checked on \d+ moments/.test(txt) && /not dosing advice/.test(txt), txt.slice(0, 400));
if (SHOTS) await dev.shot(`${SHOTS}/aiog-now-${sfx}.png`);
await dev.eval(`document.querySelector("#aiog-content details.aiog-how > summary").click()`); await sleep(100);

t.section("TODAY");
await tab("today");
txt = await content();
t.check("figures: carbs today, insulin today, basal", new RegExp(`Carbs today\\s*${todayCarbs} g`).test(txt) && /Insulin today\s*[\d.]+ u/.test(txt) && /Basal today\s*Not logged/.test(txt), txt.slice(0, 300));
t.check("two panels on their own scales: insulin (u) on top, carbs (g) below", await dev.eval(`(() => { const i = document.querySelector("#aiog-content path.today-iob"), c = document.querySelector("#aiog-content path.today-cob"); return !!i && !!c && i.getBBox().y < c.getBBox().y; })()`));
t.check("scale labels carry units", await dev.eval(`[...document.querySelectorAll("#aiog-content svg text")].some(x => / u$/.test(x.textContent)) && [...document.querySelectorAll("#aiog-content svg text")].some(x => / g$/.test(x.textContent))`));
t.check("sentence gives the peaks", /Insulin peaked at [\d.]+ u on board around .+carbs at \d+ g around/.test(await dev.text("#aiog-content .aiog-say")), await dev.text("#aiog-content .aiog-say"));
const todaySlots = await slots();
t.check("every figure shows whole, unit included", await whole());
if (SHOTS) await dev.shot(`${SHOTS}/aiog-today-${sfx}.png`);

t.section("GLUCOSE");
await tab("glucose");
await dev.waitFor(`!!document.querySelector("#aiog-content .aiog-tile--big")`, 20000, 300);
txt = await content();
const last = entries[entries.length - 1].sgv;
t.check("main figure: the latest reading, coloured by range", new RegExp(`Now, .+?${last}`).test(txt) && await dev.eval(`/aiog-tile--(in-range|high|low)/.test(document.querySelector("#aiog-content .aiog-tile--big").className)`), txt.slice(0, 200));
t.check("no big banner any more", await dev.eval(`!document.querySelector("#aiog-content .glucose-banner")`));
t.check("average and time in range for the window", /Average, 6 h\s*\d+ mg\/dL/.test(txt) && /In range, 6 h\s*\d+ %/.test(txt), txt.slice(0, 300));
t.check("only one chart (no second Observed vs expected chart)", await dev.eval(`document.querySelectorAll("#aiog-content svg:not(svg svg)").length === 1`) && !/Observed vs expected/.test(txt));
t.check("Expected off by default", await dev.eval(`!document.querySelector("#aiog-content path.glu-expected") && document.querySelector("[data-aiog-expected]")?.getAttribute("aria-pressed") === "false"`));
const glucoseSlots = await slots();
t.check("every figure shows whole, unit included", await whole());
// 2.160.0: the graph carries on into the likely next 2 hours, with the same range and words as Now
await dev.waitFor(`!!document.querySelector("#aiog-content .aiog-glu path.glu-band")`, 30000, 300);
const saysNow = nowSay.match(/between (\d+) and (\d+)/), sayGlu = await dev.text("#aiog-content .aiog-say");
t.check("the graph runs on with the likely range, same as on Now", !!saysNow && sayGlu.includes(saysNow[0]) && (await dev.text(".aiog-likely-label")) === `${saysNow[1]}\u2013${saysNow[2]}`, `${nowSay} | ${sayGlu}`);
t.check("the line meets the band where the latest reading is", await dev.eval(`(() => { const n = document.querySelector(".aiog-nowline"), d = document.querySelector(".aiog-latest"); return Math.abs(n.getAttribute("x1") - d.getAttribute("cx")) < 0.2; })()`));
{
  const p = await dev.eval(`(() => { const s = document.querySelector(".aiog-glu"), b = s.getBoundingClientRect(); return { x: b.right - 18, y: b.top + b.height / 2 }; })()`);
  const isM = await dev.eval(`document.documentElement.dataset.input === "mouse"`);
  const tap = async () => { if (isM) return dev.cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...p }); for (const type of ["touchStart", "touchEnd"]) await dev.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchStart" ? [{ x: Math.round(p.x), y: Math.round(p.y) }] : [] }); };
  await tap(); await sleep(300);
  const v = await dev.eval(`document.querySelector(".aiog-tile--big").innerText.replace(/\\s+/g, " ")`);
  t.check("reading past now gives the likely range, not a reading", new RegExp(`likely ${saysNow[1]}\u2013${saysNow[2]} mg/dL`).test(v), v);
  t.check("and it shows whole", await whole());
  if (SHOTS) await dev.shot(`${SHOTS}/aiog-ahead-${sfx}.png`);
  if (isM) await dev.cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 }); else await tap();
  await sleep(300);
}
if (SHOTS) await dev.shot(`${SHOTS}/aiog-glucose-likely-${sfx}.png`);
await dev.click("[data-aiog-expected]"); await sleep(300);
t.check("Expected on: dashed line on the same chart, named in the key", await dev.eval(`!!document.querySelector("#aiog-content path.glu-expected") && document.querySelectorAll("#aiog-content svg:not(svg svg)").length === 1`) && /Expected from insulin alone/.test(await content()));
t.check("the sentence compares with the insulin alone", /where the logged insulin alone would have you/.test(await dev.text("#aiog-content .aiog-say")));
if (SHOTS) await dev.shot(`${SHOTS}/aiog-glucose-${sfx}.png`);
await dev.click('#aiog-content .glucose-range-btn[data-hours="3"]'); await sleep(500);
t.check("window picker: 3 h, figures follow, Expected kept on", /Average, 3 h/.test(await content()) && await dev.eval(`!!document.querySelector("#aiog-content path.glu-expected")`));

t.section("SAME FRAME ON EVERY TAB");
const same = (a, b) => a.every((s, i) => s && b[i] && Math.abs(s[0] - b[i][0]) <= 1 && (i === 4 || Math.abs(s[1] - b[i][1]) <= 1));
t.check("figures, controls, chart, key and sentence start at the same height on Now, Today and Glucose", same(nowSlots, todaySlots) && same(nowSlots, glucoseSlots), JSON.stringify({ nowSlots, todaySlots, glucoseSlots }));
t.check("unit chip sits in the header", await dev.eval(`!!document.querySelector(".sheet-head .aiog-unit-chip") && !document.querySelector(".aiog-units")`));
t.check("nothing wider than the sheet", await dev.eval(`(() => { const s = document.querySelector(".sheet"); return [...s.querySelectorAll("#aiog-content *")].every(e => e.getBoundingClientRect().right <= s.getBoundingClientRect().right + 1); })()`));
t.check("no JS errors", dev.errors.length === 0, JSON.stringify(dev.errors));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
