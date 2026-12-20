// 2.153.0: Trends works out the ideal ratio from the meals logged with the dosing profile in use (Francesco: "data are not
// coherent unless they come from a consistent location profile").
import test from "node:test";
import assert from "node:assert/strict";
import { idealRatioByBracket } from "../../js/calc.js";
import { startProfiles, switchProfile, renameProfile, entryProfileId, activeProfileFilter } from "../../js/dosing-profiles.js";

const H = 3600000, T0 = Date.UTC(2026, 11, 1, 12);
const settingsWithProfiles = () => {
  const s = { timeRatios: [{ id: "d", name: "Day", ratio: 10, start: "00:00", end: "23:59" }], activityRatios: [], basalBaseline: { am: 10, pm: 18 }, dosingProfiles: null };
  startProfiles(s);   // London (in use), Bologna
  return s;
};
const meal = (ts, profile, over = {}) => ({ id: "m" + ts, ts, mealType: "lunch", ratioLabel: "Day", ratioValue: 10, totalCarbs: 60, mealDose: 6, correctionDose: 0, ...(profile ? { profile } : {}), ...over });
const low = (ts, g = 15, profile) => ({ id: "l" + ts, ts, mealType: "snack", noInsulin: true, totalCarbs: g, mealDose: 0, correctionDose: 0, ...(profile ? { profile } : {}) });

test("an entry's profile: by name, by the id a renamed profile was made from, older entries go to the first profile", () => {
  const s = settingsWithProfiles();
  assert.equal(entryProfileId({ profile: "Bologna" }, s), "bologna");
  assert.equal(entryProfileId({ profile: "london" }, s), "london");
  assert.equal(entryProfileId({}, s), "london");
  assert.equal(entryProfileId({ profile: "Paris" }, s), null);
  renameProfile(s, "bologna", "Casa");
  assert.equal(entryProfileId({ profile: "Bologna" }, s), "bologna");
  assert.equal(entryProfileId({ profile: "Casa" }, s), "bologna");
  assert.equal(entryProfileId({ profile: "Bologna" }, { timeRatios: [] }), null);   // profiles off
});

test("the filter follows the profile in use; with profiles off every meal passes", () => {
  const s = settingsWithProfiles();
  let f = activeProfileFilter(s);
  assert.equal(f.name, "London");
  assert.equal(f.test(meal(T0, "London")), true);
  assert.equal(f.test(meal(T0, "Bologna")), false);
  assert.equal(f.test(meal(T0, null)), true);
  switchProfile(s, "bologna");
  f = activeProfileFilter(s);
  assert.equal(f.name, "Bologna");
  assert.equal(f.test(meal(T0, "Bologna")), true);
  assert.equal(f.test(meal(T0, null)), false);
  const off = activeProfileFilter({ timeRatios: [] });
  assert.equal(off.name, null);
  assert.equal(off.test(meal(T0, "Bologna")), true);
});

test("ideal ratio: only the profile's meals count; the others are reported apart, not as hidden meals", () => {
  const s = settingsWithProfiles();
  switchProfile(s, "bologna");
  // London meal needed a low treatment (ideal weaker); Bologna meals were right.
  const entries = [meal(T0, "London"), low(T0 + H, 20, "London"), meal(T0 + 24 * H, "Bologna"), meal(T0 + 48 * H, "Bologna")];
  const all = idealRatioByBracket(entries, s, 3);
  const day = r => r.rows.find(x => x.label === "Day");
  assert.equal(day(all).count, 3);
  assert.notEqual(Math.round(day(all).ideal * 10) / 10, 10);   // mixed: pulled by the London low
  const f = activeProfileFilter(s);
  const mine = idealRatioByBracket(entries, s, 3, { include: f.test });
  assert.equal(day(mine).count, 2);
  assert.equal(day(mine).ideal, 10);
  assert.equal(day(mine).skipped, 0);
  assert.equal(mine.outside, 1);
  assert.equal(mine.lowsCounted, 0);   // the low after the London meal stays with it
  assert.equal(mine.total, 2);
});

test("a low after an other-profile meal never moves onto an earlier meal of the profile in use", () => {
  const s = settingsWithProfiles();   // London in use
  const entries = [meal(T0, "London"), meal(T0 + H, "Bologna"), low(T0 + 2 * H, 20)];
  const r = idealRatioByBracket(entries, s, 3, { include: activeProfileFilter(s).test });
  const day = r.rows.find(x => x.label === "Day");
  assert.equal(day.count, 1);
  assert.equal(day.ideal, 10);
  assert.equal(r.outside, 1);
});
