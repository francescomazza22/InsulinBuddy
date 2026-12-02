// 2.103.0: the plain-words verdict and the ratios offered on Trends > Ratio by time of day.
import test from "node:test";
import assert from "node:assert/strict";
import { ratioAdvice, adviceReason, niceRatio, insulinChangePct } from "../../js/ratio-advice.js";

const row = (o = {}) => ({ label: "Morning", kind: "time", current: 12, used: 12, ideal: 17.9, count: 12, affected: 8, withLows: 8, withCorrections: 0, ...o });

test("niceRatio: whole or half grams, tenths below 5 g", () => {
  assert.equal(niceRatio(17.9), 18); assert.equal(niceRatio(17.2), 17); assert.equal(niceRatio(17.3), 17.5);
  assert.equal(niceRatio(6.7), 6.5); assert.equal(niceRatio(3.33), 3.3); assert.equal(niceRatio(0.04), 0.1);
  assert.equal(niceRatio(0), null); assert.equal(niceRatio("x"), null);
});

test("insulin change: a bigger ratio number means less insulin", () => {
  assert.equal(insulinChangePct(12, 18), -33);
  assert.equal(insulinChangePct(10, 8), 25);
  assert.equal(insulinChangePct(0, 8), null);
});

test("Morning set at 1u:12g, ideal 1u:17.9g: less insulin, offers 1u:18g and a halfway 1u:15g", () => {
  const a = ratioAdvice(row());
  assert.equal(a.state, "less"); assert.equal(a.pct, -33);
  assert.equal(a.suggest, 18); assert.equal(a.halfway, 15); assert.equal(a.base, 12); assert.ok(a.baseIsSetting && a.canChange);
});

test("a small difference offers one step, no halfway", () => {
  const a = ratioAdvice(row({ current: 11, ideal: 9.8 }));
  assert.equal(a.state, "more"); assert.equal(a.pct, 12); assert.equal(a.suggest, 10); assert.equal(a.halfway, null);
});

test("within 5%, or rounding to what is set already: about right, nothing offered", () => {
  assert.equal(ratioAdvice(row({ ideal: 12.4 })).state, "close");
  assert.equal(ratioAdvice(row({ ideal: 12.4 })).suggest, null);
  assert.equal(ratioAdvice(row({ current: 18, ideal: 18.1 })).state, "close");
});

test("fewer than 3 meals: figures shown, no change offered", () => {
  const a = ratioAdvice(row({ count: 2, ideal: 20 }));
  assert.equal(a.state, "few"); assert.equal(a.suggest, null); assert.equal(a.halfway, null);
});

test("no meals: nothing to say", () => {
  assert.equal(ratioAdvice(row({ count: 0, ideal: null, used: null })).state, "none");
  assert.equal(ratioAdvice(null).state, "none");
});

test("a range no longer in Settings compares with the ratio used, and can't be changed", () => {
  const a = ratioAdvice(row({ kind: "other", current: null, used: 10, ideal: 14 }));
  assert.equal(a.base, 10); assert.equal(a.baseIsSetting, false); assert.equal(a.canChange, false);
  assert.equal(a.state, "less"); assert.equal(a.suggest, null);
});

test("an activity ratio can be changed like a time range", () => {
  const a = ratioAdvice(row({ kind: "activity", current: 18, ideal: 22 }));
  assert.ok(a.canChange); assert.equal(a.suggest, 22); assert.equal(a.halfway, 20);
});

test("never offers a ratio below 0.1 or a non-number", () => {
  const a = ratioAdvice(row({ current: 0.5, ideal: 0.02 }));
  assert.ok(a.suggest == null || a.suggest >= 0.1);
});

test("the reason sentence", () => {
  assert.equal(adviceReason(row()), "8 of 12 meals were followed by a low.");
  assert.equal(adviceReason(row({ affected: 3, withLows: 2, withCorrections: 1 })), "3 of 12 meals were followed by a low or a correction.");
  assert.equal(adviceReason(row({ affected: 1, count: 1, withLows: 0, withCorrections: 1 })), "1 of 1 meal was followed by a correction.");
  assert.equal(adviceReason(row({ affected: 0 })), "None were followed by a low or a correction.");
  assert.equal(adviceReason(row({ count: 0 })), "");
});
