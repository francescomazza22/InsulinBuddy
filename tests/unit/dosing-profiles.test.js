// Dosing profiles (2.115.0): London / Bologna copies of the meal ratios and usual basal. The live settings stay the only
// thing a dose reads; a switch must put exactly the chosen profile's ratios and basal in use and touch nothing else.
import test from "node:test";
import assert from "node:assert/strict";
import {
  profilesOn, activeProfile, profileList, startProfiles, syncActiveProfile, profilePreview, switchProfile, addProfile,
  renameProfile, removeProfile, stopProfiles, namesInOtherProfiles, profileNameProblem, profileProblems, MAX_PROFILES, copyProfile, valuesOf
} from "../../js/dosing-profiles.js";
import { dosingChanges } from "../../js/dosing-changes.js";
import { buildMealEntry } from "../../js/core/meal-entry.js";
import { validateSettings } from "../../js/core/schema.js";
import { computeDose } from "../../js/calc.js";

const base = () => ({
  isf: 40, target: 110, maxDose: 20, units: "mgdl", rounding: "0.5",
  timeRatios: [
    { id: "tr-morning", name: "Morning", start: "06:00", end: "11:00", ratio: 10, color: "#f00" },
    { id: "tr-sun", name: "Sunday", start: "06:00", end: "22:00", ratio: 8, days: [0], color: "#0f0" }
  ],
  activityRatios: [{ id: "ar-run", name: "Run", ratio: 15, color: "#00f" }],
  basalBaseline: { am: 7, pm: 8 },
  nightscoutUrl: "https://x.example"
});

test("off by default; starting makes London and Bologna, both copies, London in use", () => {
  const s = base();
  assert.equal(profilesOn(s), false);
  assert.equal(activeProfile(s), null);
  assert.ok(startProfiles(s));
  assert.deepEqual(profileList(s).map(p => [p.name, p.active]), [["London", true], ["Bologna", false]]);
  assert.deepEqual(s.dosingProfiles.list[1].timeRatios, s.timeRatios);
  assert.notEqual(s.dosingProfiles.list[1].timeRatios, s.timeRatios, "a copy, not the same list");
  assert.equal(startProfiles(s), false, "starting twice does nothing");
  assert.deepEqual(validateSettings(s), []);
});

test("editing the live ratios changes only the profile in use", () => {
  const s = base(); startProfiles(s);
  s.timeRatios[0].ratio = 12; s.basalBaseline.am = 6;
  assert.ok(syncActiveProfile(s));
  assert.equal(s.dosingProfiles.list[0].timeRatios[0].ratio, 12);
  assert.equal(s.dosingProfiles.list[1].timeRatios[0].ratio, 10);
  assert.equal(s.dosingProfiles.list[1].basalBaseline.am, 7);
  assert.equal(syncActiveProfile(s), false, "nothing new to copy");
});

test("switching puts the other profile's ratios and basal in use, keeps the shared settings, and switches back", () => {
  const s = base(); startProfiles(s);
  const bologna = s.dosingProfiles.list[1].id, london = s.dosingProfiles.list[0].id;
  // make Bologna different: switch, edit, save
  switchProfile(s, bologna);
  s.timeRatios[0].ratio = 7; s.activityRatios[0].ratio = 12; s.basalBaseline = { am: 9, pm: 10 };
  syncActiveProfile(s);
  const back = switchProfile(s, london);
  assert.deepEqual(back, { from: "Bologna", to: "London" });
  assert.equal(s.timeRatios[0].ratio, 10);
  assert.equal(s.activityRatios[0].ratio, 15);
  assert.deepEqual(s.basalBaseline, { am: 7, pm: 8 });
  const there = switchProfile(s, bologna);
  assert.deepEqual(there, { from: "London", to: "Bologna" });
  assert.equal(s.timeRatios[0].ratio, 7);
  assert.deepEqual(s.basalBaseline, { am: 9, pm: 10 });
  for (const k of ["isf", "target", "maxDose", "units", "rounding", "nightscoutUrl"]) assert.equal(s[k], base()[k], `${k} is shared`);
  assert.equal(switchProfile(s, bologna), null, "already in use");
  assert.equal(switchProfile(s, "nope"), null);
});

test("a dose after a switch uses the new profile's ratio, through computeDose", () => {
  const s = base(); startProfiles(s);
  const bologna = s.dosingProfiles.list[1];
  bologna.timeRatios[0].ratio = 5;
  switchProfile(s, bologna.id);
  const r = s.timeRatios.find(x => x.id === "tr-morning");
  const d = computeDose({ carbs: 50, ratio: r.ratio, correctionOn: false, settings: s });
  assert.equal(d.finalDose, 10);
});

test("the switch preview lists exactly what changes; the notice names the profile", () => {
  const s = base(); startProfiles(s);
  const b = s.dosingProfiles.list[1]; b.timeRatios[0].ratio = 12; b.basalBaseline = { am: 6, pm: 8 };
  const lines = dosingChanges(s, profilePreview(s, b.id));
  assert.deepEqual(lines, ["Morning: 1u:10g → 1u:12g", "Usual morning basal: 7 → 6 u"]);
  const before = JSON.parse(JSON.stringify(s));
  switchProfile(s, b.id);
  assert.equal(dosingChanges(before, s)[0], "Profile in use: London → Bologna");
});

test("names: unique ignoring case, not empty, not too long; add, rename, remove", () => {
  const s = base(); startProfiles(s);
  assert.match(profileNameProblem(s, " london "), /already/);
  assert.match(profileNameProblem(s, "  "), /name/);
  assert.match(profileNameProblem(s, "x".repeat(40)), /24/);
  assert.equal(profileNameProblem(s, "London", s.dosingProfiles.list[0].id), null, "own name is fine when renaming");
  const id = addProfile(s, "Holiday");
  assert.ok(id);
  assert.equal(addProfile(s, "holiday"), null);
  assert.ok(renameProfile(s, id, "Ski trip"));
  assert.equal(profileList(s).find(p => p.id === id).name, "Ski trip");
  assert.equal(removeProfile(s, s.dosingProfiles.active), false, "the one in use can't be removed");
  assert.ok(removeProfile(s, id));
  for (let i = profileList(s).length; i < MAX_PROFILES; i++) assert.ok(addProfile(s, "P" + i));
  assert.equal(addProfile(s, "One too many"), null);
});

test("removing down to one profile, or stopping, switches profiles off and keeps the settings in use", () => {
  const s = base(); startProfiles(s);
  const bologna = s.dosingProfiles.list[1].id;
  switchProfile(s, bologna); s.timeRatios[0].ratio = 7;
  assert.ok(removeProfile(s, s.dosingProfiles.list[0].id));
  assert.equal(s.dosingProfiles, null);
  assert.equal(s.timeRatios[0].ratio, 7);
  const t = base(); startProfiles(t);
  assert.ok(stopProfiles(t)); assert.equal(t.dosingProfiles, null); assert.equal(t.timeRatios[0].ratio, 10);
});

test("a range name used by another profile is reported, so renaming here doesn't relabel that profile's meals", () => {
  const s = base(); startProfiles(s);
  s.dosingProfiles.list[1].activityRatios[0].name = "Walk";
  const names = namesInOtherProfiles(s);
  assert.ok(names.has("Morning") && names.has("Walk") && !names.has("Run"));
  assert.equal(namesInOtherProfiles(base()).size, 0);
});

test("meals record the profile only when profiles are on", () => {
  const args = { now: new Date(2026, 11, 7, 8), mealType: "breakfast", periodEntry: { name: "Morning" }, ratioEntry: { name: "Morning", ratio: 10 }, items: [], eatingOut: false, noInsulin: false, computed: { mealDose: 1, correctionDose: 0 }, glucoseVal: null };
  assert.equal(buildMealEntry(args).profile, undefined);
  assert.equal(buildMealEntry({ ...args, profile: "Bologna" }).profile, "Bologna");
});

test("schema: a broken profiles object only warns", () => {
  const s = base();
  s.dosingProfiles = { active: "x", list: [{ id: "a b\"", name: "", timeRatios: 3 }] };
  const p = validateSettings(s);
  assert.ok(p.length >= 3);
  assert.ok(p.every(x => x.severity === "warn"));
  assert.deepEqual(profileProblems(null), []);
});

test("copy: a profile not in use takes another's values; the live settings don't move", () => {
  const s = base(); startProfiles(s);
  const [lon, bol] = s.dosingProfiles.list;
  bol.timeRatios[0].ratio = 6; bol.basalBaseline = { am: 9, pm: 10 };
  s.timeRatios[0].ratio = 11;   // an unsaved edit to London: copying must use it
  assert.ok(copyProfile(s, bol.id, lon.id));
  assert.equal(bol.timeRatios[0].ratio, 11);
  assert.deepEqual(bol.basalBaseline, { am: 7, pm: 8 });
  assert.equal(s.timeRatios[0].ratio, 11);
  assert.equal(bol.name, "Bologna", "names stay");
  bol.timeRatios[0].ratio = 3;
  assert.notEqual(lon.timeRatios[0].ratio, 3, "a copy, not shared lists");
  assert.equal(copyProfile(s, bol.id, bol.id), false);
  assert.equal(copyProfile(s, bol.id, "nope"), false);
});

test("copy: into the profile in use changes the live settings (the next dose)", () => {
  const s = base(); startProfiles(s);
  const [lon, bol] = s.dosingProfiles.list;
  bol.timeRatios[0].ratio = 6; bol.activityRatios[0].ratio = 11; bol.basalBaseline = { am: 9, pm: 10 };
  assert.ok(copyProfile(s, lon.id, bol.id));
  assert.equal(s.timeRatios[0].ratio, 6);
  assert.equal(s.activityRatios[0].ratio, 11);
  assert.deepEqual(s.basalBaseline, { am: 9, pm: 10 });
  assert.equal(s.dosingProfiles.active, lon.id, "still London in use");
  assert.equal(computeDose({ carbs: 60, ratio: s.timeRatios[0].ratio, correctionOn: false, settings: s }).finalDose, 10);
  assert.equal(copyProfile(s, lon.id, bol.id), false, "already the same");
  assert.deepEqual(valuesOf(s, lon.id).basalBaseline, { am: 9, pm: 10 });
});

import { setProfileBasal, basalForSwitch } from "../../js/dosing-profiles.js";
import * as DP from "../../js/dosing-profiles.js";
const basalSettings = () => { const s = { timeRatios: [{ id: "a", name: "Day", ratio: 10 }], activityRatios: [], basalBaseline: { am: 9, pm: 17 }, dosingProfiles: null }; DP.startProfiles(s); return s; };
const basalOf = (s, id) => DP.valuesOf(s, id).basalBaseline;

test("2.152.0: a profile's basal can be changed in use or not, and each profile keeps its own through switches", () => {
  const s = basalSettings();
  assert.equal(setProfileBasal(s, "bologna", { pm: 14 }), true);
  assert.deepEqual([basalOf(s, "bologna"), basalOf(s, "london"), s.basalBaseline], [{ am: 9, pm: 14 }, { am: 9, pm: 17 }, { am: 9, pm: 17 }], "London's, in use, isn't touched");
  DP.switchProfile(s, "bologna");
  assert.deepEqual(s.basalBaseline, { am: 9, pm: 14 }, "live once switched");
  assert.equal(setProfileBasal(s, "bologna", { am: 8 }), true);
  assert.deepEqual([s.basalBaseline, basalOf(s, "bologna")], [{ am: 8, pm: 14 }, { am: 8, pm: 14 }], "in use: live and saved");
  DP.switchProfile(s, "london");
  assert.deepEqual([s.basalBaseline, basalOf(s, "bologna")], [{ am: 9, pm: 17 }, { am: 8, pm: 14 }]);
  assert.equal(setProfileBasal(s, "london", { am: 9 }), false, "no change");
  assert.equal(setProfileBasal(s, "nowhere", { am: 1 }), false);
  assert.equal(setProfileBasal({ dosingProfiles: null, basalBaseline: { am: 9, pm: 17 } }, "london", { am: 1 }), false);
  assert.equal(s.timeRatios[0].ratio, 10);
});
test("2.152.0: switching to a profile with no basal starts from the one in use; its own doses always win", () => {
  const s = basalSettings();
  s.dosingProfiles.list[1].basalBaseline = { am: null, pm: 12 };
  assert.deepEqual(basalForSwitch(s, "bologna"), { doses: { am: 9, pm: 12 }, carried: ["am"], from: { am: 9, pm: 17 } });
  s.dosingProfiles.list[1].basalBaseline = null;
  assert.deepEqual(basalForSwitch(s, "bologna").doses, { am: 9, pm: 17 });
  assert.equal(basalForSwitch(s, "nope"), null);
  assert.deepEqual(basalOf(s, "bologna"), { am: null, pm: null }, "asking changes nothing");
});
