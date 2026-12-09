// 2.100.4 (his 2 Dec screenshot, 10:00): the dose card's glucose pill read "168 mg/dL ↑" while the glucose sheet it
// opens read 76 from 2 minutes ago. The pill was drawn only by its own refresh (every 30 s, and that timer pauses or slows
// while the phone has the app in the background); a newer reading fetched by the sheet, or by any other screen, never
// redrew it. And an old reading looked current: full arrow, no age, only slightly faded.
// Guards: the pill follows every new reading whoever fetched it; an old one shows its age and no arrow; coming back to
// the app marks an old reading at once, before the network answers.
// PS_WIDTH (default 390).
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, meal, stateBlob } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.PS_WIDTH || 390);
const NS = "https://demo.ns.example.com/?token=tok-abcdef-123456";
const MIN = 60000;

const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const t0 = Date.now();
be.row = { user_id: "user-1", data: stateBlob({ history: [meal("old-1", t0 - 86400000)], settings: { units: "mgdl", nightscoutUrl: NS } }), updated_at: be.stamp() };
// The last reading Nightscout has: the 8:20 peak, 100 minutes ago (the sensor or phone hasn't sent since).
be.ns.entries = [{ sgv: 168, date: t0 - 100 * MIN, direction: "SingleUp", type: "sgv" }];
const dev = await openDevice(app, { width: W, height: 900, mobile: true, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 300 });
await dev.waitFor(`document.getElementById("loading-screen").hidden && !document.getElementById("cc-live-glucose").hidden`, 15000);
await dev.tab("calculator"); await sleep(1500);

const pill = () => dev.eval(`(() => { const p = document.getElementById("cc-live-glucose"); return { text: p.textContent.trim(), hidden: p.hidden, stale: p.classList.contains("glucose-pill--stale") }; })()`);

t.section(`AN OLD READING (${W}px): 168 ↑ from 100 minutes ago`);
let p = await pill();
t.check("marked old", p.stale && p.text.startsWith("168 mg/dL"), JSON.stringify(p));
t.check("…shows how old it is", /1h 40m ago/.test(p.text), p.text);
t.check("…and no trend arrow (an old arrow says nothing about now)", !/[↑↓↗↘→]/.test(p.text), p.text);
const fits = await dev.eval(`(() => { const p = document.getElementById("cc-live-glucose"), r = p.getBoundingClientRect(), c = p.closest(".dose-card").getBoundingClientRect(); return r.right <= c.right + 0.5 && p.scrollWidth <= p.clientWidth + 1; })()`);
t.check("the longer pill still fits the dose card", fits);

t.section("HIS 2 DEC CASE: the sensor catches up, then he taps the pill");
be.ns.entries = [
  { sgv: 168, date: t0 - 100 * MIN, direction: "SingleUp", type: "sgv" },
  { sgv: 110, date: Date.now() - 40 * MIN, direction: "FortyFiveDown", type: "sgv" },
  { sgv: 76, date: Date.now() - 2 * MIN, direction: "Flat", type: "sgv" },
];
await dev.click("#cc-live-glucose");
await dev.waitFor(`(() => { const b = document.querySelector("#aiog-content .aiog-tile--big .aiog-tile__value"); return !!b && b.textContent.trim().startsWith("76"); })()`, 8000).catch(() => {});
const banner = await dev.eval(`(document.querySelector("#aiog-content .aiog-tile--big .aiog-tile__value") || {}).textContent || ""`);
t.check("the sheet shows the new reading, 76", banner.trim().startsWith("76"), banner);
await sleep(200);
p = await pill();
t.check("the pill behind it shows 76 too, straight away (not at the next 30 s refresh)", p.text === "76 mg/dL →" && !p.stale, JSON.stringify(p));
await dev.eval(`document.querySelector(".sheet-close").click()`); await sleep(300);

t.section("COMING BACK TO THE APP: an old reading is marked at once, before the network answers");
// The app sat in the background for 30 minutes; Nightscout is now unreachable, so only the redraw on return can mark it.
be.mode.ns = "offline";
await dev.eval(`(() => { const real = Date.now.bind(Date); Date.now = () => real() + 30 * 60000; document.dispatchEvent(new Event("visibilitychange")); })()`);
await sleep(100);
p = await pill();
t.check("76 from 32 minutes ago: marked old, with its age", p.stale && /^76 mg\/dL · 32m ago$/.test(p.text), JSON.stringify(p));

dev.close(); await app.close();

process.exit(t.summary() ? 0 : 1);
