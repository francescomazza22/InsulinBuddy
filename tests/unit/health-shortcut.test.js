import test from "node:test";
import assert from "node:assert/strict";
import { healthShortcutPayload, healthShortcutUrl, healthBatchUrl, HEALTH_DAILY_SHORTCUT_NAME, localStamp, startOfDay, readMode, readSent, pendingForHealth, markSent, triggersSend,
  HEALTH_SHORTCUT_NAME, MAX_LOOKBACK_MS, KEEP_SENT_MS } from "../../js/health-shortcut.js";

const TS = new Date(2026, 10, 28, 12, 4, 1).getTime();   // local time, like the phone
const at = (h, m = 0, day = 29) => new Date(2026, 10, day, h, m, 0).getTime();
const NOW = at(23, 5);

test("meal: bolus = meal + correction, carbs to one decimal, local date", () => {
  assert.deepEqual(healthShortcutPayload({ ts: TS, mealDose: 10, correctionDose: 0, totalCarbs: 80.54 }),
    { bolus: 10, basal: 0, carbs: 80.5, date: "2026-11-28 12:04:01" });
  assert.equal(healthShortcutPayload({ ts: TS, mealDose: 2, correctionDose: 1.5, totalCarbs: 30 }).bolus, 3.5);
});
test("a negative correction comes off the meal dose (units actually injected)", () => {
  assert.equal(healthShortcutPayload({ ts: TS, mealDose: 3, correctionDose: -0.5, totalCarbs: 30 }).bolus, 2.5);
});
test("treating a low sends carbs only, never insulin", () => {
  assert.deepEqual(healthShortcutPayload({ ts: TS, mealDose: 1, correctionDose: 0, totalCarbs: 12.9, noInsulin: true }),
    { bolus: 0, basal: 0, carbs: 12.9, date: "2026-11-28 12:04:01" });
});
test("basal goes as basal, never as bolus", () => {
  assert.deepEqual(healthShortcutPayload({ ts: TS, entryType: "basal", basalDose: 9 }), { bolus: 0, basal: 9, carbs: 0, date: "2026-11-28 12:04:01" });
});
test("nothing to send: activity, empty, broken", () => {
  assert.equal(healthShortcutPayload({ ts: TS, entryType: "activity", durationMin: 24 }), null);
  assert.equal(healthShortcutPayload({ ts: TS, mealDose: 0, correctionDose: 0, totalCarbs: 0 }), null);
  assert.equal(healthShortcutPayload({ ts: NaN, mealDose: 2 }), null);
  assert.equal(healthShortcutUrl({ ts: TS, entryType: "activity" }), null);
  assert.equal(healthBatchUrl([{ ts: TS, entryType: "activity" }]), null);
  assert.equal(healthBatchUrl([]), null);
});
test("typed two-decimal doses are kept (1.25 stays 1.25)", () => {
  assert.equal(healthShortcutPayload({ ts: TS, mealDose: 1.25, correctionDose: 0, totalCarbs: 10 }).bolus, 1.25);
});

test("after every dose: the first Shortcut still gets ONE flat dictionary (the 2.108.0 format it was built for)", () => {
  const u = new URL(healthShortcutUrl({ ts: TS, mealDose: 2.5, correctionDose: 0, totalCarbs: 27.3 }));
  assert.equal(u.searchParams.get("name"), "Insulin Buddy to Health");
  assert.equal(HEALTH_SHORTCUT_NAME, "Insulin Buddy to Health");
  assert.deepEqual(JSON.parse(u.searchParams.get("text")), { bolus: 2.5, basal: 0, carbs: 27.3, date: "2026-11-28 12:04:01" });
});

test("once a day: the Daily Shortcut gets every entry as items, in the order given", () => {
  const url = healthBatchUrl([{ ts: at(8), mealDose: 2, totalCarbs: 19 }, { ts: at(23), entryType: "basal", basalDose: 18 }]);
  const u = new URL(url);
  assert.equal(u.protocol, "shortcuts:");
  assert.equal(u.searchParams.get("name"), HEALTH_DAILY_SHORTCUT_NAME);
  assert.equal(HEALTH_DAILY_SHORTCUT_NAME, "Insulin Buddy to Health Daily");
  assert.equal(u.searchParams.get("input"), "text");
  assert.deepEqual(JSON.parse(u.searchParams.get("text")), { items: [
    { bolus: 2, basal: 0, carbs: 19, date: "2026-11-29 08:00:00" },
    { bolus: 0, basal: 18, carbs: 0, date: "2026-11-29 23:00:00" }] });
});

test("mode: off by default, 2.108.0's '1' reads as after every dose", () => {
  assert.equal(readMode(null), "off"); assert.equal(readMode("1"), "each"); assert.equal(readMode("each"), "each");
  assert.equal(readMode("nightly"), "nightly"); assert.equal(readMode("junk"), "off");
});

test("nightly: only the evening basal starts the send", () => {
  assert.equal(triggersSend("nightly", { ts: NOW, entryType: "basal", basalSlot: "pm", basalDose: 18 }), true);
  assert.equal(triggersSend("nightly", { ts: NOW, entryType: "basal", basalSlot: "am", basalDose: 9 }), false);
  assert.equal(triggersSend("nightly", { ts: NOW, mealDose: 2, totalCarbs: 20 }), false);
  assert.equal(triggersSend("each", { ts: NOW, mealDose: 2, totalCarbs: 20 }), true);
  assert.equal(triggersSend("each", { ts: NOW, entryType: "activity" }), false);
  assert.equal(triggersSend("off", { ts: NOW, entryType: "basal", basalSlot: "pm", basalDose: 18 }), false);
});

const DAY = [
  { id: "y-late", ts: at(22, 0, 28), mealDose: 3, totalCarbs: 40 },          // yesterday: before the first record
  { id: "b-am", ts: at(8, 0), entryType: "basal", basalSlot: "am", basalDose: 9 },
  { id: "bf", ts: at(8, 4), mealDose: 2, totalCarbs: 19 },
  { id: "ride", ts: at(9, 0), entryType: "activity", durationMin: 24 },
  { id: "low", ts: at(10, 0), noInsulin: true, totalCarbs: 12.9, mealDose: 0 },
  { id: "lunch", ts: at(12, 4), mealDose: 10, totalCarbs: 80.5 },
  { id: "b-pm", ts: at(23, 0), entryType: "basal", basalSlot: "pm", basalDose: 18 }
];

test("first night: the whole of today, oldest first; nothing from before today; no activities", () => {
  assert.deepEqual(pendingForHealth(DAY, null, NOW).map(e => e.id), ["b-am", "bf", "low", "lunch", "b-pm"]);
});

test("after sending, the same entries never go twice; later and backdated ones still go", () => {
  const sent = markSent(null, pendingForHealth(DAY, null, NOW), NOW);
  assert.deepEqual(pendingForHealth(DAY, sent, NOW), []);
  const next = [...DAY, { id: "snack", ts: at(23, 30), mealDose: 1, totalCarbs: 10 }, { id: "forgot", ts: at(15, 0), mealDose: 1, totalCarbs: 12 }];
  assert.deepEqual(pendingForHealth(next, sent, at(23, 40)).map(e => e.id), ["forgot", "snack"]);
});

test("entries logged on another device (synced in) are included", () => {
  const sent = markSent(null, [DAY[1]], at(8, 1));
  const synced = [...DAY, { id: "ipad-meal", ts: at(18, 0), mealDose: 4, totalCarbs: 50 }];
  assert.ok(pendingForHealth(synced, sent, NOW).some(e => e.id === "ipad-meal"));
});

test("look-back is capped: a phone that missed a week sends only the last 3 days", () => {
  const sent = { since: NOW - 10 * 86_400_000, ids: {} };
  const old = { id: "old", ts: NOW - MAX_LOOKBACK_MS - 60000, mealDose: 2, totalCarbs: 10 };
  const recent = { id: "recent", ts: NOW - MAX_LOOKBACK_MS + 60000, mealDose: 2, totalCarbs: 10 };
  assert.deepEqual(pendingForHealth([old, recent], sent, NOW).map(e => e.id), ["recent"]);
});

test("future-dated entries wait; the sent record forgets old ids", () => {
  assert.deepEqual(pendingForHealth([{ id: "f", ts: NOW + 3600000, mealDose: 1, totalCarbs: 5 }], null, NOW), []);
  const s = markSent({ since: 0, ids: { ancient: NOW - KEEP_SENT_MS - 1, fresh: NOW - 1000 } }, [], NOW);
  assert.deepEqual(Object.keys(s.ids), ["fresh"]);
});

test("readSent survives junk", () => {
  assert.equal(readSent(null), null); assert.equal(readSent("{bad"), null); assert.equal(readSent('{"since":"x","ids":{}}'), null);
  assert.deepEqual(readSent('{"since":5,"ids":{"a":5}}'), { since: 5, ids: { a: 5 } });
});

test("localStamp pads every part; startOfDay is local midnight", () => {
  assert.equal(localStamp(new Date(2026, 0, 5, 7, 3, 9).getTime()), "2026-01-05 07:03:09");
  assert.equal(localStamp(startOfDay(NOW)), "2026-11-29 00:00:00");
});
