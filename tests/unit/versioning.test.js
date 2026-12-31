// Version numbers follow docs/VERSIONING.md: MAJOR.MINOR.PATCH, each release one step up from the one before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHANGELOG } from "../../js/changelog.js";
import { RELEASE } from "../../js/release.js";

const ROOT = new URL("../../", import.meta.url);
const parse = v => v.split(".").map(Number);
const versions = CHANGELOG.map(c => c.version);

test("every version is plain MAJOR.MINOR.PATCH (no leading zeros, no labels)", () => {
  for (const v of versions) assert.match(v, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/, v);
});

test("no version is listed twice", () => {
  assert.equal(new Set(versions).size, versions.length);
});

test("newest first, and each release is exactly one step up from the one below it", () => {
  for (let i = 0; i < versions.length - 1; i++) {
    const [a, b] = [parse(versions[i + 1]), parse(versions[i])];   // a = older, b = newer
    const patch = b[0] === a[0] && b[1] === a[1] && b[2] === a[2] + 1;
    const minor = b[0] === a[0] && b[1] === a[1] + 1 && b[2] === 0;
    const major = b[0] === a[0] + 1 && b[1] === 0 && b[2] === 0;
    assert.ok(patch || minor || major, `${versions[i + 1]} -> ${versions[i]} is not one patch, minor or major step`);
  }
});

test("the history starts at 1.0.0", () => {
  assert.equal(versions[versions.length - 1], "1.0.0");
});

test("every release has a summary and at least one change", () => {
  for (const c of CHANGELOG) {
    assert.ok(typeof c.summary === "string" && c.summary.trim(), `${c.version}: summary`);
    assert.ok(Array.isArray(c.changes) && c.changes.length > 0, `${c.version}: changes`);
  }
});

test("sw.js CACHE_VERSION and package.json match the newest release", () => {
  const sw = readFileSync(new URL("sw.js", ROOT), "utf8").match(/const CACHE_VERSION = "([^"]+)"/);
  const pkg = JSON.parse(readFileSync(new URL("package.json", ROOT), "utf8"));
  assert.equal(sw && sw[1], versions[0], "sw.js CACHE_VERSION");
  assert.equal(pkg.version, versions[0], "package.json version");
});

// 2.158.1: the app shows its version from js/release.js and reads the whole history only when it is opened.
test("js/release.js is the newest release, and app.js doesn't load the whole history at start", () => {
  const { version, date, summary } = CHANGELOG[0];
  assert.deepEqual(RELEASE, { version, date, summary }, "run  node tools/make-diagnose.mjs");
  const app = readFileSync(new URL("app.js", ROOT), "utf8");
  assert.doesNotMatch(app, /^\s*import\s[^(]*changelog\.js/m);
  assert.match(app, /await import\("\.\/js\/changelog\.js"\)/);
});

// 2.117.0: every release carries the day it went out (Francesco: "Add date to each version?"). Dates of releases before
// the 2 Dec 2026 renumbering come from git under their old numbers (docs/VERSION-MAP.md).
test("every release has a real date (YYYY-MM-DD), never later than a newer release", () => {
  for (const c of CHANGELOG) {
    assert.match(c.date || "", /^2\d{3}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, `${c.version}: date`);
    const [y, m, d] = c.date.split("-").map(Number), dt = new Date(y, m - 1, d);
    assert.ok(dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d, `${c.version}: ${c.date} is not a real day`);
  }
  for (let i = 0; i < CHANGELOG.length - 1; i++) assert.ok(CHANGELOG[i + 1].date <= CHANGELOG[i].date, `${CHANGELOG[i + 1].version} (${CHANGELOG[i + 1].date}) is after ${CHANGELOG[i].version} (${CHANGELOG[i].date})`);
});
