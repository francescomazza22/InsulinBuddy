import { test } from "node:test";
import assert from "node:assert/strict";
import { readingAgeShort } from "../../js/glucose-stats.js";

const M = 60000;
test("readingAgeShort: minutes, hours and minutes, days", () => {
  assert.equal(readingAgeShort(16 * M), "16m ago");
  assert.equal(readingAgeShort(59 * M + 59000), "59m ago");
  assert.equal(readingAgeShort(60 * M), "1h ago");
  assert.equal(readingAgeShort(100 * M), "1h 40m ago");   // his 2 Dec pill: 168 from 8:20, at 10:00
  assert.equal(readingAgeShort(26 * 60 * M), "1d ago");
});
test("readingAgeShort: never negative or broken", () => {
  assert.equal(readingAgeShort(-5000), "0m ago");
  assert.equal(readingAgeShort(NaN), "0m ago");
});
