// 2.82.2: which layout a device gets (js/boot-head.js). Mouse for a precise, hovering pointer on a computer (2.103.1: even
// one with a touchscreen); iPhone, iPad (with or without a trackpad) and Android stay touch; a saved choice wins.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const src = fs.readFileSync(new URL("../../js/boot-head.js", import.meta.url), "utf8");
function device({ fine, hover, touchPoints, saved = null, anyFine = fine, anyHover = hover, ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131" }) {
  const attrs = {};
  const root = { setAttribute: (k, v) => { attrs[k] = v; }, getAttribute: k => attrs[k] };
  const store = saved == null ? {} : { "insulinBuddy.input": saved };
  const window = {
    matchMedia: q => ({ matches: q === "(pointer: fine)" ? fine : q === "(hover: hover)" ? hover : q === "(any-pointer: fine)" ? anyFine : q === "(any-hover: hover)" ? anyHover : false }),
  };
  const ctx = {
    window, navigator: { maxTouchPoints: touchPoints, userAgent: ua },
    document: { documentElement: root, querySelector: () => null },
    localStorage: { getItem: k => (k in store ? store[k] : null) },
    Date,
  };
  window.document = ctx.document;
  vm.runInNewContext(src, ctx);
  return { mode: attrs["data-input"], api: window.ibInputMode };
}

test("a PC with a mouse gets the mouse layout", () => {
  assert.equal(device({ fine: true, hover: true, touchPoints: 0 }).mode, "mouse");
});
const IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/131 Mobile";
test("iPhone and iPad get touch", () => {
  assert.equal(device({ fine: false, hover: false, touchPoints: 5, ua: IPHONE }).mode, "touch");
  assert.equal(device({ fine: false, hover: false, touchPoints: 5, ua: IPAD }).mode, "touch");
});
test("an iPad with a trackpad still gets touch, whatever its pointer reports", () => {
  assert.equal(device({ fine: true, hover: true, touchPoints: 5, ua: IPAD }).mode, "touch");
  assert.equal(device({ fine: true, hover: true, touchPoints: 5, ua: IPHONE }).mode, "touch");
  assert.equal(device({ fine: true, hover: true, touchPoints: 5, ua: ANDROID }).mode, "touch");
});
test("a Mac with a trackpad gets mouse (no touch points)", () => {
  assert.equal(device({ fine: true, hover: true, touchPoints: 0, ua: IPAD }).mode, "mouse");
});
test("2.103.1: a Windows touchscreen laptop used with its touchpad gets mouse", () => {
  assert.equal(device({ fine: true, hover: true, touchPoints: 10 }).mode, "mouse");
});
test("a Windows tablet with no mouse (coarse pointer) gets touch; no pointer at all gets touch", () => {
  assert.equal(device({ fine: false, hover: false, touchPoints: 10 }).mode, "touch");
  assert.equal(device({ fine: false, hover: false, touchPoints: 0 }).mode, "touch");
});
test("a saved choice wins over the automatic one, both ways", () => {
  assert.equal(device({ fine: false, hover: false, touchPoints: 5, saved: "mouse" }).mode, "mouse");
  assert.equal(device({ fine: true, hover: true, touchPoints: 0, saved: "touch" }).mode, "touch");
  assert.equal(device({ fine: true, hover: true, touchPoints: 0, saved: "nonsense" }).mode, "mouse");
});
test("ibInputMode reports the choice, what's in use and what automatic would pick", () => {
  const d = device({ fine: true, hover: true, touchPoints: 0 });
  assert.deepEqual({ ...d.api("touch") }, { pref: "touch", mode: "touch", auto: "mouse" });
  assert.deepEqual({ ...d.api("auto") }, { pref: "auto", mode: "mouse", auto: "mouse" });
});

test("2.137.1: a PC whose touchscreen is the main pointer but which has a mouse or touchpad gets mouse", () => {
  assert.equal(device({ fine: false, hover: false, anyFine: true, anyHover: true, touchPoints: 10 }).mode, "mouse");
  // an iPad with a trackpad still stays touch
  assert.equal(device({ fine: false, hover: false, anyFine: true, anyHover: true, touchPoints: 5, ua: IPAD }).mode, "touch");
});
