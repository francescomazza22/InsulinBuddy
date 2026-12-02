// Version numbers follow docs/VERSIONING.md: MAJOR.MINOR.PATCH, each release one step up from the one before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHANGELOG } from "../../js/changelog.js";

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
