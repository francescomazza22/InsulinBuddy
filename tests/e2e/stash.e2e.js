// 2.101.0: Next prescription — when to ask for needles, pens and sensors to keep a 3-month stash.
// Env: ST_WIDTH (default 390), ST_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.ST_WIDTH || 390), DARK = process.env.ST_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const now = Date.now(), H = 3600000, D = 24 * H;
const iso = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
// 14 days of log: 4 meals of 5u and 2 basal doses a day = 6 injections, 20u bolus a day
const history = [];
for (let d = 14; d >= 1; d--) {
  const t0 = now - d * D;
  for (let k = 0; k < 4; k++) history.push({ id: `h-${t0 + k * H}`, ts: t0 + k * H, mealType: "lunch", items: [], totalCarbs: 40, mealDose: 5, correctionDose: 0, noInsulin: false });
  for (const k of [6, 18]) history.push({ id: `b-${t0 + k * H}`, ts: t0 + k * H, entryType: "basal", mealType: "basal", basalDose: 8, basalSlot: k < 12 ? "am" : "pm", items: [], totalCarbs: 0, mealDose: 0, correctionDose: 0, noInsulin: false });
}
const sensor = { enabled: true, type: "libre3", wearDays: 15, graceHours: 0, startedAt: now - 5 * D };   // 10 days left
const boxes = [];
for (let i = 0; i < 14; i++) boxes.push({ id: `nd${i}`, place: "london", item: "needles", count: 100, expiry: i < 12 ? iso(now + (400 + i * 30) * D) : null, addedAt: now - 20 * D });
boxes.push({ id: "s3", place: "london", item: "sensors", insulin: "libre3", count: 8, expiry: null, addedAt: now - 20 * D });
boxes.push({ id: "s2", place: "london", item: "sensors", insulin: "libre2", count: 1, expiry: null, addedAt: now - 20 * D });
boxes.push({ id: "bp", place: "london", item: "bolusPen", count: 4, expiry: iso(now + 300 * D), addedAt: now - 20 * D });   // 4 × 15 days: short
const supplies = { enabled: true, countNeedles: false, places: [{ id: "london", name: "London" }, { id: "bologna", name: "Bologna" }, { id: "travel", name: "Travel kit" }],
  active: "london", usedFrom: [{ at: now - 20 * D, place: "london" }], holiday: null, boxes, events: [] };
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ history, settings: { sensor, supplies } }))} }`, wait: 1500 });
const goDosing = async () => { await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(400); };
const details = async on => { await dev.click(on ? "#stash-more" : "#supstash-close"); await sleep(400); };
const rows = () => dev.eval(`[...document.querySelectorAll("#stash-items .stash-item")].map(r => r.innerText.replace(/\\s+/g, " ").trim())`);

t.section(`CALCULATOR (${W}px${DARK ? ", dark" : ""})`);
await dev.tab("calculator"); await sleep(300);
const notice = () => dev.text("#cc-pen-notice");
t.check("bolus pens are short: time to ask, with how many", /Time to ask for a prescription[\s\S]*Ask for \d+ bolus pens/.test(await notice()), await notice());
t.check("needles and sensors aren't due yet", !/needles|sensors/.test((await notice()).match(/Time to ask[^\n]*\n[^\n]*/)[0]), await notice());
if (SHOTS) await dev.shot(`${SHOTS}/stash-notice-${sfx}.png`);

t.section("SETTINGS: Next prescription");
await goDosing();
t.check("summary says it's time", /time to ask for more/.test(await dev.text("#dose-sum-supplies")), await dev.text("#dose-sum-supplies"));
t.check("headline: ask now for bolus pens", /Ask now for \d+ bolus pens/.test(await dev.text("#stash-when")), await dev.text("#stash-when"));
const lanes = () => dev.eval(`[...document.querySelectorAll("#stash-lanes .rx-lane")].map(r => r.innerText.replace(/\\s+/g, " ").trim())`);
const l1 = await lanes();
t.check("a bar per item, the next to ask for first", l1.length === 3 && /^Bolus pens Ask now$/.test(l1[0]) && /^Libre 3s sensors .*\d/.test(l1[1]) && /^Needles .*\d/.test(l1[2]), JSON.stringify(l1));
t.check("bars grow with the wait", await dev.eval(`(() => { const w = [...document.querySelectorAll("#stash-lanes .rx-lane__bar")].map(b => b.getBoundingClientRect().width); return w[0] < w[1] && w[1] < w[2]; })()`));
if (SHOTS) { await dev.eval(`document.getElementById("supply-stash").scrollIntoView({ block: "start" })`); await sleep(300); await dev.shot(`${SHOTS}/stash-line-${sfx}.png`); }
await details(true);
const r1 = await rows();
t.check("three rows: needles, bolus pens, Libre 3s sensors", r1.length === 3 && /^Needles/.test(r1[0]) && /^Bolus pens/.test(r1[1]) && /^Libre 3s sensors/.test(r1[2]), JSON.stringify(r1));
// needles: 1400 at 6 a day = 233 days (7.7 months) → ask in 233 − 91 − 7 = 135 days, for 6 × 91 = 546 → 6 boxes
t.check("needles: 7.7 months is enough, so nothing to ask for until a date", /1400 needles last 7\.7 months/.test(r1[0]) && /Enough/.test(r1[0]) && /No need to ask until .*\d/.test(r1[0]) && !/Ask for|Ask now/.test(r1[0]), r1[0]);
// sensors: 10 days left on the one worn + 8 × 15 = 130 days → in 32 days; the Libre 2s is a backup
t.check("sensors: the one worn counts, the 2s is a backup", /8 Libre 3s sensors last 4\.3 months, plus 1 backup/.test(r1[2]) && /No need to ask until/.test(r1[2]), r1[2]);
t.check("bolus pens: due, amber", /Ask now/.test(r1[1]) && /Ask for \d+ bolus pens/.test(r1[1]) && await dev.eval(`document.querySelectorAll("#stash-items .stash-item")[1].classList.contains("is-due")`), r1[1]);
t.check("each bar has the 3-month line", (await dev.eval(`document.querySelectorAll("#stash-items .stash-gauge__mark").length`)) === 3);
t.check("fields show 3 months and 7 days", (await dev.eval(`[document.getElementById("stash-months").value, document.getElementById("stash-lead").value].join()`)) === "3,7");
await dev.eval(`document.getElementById("supply-stash").scrollIntoView({ block: "start" })`); await sleep(300);
if (SHOTS) await dev.shot(`${SHOTS}/stash-settings-${sfx}.png`);

t.section("SETTINGS: change the stash");
await details(false);
await dev.click("#supply-set summary"); await sleep(200);
await dev.eval(`(() => { const i = document.getElementById("stash-months"); i.focus(); i.value = "1"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(300);
t.check("saved: 1 month", (await localState(dev)).settings.supplies.stash.months === 1);
t.check("field kept while typing", await dev.eval(`document.activeElement === document.getElementById("stash-months")`));
t.check("with 1 month, bolus pens aren't due any more", !/Ask now/.test((await lanes()).join()), JSON.stringify(await lanes()));
t.check("headline: what to ask for next, how many and by when", /^Ask for \d+ bolus pens\s*by .*\(in \d+ days\)/.test(await dev.text("#stash-when")), await dev.text("#stash-when"));
await dev.eval(`document.getElementById("supply-stash").scrollIntoView({ block: "start" })`); await sleep(300);
if (SHOTS) await dev.shot(`${SHOTS}/stash-enough-${sfx}.png`);
await dev.eval(`(() => { const i = document.getElementById("stash-months"); i.value = "3"; i.dispatchEvent(new Event("input", { bubbles: true })); i.blur(); })()`); await sleep(300);

t.section("CALCULATOR: I've asked");
await dev.tab("calculator"); await sleep(300);
await dev.eval(`[...document.querySelectorAll("#cc-pen-notice button")].find(b => b.textContent === "I've asked").click()`); await sleep(300);
t.check("hidden after I've asked", !/Time to ask/.test(await notice()), await notice());
await dev.eval("location.reload()"); await sleep(2500); await dev.tab("calculator"); await sleep(300);
t.check("still hidden after reopening", !/Time to ask/.test(await notice()));

t.check("no sideways scroll", await dev.eval(`document.documentElement.scrollWidth <= innerWidth + 1`));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
