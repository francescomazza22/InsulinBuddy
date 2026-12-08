import { test } from "node:test";
import assert from "node:assert/strict";
import { glucoseGapPaths } from "../../js/glucose-stats.js";

const M = 60000, id = v => v;
const pts = (...ts) => ts.map(t => ({ t: t * M, v: 100 }));

test("readings 5 min apart make one solid line and no dotted bridge", () => {
  const r = glucoseGapPaths(pts(0, 5, 10), t => t / M, id);
  assert.equal((r.line.match(/M/g) || []).length, 1);
  assert.equal(r.bridge, "");
});

test("a 19-minute gap breaks the solid line and is joined by one dotted segment between the two readings", () => {
  const r = glucoseGapPaths(pts(0, 5, 24, 29), t => t / M, id);
  assert.equal((r.line.match(/M/g) || []).length, 2);
  assert.equal(r.bridge, "M5.0,100.0L24.0,100.0");
});

test("a gap longer than 30 minutes stays empty (no line, no bridge)", () => {
  const r = glucoseGapPaths(pts(0, 5, 50), t => t / M, id);
  assert.equal((r.line.match(/M/g) || []).length, 2);
  assert.equal(r.bridge, "");
});

test("exactly 15 minutes is still solid; exactly 30 is still bridged", () => {
  assert.equal(glucoseGapPaths(pts(0, 15), t => t / M, id).bridge, "");
  assert.equal(glucoseGapPaths(pts(0, 30), t => t / M, id).bridge, "M0.0,100.0L30.0,100.0");
});
