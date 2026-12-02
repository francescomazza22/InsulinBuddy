// 2.102.0: icons and colours across Settings and Insights come from one file (js/card-icons.js).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CARD_ICONS, TITLE_ICONS, TINTS, cardBadge, titleBadge, statusIcon, emptyIcon, iconSvg } from "../../js/card-icons.js";
import { build } from "../../tools/make-card-icons.mjs";
import { contrast } from "../../tools/contrast-colours.mjs";

const read = f => fs.readFileSync(new URL("../../" + f, import.meta.url), "utf8");
const DOT = iconSvg("no-such-icon");

test("every icon key names a real drawing and a defined colour", () => {
  for (const [key, [icon, tint]] of Object.entries(CARD_ICONS)) {
    assert.notEqual(iconSvg(icon), DOT, `${key}: icon ${icon} missing`);
    assert.ok(TINTS.includes(tint), `${key}: tint ${tint} unknown`);
  }
  for (const [title, key] of Object.entries(TITLE_ICONS)) assert.ok(CARD_ICONS[key], `${title} → ${key}`);
});

test("every colour has a day and a night shade, and the icon shade is readable on cards in both", () => {
  const css = read("style.css");
  for (const t of TINTS) {
    const day = new RegExp(`^\\.tint--${t} \\{ --sec: (#[0-9A-F]{6}); --sec-ink: (#[0-9A-F]{6}); \\}`, "m").exec(css);
    const night = new RegExp(`^html\\[data-theme="dark"\\] \\.tint--${t} \\{ --sec: (#[0-9A-F]{6}); --sec-ink: (#[0-9A-F]{6}); \\}`, "m").exec(css);
    assert.ok(day && night, `tint ${t} not defined for day and night`);
    assert.ok(contrast(day[2], "#FFFFFF") >= 3, `${t} by day: ${contrast(day[2], "#FFFFFF").toFixed(2)}`);
    assert.ok(contrast(night[2], "#1C1C1E") >= 3, `${t} at night: ${contrast(night[2], "#1C1C1E").toFixed(2)}`);
  }
});

test("ordinary figures are never red: red is only for a failed status", () => {
  for (const [key, [, tint]] of Object.entries(CARD_ICONS)) assert.notEqual(tint, "red", key);
  assert.match(statusIcon("Cloud sync", "error"), /tint--red/);
});

test("index.html badges are in step with js/card-icons.js (run node tools/make-card-icons.mjs)", () => {
  const html = read("index.html");
  assert.equal(build(html), html);
  assert.ok((html.match(/data-ci="/g) || []).length >= 30);
  assert.doesNotMatch(html, /icon-badge--(account|nightscout|privacy)|class="icon-inline"/);
});

test("insight cards drawn in app.js all get an icon", () => {
  const app = read("app.js");
  const drawn = [...app.matchAll(/insCard\("([^"]+)"/g)].map(m => m[1]);
  assert.ok(drawn.length >= 10);
  for (const t of drawn) assert.ok(TITLE_ICONS[t], `no icon for insight card "${t}"`);
});

test("badges add no text, so card titles read exactly as before", () => {
  const strip = h => h.replace(/<[^>]+>/g, "");
  assert.equal(strip(cardBadge("carbs")), "");
  assert.equal(strip(titleBadge("Activity summary")), "");
  assert.equal(strip(emptyIcon("meals")), "");
  assert.equal(cardBadge("nope"), "");
  assert.match(cardBadge("carbs"), /aria-hidden="true"/);
});

test("status rows: an icon for the service, coloured by how it's doing", () => {
  assert.match(statusIcon("Nightscout read", "ok"), /tint--green/);
  assert.match(statusIcon("Offline access", "warn"), /tint--orange/);
  assert.match(statusIcon("Cloud account", "off"), /tint--grey/);
  assert.notEqual(statusIcon("Nightscout read", "ok"), statusIcon("Nightscout write", "ok"));
  assert.match(statusIcon("Something new", "weird"), /status-icon--off/);
});
