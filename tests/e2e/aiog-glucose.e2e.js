// 2.159.0: the Glucose tab of Active insulin & carbs, redrawn like the Day graph: line coloured by range, highs and lows
// filled, values read by sliding, a chart that fills the sheet, no made-up gap figure, and the details card in the sheet's unit.
// Env: AG_WIDTH (default 395), AG_HEIGHT (859), AG_DARK=1, SHOTS=<dir>.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";
import { entriesToGlucoseRows } from "../../js/nightscout.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker(), sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.AG_WIDTH || 395), HT = Number(process.env.AG_HEIGHT || 859), DARK = process.env.AG_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const MIN = 60000, HOUR = 3600000, now = Math.floor(Date.now() / MIN) * MIN;
// hours before now -> mg/dL (made-up)
const K = [[24, 120], [6.2, 235], [5.9, 246], [5.4, 190], [5, 150], [4.7, 95], [4, 88], [3.75, 62], [3.6, 66], [3.2, 100], [2.4, 118], [2, 104], [1.6, 133], [1, 82], [0.8, 84], [0.5, 125], [0, 171]];
const glu = at => { const h = (now - at) / HOUR, i = K.findIndex(k => k[0] <= h), b = K[i], a = K[i - 1] || b; return Math.round(a === b ? b[1] : a[1] + (b[1] - a[1]) * (a[0] - h) / (a[0] - b[0])); };
const entries = [];
for (let at = now - 24 * HOUR; at <= now - MIN; at += 2 * MIN) { const h = (now - at) / HOUR; if (h < 3 && h > 2.3) continue; entries.push({ sgv: glu(at), date: at, direction: "FortyFiveUp" }); }
be.glucose = entriesToGlucoseRows(entries, "user-1"); be.ns.entries = entries;
const history = [
  { id: "act1", ts: now - 5.9 * HOUR, entryType: "activity", activityType: "walk", durationMin: 60, intensity: "moderate", totalCarbs: 0, totalKcal: 0, mealDose: 0, correctionDose: 0, items: [] },
  meal("dinner1", now - 2.25 * HOUR, { mealType: "dinner", totalCarbs: 80, mealDose: 9, ratioValue: 9 })
];
be.row = { user_id: "user-1", data: stateBlob({ history, settings: { units: "mgdl", isf: 50, target: 110, nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456" } }), updated_at: be.stamp() };
const dev = await openDevice(app, { width: W, height: HT, mobile: W < 700, dark: DARK, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
await dev.click(".active-panel"); await sleep(500);
await dev.click('#aiog-tabs [data-tab="glucose"]');
await dev.waitFor(`document.querySelectorAll("#aiog-content .aiog-mark").length === 2`, 20000, 200); await sleep(500);
const mouse = await dev.eval(`document.documentElement.dataset.input === "mouse"`);
const big = () => dev.eval(`document.querySelector("#aiog-content .aiog-tile--big").innerText.replace(/\\s+/g, " ").trim()`);
const legend = () => dev.eval(`document.querySelector("#aiog-content .aiog-legend").innerText.replace(/\\s+/g, " ").trim()`);

t.section(`LOOK (${W}x${HT}${DARK ? ", dark" : ""})`);
if (SHOTS) await dev.shot(`${SHOTS}/ag-rest-${sfx}.png`);
const g = await dev.eval(`(() => { const all = s => [...document.querySelectorAll("#aiog-content .aiog-chart " + s)], n = (e, a) => +e.getAttribute(a); const ys = all(".glu-tick, .day-lim").map(e => n(e, "y")).sort((a, b) => a - b), sheet = document.querySelector(".sheet--aiog").getBoundingClientRect(), how = document.querySelector(".aiog-how").getBoundingClientRect(), c = document.querySelector(".aiog-chart").getBoundingClientRect(), svg = document.querySelector(".aiog-chart > svg").getBoundingClientRect();
  return { stroke: (all(".glu-line")[0] || { getAttribute() {} }).getAttribute("stroke"), hi: !!all(".day-area--hi").length, ends: all(".day-end-label:not(.aiog-likely-label)").map(e => e.textContent), minGap: Math.min(...ys.slice(1).map((y, i) => y - ys[i])), dots: all(".day-dot").length, gaps: all(".day-gap").length, empty: Math.round(sheet.bottom - how.bottom), chart: Math.round(c.height), fits: svg.height <= c.height + 1 }; })()`);
t.check("line coloured by range, highs filled in", g.stroke === "url(#aiogGluZones)" && g.hi, JSON.stringify(g));
t.check("highest and lowest of the window on the line", g.ends.length === 2 && g.ends[1] === "62", g.ends.join());
t.check("numbers up the side are well apart", g.minGap >= 16, String(g.minGap));
t.check("the meal has a dot on the line; the stretch with no readings is shaded", g.dots === 1 && g.gaps === 1, JSON.stringify(g));
if (W < 700 && HT >= 800) t.check("no big empty space under the panel, and nothing pushed off it", g.empty >= 0 && g.empty <= 70, `${g.empty}px free, chart ${g.chart}`);
t.check("drawing fits its slot", g.fits);
t.check("no boxes or outlines around the figures and time buttons", await dev.eval(`[...document.querySelectorAll("#aiog-content .aiog-tile, #aiog-content .aiog-pill:not(.is-active)")].every(e => { const c = getComputedStyle(e); return c.backgroundImage === "none" && /, 0\\)$|transparent/.test(c.backgroundColor) && c.boxShadow === "none" && c.borderLeftWidth === "0px"; })`));
t.check("key: how the window split", /^Low \d+% In range \d+% High \d+%/.test(await legend()) && /No readings/.test(await legend()), await legend());
t.check("main figure says how fast it's moving", /^Now, .+ \d+ . mg\/dL Up \d+ mg\/dL in 30 min$/.test(await big()), await big());
await dev.click("[data-aiog-expected]"); await sleep(300);   // 2.160.0: the comparison shows with Expected on
const say = await dev.text("#aiog-content .aiog-say");
await dev.click("[data-aiog-expected]"); await sleep(300);
t.check("no made-up figure when the comparison has hit its floor", /Well above/.test(say) && !/\d/.test(say), say);

t.section("READING VALUES");
const at = f => dev.eval(`(() => { const s = document.querySelector(".aiog-chart > svg"), b = s.getBoundingClientRect(), W = +s.getAttribute("viewBox").split(" ")[2], k = b.width / W; return { x: b.left + (32 + (W - 48) * ${f}) * k, y: b.top + b.height * 0.6 }; })()`);
const rest = await big(), a = await at(0.3), b = await at(0.12);
const touch = (type, p) => dev.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: Math.round(p.x), y: Math.round(p.y) }] : [] });
const mv = p => dev.cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x, y: p.y, pointerType: "mouse" });
if (mouse) await mv(a); else { await touch("touchStart", a); await touch("touchMove", { x: a.x - 14, y: a.y }); await touch("touchMove", { x: a.x, y: a.y }); }
await sleep(150); const one = await big();
if (mouse) await mv(b); else for (let i = 1; i <= 6; i++) { await touch("touchMove", { x: a.x + (b.x - a.x) * i / 6, y: a.y }); await sleep(16); }
await sleep(150); const two = await big();
t.check("sliding (or pointing) turns the main figure into the glucose there", one !== rest && two !== one && [one, two].every(x => /(in range|high|low) \d+ mg\/dL$/.test(x)), [rest, one, two].join(" | "));
if (SHOTS) await dev.shot(`${SHOTS}/ag-read-${sfx}.png`);
if (!mouse) {
  await touch("touchEnd"); await sleep(400);
  t.check("it stays up when the finger lifts", (await big()) === two, await big());
  await touch("touchStart", b); await touch("touchEnd"); await sleep(400);
} else { await mv({ x: 5, y: 5 }); await sleep(200); }
t.check("tapping there again (or moving away) puts the latest back", (await big()) === rest, await big());
if (!mouse) {
  await touch("touchStart", a); await touch("touchEnd"); await sleep(300);
  t.check("a single tap reads too", (await big()) !== rest, await big());
  await touch("touchStart", a); await touch("touchEnd"); await sleep(300);
  await touch("touchStart", a); for (let i = 1; i <= 6; i++) { await touch("touchMove", { x: a.x, y: a.y - i * 12 }); await sleep(16); } await touch("touchEnd"); await sleep(400);
  t.check("an up or down scroll that starts on the graph reads nothing", (await big()) === rest, await big());
}

t.section("UNIT SWITCH");
await dev.click('[data-aiog-units="mmol"]'); await sleep(500);
await dev.eval(`document.querySelector('.aiog-mark[aria-label*="Dinner"]').dispatchEvent(new MouseEvent("click", { bubbles: true }))`); await sleep(250);
const card = await dev.text("#aiog-content .aiog-ev");
t.check("every figure shows whole in mmol/L too", await dev.eval(`[...document.querySelectorAll("#aiog-content .aiog-tile > div")].every(e => e.scrollWidth <= e.clientWidth + 1)`));
t.check("the details card follows the panel's unit", /mmol\/L/.test(card) && !/mg\/dL/.test(card), card);
if (SHOTS) await dev.shot(`${SHOTS}/ag-card-${sfx}.png`);
await dev.click("[data-aiog-ev-close]"); await sleep(150);
await dev.eval(`document.querySelector(".aiog-chart").scrollIntoView({ block: "center" })`); await sleep(200);
const c2 = await at(0.3);
if (mouse) await mv(c2); else { await touch("touchStart", c2); await touch("touchEnd"); } await sleep(250);
t.check("a value read off the graph does too", /mmol\/L$/.test(await big()), await big());
t.check("no JS errors", dev.errors.length === 0, JSON.stringify(dev.errors));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
