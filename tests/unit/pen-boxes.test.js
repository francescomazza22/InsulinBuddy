// 2.128.0: insulin pens come 5 to a box; any pens left over are in an open box.
import test from "node:test";
import assert from "node:assert/strict";
import { PEN_BOX, penBoxes } from "../../js/supplies.js";

test("a box of insulin holds 5 pens", () => assert.equal(PEN_BOX, 5));
test("12 pens: 2 full boxes and 2 pens in an open box", () => assert.deepEqual(penBoxes(12), { full: 2, open: 2 }));
test("whole boxes: no open box", () => { assert.deepEqual(penBoxes(15), { full: 3, open: 0 }); assert.deepEqual(penBoxes(5), { full: 1, open: 0 }); });
test("fewer than 5: just an open box", () => assert.deepEqual(penBoxes(4), { full: 0, open: 4 }));
test("nothing or nonsense: nothing", () => { assert.deepEqual(penBoxes(0), { full: 0, open: 0 }); assert.deepEqual(penBoxes(-3), { full: 0, open: 0 }); assert.deepEqual(penBoxes(NaN), { full: 0, open: 0 }); });
test("totals across batches add up box by box (each date its own boxes)", () => {
  const lots = [5, 5, 12, 5, 15, 5].map(n => penBoxes(n));   // his bolus pens in London
  assert.deepEqual({ full: lots.reduce((t, b) => t + b.full, 0), open: lots.filter(b => b.open).length }, { full: 9, open: 1 });
});
