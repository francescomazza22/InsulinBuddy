// Glucose > Day (2.51.0): one day's glucose with meals, corrections, low treatments, basal and activities on top.
// DV_WIDTH (default 390), DV_DARK=1, DV_UNITS=mmol, SHOTS=<dir>.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";
import { entriesToGlucoseRows } from "../../js/nightscout.js";
import { makeActivityEntry } from "../../js/activity.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.DV_WIDTH || 390), dark = process.env.DV_DARK === "1", units = process.env.DV_UNITS || "mgdl";
const MIN = 60000, HOUR = 3600000;
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS });

// Yesterday, fully: breakfast 07:30 then a ride 08:18-08:37, a correction 15:00, a low treated 16:30, lunch 13:00, basal 22:00.
const y = new Date(); y.setDate(y.getDate() - 1); y.setHours(0, 0, 0, 0);
const Y = y.getTime(), at = (h, m = 0) => new Date(y.getFullYear(), y.getMonth(), y.getDate(), h, m).getTime();   // local clock times (yesterday may be a clock-change day)
const history = [
  meal("bk", at(7, 30), { mealType: "breakfast", totalCarbs: 45, mealDose: 4.5, items: [{ refType: "food", name: "Porridge", grams: 60, carbs: 30 }, { refType: "food", name: "Banana", grams: 100, carbs: 15 }] }),
  { ...makeActivityEntry({ type: "cycle", minutes: 19, intensity: "moderate", ts: at(8, 18), now: at(8, 40) }), id: "hk-ride", source: "appleHealth", note: "From Apple Health · 82 kcal (intensity estimated)" },
  meal("ln", at(13, 0), { mealType: "lunch", totalCarbs: 60, mealDose: 6 }),
  meal("cr", at(15, 0), { mealType: "correction", totalCarbs: 0, mealDose: 0, correctionDose: 1.5, items: [] }),
  meal("lo", at(16, 30), { mealType: "snack", totalCarbs: 15, mealDose: 0, noInsulin: true, items: [{ refType: "food", name: "Juice", grams: 150, carbs: 15 }] }),
  { id: "bs", ts: at(22, 0), entryType: "basal", mealType: "basal", basalDose: 12, basalSlot: "pm", items: [], totalCarbs: 0, mealDose: 0, correctionDose: 0 },
  meal("today", Date.now() - 2 * HOUR, { mealType: "lunch", totalCarbs: 30, mealDose: 3 })
].sort((a, b) => b.ts - a.ts);
const entries = [];
for (let t0 = Math.floor((Y - HOUR) / (5 * MIN)) * 5 * MIN; t0 < Date.now(); t0 += 5 * MIN) {
  const h = (t0 - Y) / HOUR;
  const v = h < 7.5 ? 120 : h < 9 ? 120 + (h - 7.5) * 30 : h < 11 ? 165 - (h - 9) * 40 : h < 15 ? 150 : h < 16.5 ? 150 - (h - 15) * 60 : h < 17.5 ? 60 + (h - 16.5) * 50 : 125;
  if (h > 2 && h < 2.5) continue;   // a sensor gap
  entries.push({ sgv: Math.round(v), date: t0, direction: "Flat" });
}
be.glucose = entriesToGlucoseRows(entries, "user-1");
be.row = { user_id: "user-1", data: stateBlob({ history, settings: { units, nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456" } }), updated_at: be.stamp() };

const dev = await openDevice(app, { width: W, height: 1000, mobile: W < 1000, dark, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2000 });
await dev.tab("history"); await dev.click('[data-seg="glucose"]'); await sleep(300);
await dev.click('[data-glview="day"]');
await dev.waitFor(`!!document.querySelector(".day-chart")`, 30000, 200);

t.section(`GLUCOSE > DAY (${W}px${dark ? ", dark" : ""}, ${units})`);
t.check("opens on today", (await dev.text(".day-nav__label")) === "Today");
t.check("the 7/14/30/90-day switch is hidden in this view", await dev.eval(`document.getElementById("glucose-range-segmented").hidden`));
t.check("next day is disabled on today", await dev.eval(`document.querySelector('[data-dayshift="1"]').disabled`));
t.check("today's lunch is on the chart", (await dev.eval(`document.querySelectorAll(".day-mark").length`)) === 1);

await dev.click('[data-dayshift="-1"]');
await dev.waitFor(`document.querySelector(".day-nav__label") && document.querySelector(".day-nav__label").textContent === "Yesterday" && !!document.querySelector(".day-chart")`, 10000);
const marks = await dev.eval(`[...document.querySelectorAll(".day-mark")].map(m => m.getAttribute("aria-label"))`);
console.log("  ", JSON.stringify(marks));
t.check("yesterday: 6 icons (breakfast, ride, lunch, correction, low, basal)", marks.length === 6, String(marks.length));
t.check("at the right local times", /^7:30 AM Breakfast/.test(marks[0]) && /^8:18 AM Cycling/.test(marks[1]) && /^10:00 PM Basal/.test(marks[5]), marks.map(m => m.split(":")[0] + ":" + m.split(":")[1].slice(0, 5)).join(", "));
t.check("in time order with what each was", /Breakfast: Porridge, Banana, 45 g carbs, 4.5 u/.test(marks[0]) && /Cycling: 19 min, Moderate/.test(marks[1]) && /Correction: 1.5 u/.test(marks[3]) && /Treated low: Juice, 15 g carbs, no insulin/.test(marks[4]) && /Basal \(evening\): 12 u long-acting/.test(marks[5]), marks.join(" | "));
t.check("the ride is shaded for as long as it lasted", (await dev.eval(`document.querySelectorAll(".day-act-band").length`)) === 1);
const bandW = await dev.eval(`+document.querySelector(".day-act-band").getAttribute("width")`);
const plotW = await dev.eval(`+document.querySelector(".day-chart").getAttribute("viewBox").split(" ")[2] - 48`);
t.check("band width matches 19 minutes of 24 hours", Math.abs(bandW - (plotW * 19 / 1440)) < 0.6, `${bandW} of ${plotW}`);
t.check("icons don't overlap (breakfast and the ride 48 min apart are in different rows)", await dev.eval(`(() => { const c = [...document.querySelectorAll(".day-mark circle:nth-of-type(2)")].map(c => ({ x: +c.getAttribute("cx"), y: +c.getAttribute("cy") })); return c.every((a, i) => c.every((b, j) => i === j || Math.hypot(a.x - b.x, a.y - b.y) >= 20)); })()`));
t.check("the glucose line breaks at the sensor gap", (await dev.eval(`(document.querySelector(".day-chart .glu-line").getAttribute("d").match(/M/g) || []).length`)) === 2);
t.check("the 30-minute gap is joined by one faint dotted line, and the legend says what it means (2.123.0)", await dev.eval(`(() => { const g = document.querySelector(".day-chart .glu-gap"); return !!g && (g.getAttribute("d").match(/M/g) || []).length === 1 && !!g.getAttribute("stroke-dasharray") && /No readings/.test((document.querySelector(".glucose-legend__item--gap") || {}).textContent || ""); })()`));
const stats = await dev.eval(`[...document.querySelectorAll(".glucose-stats .trend-stat-card")].map(c => c.textContent.replace(/\\s+/g, " ").trim())`);
console.log("  ", JSON.stringify(stats));
t.check("totals: carbs and bolus", /^120\s*g\s*Carbs, 12 u bolus$/.test(stats[2]), stats[2]);
t.check("totals: activity and basal", /^19\s*min\s*Activity, 12 u basal$/.test(stats[3]), stats[3]);
t.check("in range figure with its range", /^\d+\s*%\s*In range \(70–180 mg\/dL|3\.9–10 mmol\/L\)/.test(stats[0]), stats[0]);
const rows = await dev.eval(`[...document.querySelectorAll(".day-ev")].map(r => r.textContent.replace(/\\s+/g, " ").trim())`);
t.check("the list has a row per event", rows.length === 6, String(rows.length));
t.check("meal rows say the glucose at the time, with its unit", new RegExp(`, glucose ${units === "mmol" ? "\\d+(\\.\\d)? mmol/L" : "\\d+ mg/dL"}$`).test(rows[0]), rows[0]);
await dev.eval(`document.querySelectorAll(".day-mark")[4].dispatchEvent(new MouseEvent("click", { bubbles: true }))`); await sleep(300);
t.check("tapping an icon picks out its row", await dev.eval(`document.querySelector(".day-ev.is-hl") && document.querySelector(".day-ev.is-hl").dataset.dayrow === "4"`));
if (SHOTS) { await dev.eval(`window.scrollTo(0, 0)`); await dev.eval(`document.querySelector(".day-nav").scrollIntoView({ block: "start" })`); await sleep(300); await dev.shot(`${SHOTS}/day-${units}-${W}${dark ? "-dark" : ""}.png`); }
t.section("2.156.0: easier to read");
const rd = await dev.eval(`(() => { const all = s => [...document.querySelectorAll(".day-chart " + s)], n = (e, a) => +e.getAttribute(a); const ys = all(".glu-tick, .day-lim").map(e => n(e, "y")).sort((a, b) => a - b);
  const hrs = all(".glu-hour").map(e => e.getBoundingClientRect()), box = document.querySelector(".day-chart").getBoundingClientRect(), ends = all(".day-end-label").map(e => ({ t: e.textContent, r: e.getBoundingClientRect() }));
  return { dots: all(".day-dot").length, guideEnds: all(".day-guide").map(g => n(g, "y2")), dotYs: all(".day-dot").map(c => n(c, "cy")), base: Math.max(...all(".day-gap, .day-act-band").map(g => n(g, "y") + n(g, "height"))), minGap: Math.min(...ys.slice(1).map((y, i) => y - ys[i])),
    ends: ends.map(e => e.t), endsIn: ends.every(e => e.r.left >= box.left && e.r.right <= box.right && e.r.bottom <= box.bottom), hrsIn: hrs.every(r => r.left >= box.left - 1 && r.right <= box.right + 1), stroke: document.querySelector(".day-chart .glu-line").getAttribute("stroke"),
    stops: ["zone-hi", "zone-in", "zone-lo"].map(c => getComputedStyle(document.querySelector("." + c)).stopColor) }; })()`);
t.check("each logged moment has a dot on the line, and its guide stops there", rd.dots === 5 && rd.dotYs.every(y => rd.guideEnds.includes(y)), JSON.stringify(rd));
t.check("numbers up the side are well apart", rd.minGap >= 16, String(rd.minGap));
t.check("the highest and lowest are written on the line, inside the graph", rd.ends.join() === (units === "mmol" ? "9.2,3.3" : "165,60") && rd.endsIn, rd.ends.join());
t.check("the hours fit inside the graph", rd.hrsIn);
t.check("the line has three different colours for high, in range and low", rd.stroke === "url(#dayGluZones)" && new Set(rd.stops).size === 3, rd.stops.join());
const spot = await dev.eval(`(() => { document.querySelector(".day-chart").scrollIntoView({ block: "center" }); const g = document.querySelector(".day-chart"), b = g.getBoundingClientRect(), W = +g.getAttribute("viewBox").split(" ")[2], k = b.width / W; return { x: b.left + (32 + (W - 48) * 12 / 24) * k, y: b.bottom - 90 * k }; })()`);
await sleep(200);
const mouseMode = await dev.eval(`document.documentElement.dataset.input === "mouse"`);
const press = async (x, y) => { if (mouseMode) return dev.cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, pointerType: "mouse" }); for (const type of ["mousePressed", "mouseReleased"]) await dev.cdp.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); };
await press(spot.x, spot.y); await sleep(250);
const readHead = () => dev.eval(`document.querySelector(".day-read").innerText.replace(/\\s+/g, " ").trim()`);
const said = await readHead();
t.check("tapping (or pointing at) noon says the time and glucose there", (units === "mmol" ? /^8\.3 mmol\/L (12:0\d PM|11:5\d AM), in range$/ : /^150 mg\/dL (12:0\d PM|11:5\d AM), in range$/).test(said), said);
if (SHOTS) await dev.shot(`${SHOTS}/read-${units}-${W}${dark ? "-dark" : ""}.png`);
if (mouseMode) await press(5, 5); else await press(spot.x, spot.y);
await sleep(250);
t.check("and again (or moving away) puts it back", /Lowest to highest$/.test(await readHead()) && !(await dev.eval(`!!document.querySelector(".day-cursor")`)), await dev.text(".day-chart-sub"));

t.section("2.155.0: title, legend, clock, coming back to the app");
const dayLook = () => dev.eval(`(() => { const q = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)]; const hex = c => { const m = c.match(/\\d+/g); return m ? "#" + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, "0")).join("").toUpperCase() : c; };
  return { title: (q(".day-chart-title") || {}).textContent || "", sub: (q(".day-chart-sub") || {}).textContent || "",
    legend: all(".glucose-legend__item:not(.glucose-legend__item--gap)").map(x => x.textContent.trim() + " " + hex(getComputedStyle(x.querySelector(".day-legend__dot")).backgroundColor)),
    marks: [...new Set(all(".day-mark circle:nth-of-type(2)").map(c => c.getAttribute("fill").toUpperCase()))],
    hours: all(".day-chart .glu-hour").map(x => x.textContent), top: Math.min(...all(".day-chart .glu-grid").map(l => +l.getAttribute("x1"))) === Math.max(...all(".day-chart .glu-grid").map(l => +l.getAttribute("x1"))),
    sizes: all(".day-chart text").map(x => +x.getAttribute("font-size")), warn: all(".trend-stat-card--warn").map(c => getComputedStyle(c.querySelector(".trend-stat-card__value")).color === getComputedStyle(c.querySelector(".trend-stat-card__icon")).color),
    radius: all(".day-ev:not(.is-hl)").map(r => getComputedStyle(r).borderTopLeftRadius) }; })()`);
const longDay = ts => dev.eval(`(() => { const d = new Date(${ts}); return d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }); })()`);
let lk = await dayLook();
t.check("the graph has a title with the day", lk.title === await longDay(Y), lk.title);
t.check("the day's lowest and highest are under the title with their unit, and every gridline runs full width", new RegExp(units === "mmol" ? "mmol/L" : "mg/dL").test(await readHead()) && lk.top, lk.sub);
const pcts = lk.legend.map(l => l.replace(/ #\w+$/, ""));
t.check("the key says how the day split, and its dots are the line's colours", pcts.join() === "Low 1%,In range 99%,High 0%" && new Set(lk.legend.map(l => l.split(" ").pop())).size === 3, lk.legend.join());
await dev.eval(`document.querySelectorAll(".day-mark")[2].dispatchEvent(new MouseEvent("click", { bubbles: true }))`); await sleep(200);
t.check("an icon says what was logged and the glucose then", new RegExp("^" + (units === "mmol" ? "8\\.3 mmol/L" : "150 mg/dL") + " 1:00 PM Lunch, 60 g, 6 u$").test(await readHead()), await readHead());
t.check("chart text is at least 11", Math.min(...lk.sizes) >= 11, String(Math.min(...lk.sizes)));
t.check("lines between rows are straight", lk.radius.every(r => r === "0px"), lk.radius.join());
t.check("12-hour clock: hours say AM and PM", lk.hours[0] === "12 AM" && lk.hours[2] === "12 PM", lk.hours.join());
await dev.eval(`(() => { const c = document.createElement("div"); c.className = "trend-stat-card trend-stat-card--warn trend-stat-card--tinted tint--green"; c.innerHTML = '<span class="trend-stat-card__icon"></span><div class="trend-stat-card__value">60</div>'; document.querySelector(".glucose-stats").append(c); })()`);
lk = await dayLook();
t.check("a tile that needs a look has its number in the same amber as its icon", lk.warn.length > 0 && lk.warn.every(Boolean), JSON.stringify(lk.warn));
await dev.cdp.send("Emulation.setLocaleOverride", { locale: "en-GB" });
await dev.click('[data-dayshift="-1"]'); await sleep(500); await dev.click('[data-dayshift="1"]'); await sleep(700);
lk = await dayLook();
t.check("24-hour clock: the chart uses the same clock as the list", lk.hours.join() === "00:00,06:00,12:00,18:00,24:00", lk.hours.join());
if (SHOTS) { await dev.eval(`document.querySelector(".day-nav").scrollIntoView({ block: "start" })`); await sleep(300); await dev.shot(`${SHOTS}/day24-${units}-${W}${dark ? "-dark" : ""}.png`); }
await dev.cdp.send("Emulation.setLocaleOverride", {});
await dev.click('[data-dayshift="today"]'); await sleep(700);
await dev.eval(`(() => { const D = Date, add = 86400000; window.__D = D; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + add); } static now() { return D.now() + add; } }; document.dispatchEvent(new Event("visibilitychange")); })()`);
await sleep(1200);
lk = await dayLook();
t.check("left open past midnight on Today, coming back shows the new day", lk.title === await longDay(Date.now() + 86400000) && (await dev.text(".day-nav__label")) === "Today", lk.title);
await dev.click('[data-dayshift="-1"]'); await sleep(700);
await dev.eval(`document.dispatchEvent(new Event("visibilitychange"))`); await sleep(700);
t.check("a day picked by hand stays put on coming back", (await dev.text(".day-nav__label")) === "Yesterday");
await dev.eval(`(() => { window.Date = window.__D; })()`);
await dev.eval(`document.dispatchEvent(new Event("visibilitychange"))`); await sleep(700);
await dev.eval(`document.querySelector('[data-dayshift="-1"]').click()`); await sleep(700);

await dev.click('[data-dayshift="today"]');
await dev.waitFor(`document.querySelector(".day-nav__label").textContent === "Today"`, 8000).then(() => t.check("Today jumps back", true), () => t.check("Today jumps back", false));
t.section("SWIPE between days (real touch events)");
await dev.cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
const label = () => dev.text(".day-nav__label");
const centre = await dev.eval(`(() => { const r = document.querySelector(".day-chart").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: Math.round(r.width) }; })()`);
const chartCentre = () => dev.eval(`(() => { const r = document.querySelector(".day-chart").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + Math.min(r.height / 2, 120)), w: Math.round(r.width) }; })()`);
async function swipe(dx, dy = 0, steps = 8, stepMs = 16) {
  const p = (x, y) => [{ x: Math.round(x), y: Math.round(y) }];
  Object.assign(centre, await chartCentre());   // a day with fewer icons has a shorter chart: aim at where it is now
  await dev.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: p(centre.x, centre.y) });
  for (let i = 1; i <= steps; i++) { await dev.cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: p(centre.x + dx * i / steps, centre.y + dy * i / steps) }); await sleep(stepMs); }
  await dev.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(700);
}
t.check("starts on Today", (await label()) === "Today");
{
  await dev.click('[data-dayshift="-1"]'); await sleep(700);
  const c = await chartCentre(), p = x => [{ x: Math.round(x), y: c.y }], scr = await dev.eval("window.scrollY");
  await dev.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: p(c.x) }); await sleep(400);
  const a = await readHead(); await dev.cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: p(c.x + c.w * 0.3) }); await sleep(80);
  const b = await readHead(); await dev.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(500);
  t.check("hold, then slide: the figure follows the finger and the day stays", a !== b && /(in range|low|high)$/.test(a) && /(in range|low|high)$/.test(b) && (await label()) === "Yesterday" && (await dev.eval("window.scrollY")) === scr, `${a} -> ${b}`);
  t.check("the value stays up when the finger lifts", (await readHead()) === b, await readHead());
  await dev.click('[data-dayshift="1"]'); await sleep(700);
}
await swipe(-Math.round(centre.w * 0.6));
t.check("swiping left on today stays on today (no future days)", (await label()) === "Today");
t.check("and springs back into place", (await dev.eval(`document.querySelector(".day-swipe").style.transform`)) === "");
await swipe(Math.round(centre.w * 0.5), 0, 12, 40);
t.check("a slow drag right past a quarter goes to the day before", (await label()) === "Yesterday", await label());
await swipe(Math.round(centre.w * 0.2), 0, 3, 0);   // shorter than the 25% drag distance: only counts as a flick
const twoBack = await label();
t.check("a short quick flick right goes back another day", twoBack !== "Yesterday" && twoBack !== "Today", twoBack);
await swipe(-Math.round(centre.w * 0.2), 0, 3, 0);
t.check("a flick left comes forward a day", (await label()) === "Yesterday", await label());
await swipe(25, 0, 10, 20);
t.check("a small slow drag changes nothing", (await label()) === "Yesterday");
await swipe(30, 200, 8, 20);
t.check("a mostly up-and-down move is a scroll, not a swipe", (await label()) === "Yesterday");
t.check("yesterday's 6 icons are there after swiping", (await dev.eval(`document.querySelectorAll(".day-mark").length`)) === 6);
t.check("the swipe hint shows on a touch screen", await dev.eval(`getComputedStyle(document.querySelector(".day-swipe-hint")).display !== "none"`) || W >= 1000);
await dev.cdp.send("Emulation.setTouchEmulationEnabled", { enabled: false });

t.section("ARROW KEYS between days");
await dev.eval(`document.body.focus()`);
await dev.cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
await dev.cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
await sleep(600);
t.check("right arrow: the next day", (await label()) === "Today", await label());
await dev.cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 });
await dev.cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 });
await sleep(600);
t.check("left arrow: the day before", (await label()) === "Yesterday", await label());

await dev.click('[data-glview="pattern"]'); await sleep(500);
t.check("leaving the Day view shows the range switch again", !(await dev.eval(`document.getElementById("glucose-range-segmented").hidden`)));
t.check("no page-wide horizontal scroll", await dev.eval(`document.documentElement.scrollWidth <= window.innerWidth + 1`));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
