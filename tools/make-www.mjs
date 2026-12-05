// Copies the app into native/www, the folder the iPhone app (Capacitor, docs/IOS-PORT.md) is built from.
// The list of files is sw.js's PRECACHE_URLS: the same files the web app needs to open offline, so the two can't drift.
// Run it before every `npx cap sync ios`. Fails (exit 1) if a listed file is missing, so a broken build never reaches the phone.
//
//   node tools/make-www.mjs            copy
//   node tools/make-www.mjs --check    only check that every listed file exists
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** The app's files, from sw.js. */
export function appFiles(swSource = fs.readFileSync(path.join(root, "sw.js"), "utf8")) {
  const m = /const PRECACHE_URLS = \[([\s\S]*?)\];/.exec(swSource);
  if (!m) throw new Error("PRECACHE_URLS not found in sw.js");
  return [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]).filter(u => u !== "./" && !/^https?:/.test(u));
}

export function makeWww({ out = path.join(root, "native", "www"), check = false } = {}) {
  const files = appFiles();
  const missing = files.filter(f => !fs.existsSync(path.join(root, f)));
  if (missing.length) throw new Error(`Missing app files listed in sw.js: ${missing.join(", ")}`);
  if (check) return { files, out: null };
  fs.rmSync(out, { recursive: true, force: true });
  for (const f of files) {
    const dest = path.join(out, f);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(root, f), dest);
  }
  return { files, out };
}

if (process.argv[1] && process.argv[1].endsWith("make-www.mjs")) {
  try {
    const { files, out } = makeWww({ check: process.argv.includes("--check") });
    console.log(out ? `Copied ${files.length} files to ${path.relative(root, out)}` : `All ${files.length} app files are present`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
