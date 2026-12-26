// 2.155.1: text sizes and spacing on the screens where they had drifted. Env: TA_WIDTH (default 390), TA_DARK=1.
import { createBackend, startApp, openDevice, makeChecker, fakeSupabaseSource } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";
import { entriesToGlucoseRows } from "../../js/nightscout.js";
import { TYPE_AUDIT } from "./type-audit.js";
const DIR = new URL("../..", import.meta.url).pathname, t = makeChecker(), sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.TA_WIDTH || 390), now = Date.now(), H = 3600000, DAY = 24 * H;
const history = []; for (let d = 0; d < 14; d++) for (const h of [2, 8, 14]) history.push(meal(`m${d}-${h}`, now - d * DAY - h * H, { totalCarbs: 60, mealDose: 5, ratioLabel: "Lunch", ratioValue: 12 }));
const entries = []; for (let x = now - 14 * DAY; x < now; x += 5 * 60000) entries.push({ sgv: Math.round(130 + 50 * Math.sin(x / (2 * H))), date: x, direction: "Flat" });
const settings = { darkModeAuto: false, nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456", pens: { bolus: { enabled: true, startedAt: now - 9 * DAY } }, sensor: { enabled: true, type: "libre3", startedAt: now - 6 * DAY },
  timeRatios: [{ id: "a", name: "Morning", color: "#F59E0B", ratio: 10, start: "05:00", end: "16:00" }, { id: "c", name: "Evening", color: "#6366F1", ratio: 15, start: "16:00", end: "05:00" }] };
const be = createBackend(); be.glucose = entriesToGlucoseRows(entries, "user-1");
be.row = { user_id: "user-1", data: stateBlob({ history, settings: { ...settings, darkMode: process.env.TA_DARK === "1" } }), updated_at: be.stamp() };
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const dev = await openDevice(app, { width: W, height: 844, mobile: W < 1200, dark: process.env.TA_DARK === "1", inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
const click = sel => dev.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.click(); return !!e; })()`);
const audit = async (label, mustHave) => {
  await sleep(700); const r = await dev.eval(TYPE_AUDIT), of = k => r.found.filter(f => f.kind === k).map(f => `${f.where} ${f.detail}`);
  t.check(`${label}: the text to check is on screen`, r.texts.some(x => x.c.includes(mustHave)), mustHave);
  for (const [k, what] of [["tiny", "nothing under the smallest size"], ["scale", "every size is on the type scale"], ["touching", "no lines of text touching"], ["leading", "wrapped text has room between lines"]]) t.check(`${label}: ${what}`, of(k).length === 0, of(k).slice(0, 4).join(" | "));
  return r;
};
t.section(`TEXT SIZES AND SPACING (${W}px)`);
await dev.tab("history"); await click('#view-history [data-seg="trends"]'); await sleep(1500); await audit("Trends", "trend-chart__axis-label");
await click('#view-history [data-seg="glucose"]'); await sleep(1500); await audit("Glucose", "glu-tick");
await click("#btn-generate-report"); await sleep(2500); const rep = await audit("Full report", "glu-tick");
t.check("the report's chart labels aren't blown up", Math.max(...rep.texts.filter(x => /glu-/.test(x.c)).map(x => x.fs)) < 13, JSON.stringify(rep.texts.filter(x => /glu-/.test(x.c)).slice(0, 2)));
await click("#btn-report-close"); await sleep(300);
await dev.tab("settings"); await click('#settings-segmented [data-seg="ratios"]'); await sleep(600); const dos = await audit("Dosing", "rdial__hour");
const feet = [...new Set(dos.boxes.filter(b => /panel-card/.test(b.c) && !/head/.test(b.c) && b.foot != null).map(b => Math.round(b.foot)))];
t.check("every Dosing card ends the same distance under its last line", feet.length === 1, feet.join(", "));
await click('#settings-segmented [data-seg="sync"]'); await audit("Data", "panel-card__hint");
await dev.tab("calculator"); await sleep(300); await click("#active-panel"); await audit("Active insulin", "aiog-tile__label");
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close(); process.exit(t.summary() ? 0 : 1);
