import test from "node:test";
import assert from "node:assert/strict";
import { basalDue, usualBasalTime, dueClock } from "../../js/basal-due.js";
import { makeBasalEntry } from "../../js/history.js";
import { planEntryFields } from "../../js/basal-insulin.js";

// Local times, so the tests hold in any time zone
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const LEV2 = { insulin: "levemir", perDay: 2 };
const dose = (ts, slot, units, plan = LEV2) => Object.assign(makeBasalEntry({ units, ts, slot, now: ts }), planEntryFields(plan));
// A week of Levemir: mornings about 07:30, evenings about 22:30
// (and this morning's dose too, unless `morning` is false)
const week = (plan = LEV2, morning = true) => [...[1, 2, 3].flatMap(d => [dose(at(d, 7, 30), "am", 15, plan), dose(at(d, 22, 25 + d), "pm", 17, plan)]),
  ...(morning ? [dose(at(4, 7, 35), "am", 15, plan)] : [])].sort((a, b) => b.ts - a.ts);

test("usual time is the median of his recent doses of that slot", () => {
  assert.equal(usualBasalTime(week(), "pm", LEV2, at(4, 12)), 22 * 60 + 27);
  assert.equal(usualBasalTime(week(), "am", LEV2, at(4, 12)), 7 * 60 + 30);
  assert.equal(usualBasalTime([], "pm", LEV2, at(4, 12)), null);
});

test("an evening dose after midnight keeps the usual time in the evening", () => {
  const h = [dose(at(2, 0, 20), "pm", 17), dose(at(2, 23, 50), "pm", 17), dose(at(3, 23, 40), "pm", 17)];
  assert.equal(usualBasalTime(h, "pm", LEV2, at(4, 12)), 23 * 60 + 50);
});

test("due from an hour before the usual time, with his usual dose", () => {
  const h = week();
  assert.equal(basalDue({ history: h, plan: LEV2, baseline: { am: 15, pm: 17 }, now: at(4, 21, 20) }), null, "too early");
  const d = basalDue({ history: h, plan: LEV2, baseline: { am: 15, pm: 17 }, now: at(4, 21, 40) });
  assert.equal(d.slot, "pm"); assert.equal(d.units, 17); assert.equal(d.from, "usual"); assert.equal(d.insulin, "Levemir");
  assert.equal(d.label, "Evening basal"); assert.equal(d.late, false); assert.equal(dueClock(d.target), "22:27");
});

test("late two hours after the usual time, and gone at midnight", () => {
  const h = week();
  assert.equal(basalDue({ history: h, plan: LEV2, baseline: { pm: 17 }, now: at(4, 23, 50) }).late, false);   // 22:27 + 2h = 00:27
  assert.equal(basalDue({ history: h, plan: LEV2, baseline: { pm: 17 }, now: at(5, 0, 30) }).late, true);
  assert.equal(basalDue({ history: h, plan: LEV2, baseline: { pm: 17 }, now: at(5, 1, 30) }), null, "3 h after 22:27 is the end");
});

test("gone once that dose is logged, from the card or anywhere", () => {
  const h = [dose(at(4, 22, 10), "pm", 17), ...week()];
  assert.equal(basalDue({ history: h, plan: LEV2, baseline: { pm: 17 }, now: at(4, 22, 30) }), null);
  const early = [dose(at(4, 18, 0), "pm", 17), ...week()];   // taken early is still taken
  assert.equal(basalDue({ history: early, plan: LEV2, baseline: { pm: 17 }, now: at(4, 22, 30) }), null);
});

test("no card when he hasn't logged basal in the app for two weeks", () => {
  const old = week().map(e => ({ ...e, ts: e.ts - 20 * 86400000 }));
  assert.equal(basalDue({ history: old, plan: LEV2, baseline: { pm: 17 }, now: at(4, 22, 30) }), null);
  assert.equal(basalDue({ history: [], plan: LEV2, baseline: { pm: 17 }, now: at(4, 22, 30) }), null);
});

test("with no usual dose set, it starts from the last dose of that slot", () => {
  const h = [dose(at(3, 22, 30), "pm", 16), ...week()];
  const d = basalDue({ history: h, plan: LEV2, baseline: null, now: at(4, 22, 30) });
  assert.equal(d.units, 16); assert.equal(d.from, "last");
});

test("a new insulin: only its own doses count, so no card until he has logged it", () => {
  const LAN1 = { insulin: "lantus", perDay: 1, onceSlot: "pm" };
  assert.equal(basalDue({ history: week(), plan: LAN1, baseline: null, now: at(4, 22, 30) }), null);
  const h = [dose(at(3, 21, 0), "pm", 20, LAN1), ...week()];
  const d = basalDue({ history: h, plan: LAN1, baseline: null, now: at(4, 20, 30) });
  assert.equal(d.units, 20); assert.equal(d.insulin, "Lantus"); assert.equal(dueClock(d.target), "21:00");
});

test("once a day: only the chosen slot, never a morning card", () => {
  const LAN1 = { insulin: "lantus", perDay: 1, onceSlot: "pm" };
  const h = [dose(at(3, 21, 0), "pm", 20, LAN1), dose(at(3, 7, 0), "am", 9, LAN1)];
  assert.equal(basalDue({ history: h, plan: LAN1, now: at(4, 7, 0) }), null);
});

test("twice a day: the morning card stops when the evening one starts", () => {
  const h = week(LEV2, false);
  const m = basalDue({ history: h, plan: LEV2, baseline: { am: 15, pm: 17 }, now: at(4, 12, 0) });
  assert.equal(m.slot, "am"); assert.equal(m.late, true);
  assert.equal(basalDue({ history: h, plan: LEV2, baseline: { am: 15, pm: 17 }, now: at(4, 21, 20) }).slot, "am");   // evening starts 21:27
  assert.equal(basalDue({ history: h, plan: LEV2, baseline: { am: 15, pm: 17 }, now: at(4, 21, 30) }).slot, "pm");
});

test("a missed morning dose stays (amber) until the evening card takes over", () => {
  const m = basalDue({ history: week(LEV2, false), plan: LEV2, baseline: { am: 15, pm: 17 }, now: at(4, 20, 0) });
  assert.equal(m.slot, "am"); assert.equal(m.late, true);
});

test("evening never logged in the app: no evening card, whatever the usual dose says", () => {
  const h = week().filter(e => e.basalSlot === "am");
  assert.equal(basalDue({ history: h, plan: LEV2, baseline: { am: 15, pm: 17 }, now: at(4, 22, 0) }), null);
});
