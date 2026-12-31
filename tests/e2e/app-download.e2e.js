// What opening the app costs in downloads, and that a quieter check never hides a changed file (2.158.1).
// The app always opens from its saved copy; sw.js then asks the server about each file in the background. It used to
// download every file again, in full, on every single open. This serves the app the way GitHub Pages does (gzip, an ETag per
// file, 304 when the copy asked about is still current) and counts what crosses the network.
//   CHROME_PATH=... node tests/e2e/app-download.e2e.js [folder of another version, to compare]
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { openDevice, makeChecker, seedLocal } from "./harness.js";
import { stateBlob } from "./helpers.js";

const SRC = path.resolve(process.argv[2] || new URL("../..", import.meta.url).pathname);
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ib-download-"));
fs.cpSync(SRC, DIR, { recursive: true, filter: f => !/\/(\.git|node_modules|tests)(\/|$)/.test(f.slice(SRC.length)) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t = makeChecker();

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };
let net = { requests: 0, bytes: 0, full: [], unchanged: 0 }, etags = true, down = false;
const server = http.createServer((req, res) => {
  if (down) { req.socket.destroy(); return; }
  let rel = decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1) || "index.html";
  const file = path.join(DIR, rel);
  net.requests++;
  if (!file.startsWith(DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  const raw = fs.readFileSync(file), tag = `W/"${crypto.createHash("sha1").update(raw).digest("hex").slice(0, 16)}"`;
  const head = { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": "max-age=600", ...(etags ? { ETag: tag } : {}) };
  if (etags && req.headers["if-none-match"] === tag) { net.unchanged++; res.writeHead(304, head); res.end(); return; }
  const body = zlib.gzipSync(raw);
  net.bytes += body.length; net.full.push(rel);
  res.writeHead(200, { ...head, "Content-Encoding": "gzip", "Content-Length": body.length }); res.end(body);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const app = { url: `http://localhost:${server.address().port}/` };
const settle = async () => { let last = -1; while (last !== net.requests) { last = net.requests; await sleep(1200); } };
const reset = () => { net = { requests: 0, bytes: 0, full: [], unchanged: 0 }; };
const kb = n => `${Math.round(n / 1024)} KB`;

const dev = await openDevice(app, { inject: seedLocal(stateBlob({})) });
await dev.waitFor(`!!navigator.serviceWorker.controller`, 15000);
await settle();
await dev.cdp.send("Network.enable"); await dev.cdp.send("Network.setCacheDisabled", { cacheDisabled: true });   // like a fresh open: nothing left in the page's memory
console.log(`first visit: ${net.requests} requests, ${kb(net.bytes)}`);
const open = async () => { reset(); await dev.cdp.send("Page.reload"); await sleep(1500); await dev.waitFor(`document.readyState === "complete"`, 10000); await settle(); };

await open();
console.log(`opening again: ${net.requests} requests, ${kb(net.bytes)} downloaded, ${net.full.length} files in full, ${net.unchanged} unchanged`);
const again = net;
t.check("opening again with nothing new downloads no app file (sw.js itself may be re-read)", again.full.filter(f => f !== "sw.js").length === 0, `${again.full.length} files, ${kb(again.bytes)}`);
t.check("but every open still asks the server about the app's code", again.requests > 50, String(again.requests));

// A file changed on the server WITHOUT a new version number: noticed at the next open, used at the one after.
fs.appendFileSync(path.join(DIR, "js/util.js"), "\n// changed on the server\n");
await open();
t.check("a changed file is fetched, and only that one", net.full.filter(f => f !== "sw.js").join() === "js/util.js", net.full.slice(0, 5).join());
const cached = f => dev.eval(`caches.match(${JSON.stringify(f)}).then(r => r ? r.text() : "")`);
t.check("and replaces the saved copy", (await cached("js/util.js")).includes("changed on the server"));
await open();
t.check("then it is quiet again", net.full.filter(f => f !== "sw.js").length === 0, net.full.join());

// A host that sends no ETag: the old full check, so nothing can go stale.
etags = false;
fs.appendFileSync(path.join(DIR, "js/util.js"), "\n// second change\n");
await open();
t.check("without ETags a change still arrives", (await cached("js/util.js")).includes("second change"));
etags = true;

// Offline: opens, and the saved copies survive the failed checks.
down = true;
await open();
t.check("offline, the app still opens from its saved copy", await dev.eval(`!!document.querySelector("#version-badge-text") && /^v\\d/.test(document.getElementById("version-badge-text").textContent)`));
t.check("offline, the saved code is untouched", (await cached("js/util.js")).includes("second change") && (await cached("app.js")).length > 500000);

// What's changed: read only when opened, also offline.
const loaded = () => dev.eval(`performance.getEntriesByType("resource").some(r => r.name.endsWith("js/changelog.js"))`);
t.check("the release history isn't loaded at start", !(await loaded()));
await dev.eval(`(() => { const b = document.getElementById("btn-open-changelog"); b.click(); b.click(); })()`); await sleep(1500);
t.check("offline, What's changed opens once, with every release and the current one marked", await dev.eval(`document.querySelectorAll("#cl-close").length === 1 && document.querySelectorAll(".changelog-entry").length > 300 && document.querySelectorAll(".changelog-entry__current").length === 1 && document.querySelector(".changelog-entry__current").closest(".changelog-entry") === document.querySelector(".changelog-entry")`), await dev.eval(`document.querySelectorAll(".changelog-entry").length`));
down = false;

// A new version: installs itself and clears the old copy.
const sw = path.join(DIR, "sw.js");
fs.writeFileSync(sw, fs.readFileSync(sw, "utf8").replace(/CACHE_VERSION = "[^"]+"/, 'CACHE_VERSION = "9.9.9"'));
fs.appendFileSync(path.join(DIR, "js/util.js"), "\n// new release\n");
await open(); await settle();
t.check("a new version still installs and replaces the old copy", (await dev.eval(`caches.keys().then(k => k.join())`)) === "insulin-buddy-9.9.9" && (await cached("js/util.js")).includes("new release"), await dev.eval(`caches.keys().then(k => k.join())`));
t.check("no JS errors", dev.errors.length === 0, dev.errors.slice(0, 2).join(" | "));

dev.close(); server.close(); fs.rmSync(DIR, { recursive: true, force: true });
process.exit(t.summary() ? 0 : 1);
