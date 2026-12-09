// Settings > Data > Nightscout sync shows the saved site address and token, with Copy buttons and a Show/Hide for the
// token (2.125.0, Francesco asked to view and copy his Nightscout details). The token starts hidden.
// NSD_WIDTH (default 390), NSD_DARK=1, SHOTS=<dir> for screenshots.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.NSD_WIDTH || 390);
const dark = process.env.NSD_DARK === "1";
const TOKEN = "readable-1a2b3c4d5e6f";
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS });
be.row = { user_id: "user-1", data: stateBlob({ settings: { units: "mgdl", nightscoutUrl: `https://demo.ns.example.com/?token=${TOKEN}` } }), updated_at: be.stamp() };
const inject = fakeSupabaseSource({ userId: "user-1" }) + `
  window.__copied = [];
  try { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async s => { window.__copied.push(s); } } }); } catch (e) {}
`;
const dev = await openDevice(app, { width: W, height: 1100, mobile: W < 1000, dark, inject, wait: 2000 });
await dev.tab("settings");
await dev.eval(`document.querySelector('.segmented__btn[data-seg="sync"]').click()`);
await sleep(400);
await dev.eval(`document.getElementById("ns-details").scrollIntoView({ block: "center" })`);
await sleep(200);

t.section(`NIGHTSCOUT DETAILS (${W}px${dark ? ", dark" : ""})`);
const read = () => dev.eval(`(() => { const b = document.getElementById("ns-details"); return { hidden: b.hidden, site: document.getElementById("ns-detail-site").textContent, token: document.getElementById("ns-detail-token").textContent, show: document.getElementById("ns-token-show").textContent }; })()`);
let r = await read();
t.check("the details show when a link with a token is saved", r.hidden === false, JSON.stringify(r));
t.check("the site address is shown without the token", r.site === "https://demo.ns.example.com", r.site);
t.check("the token starts hidden (dots + last 4)", r.token === "•".repeat(8) + "5e6f", r.token);
if (SHOTS) await dev.shot(`${SHOTS}/ns-details-${W}${dark ? "-dark" : ""}.png`);
await dev.eval(`document.getElementById("ns-token-show").click()`); await sleep(100);
r = await read();
t.check("Show reveals the full token", r.token === TOKEN && r.show === "Hide", JSON.stringify(r));
if (SHOTS) await dev.shot(`${SHOTS}/ns-details-${W}${dark ? "-dark" : ""}-shown.png`);
await dev.eval(`document.getElementById("ns-token-show").click()`); await sleep(100);
r = await read();
t.check("Hide covers it again", r.token.startsWith("•") && r.show === "Show", JSON.stringify(r));
for (const what of ["site", "token", "link"]) { await dev.eval(`document.querySelector('[data-ns-copy="${what}"]').click()`); await sleep(150); }
const copied = await dev.eval(`window.__copied`);
t.check("Copy gives the site, the token and the full link", JSON.stringify(copied) === JSON.stringify(["https://demo.ns.example.com", TOKEN, `https://demo.ns.example.com?token=${TOKEN}`]), JSON.stringify(copied));
t.check("the button says Copied", (await dev.eval(`document.querySelector('[data-ns-copy="token"]').textContent`)) === "Copied");
const lay = await dev.eval(`(() => { const btns = [...document.querySelectorAll("#ns-details .ns-detail__btn")]; const card = document.getElementById("ns-details").getBoundingClientRect();
  return { minH: Math.min(...btns.map(b => b.getBoundingClientRect().height)), inside: btns.every(b => { const x = b.getBoundingClientRect(); return x.left >= card.left - 0.5 && x.right <= card.right + 0.5; }) }; })()`);
t.check("every Copy/Show button is at least 44px tall", lay.minH >= 44, String(lay.minH));
t.check("nothing sticks out of the box", lay.inside);
// Clearing the link hides the box.
await dev.eval(`(() => { const i = document.getElementById("ns-url"); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(100);
t.check("with no link saved the details are hidden", (await read()).hidden === true);
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
