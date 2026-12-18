// Lists the live-blur (backdrop-filter) surfaces on each screen, and which of them sit inside another blurred or solid
// surface (where a blur has nothing left to blur). Prints numbers; used to compare before and after.
import { createBackend, startApp, openDevice, fakeSupabaseSource } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname;
const W = Number(process.env.BP_WIDTH || 390);
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS });
const hist = []; for (let i = 0; i < 60; i++) hist.push(meal("m" + i, Date.now() - i * 4 * 3600_000));
be.row = { user_id: "user-1", data: stateBlob({ history: hist }), updated_at: be.stamp() };
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, inject: fakeSupabaseSource({ userId: "user-1" }) });
await dev.waitFor(`document.getElementById("cc-food-list").children.length > 0`, 20000);
await dev.sleep(1500);
const probe = `(() => {
  const blurOf = e => { const cs = getComputedStyle(e); const v = cs.backdropFilter || cs.webkitBackdropFilter || "none"; return v && v !== "none" ? v : null; };
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
  const all = [...document.querySelectorAll("body *")].filter(e => blurOf(e) && vis(e));
  const nested = all.filter(e => { for (let p = e.parentElement; p; p = p.parentElement) { if (blurOf(p) || p.classList.contains("dose-card")) return true; } return false; });
  const name = e => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + "." + [...e.classList].slice(0, 2).join(".");
  const count = {}; nested.forEach(e => { const n = name(e).replace(/#[^.]*/, ""); count[n] = (count[n] || 0) + 1; });
  return { total: all.length, nested: nested.length, which: count };
})()`;
const out = {};
for (const [label, go] of [
  ["calculator", async () => dev.tab("calculator")],
  ["insights/meals", async () => { await dev.tab("history"); await dev.click('#history-segmented [data-seg="log"]').catch(() => {}); }],
  ["insights/trends", async () => { await dev.click('#history-segmented [data-seg="trends"]').catch(() => {}); }],
  ["insights/glucose", async () => { await dev.click('#history-segmented [data-seg="glucose"]').catch(() => {}); }],
  ["settings/dosing", async () => { await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]').catch(() => {}); }],
  ["settings/library", async () => { await dev.click('#settings-segmented [data-seg="library"]').catch(() => {}); }],
  ["settings/sync", async () => { await dev.click('#settings-segmented [data-seg="sync"]').catch(() => {}); }],
  ["settings/general", async () => { await dev.eval(`document.querySelector('#settings-cog[aria-pressed="false"]')?.click()`).catch(() => {}); }]
]) { await go(); await dev.sleep(600); out[label] = await dev.eval(probe); }
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(18), "blurred:", v.total, " nested:", v.nested, JSON.stringify(v.which));
dev.close(); await app.close();
