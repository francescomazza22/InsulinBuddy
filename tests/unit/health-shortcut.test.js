import test from "node:test";
import assert from "node:assert/strict";
import { healthShortcutPayload, healthShortcutUrl, localStamp, HEALTH_SHORTCUT_NAME } from "../../js/health-shortcut.js";

const TS = new Date(2026, 10, 28, 12, 4, 1).getTime();   // local time, like the phone

test("meal: bolus = meal + correction, carbs to one decimal, local date", () => {
  assert.deepEqual(healthShortcutPayload({ ts: TS, mealDose: 10, correctionDose: 0, totalCarbs: 80.54 }),
    { bolus: 10, basal: 0, carbs: 80.5, date: "2026-11-28 12:04:01" });
  assert.equal(healthShortcutPayload({ ts: TS, mealDose: 2, correctionDose: 1.5, totalCarbs: 30 }).bolus, 3.5);
});

test("a negative correction comes off the meal dose (units actually injected)", () => {
  assert.equal(healthShortcutPayload({ ts: TS, mealDose: 3, correctionDose: -0.5, totalCarbs: 30 }).bolus, 2.5);
});

test("correction only, no carbs", () => {
  assert.deepEqual(healthShortcutPayload({ ts: TS, mealDose: 0, correctionDose: 2, totalCarbs: 0 }),
    { bolus: 2, basal: 0, carbs: 0, date: "2026-11-28 12:04:01" });
});

test("treating a low sends carbs only, never insulin", () => {
  assert.deepEqual(healthShortcutPayload({ ts: TS, mealDose: 1, correctionDose: 0, totalCarbs: 12.9, noInsulin: true }),
    { bolus: 0, basal: 0, carbs: 12.9, date: "2026-11-28 12:04:01" });
});

test("basal goes as basal, never as bolus", () => {
  assert.deepEqual(healthShortcutPayload({ ts: TS, entryType: "basal", basalDose: 9 }),
    { bolus: 0, basal: 9, carbs: 0, date: "2026-11-28 12:04:01" });
});

test("nothing to send: activity, empty, broken", () => {
  assert.equal(healthShortcutPayload({ ts: TS, entryType: "activity", durationMin: 24 }), null);
  assert.equal(healthShortcutPayload({ ts: TS, mealDose: 0, correctionDose: 0, totalCarbs: 0 }), null);
  assert.equal(healthShortcutPayload({ ts: NaN, mealDose: 2 }), null);
  assert.equal(healthShortcutPayload(null), null);
  assert.equal(healthShortcutUrl({ ts: TS, entryType: "activity" }), null);
});

test("typed two-decimal doses are kept (1.25 stays 1.25)", () => {
  assert.equal(healthShortcutPayload({ ts: TS, mealDose: 1.25, correctionDose: 0, totalCarbs: 10 }).bolus, 1.25);
});

test("URL runs the named Shortcut with the dictionary as text input", () => {
  const url = healthShortcutUrl({ ts: TS, mealDose: 2.5, correctionDose: 0, totalCarbs: 27.3 });
  const u = new URL(url);
  assert.equal(u.protocol, "shortcuts:");
  assert.equal(u.searchParams.get("name"), HEALTH_SHORTCUT_NAME);
  assert.equal(u.searchParams.get("input"), "text");
  assert.deepEqual(JSON.parse(u.searchParams.get("text")), { bolus: 2.5, basal: 0, carbs: 27.3, date: "2026-11-28 12:04:01" });
});

test("localStamp pads every part", () => {
  assert.equal(localStamp(new Date(2026, 0, 5, 7, 3, 9).getTime()), "2026-01-05 07:03:09");
});
