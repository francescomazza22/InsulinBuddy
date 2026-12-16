// 2.140.0: a notice dismissed on one device (sensor ending, pen low, supplies) is dismissed on every device.
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeState, mergeStates, statesEquivalent, stampChanges, makeFingerprint, DISMISSED_MAX_AGE_MS } from "../../js/state.js";

const defaults = () => ({ settings: { isf: 50 }, library: [], recipes: [], history: [] });
const st = (over = {}) => normalizeState({ history: [], library: [], recipes: [], ...over }, defaults);

test("a dismissal survives the cloud copy (normalise keeps it)", () => {
  const s = st({ dismissed: { sensor: { v: "123:soon", at: 1000 } } });
  assert.deepEqual(s.dismissed, { sensor: { v: "123:soon", at: 1000 } });
});

test("normalise drops malformed dismissals and defaults to none", () => {
  assert.deepEqual(st().dismissed, {});
  const s = st({ dismissed: { a: { v: 1, at: 5 }, b: null, c: { v: 1 }, d: "x", e: { v: 2, at: "nope" } } });
  assert.deepEqual(Object.keys(s.dismissed), ["a"]);
});

test("dismissing on the phone reaches the iPad: the merge keeps it", () => {
  const phone = st({ dismissed: { sensor: { v: "123:soon", at: 2000 } } });
  const ipad = st();
  const onIpad = mergeStates(ipad, phone, defaults);
  assert.deepEqual(onIpad.dismissed.sensor, { v: "123:soon", at: 2000 });
  assert.equal(statesEquivalent(onIpad, ipad), false, "the iPad must notice the change and redraw");
  const backUp = mergeStates(phone, ipad, defaults);   // the phone uploading again after the iPad
  assert.deepEqual(backUp.dismissed.sensor, { v: "123:soon", at: 2000 });
});

test("the later dismissal of the same notice wins; different notices are both kept", () => {
  const a = st({ dismissed: { sensor: { v: "1:soon", at: 1000 }, "pen:bolus": { v: "k", at: 500 } } });
  const b = st({ dismissed: { sensor: { v: "1:grace", at: 3000 }, "supply:L:x": { v: 1, at: 700 } } });
  for (const m of [mergeStates(a, b, defaults), mergeStates(b, a, defaults)]) {
    assert.deepEqual(m.dismissed.sensor, { v: "1:grace", at: 3000 });
    assert.ok(m.dismissed["pen:bolus"] && m.dismissed["supply:L:x"]);
  }
});

test("a dismissal is not a settings edit (it can't make stale settings win)", () => {
  const s = st({ settingsUpdatedAt: 10 });
  const fp = makeFingerprint(s);
  s.dismissed = { sensor: { v: "x", at: 99 } };
  stampChanges(s, fp, 50);
  assert.equal(s.settingsUpdatedAt, 10);
});

test("old dismissals are pruned", () => {
  const now = 10 * DISMISSED_MAX_AGE_MS;
  const s = st({ dismissed: { old: { v: 1, at: now - DISMISSED_MAX_AGE_MS - 1 }, recent: { v: 1, at: now - 1000 } } });
  stampChanges(s, makeFingerprint(s), now);
  assert.deepEqual(Object.keys(s.dismissed), ["recent"]);
});
