import test from "node:test";
import assert from "node:assert/strict";
import { sensorRule, sensorStatus, sensorLeftText, newSensor, SENSOR_DEFAULTS, sensorTypeName, latestSensorChange, sensorGaps, sensorStartAdvice } from "../../js/sensors.js";

const H = 3600000, DAY = 24 * H;
const NOW = Date.UTC(2026, 11, 1, 18, 0);

test("sensor settings: known types set their own wear length; Other keeps the days typed", () => {
  assert.deepEqual(sensorRule(null), SENSOR_DEFAULTS);
  assert.equal(sensorRule({ type: "libre2", wearDays: 14 }).wearDays, 15, "Libre 2 and 3 last 15 days, whatever was saved");
  assert.deepEqual(sensorRule({ type: "g7", wearDays: 3, graceHours: 1 }), { enabled: false, type: "g7", wearDays: 10, graceHours: 12, startedAt: null });
  assert.equal(sensorRule({ type: "other", wearDays: "7,5" }).wearDays, 7.5);
  assert.equal(sensorRule({ type: "other", wearDays: 90 }).wearDays, 14, "out of range falls back");
  assert.equal(sensorRule({ type: "nope" }).type, "libre3");
  assert.equal(sensorTypeName("g6"), "Dexcom G6");
});

test("days left, soon, ended, grace", () => {
  const libre = newSensor({ type: "libre3" }, NOW - 9 * DAY - 4 * H);   // 15-day sensor (2.123.0)
  let s = sensorStatus(libre, NOW);
  assert.equal(s.tracking, true);
  assert.equal(sensorLeftText(s, NOW), "5 days 20 h left");
  assert.equal(s.dayNumber, 10);
  assert.equal(s.soon, false);
  assert.ok(Math.abs(s.fraction - (5 * DAY + 20 * H) / (15 * DAY)) < 1e-9);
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

test("Nightscout sensor changes: the newest Sensor Change / Sensor Start, other treatments ignored", () => {
  const tr = [
    { eventType: "Meal Bolus", created_at: new Date(NOW - H).toISOString() },
    { eventType: "Sensor Change", created_at: new Date(NOW - 3 * DAY).toISOString() },
    { eventType: "Sensor Start", mills: NOW - 2 * DAY },
    { eventType: "Sensor Change", created_at: new Date(NOW + DAY).toISOString() },   // in the future: no
    { eventType: "Sensor Change", created_at: "nonsense" }
  ];
  assert.equal(latestSensorChange(tr, NOW), NOW - 2 * DAY);
  assert.equal(latestSensorChange([], NOW), null);
  assert.equal(latestSensorChange(null, NOW), null);
});

const every5 = (from, to) => { const out = []; for (let t = from; t <= to; t += 5 * 60000) out.push({ at: t, mgdl: 120 }); return out; };
test("warm-up gaps: an hour without readings between steady stretches", () => {
  const change = NOW - 2 * DAY;
  const readings = [...every5(NOW - 3 * DAY, change), ...every5(change + 62 * 60000, NOW)];
  const g = sensorGaps(readings);
  assert.equal(g.length, 1);
  assert.deepEqual([g[0].startedAt, g[0].gapMin], [change, 62]);
  // A 20-minute dropout and a 10-hour night with the phone off are not sensor changes
  assert.equal(sensorGaps([...every5(NOW - DAY, NOW - 10 * H), ...every5(NOW - 10 * H + 20 * 60000, NOW)]).length, 0);
  assert.equal(sensorGaps([...every5(NOW - 2 * DAY, NOW - 20 * H), ...every5(NOW - 10 * H, NOW)]).length, 0);
  // Ragged data either side (a few stray readings) isn't enough
  assert.equal(sensorGaps([{ at: NOW - 5 * H }, { at: NOW - 4 * H }, ...every5(NOW - 3 * H, NOW)]).length, 0);
});

test("advice: Nightscout wins; a gap is only suggested near the end of the current sensor", () => {
  const rule = newSensor({ type: "libre3" }, NOW - 15 * DAY - 3 * H);   // ended 3 h ago
  assert.deepEqual(sensorStartAdvice(rule, { nsChange: NOW - 2 * H, now: NOW }), { apply: NOW - 2 * H, source: "nightscout" });
  assert.equal(sensorStartAdvice(rule, { nsChange: rule.startedAt + 10 * 60000, now: NOW }), null, "the same change we already have");
  const gap = { startedAt: NOW - 2 * H, resumedAt: NOW - H, gapMin: 60 };
  assert.deepEqual(sensorStartAdvice(rule, { gaps: [gap], now: NOW }), { suggest: gap });
  assert.equal(sensorStartAdvice(rule, { gaps: [gap], declined: [gap.startedAt], now: NOW }), null, "turned down once: not asked again");
  const mid = newSensor({ type: "libre3" }, NOW - 5 * DAY);
  assert.equal(sensorStartAdvice(mid, { gaps: [{ startedAt: NOW - 2 * DAY, resumedAt: NOW - 2 * DAY + H, gapMin: 60 }], now: NOW }), null, "mid-sensor gaps are dropouts, not changes");
  assert.equal(sensorStartAdvice({ ...mid, enabled: false }, { nsChange: NOW, now: NOW }), null);
});
