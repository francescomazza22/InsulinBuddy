import test from "node:test";
import assert from "node:assert/strict";
import { sensorRule, sensorStatus, sensorLeftText, newSensor, SENSOR_DEFAULTS, sensorTypeName } from "../../js/sensors.js";

const H = 3600000, DAY = 24 * H;
const NOW = Date.UTC(2026, 11, 1, 18, 0);

test("sensor settings: known types set their own wear length; Other keeps the days typed", () => {
  assert.deepEqual(sensorRule(null), SENSOR_DEFAULTS);
  assert.deepEqual(sensorRule({ type: "g7", wearDays: 3, graceHours: 1 }), { enabled: false, type: "g7", wearDays: 10, graceHours: 12, startedAt: null });
  assert.equal(sensorRule({ type: "other", wearDays: "7,5" }).wearDays, 7.5);
  assert.equal(sensorRule({ type: "other", wearDays: 90 }).wearDays, 14, "out of range falls back");
  assert.equal(sensorRule({ type: "nope" }).type, "libre3");
  assert.equal(sensorTypeName("g6"), "Dexcom G6");
});

test("days left, soon, ended, grace", () => {
  const libre = newSensor({ type: "libre3" }, NOW - 8 * DAY - 4 * H);
  let s = sensorStatus(libre, NOW);
  assert.equal(s.tracking, true);
  assert.equal(sensorLeftText(s, NOW), "5 days 20 h left");
  assert.equal(s.dayNumber, 9);
  assert.equal(s.soon, false);
  assert.ok(Math.abs(s.fraction - (5 * DAY + 20 * H) / (14 * DAY)) < 1e-9);
  s = sensorStatus(libre, NOW + 5 * DAY + 15 * H);
  assert.equal(s.soon, true);
  assert.equal(sensorLeftText(s, NOW + 5 * DAY + 15 * H), "5 h left");
  s = sensorStatus(libre, NOW + 6 * DAY);
  assert.equal(s.ended, true);
  assert.equal(sensorLeftText(s, NOW + 6 * DAY), "ended");
  const g7 = newSensor({ type: "g7" }, NOW - 10 * DAY - 3 * H);
  s = sensorStatus(g7, NOW);
  assert.deepEqual([s.ended, s.inGrace, s.fraction], [false, true, 0]);
  assert.equal(sensorLeftText(s, NOW), "in grace period: 9 h left");
  assert.equal(sensorStatus({ ...g7, enabled: false }, NOW).tracking, false);
});
