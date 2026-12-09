// 2.129.1 battery work: the shared heartbeat, when to ask Nightscout, when to re-read the whole day, and deferred cloud uploads.
import test from "node:test";
import assert from "node:assert/strict";
import { createHeartbeat } from "../../js/heartbeat.js";
import { sensorGap, nextPollAt, POLL_EVERY_MS, hasHoles, needsFullRefresh } from "../../js/glucose-poll.js";
import { createCloudSync } from "../../js/core/cloud-sync.js";

// ---------- heartbeat ----------
test("heartbeat: one timer for every task, started on the first add", () => {
  const timers = [];
  const hb = createHeartbeat({ schedule: (fn, ms) => timers.push(ms) });
  hb.add(() => {}); hb.add(() => {}, { perMinute: true }); hb.add(() => {});
  assert.deepEqual(timers, [30000]);
});
test("heartbeat: nothing runs while hidden", () => {
  let hidden = true, n = 0;
  const hb = createHeartbeat({ schedule: () => {}, isHidden: () => hidden });
  hb.add(() => n++);
  hb.tick(); assert.equal(n, 0);
  hidden = false; hb.tick(); assert.equal(n, 1);
});
test("heartbeat: per-minute tasks run once per clock minute, the others every tick", () => {
  let t = Date.UTC(2026, 11, 9, 10, 0, 5), every = 0, perMin = 0;
  const hb = createHeartbeat({ schedule: () => {}, now: () => t });
  hb.add(() => every++); hb.add(() => perMin++, { perMinute: true });
  hb.tick(); t += 30000; hb.tick();            // 10:00:05, 10:00:35: same minute
  assert.equal(every, 2); assert.equal(perMin, 1);
  t += 30000; hb.tick();                        // 10:01:05: new minute
  assert.equal(perMin, 2);
});
test("heartbeat: a failing task doesn't stop the others", () => {
  const errs = []; let ran = false;
  const hb = createHeartbeat({ schedule: () => {}, onError: (e, name) => errs.push(name) });
  hb.add(() => { throw new Error("x"); }, { name: "bad" }); hb.add(() => { ran = true; });
  hb.tick();
  assert.equal(ran, true); assert.deepEqual(errs, ["bad"]);
});

// ---------- when to ask Nightscout ----------
const NOW = Date.UTC(2026, 11, 9, 12, 0, 0);
const stream = (gaps, end = NOW - 30000, direction = "Flat") => { const out = [{ date: end, direction }]; let t = end; for (const g of gaps) { t -= g; out.push({ date: t, direction }); } return out; };

test("sensorGap: learns a 2–3 minute sensor's shortest regular gap", () => {
  const e = stream([180000, 120000, 180000, 120000, 180000, 180000, 120000]);
  assert.equal(sensorGap(e, NOW), 120000);
});
test("sensorGap: a one-minute sensor stays at one minute (polled as before)", () => {
  assert.equal(sensorGap(stream(Array(10).fill(60000)), NOW), 60000);
});
test("sensorGap: one odd early reading doesn't shrink the gap", () => {
  assert.equal(sensorGap(stream([40000, 180000, 180000, 180000, 180000, 180000]), NOW), 180000);
});
test("sensorGap: arrow-less copies, duplicates and long holes are ignored; too few readings = unknown", () => {
  const e = stream([180000, 180000, 180000, 180000, 180000]).concat(stream([1000, 1000, 1000, 1000], NOW - 60000, null));
  assert.equal(sensorGap(e, NOW), 180000);
  assert.equal(sensorGap(stream([180000, 180000]), NOW), null);
  assert.equal(sensorGap(stream([3600000, 3600000, 3600000, 3600000, 3600000]), NOW), null);
});

test("nextPollAt: never asks before a newer reading could exist", () => {
  const latestAt = NOW - 60000;            // a reading 1 min old from a sensor that reads every 3 min
  const at = nextPollAt({ latestAt, lastPollAt: NOW - 1000, gapMs: 180000, now: NOW });
  assert.equal(at, latestAt + 180000);
});
test("nextPollAt: without a learned rhythm it is the old once-a-minute rule", () => {
  assert.equal(nextPollAt({ latestAt: NOW - 60000, lastPollAt: NOW - 1000, gapMs: null, now: NOW }), NOW - 1000 + POLL_EVERY_MS);
});
test("nextPollAt: once a reading is due, back to once a minute", () => {
  assert.equal(nextPollAt({ latestAt: NOW - 200000, lastPollAt: NOW - 10000, gapMs: 180000, now: NOW }), NOW - 10000 + POLL_EVERY_MS);
});
test("nextPollAt: a sensor gone quiet is asked less often (2 min after 15 min late, 5 min after an hour)", () => {
  assert.equal(nextPollAt({ latestAt: NOW - 20 * 60000, lastPollAt: NOW, gapMs: 180000, now: NOW }), NOW + 120000);
  assert.equal(nextPollAt({ latestAt: NOW - 2 * 3600_000, lastPollAt: NOW, gapMs: 180000, now: NOW }), NOW + 300000);
});
test("simulation: a 3-minute sensor arriving 60 s late is asked about a third less often, never later than before", () => {
  // Readings every 180 s, each visible 60 s after it is taken. A tick every 30 s (the heartbeat).
  const run = smart => {
    const entries = [];
    let lastPoll = -1e9, polls = 0, worstDelay = 0;
    for (let i = 0; i < 25; i++) entries.push({ date: -i * 180000, direction: "Flat", seen: true });   // history already known
    for (let t = 0; t <= 3 * 3600_000; t += 30000) {
      const top = entries[0].date;
      const gap = smart ? sensorGap(entries, t) : null;
      const due = nextPollAt({ latestAt: top, lastPollAt: lastPoll, gapMs: gap, now: t });
      if (t < due) continue;
      polls++; lastPoll = t;
      const visible = Math.floor((t - 60000) / 180000) * 180000;    // newest reading that has reached Nightscout by t
      const newTop = Math.max(top, visible);
      if (newTop > top) { entries.unshift({ date: newTop, direction: "Flat" }); worstDelay = Math.max(worstDelay, t - (newTop + 60000)); }
    }
    return { polls, worstDelay };
  };
  const old = run(false), now = run(true);
  assert.ok(now.polls <= old.polls * 0.7, `${old.polls} -> ${now.polls}`);
  assert.ok(now.worstDelay <= old.worstDelay, `worst delay ${old.worstDelay} -> ${now.worstDelay}`);
});

// ---------- the full re-read ----------
test("hasHoles: a steady day has none; a 30-minute gap does; the time since the newest reading doesn't", () => {
  const day = []; for (let t = NOW - 26 * 3600_000; t <= NOW - 60000; t += 180000) day.push({ date: t });
  const from = NOW - 26 * 3600_000;
  assert.equal(hasHoles(day, { from, now: NOW }), false);
  assert.equal(hasHoles(day.filter(e => e.date < NOW - 5 * 3600_000 || e.date > NOW - 4.5 * 3600_000), { from, now: NOW }), true);
  assert.equal(hasHoles(day.filter(e => e.date < NOW - 20 * 60000), { from, now: NOW }), false, "fetched by the ordinary request");
});
test("needsFullRefresh: 20 min with a hole, 2 h without, always when empty or 6 h behind", () => {
  const span = 26 * 3600_000;
  const day = []; for (let t = NOW - span + 60000; t <= NOW - 60000; t += 180000) day.push({ date: t });
  assert.equal(needsFullRefresh({ entries: day, fullAt: NOW - 30 * 60000, now: NOW, spanMs: span }), false);
  assert.equal(needsFullRefresh({ entries: day, fullAt: NOW - 3 * 3600_000, now: NOW, spanMs: span }), true);
  const holed = day.filter(e => e.date < NOW - 5 * 3600_000 || e.date > NOW - 4.5 * 3600_000);
  assert.equal(needsFullRefresh({ entries: holed, fullAt: NOW - 30 * 60000, now: NOW, spanMs: span }), true);
  assert.equal(needsFullRefresh({ entries: holed, fullAt: NOW - 10 * 60000, now: NOW, spanMs: span }), false);
  assert.equal(needsFullRefresh({ entries: [], fullAt: NOW, now: NOW, spanMs: span }), true);
  assert.equal(needsFullRefresh({ entries: [{ date: NOW - 7 * 3600_000 }], fullAt: NOW, now: NOW, spanMs: span }), true);
});

// ---------- deferred cloud uploads ----------
function fakeTarget() {
  const t = { pushes: 0, heads: 0, async head() { t.heads++; return { updatedAt: "same" }; }, async fetch() { return { ok: true, state: null }; }, async push() { t.pushes++; return "same"; } };
  return t;
}
const tick = ms => new Promise(r => setTimeout(r, ms));
test("cloud: a deferred save waits, and a normal save meanwhile takes it along (one upload)", async () => {
  const target = fakeTarget(); const state = { history: [{ id: "a" }] };
  const cs = createCloudSync({ target, getState: () => state, mergeRemote: () => false, delayMs: 20 });
  cs.baseline({ updatedAt: "same", history: state.history });
  const deferred = cs.save(false, { defer: true, deferMs: 400 });
  await tick(60);
  assert.equal(target.pushes, 0, "still waiting");
  const normal = cs.save(false);
  await Promise.all([deferred, normal]);
  assert.equal(target.pushes, 1);
});
test("cloud: a deferred save never pushes back one already waiting, and flush() sends at once", async () => {
  const target = fakeTarget(); const state = { history: [] };
  const cs = createCloudSync({ target, getState: () => state, mergeRemote: () => false, delayMs: 30 });
  const a = cs.save(false); const b = cs.save(false, { defer: true, deferMs: 5000 });
  await Promise.all([a, b]);
  assert.equal(target.pushes, 1, "went at the normal time");
  const c = cs.save(false, { defer: true, deferMs: 5000 });
  assert.equal(cs.waiting, true);
  cs.flush();
  await c;
  assert.equal(target.pushes, 2); assert.equal(cs.waiting, false);
});
test("cloud: several deferred saves make one upload", async () => {
  const target = fakeTarget(); const state = { history: [] };
  const cs = createCloudSync({ target, getState: () => state, mergeRemote: () => false });
  const all = [cs.save(false, { defer: true, deferMs: 80 }), cs.save(false, { defer: true, deferMs: 80 }), cs.save(false, { defer: true, deferMs: 80 })];
  await Promise.all(all);
  assert.equal(target.pushes, 1);
});
