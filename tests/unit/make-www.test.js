// The iPhone app is built from exactly the files in sw.js's PRECACHE_URLS (tools/make-www.mjs). A module missing from that
// list would still work on the web while online, but the iPhone app (and the web app offline) would fail to start.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { appFiles, makeWww } from "../../tools/make-www.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function importedModules(start) {
  const seen = new Set(), queue = [start];
  while (queue.length) {
    const f = queue.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    const src = fs.readFileSync(path.join(root, f), "utf8");
    for (const m of src.matchAll(/(?:import|export)\s[^"']*?from\s*["'](\.[^"']+)["']|import\(\s*["'](\.[^"']+)["']\s*\)/g))
      queue.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1] || m[2])));
  }
  return [...seen];
}

test("every module app.js loads (directly or not) is in the app's file list", () => {
  const list = new Set(appFiles());
  const mods = importedModules("app.js");
  assert.ok(mods.length > 40);
  assert.deepEqual(mods.filter(f => !list.has(f)), []);
});

test("every file index.html loads is in the app's file list", () => {
  const list = new Set(appFiles());
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]);
  assert.ok(refs.length > 5);
  assert.deepEqual(refs.filter(r => !list.has(r)), []);
});

test("make-www copies every listed file, and refuses when one is missing", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "ib-www-"));
  try {
    const { files } = makeWww({ out });
    for (const f of files) assert.ok(fs.existsSync(path.join(out, f)), f);
    assert.equal(fs.readFileSync(path.join(out, "index.html"), "utf8"), fs.readFileSync(path.join(root, "index.html"), "utf8"));
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
  assert.throws(() => appFiles("const nope = [];"), /PRECACHE_URLS/);
});
