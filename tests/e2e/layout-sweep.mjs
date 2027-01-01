// Layout sweep (2.136.0, not part of run.js): every screen and every sheet that can be reached with a tap, at phone, iPad
// and desktop sizes, light and dark. Each one is checked by tests/e2e/layout-audit.js and saved as a PNG for review.
// Usage: SWEEP_OUT=<dir> [SWEEP_DEVICES=phone,ipad,desktop] [SWEEP_ONLY=phone-dark] [SWEEP_SHOTS=0] node tests/e2e/layout-sweep.mjs
import fs from "node:fs";
import { createBackend, startApp, openDevice, fakeSupabaseSource } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";
import { makeBasalEntry } from "../../js/history.js";
import { makeActivityEntry } from "../../js/activity.js";
import { entriesToGlucoseRows } from "../../js/nightscout.js";
import { LAYOUT_AUDIT } from "./layout-audit.js";
import { TYPE_AUDIT } from "./type-audit.js";
const DIR = new URL("../..", import.meta.url).pathname, OUT = process.env.SWEEP_OUT || "/tmp/sweep";
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIN = 60000, H = 60 * MIN, DAY = 24 * H, now = Date.now();
const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
const at = (daysAgo, h, m = 0) => midnight.getTime() - daysAgo * DAY + h * H + m * MIN;
const history = [];
for (let d = 0; d < 14; d++) {
  if (at(d, 8) < now) history.push(meal("b" + d, at(d, 8), { mealType: "breakfast", periodName: "breakfast", totalCarbs: 45, mealDose: 4.5, ratioLabel: "Morning", ratioValue: 10 }));
  if (at(d, 13) < now) history.push(meal("l" + d, at(d, 13), { totalCarbs: 70 + (d % 3) * 10, mealDose: 6 + (d % 2), correctionDose: d % 4 === 0 ? 1 : 0, glucose: 140 + d * 3, ratioLabel: "Lunch", ratioValue: 12 }));
  if (at(d, 20) < now) history.push(meal("e" + d, at(d, 20), { mealType: "dinner", periodName: "dinner", totalCarbs: 60, mealDose: 4, ratioLabel: "Evening", ratioValue: 15 }));
  if (at(d, 7, 30) < now) history.push(makeBasalEntry({ units: 10, ts: at(d, 7, 30), slot: "am", now: at(d, 7, 30) }));
  if (at(d, 22) < now) history.push(makeBasalEntry({ units: 18, ts: at(d, 22), slot: "pm", now: at(d, 22) }));
  if (d % 3 === 1) history.push(makeActivityEntry({ type: "run", minutes: 40, intensity: "moderate", ts: at(d, 18), now: at(d, 18) }));
}
history.sort((a, b) => b.ts - a.ts);
const entries = [];
for (let tt = at(14, 0); tt < now; tt += 5 * MIN) {
  let g = 115 + 15 * Math.sin(tt / (5 * H));
  for (const m of history) { if (!m.totalCarbs) continue; const x = (tt - m.ts) / MIN; if (x >= 0 && x < 240) g += 70 * Math.sin(Math.PI * x / 240); }
  entries.push({ sgv: Math.round(g), date: tt, direction: "Flat" });
}
const settings = { darkModeAuto: false,
  pens: { bolus: { enabled: true, startedAt: now - 9 * DAY }, basal: { enabled: true, startedAt: now - 12 * DAY } },
  sensor: { enabled: true, type: "libre3", startedAt: now - 6 * DAY },
  supplies: { enabled: true, countNeedles: false, places: [{ id: "london", name: "London" }, { id: "bologna", name: "Bologna" }, { id: "travel", name: "Travel kit" }], active: "london", usedFrom: [{ at: now - 20 * DAY, place: "london" }], holiday: null, pouch: { needles: 6, at: now - DAY },
    events: [{ id: "o1", at: now - 7 * DAY, type: "open", lot: "n3" }], boxes: [["b1", "bolusPen", 4], ["b2", "bolusPen", 5], ["l1", "basalPen", 5, "levemir"], ["n3", "needles", 100], ["n4", "needles", 100], ["s1", "sensors", 6, "libre3"], ["n9", "needles", 100, null, "bologna"]].map(([id, item, count, insulin = null, place = "london"]) => ({ id, item, count, insulin, place, expiry: "2030-08-31", addedAt: now - 15 * DAY })) },
  backgroundPattern: "doodles", basalBaseline: { am: 10, pm: 18 },
  nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456",
  activityRatios: [{ id: "x", name: "Sport", color: "#8B5CF6", ratio: 18 }],
  timeRatios: [{ id: "a", name: "Morning", color: "#F59E0B", ratio: 10, start: "05:00", end: "11:00" }, { id: "b", name: "Lunch", color: "#D6A419", ratio: 12, start: "11:00", end: "16:00" }, { id: "c", name: "Evening", color: "#6366F1", ratio: 15, start: "16:00", end: "05:00" }] };
const ALL_DEVICES = [["phone", 390, 844, true], ["ipad", 820, 1180, true], ["ipadland", 1180, 820, true], ["laptop", 1280, 800, false], ["desktop", 1440, 900, false], ["wide", 1920, 1080, false]];
const DEVICES = ALL_DEVICES.filter(d => (process.env.SWEEP_DEVICES || "phone,ipad,desktop").split(",").includes(d[0]));
const only = process.env.SWEEP_ONLY, SHOTS = process.env.SWEEP_SHOTS !== "0";
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const found = [], type = [], visited = new Set();
for (const [dname, w, h, mobile] of DEVICES) for (const dark of [false, true]) {
  const tag = `${dname}-${dark ? "dark" : "light"}`; if (only && !only.split(",").includes(tag)) continue;
  be.glucose = entriesToGlucoseRows(entries, "user-1");
  const blob = stateBlob({ history, settings: { ...settings, darkMode: dark } });
  blob.library.push({ id: "b1", name: "Birra Moretti", category: "beverages", carbs: 3, kcal: 44, protein: 0.5, fat: 0, salt: 0, gi: null, notes: "", favorite: true, usageCount: 20 });
  blob.recipes = [{ id: "r1", name: "Franco Manca: No.2 Margherita", category: "grains", notes: "Estimate.", favorite: false, usageCount: 2, rawWeight: null, finalWeight: 347, slices: 6, items: [{ foodId: "s1", name: "Pane comune", grams: 180, carbsPer100g: 58, kcalPer100g: 290 }, { foodId: null, name: "Mozzarella", grams: 80, carbsPer100g: 1.5, kcalPer100g: 250 }] }];
  be.row = { user_id: "user-1", data: blob, updated_at: be.stamp() };
  const dev = await openDevice(app, { width: w, height: h, mobile, dark, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
  const click = sel => dev.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) { e.scrollIntoView({ block: "center" }); e.click(); } return !!e; })()`);
  const sheetOpen = () => dev.eval(`[...document.querySelectorAll(".sheet-backdrop")].some(b => !b.hidden && b.getBoundingClientRect().height > 0)`);
  const closeSheets = async () => {
    for (let i = 0; i < 4 && await sheetOpen(); i++) {
      await dev.eval(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(350);
      if (await sheetOpen()) { await dev.eval(`(() => { const b = [...document.querySelectorAll(".sheet-backdrop")].filter(b => !b.hidden).pop(); const c = b && [...b.querySelectorAll("button")].find(x => /^(cancel|close|done|back)$/i.test((x.textContent || x.getAttribute("aria-label") || "").trim())); if (c) c.click(); })()`); await sleep(350); }
    }
  };
  const check = async label => {
    await sleep(450);
    visited.add(label);
    const res = await dev.eval(LAYOUT_AUDIT).catch(e => [{ kind: "error", where: label, detail: e.message }]);
    for (const x of res) found.push({ tag, label, ...x });
    const ty = await dev.eval(TYPE_AUDIT).catch(e => ({ texts: [], boxes: [], found: [{ kind: "error", where: label, detail: e.message }] }));
    type.push({ tag, label, ...ty });
    for (const x of ty.found) found.push({ tag, label, ...x });
    if (SHOTS) {
      if (await sheetOpen()) await dev.shot(`${OUT}/${tag}--${label}.png`);
      else {
        const full = await dev.eval(`Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)`);
        await dev.resize(w, Math.min(Math.max(h, full), 6000), mobile); await sleep(400);
        await dev.shot(`${OUT}/${tag}--${label}.png`);
        await dev.resize(w, h, mobile); await sleep(200);
      }
    }
  };
  const sheet = async (label, ...sels) => { for (const s of sels) { if (!(await click(s))) { found.push({ tag, label, kind: "unreached", where: s, detail: "" }); await closeSheets(); return; } await sleep(500); } await check(label); await closeSheets(); };
  const steps = [];
  const step = (n, f) => steps.push([n, f]);
  step("calculator", async () => { await dev.tab("calculator"); await check("calc-empty"); });
  step("calc-meal", async () => {
    for (let i = 0; i < 2; i++) {
      await dev.eval(`document.getElementById("cc-food-list").children[${i}].click()`);
      await dev.eval(`(() => { const g = document.getElementById("cc-grams"); g.value = "${100 + i * 30}"; g.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await click("#cc-add-btn"); await sleep(200);
    }
    await check("calc-meal");
  });
  step("calc-drink", async () => {
    await dev.eval(`(() => { const s = document.querySelector("#cc-search, .add-row__search"); s.value = "moretti"; s.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(300);
    await dev.eval(`(() => { const r = [...document.getElementById("cc-food-list").children].find(c => /Moretti/.test(c.textContent)); if (r) r.click(); })()`); await sleep(300);
    await check("calc-drink-picked");
    await dev.eval(`(() => { const s = document.querySelector("#cc-search, .add-row__search"); s.value = "franco"; s.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(300);
    await dev.eval(`(() => { const r = [...document.getElementById("cc-food-list").children].find(c => /Franco/.test(c.textContent)); if (r) r.click(); })()`); await sleep(300);
    await check("calc-recipe-picked");
  });
  step("calc-sheets", async () => {
    await sheet("sheet-browse", "#cc-browse-btn");
    await sheet("sheet-active", "#active-panel");
    await sheet("sheet-day-kcal", "#cc-day-kcal");
    await sheet("sheet-day-extras", "#cc-day-kcal", "#dc-extras");
    await sheet("sheet-active-today", "#active-panel", '.sheet--aiog .graph-tabs button:nth-child(2)');
    await sheet("sheet-active-glucose", "#active-panel", '.sheet--aiog .graph-tabs button:nth-child(3)');
    await sheet("sheet-say", "#cc-say-btn");
    await sheet("sheet-label", "#cc-label-btn");
    await sheet("sheet-sync", "#sync-chip");
    await click("#cc-ratio-pill"); await check("calc-ratio-picker"); await click("#cc-ratio-pill");
  });
  step("history", async () => {
    await dev.tab("history");
    for (const seg of ["log", "trends", "glucose"]) { await click(`#view-history [data-seg="${seg}"]`); await sleep(1500); await check(`history-${seg}`); }
    for (const v of ["range", "stats", "day"]) { if (await dev.eval(`(() => { const b = [...document.querySelectorAll("#history-glucose-panel button")].find(b => new RegExp("^" + ${JSON.stringify("")} + "${v === "range" ? "in range" : v}$", "i").test(b.textContent.trim())); if (b) b.click(); return !!b; })()`)) { await sleep(900); await check(`glucose-${v}`); } else found.push({ tag, label: `glucose-${v}`, kind: "unreached", where: v, detail: "" }); }
    await sheet("sheet-glucose-guide", "#btn-glucose-guide");
    await click('#view-history [data-seg="trends"]'); await sleep(800); await sheet("sheet-missing", "#nut-missing-btn");
    await click('#view-history [data-seg="log"]'); await sleep(300);
    await sheet("sheet-basal", "#btn-log-basal");
    await sheet("sheet-activity", "#btn-log-activity");
    // A meal opens in place (its details and buttons); Edit and Swap open sheets.
    await dev.eval(`(() => { const r = document.querySelector(".history-entry--meal"); if (r) { r.scrollIntoView({ block: "center" }); r.click(); } })()`); await sleep(600);
    await check("history-meal-open");
    await sheet("sheet-edit-meal", ".history-entry--meal.is-expanded [data-edit]");
    await sheet("sheet-swap", ".history-entry--meal.is-expanded [data-swap]");
  });
  step("settings", async () => {
    await dev.tab("settings");
    for (const seg of ["ratios", "library", "calories", "sync", "general"]) { await click(seg === "general" ? "#settings-cog" : `#settings-segmented [data-seg="${seg}"]`); await sleep(500); await check(`settings-${seg}`); }
  });
  step("library-sheets", async () => {
    await dev.tab("library"); await sleep(300);
    await sheet("sheet-edit-food", '#lib-foods-list [data-act="edit"]');
    await sheet("sheet-new-food", "#lib-add-btn");
    await click('[data-seg="recipes"]'); await sleep(300); await check("settings-library-recipes");
    await sheet("sheet-edit-recipe", '#lib-recipes-list [data-act="edit"]');
    await sheet("sheet-new-recipe", "#lib-add-btn");
    await click('[data-seg="foods"]'); await sleep(200);
  });
  step("calories-sheets", async () => {
    await dev.tab("settings"); await click('#settings-segmented [data-seg="calories"]'); await sleep(400);
    await sheet("sheet-extra-from-library", "#cal-add-from-library");
  });
  step("supplies-sheets", async () => {
    await dev.tab("settings"); await click('#settings-segmented [data-seg="ratios"]'); await sleep(400);
    await sheet("sheet-supply-add", "#supply-add");
    await sheet("sheet-supply-move", '[data-supply-place="london"]', "#supplace-move");
    await sheet("sheet-stash", "#stash-more");
    await dev.eval(`document.getElementById("supply-set").open = true`); await sleep(200); await check("settings-supply-open");
    await sheet("sheet-supply-places", "#supply-places-btn");
    await sheet("sheet-supply-place", '[data-supply-place="london"]');
    await sheet("sheet-supply-batch", '[data-supply-place="london"]', '[data-batch]');
    await sheet("sheet-supply-lot", '[data-supply-place="london"]', '[data-batch]', '[data-lot-edit]');
    await sheet("sheet-pouch", '[data-pouch="edit"]');
    await click('[data-pouch="edit"]'); await sleep(400);
    await dev.eval(`(() => { const e = document.querySelector("#suppouch-n"); if (e) { e.value = "3"; e.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector("#suppouch-save").click(); } })()`); await sleep(500);
    await sheet("sheet-pouch-fill", '#supply-pouch [data-pouch="fill"]');
    await sheet("sheet-new-pen", "[data-pen-new]");
    await sheet("sheet-new-sensor", "#sensor-new");
    await sheet("sheet-holiday", ".supply-pack");
    await click(".supply-pack"); await sleep(500); await click("#suptake-save"); await sleep(700); await check("settings-kit-packed");
    await sheet("sheet-kit", '[data-supply-place="travel"]');
    await sheet("sheet-supply-use", '#supply-set [data-kit="rates"]');
    await sheet("sheet-kit-merge", '[data-supply-place="travel"]', '[data-kit="merge"]');
  });
  step("general-sheets", async () => {
    await dev.tab("settings"); await click('#settings-cog'); await sleep(400);
    await sheet("sheet-changelog", "#btn-open-changelog");
    await click('#settings-segmented [data-seg="sync"]'); await sleep(300);
    await sheet("sheet-diag-log", "#btn-diag-view");
    await sheet("sheet-totp", "#btn-mfa-on");
    await click('#settings-segmented [data-seg="ratios"]'); await sleep(300);
    await sheet("sheet-profile-setup", "#profiles-start");
    await check("settings-dosing-profiles");
    await sheet("sheet-profile-manage", '#profiles-card [data-profile-act="manage"]');
    await sheet("sheet-profile-basal", '#profiles-card [data-profile-act="basal"]');
  });
  step("reports", async () => {
    await dev.tab("history"); await click('#view-history [data-seg="glucose"]'); await sleep(1200);
    if (await click("#btn-generate-report")) { await sleep(2500); await check("doctor-report"); await click("#btn-report-close"); await sleep(300); }
    if (await click("#btn-clinic-report")) { await sleep(1500); await check("clinic-report"); await click("#clinic-report-close"); await sleep(300); }
  });
  for (const [n, f] of steps) { try { await f(); } catch (e) { found.push({ tag, label: n, kind: "error", where: n, detail: e.message }); try { await closeSheets(); } catch {} } }
  const errs = await dev.eval("window.__errs").catch(() => []);
  if ((errs && errs.length) || dev.errors.length) found.push({ tag, label: "page", kind: "jserror", where: "", detail: JSON.stringify(errs) + " " + dev.errors.join("|") });
  dev.close();
  // Before signing in, and the first-run welcome.
  for (const [label, opt] of [["sign-in", { inject: fakeSupabaseSource({ userId: null }) }], ["welcome", { welcome: true }]]) {
    const d = await openDevice(app, { width: w, height: h, mobile, dark, wait: 2500, ...opt });
    for (let i = 0; i < (label === "welcome" ? 4 : 1); i++) {
      const ty = await d.eval(TYPE_AUDIT.replace("/*ROOT*/", "document.body ||")); const l = label + (i || "");
      type.push({ tag, label: l, ...ty }); visited.add(l); for (const x of ty.found) found.push({ tag, label: l, ...x });
      if (SHOTS) await d.shot(`${OUT}/${tag}--${l}.png`);
      if (label === "welcome") { await d.eval(`(document.querySelector("#welcome-local:not([hidden])") || document.querySelector("#welcome-next") || document.body).click()`); await sleep(500); }
    }
    d.close();
  }
}
await app.close();
fs.writeFileSync(`${OUT}/type.json`, JSON.stringify(type));
fs.writeFileSync(`${OUT}/layout.json`, JSON.stringify(found, null, 1));
// Grouped: one line per problem and element, with the screens and sizes it shows up on.
const groups = new Map();
for (const f of found) { const k = `${f.kind}  ${f.where}  ${f.kind === "centre" || f.kind === "field" ? f.detail.replace(/[\d.]+ px/g, "N px") : ""}`; if (!groups.has(k)) groups.set(k, { f, where: new Set(), details: new Set() }); const g = groups.get(k); g.where.add(`${f.tag}/${f.label}`); g.details.add(f.detail); }
const lines = [...groups.values()].sort((a, b) => a.f.kind.localeCompare(b.f.kind)).map(g => `${g.f.kind.padEnd(8)} ${g.f.where}  [${[...g.details].slice(0, 3).join("; ")}]  on ${[...g.where].slice(0, 4).join(", ")}${g.where.size > 4 ? ` +${g.where.size - 4}` : ""}`);
fs.writeFileSync(`${OUT}/layout.txt`, lines.join("\n") + "\n");
console.log(`${visited.size} screens and sheets checked, ${found.length} findings in ${groups.size} groups`);
console.log(lines.join("\n"));
