import test from "node:test";
import assert from "node:assert/strict";
import { calmLine } from "../../js/glucose-stats.js";

const MIN = 60000, day = vs => vs.map((mgdl, i) => ({ at: i * 2 * MIN, mgdl }));
const zone = v => v < 70 ? "low" : v > 180 ? "high" : "in";
const jag = v => v.slice(1).reduce((s, r, i) => s + Math.abs(r.mgdl - v[i].mgdl), 0);

test("small jitter is calmed, times and count unchanged", () => {
  const rs = day(Array.from({ length: 200 }, (_, i) => 120 + Math.round(20 * Math.sin(i / 30)) + (i % 2 ? 4 : -4)));
  const out = calmLine(rs);
  assert.deepEqual(out.map(r => r.at), rs.map(r => r.at));
  assert.ok(jag(out) < jag(rs) / 5, `${jag(out)} vs ${jag(rs)}`);
});
test("a short low is drawn exactly as deep as it was", () => {
  const rs = day([82, 81, 77, 76, 71, 63, 60, 63, 72, 91, 98, 95, 87, 85, 84]);
  const out = calmLine(rs);
  rs.forEach((r, i) => { if (r.mgdl < 70) assert.equal(out[i].mgdl, r.mgdl); });
});
test("no reading ever changes zone, and the highest and lowest stay", () => {
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const rs = day(Array.from({ length: 700 }, (_, i) => Math.round(125 + 90 * Math.sin(i / 50) + 24 * (rnd() - 0.5))));
  const out = calmLine(rs), v = rs.map(r => r.mgdl), o = out.map(r => r.mgdl);
  rs.forEach((r, i) => assert.equal(zone(o[i]), zone(r.mgdl)));
  assert.equal(Math.max(...o), Math.max(...v)); assert.equal(Math.min(...o), Math.min(...v));
});
test("nothing is averaged across a gap, input untouched", () => {
  const rs = [{ at: 0, mgdl: 100 }, { at: 2 * MIN, mgdl: 100 }, { at: 40 * MIN, mgdl: 160 }, { at: 42 * MIN, mgdl: 160 }], copy = structuredClone(rs);
  assert.deepEqual(calmLine(rs), copy); assert.deepEqual(rs, copy);
  assert.deepEqual(calmLine([]), []);
});
