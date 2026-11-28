// First-run welcome (2.106.0): who sees it, the order of its steps, and the dosing step's checks.
import test from "node:test";
import assert from "node:assert/strict";
import { shouldShowWelcome, nextWelcomeStep, prevWelcomeStep, welcomeProgress, readWelcomeDosing, applyWelcomeDosing } from "../../js/welcome.js";

const fresh = { done: false, signedIn: false, historyCount: 0, settingsOwner: null, locked: false };

test("only a device that has never been set up sees the welcome", () => {
  assert.equal(shouldShowWelcome(fresh), true);
  assert.equal(shouldShowWelcome({ ...fresh, done: true }), false, "finished before");
  assert.equal(shouldShowWelcome({ ...fresh, signedIn: true }), false, "an account is signed in");
  assert.equal(shouldShowWelcome({ ...fresh, historyCount: 1 }), false, "a meal is logged");
  assert.equal(shouldShowWelcome({ ...fresh, settingsOwner: "user-1" }), false, "an account has synced here");
  assert.equal(shouldShowWelcome({ ...fresh, locked: true }), false, "a passphrase lock is set");
});

test("step order: new account, existing account, this device only", () => {
  const walk = (flags, from = "welcome") => { const out = [from]; let s = from; while (s !== "done") { s = nextWelcomeStep(s, flags); out.push(s); } return out; };
  assert.deepEqual(walk({ signedIn: true }), ["welcome", "account", "security", "dosing", "connect", "look", "done"]);
  assert.deepEqual(walk({ signedIn: false }), ["welcome", "account", "dosing", "connect", "look", "done"], "email still to confirm: no two-step step");
  assert.deepEqual(walk({ signin: true }), ["welcome", "account", "done"], "signing in takes the account's settings: no setup");
  assert.deepEqual(walk({ localOnly: true }), ["welcome", "dosing", "connect", "look", "done"]);
  assert.equal(prevWelcomeStep("dosing", { localOnly: true }), "welcome");
  assert.equal(prevWelcomeStep("dosing", { signedIn: true }), "security");
  assert.equal(prevWelcomeStep("dosing", {}), "account");
  assert.equal(prevWelcomeStep("done", { signin: true }), "account");
  assert.equal(prevWelcomeStep("done", {}), "look");
  assert.deepEqual(["welcome", "account", "security", "dosing", "connect", "look", "done"].map(welcomeProgress), [0, 1, 2, 3, 4, 5, 0]);
});

const ratios = { "tr-morning": "12", "tr-lunch": "6", "tr-evening": "9,5", "tr-night": "10" };
const names = { "tr-morning": "Morning", "tr-lunch": "Lunch", "tr-evening": "Evening", "tr-night": "Night" };
const full = { units: "mgdl", ratios, target: "165", isf: "40", maxDose: "40", basalAm: "10", basalPm: "18" };

test("dosing: nothing is filled in for you — every required number must be typed", () => {
  const empty = readWelcomeDosing({ units: "mgdl", ratios: { "tr-morning": "", "tr-lunch": "", "tr-evening": "", "tr-night": "" }, target: "", isf: "", maxDose: "", basalAm: "", basalPm: "" }, names);
  assert.equal(empty.ok, false);
  assert.deepEqual(empty.errors.map(e => e.field).sort(), ["isf", "maxDose", "target", "tr-evening", "tr-lunch", "tr-morning", "tr-night"].sort());
  assert.match(empty.errors[0].message, /Morning/);
});

test("dosing: typed values are read (decimal commas too) and basal is optional", () => {
  const r = readWelcomeDosing(full, names);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.values, { units: "mgdl", ratios: { "tr-morning": 12, "tr-lunch": 6, "tr-evening": 9.5, "tr-night": 10 }, target: 165, isf: 40, maxDose: 40, basalAm: 10, basalPm: 18 });
  const noBasal = readWelcomeDosing({ ...full, basalAm: "", basalPm: " " }, names);
  assert.equal(noBasal.ok, true);
  assert.equal(noBasal.values.basalAm, null);
  assert.equal(noBasal.values.basalPm, null);
});

test("dosing: typos and wrong units are caught", () => {
  const bad = readWelcomeDosing({ ...full, target: "9", maxDose: "400", ratios: { ...ratios, "tr-lunch": "0" } }, names);
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.errors.map(e => e.field).sort(), ["maxDose", "target", "tr-lunch"]);
  assert.match(bad.errors.find(e => e.field === "target").message, /mg\/dL/);
  const mmol = readWelcomeDosing({ ...full, units: "mmol", target: "9,2", isf: "2,2" }, names);
  assert.equal(mmol.ok, true, JSON.stringify(mmol.errors));
  assert.equal(mmol.values.target, 9.2);
  assert.equal(readWelcomeDosing({ ...full, units: "mmol" }, names).ok, false, "165 mmol/L is a typo");
  assert.equal(readWelcomeDosing({ ...full, maxDose: "abc" }, names).ok, false);
});

test("dosing is applied to a copy: ratios by id, units, target, correction, max and basal", () => {
  const settings = {
    units: "mgdl", target: 100, isf: 50, maxDose: 15, rounding: "0.5",
    timeRatios: [{ id: "tr-morning", name: "Morning", ratio: 10 }, { id: "tr-lunch", name: "Lunch", ratio: 8 }, { id: "tr-x", name: "Extra", ratio: 7 }],
    basalBaseline: { am: null, pm: null }
  };
  const before = structuredClone(settings);
  const v = readWelcomeDosing({ ...full, ratios: { "tr-morning": "12", "tr-lunch": "6" } }, names).values;
  const out = applyWelcomeDosing(settings, v);
  assert.deepEqual(settings, before, "the original is untouched");
  assert.deepEqual(out.timeRatios.map(r => r.ratio), [12, 6, 7]);
  assert.equal(out.target, 165); assert.equal(out.isf, 40); assert.equal(out.maxDose, 40); assert.equal(out.rounding, "0.5");
  assert.deepEqual(out.basalBaseline, { am: 10, pm: 18 });
});
