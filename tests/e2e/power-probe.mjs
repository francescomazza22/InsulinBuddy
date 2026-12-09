// Measures the app's background cost: network calls, bytes sent, storage writes and CPU over a simulated half hour open on
// the Calculator, plus what logging one meal costs. Prints numbers (no pass/fail): used to compare before and after.
//   CHROME_PATH=... node tests/e2e/power-probe.mjs [minutes=30] [meals=600]
import { createBackend, startApp, openDevice, fakeSupabaseSource } from "./harness.js";
import { FOODS_JS, stateBlob, meal, logMeal } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const MIN = Number(process.argv[2] || 30), MEALS = Number(process.argv[3] || 600);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NS_URL = "https://demo.ns.example.com/?token=tok-abcdef-123456";
const T0 = Date.now();
const CADENCE = 180000, LAG = 60000;   // his sensor: a reading every ~3 min (median 179 s), reaching Nightscout a little later
// Readings for the last 26 h; future ones are released as the fake clock passes date + LAG.
const all = [];
for (let t = T0 - 26 * 3600_000; t < T0 + (MIN + 5) * 60000; t += CADENCE) all.push({ date: Math.round(t), sgv: 100 + Math.round(30 * Math.sin(t / 3.6e6)), direction: "Flat", type: "sgv" });
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS });
let fake = 0;
const release = () => { be.ns.entries = all.filter(e => e.date + LAG <= T0 + fake); };
release();
const hist = []; for (let i = 0; i < MEALS; i++) hist.push(meal("m" + i, T0 - i * 4 * 3600_000));
be.row = { user_id: "user-1", data: stateBlob({ history: hist, settings: { nightscoutUrl: NS_URL } }), updated_at: be.stamp() };

const spy = `
  window.__off = 0; { const real = Date.now.bind(Date); Date.now = () => real() + window.__off; }
  window.__iv = []; { const si = window.setInterval.bind(window); window.setInterval = (f, ms, ...a) => { window.__iv.push({ f, ms }); return si(f, ms, ...a); }; }
  window.__net = { n: 0, bytes: 0, byKind: {} };
  { const f = window.fetch.bind(window); window.fetch = (u, o) => { const b = (o && typeof o.body === "string") ? o.body.length : 0; let k = String(u); try { const j = JSON.parse(o.body); k = (j.action ? "ns:" + j.action : (j.table || "?") + ":" + j.op); } catch (e) {} if (String(u).includes("/__be/")) { window.__net.n++; window.__net.bytes += b; const s = window.__net.byKind[k] || (window.__net.byKind[k] = { n: 0, bytes: 0 }); s.n++; s.bytes += b; } return f(u, o); }; }
  window.__ls = { n: 0, bytes: 0 }; { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { window.__ls.n++; window.__ls.bytes += String(v).length; const kk = window.__ls.keys || (window.__ls.keys = {}); const q = kk[k] || (kk[k] = { n: 0, bytes: 0 }); q.n++; q.bytes += String(v).length; return s.call(this, k, v); }; }
`;
const dev = await openDevice(app, { height: 1000, inject: spy + fakeSupabaseSource({ userId: "user-1" }) });
await dev.waitFor(`document.getElementById("cc-food-list").children.length > 0`, 20000);
await sleep(2500);
await dev.cdp.send("Performance.enable");
const metrics = async () => Object.fromEntries((await dev.cdp.send("Performance.getMetrics")).result.metrics.map(m => [m.name, m.value]));
const reset = () => dev.eval(`window.__net = { n: 0, bytes: 0, byKind: {} }; window.__ls = { n: 0, bytes: 0 }; true`);
const snap = () => dev.eval(`({ net: window.__net, ls: window.__ls })`);

const intervals = await dev.eval(`window.__iv.map(x => x.ms)`);
console.log("intervals registered (ms):", JSON.stringify(intervals));

// ---- idle: fire every interval as the fake clock passes its period ----
await reset();
const m0 = await metrics();
let wakeups = 0;
const STEP = 5000;
for (let t = STEP; t <= MIN * 60000; t += STEP) {
  fake = t; release();
  const due = await dev.eval(`(() => { window.__off = ${t}; let n = 0; window.__iv.forEach(x => { if (${t} % x.ms === 0) { n++; try { x.f(); } catch (e) {} } }); return n; })()`);
  wakeups += due;
  if (due) await sleep(60);
}
await sleep(800);
const m1 = await metrics();
const idle = await snap();
console.log(`\n== ${MIN} min idle on the Calculator ==`);
console.log("timer wake-ups:", wakeups);
console.log("requests:", idle.net.n, "bytes sent:", idle.net.bytes);
console.log("by kind:", JSON.stringify(idle.net.byKind));
console.log("localStorage writes:", idle.ls.n, "bytes:", idle.ls.bytes, JSON.stringify(idle.ls.keys));
console.log("CPU ms (script / layout / style):", Math.round((m1.ScriptDuration - m0.ScriptDuration) * 1000), Math.round((m1.LayoutDuration - m0.LayoutDuration) * 1000), Math.round((m1.RecalcStyleDuration - m0.RecalcStyleDuration) * 1000), " layouts:", m1.LayoutCount - m0.LayoutCount, " style recalcs:", m1.RecalcStyleCount - m0.RecalcStyleCount);

console.log("diag tail:", JSON.stringify((await dev.eval(`JSON.parse(localStorage.getItem("insulinBuddy.diag")||"[]").slice(-4).map(x => x.area + ": " + x.msg)`))));
// ---- one meal logged ----
await reset();
const m2 = await metrics();
await logMeal(dev, 0, 100);
await sleep(4000);
const m3 = await metrics();
const log1 = await snap();
console.log(`\n== log one meal (state ${MEALS} meals) ==`);
console.log("requests:", log1.net.n, "bytes sent:", log1.net.bytes);
console.log("by kind:", JSON.stringify(log1.net.byKind));
console.log("localStorage writes:", log1.ls.n, "bytes:", log1.ls.bytes, JSON.stringify(log1.ls.keys));
console.log("CPU ms script:", Math.round((m3.ScriptDuration - m2.ScriptDuration) * 1000));
console.log("errors:", JSON.stringify(await dev.eval("window.__errs")), JSON.stringify(dev.errors.slice(0, 3)));
dev.close(); await app.close();
process.exit(0);
