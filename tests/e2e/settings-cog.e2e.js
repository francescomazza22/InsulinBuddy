// 2.150.1: General opens from the cog beside the sync chip, not from a tab.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname, SHOTS = process.env.SHOTS;
const t = makeChecker(), sleep = ms => new Promise(r => setTimeout(r, ms));
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
for (const [name, width, height, mobile, dark] of [["phone", 375, 812, true, false], ["phone-dark", 375, 812, true, true], ["small-phone", 320, 640, true, false], ["tablet", 820, 1100, true, false], ["desktop", 1440, 900, false, false]]) {
  t.section(name.toUpperCase());
  be.row = { user_id: "user-1", data: stateBlob({ settings: { darkMode: dark, darkModeAuto: false } }), updated_at: be.stamp() };
  const dev = await openDevice(app, { width, height, mobile, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
  const look = () => dev.eval(`(() => { const r = id => { const b = document.getElementById(id).getBoundingClientRect(); return { l: b.left, r: b.right, m: b.top + b.height / 2 }; };
    return { cog: r("settings-cog"), chip: r("sync-chip"), pressed: document.getElementById("settings-cog").getAttribute("aria-pressed"),
      lit: [...document.querySelectorAll("#settings-segmented .is-active")].map(b => b.dataset.seg).join(), general: !document.getElementById("panel-general").hidden,
      open: [...document.querySelectorAll("#view-settings > .settings-panel")].filter(p => !p.hidden).map(p => p.id).join(), tabs: document.querySelectorAll("#settings-segmented .segmented__btn").length,
      fits: document.documentElement.scrollWidth <= innerWidth + 1 }; })()`);
  await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="library"]'); await sleep(300);
  let l = await look();
  t.check("four tabs, cog just right of the sync chip and level with it, nothing overflows", l.tabs === 4 && l.cog.l >= l.chip.r && l.cog.l - l.chip.r < 24 && Math.abs(l.cog.m - l.chip.m) < 1.5 && l.cog.r <= width && l.fits, JSON.stringify(l));
  if (SHOTS) await dev.shot(`${SHOTS}/${name}-tab.png`);
  await dev.click("#settings-cog"); await sleep(400);
  l = await look();
  t.check("the cog opens General alone, and no tab stays lit", l.pressed === "true" && l.open === "panel-general" && l.lit === "", JSON.stringify(l));
  if (SHOTS) await dev.shot(`${SHOTS}/${name}-general.png`);
  await dev.click("#settings-cog"); await sleep(300);
  l = await look();
  t.check("a second tap goes back to the tab it came from", l.pressed === "false" && l.open === "panel-library" && l.lit === "library", JSON.stringify(l));
  await dev.click("#settings-cog"); await sleep(200); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(300);
  l = await look();
  t.check("a tab leaves General too", l.pressed === "false" && l.open === "panel-ratios" && l.lit === "ratios", JSON.stringify(l));
  t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, JSON.stringify(await dev.eval("window.__errs")));
  dev.close();
}
await app.close();
process.exit(t.summary() ? 0 : 1);
