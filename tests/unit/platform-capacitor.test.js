// The iPhone app's platform (js/core/platform-capacitor.js), checked against a fake Capacitor bridge that records calls in
// the exact shapes Capacitor 9's plugins take (LocalNotifications, Haptics, Clipboard, Share, Filesystem, Browser) and the
// app's own InsulinBuddyHealth plugin (native/ios-plugin/HealthPlugin.swift).
import test from "node:test";
import assert from "node:assert/strict";
import { createCapacitorPlatform, isCapacitorNative, notificationNumber } from "../../js/core/platform-capacitor.js";
import { assertPlatform, createWebPlatform } from "../../js/core/platform.js";
import { healthTarget } from "../../js/core/health-target.js";
import { Outbox } from "../../js/core/outbox.js";

function fakeBridge({ native = true, plugins = ["LocalNotifications", "Haptics", "Clipboard", "Share", "Filesystem", "Browser", "InsulinBuddyHealth"], permission = "granted", healthFails = null } = {}) {
  const calls = [];
  const rec = (name, ret) => async arg => { calls.push([name, arg]); return typeof ret === "function" ? ret(arg) : ret; };
  let display = permission;
  const impl = {
    LocalNotifications: { checkPermissions: rec("notes.check", () => ({ display })), requestPermissions: rec("notes.request", () => { if (display === "prompt") display = "granted"; return { display }; }), schedule: rec("notes.schedule", { notifications: [] }), cancel: rec("notes.cancel") },
    Haptics: { impact: rec("haptics.impact"), notification: rec("haptics.notification") },
    Clipboard: { write: rec("clipboard.write") },
    Share: { share: rec("share.share", {}) },
    Filesystem: { writeFile: rec("fs.writeFile", a => ({ uri: "file:///cache/" + a.path })) },
    Browser: { open: rec("browser.open") },
    InsulinBuddyHealth: {
      requestAccess: rec("hk.requestAccess", {}),
      writeInsulin: rec("hk.writeInsulin", a => { if (healthFails) { const e = new Error(healthFails); e.code = healthFails; throw e; } return { id: a.id }; }),
      writeCarbs: rec("hk.writeCarbs", a => ({ id: a.id })),
      remove: rec("hk.remove", {}),
      readGlucose: rec("hk.readGlucose", { readings: [{ at: 1, mgdl: 120 }] })
    }
  };
  const Capacitor = {
    isNativePlatform: () => native, isPluginAvailable: n => plugins.includes(n), Plugins: {},
    registerPlugin: n => { calls.push(["register", n]); return impl[n]; }
  };
  return { win: { Capacitor, open: (u) => calls.push(["window.open", u]) }, calls };
}

test("only the native app counts as native", () => {
  assert.equal(isCapacitorNative({}), false);
  assert.equal(isCapacitorNative(fakeBridge({ native: false }).win), false);
  assert.equal(isCapacitorNative(fakeBridge().win), true);
  assert.equal(isCapacitorNative({ Capacitor: { isNativePlatform: () => { throw new Error("x"); } } }), false);
});

test("it is a complete platform, and says what it can do", () => {
  const p = assertPlatform(createCapacitorPlatform(fakeBridge().win));
  assert.equal(p.kind, "native");
  assert.deepEqual(p.capabilities(), { scheduledNotifications: true, health: true, biometrics: false, haptics: true, share: true, clipboard: true });
  const bare = assertPlatform(createCapacitorPlatform(fakeBridge({ plugins: [] }).win));
  assert.deepEqual(bare.capabilities(), { scheduledNotifications: false, health: false, biometrics: false, haptics: false, share: false, clipboard: false });
  assert.equal(bare.health.available(), false);
});

test("notification ids: text ids become stable positive 32-bit numbers", () => {
  const a = notificationNumber("reminder-1790856000000"), b = notificationNumber("reminder-1790856060000");
  assert.equal(a, notificationNumber("reminder-1790856000000"));
  assert.notEqual(a, b);
  for (const n of [a, b, notificationNumber(""), notificationNumber("x".repeat(500))]) assert.ok(Number.isInteger(n) && n >= 1 && n <= 2147483647);
});

test("scheduling a reminder asks permission once, then schedules with a Date", async () => {
  const { win, calls } = fakeBridge({ permission: "prompt" });
  const p = createCapacitorPlatform(win);
  const at = Date.now() + 3600000;
  assert.deepEqual(await p.notifications.schedule({ id: "reminder-1", at, title: "Check your glucose", body: "2 h after your lunch" }), { scheduled: true });
  const sched = calls.find(c => c[0] === "notes.schedule")[1];
  assert.equal(sched.notifications.length, 1);
  const n = sched.notifications[0];
  assert.equal(n.id, notificationNumber("reminder-1"));
  assert.ok(n.schedule.at instanceof Date && n.schedule.at.getTime() === at);
  assert.ok(calls.some(c => c[0] === "notes.request"));
  await p.notifications.cancel("reminder-1");
  assert.deepEqual(calls.find(c => c[0] === "notes.cancel")[1], { notifications: [{ id: notificationNumber("reminder-1") }] });
});

test("a reminder is not scheduled when notifications are refused, or the time has passed", async () => {
  const p = createCapacitorPlatform(fakeBridge({ permission: "denied" }).win);
  assert.deepEqual(await p.notifications.schedule({ id: "r", at: Date.now() + 60000, title: "t", body: "b" }), { scheduled: false, reason: "denied" });
  assert.equal((await p.notifications.schedule({ id: "r", at: Date.now() - 1, title: "t", body: "b" })).reason, "past");
  assert.equal(await p.notifications.permission(), "denied");
});

test("saving a file writes it to the cache and opens the share sheet", async () => {
  const { win, calls } = fakeBridge();
  const p = createCapacitorPlatform(win);
  assert.equal(await p.files.save("Insulin Buddy backup 2026-12-05.json", "{}", "application/json"), true);
  const w = calls.find(c => c[0] === "fs.writeFile")[1];
  assert.deepEqual(w, { path: "Insulin Buddy backup 2026-12-05.json", data: "{}", directory: "CACHE", encoding: "utf8" });
  assert.deepEqual(calls.find(c => c[0] === "share.share")[1].files, ["file:///cache/Insulin Buddy backup 2026-12-05.json"]);
  await p.files.save("../../etc/x:y?.csv", "a");
  assert.equal(calls.filter(c => c[0] === "fs.writeFile")[1][1].path, "etc-x-y-.csv");
});

test("copy, haptics and links use the plugins", async () => {
  const { win, calls } = fakeBridge();
  const p = createCapacitorPlatform(win);
  assert.equal(await p.clipboard.copy("1u:10g"), true);
  assert.deepEqual(calls.find(c => c[0] === "clipboard.write")[1], { string: "1u:10g" });
  p.haptics.tap("light"); p.haptics.tap("success"); p.haptics.tap("warning");
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(calls.filter(c => c[0].startsWith("haptics")).map(c => c[1]), [{ style: "LIGHT" }, { type: "SUCCESS" }, { type: "WARNING" }]);
  p.openLink("https://example.org");
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(calls.find(c => c[0] === "browser.open")[1], { url: "https://example.org" });
});

test("Apple Health: writes, replaces and removes through the outbox, keyed by the entry's piece id", async () => {
  const { win, calls } = fakeBridge();
  const p = createCapacitorPlatform(win);
  const mem = new Map();
  const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
  const patches = [];
  const box = new Outbox({ storage, target: healthTarget(p), getConfig: () => ({}), onEntryPatch: (id, patch) => patches.push([id, patch]) });
  const entry = { id: "h-1", ts: 1790856000000, mealType: "lunch", items: [], totalCarbs: 52, mealDose: 5, correctionDose: 0.5, noInsulin: false };
  box.enqueueCreate(entry, {});
  await box.flush();
  assert.deepEqual(calls.find(c => c[0] === "hk.writeInsulin")[1], { id: "h-1:bolus", ts: 1790856000000, units: 5.5, kind: "bolus" });
  assert.deepEqual(calls.find(c => c[0] === "hk.writeCarbs")[1], { id: "h-1:carbs", ts: 1790856000000, grams: 52 });
  assert.equal(box.count(), 0);
  assert.ok(patches.some(([id, patch]) => id === "h-1" && patch.hk));
  const basal = { id: "h-2", ts: 1790856000000, entryType: "basal", mealType: "basal", basalDose: 9, items: [] };
  box.enqueueCreate(basal, {});
  await box.flush();
  assert.deepEqual(calls.filter(c => c[0] === "hk.writeInsulin")[1][1], { id: "h-2:basal", ts: 1790856000000, units: 9, kind: "basal" });
  const ids = patches.filter(([id]) => id === "h-2").pop()[1].hk.ids;
  box.enqueueDelete("h-2", ids);
  await box.flush();
  assert.deepEqual(calls.filter(c => c[0] === "hk.remove").map(c => c[1]), [{ id: "h-2:basal" }]);
});

test("Apple Health: refused access is permanent (no endless retries); no plugin means unsupported", async () => {
  const p = createCapacitorPlatform(fakeBridge({ healthFails: "denied" }).win);
  assert.deepEqual(await p.health.writeInsulin({ id: "x", ts: 1, units: 1, kind: "bolus" }), { ok: false, reason: "denied" });
  const t = healthTarget(p);
  await assert.rejects(t.create({}, { id: "x", ts: 1, units: 1, kind: "bolus" }), e => t.isPermanent(e));
  const none = createCapacitorPlatform(fakeBridge({ plugins: [] }).win);
  assert.deepEqual(await none.health.writeCarbs({ id: "x", ts: 1, grams: 1 }), { ok: false, reason: "unsupported" });
  assert.deepEqual(await none.health.readGlucose({ fromMs: 0, toMs: 1 }), { ok: false, readings: [], reason: "unsupported" });
  const ok = createCapacitorPlatform(fakeBridge().win);
  assert.deepEqual(await ok.health.readGlucose({ fromMs: 0, toMs: 1 }), { ok: true, readings: [{ at: 1, mgdl: 120 }] });
});

test("the web platform is unchanged: no Health, no scheduled notifications", () => {
  const w = createWebPlatform({ navigator: {}, document: {} });
  assert.equal(w.kind, "web");
  assert.equal(w.health.available(), false);
  assert.equal(w.capabilities().scheduledNotifications, false);
});
