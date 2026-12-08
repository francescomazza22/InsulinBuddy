// Screenshots of whole screens for a visual review (no checks). LOOK_WIDTH, LOOK_DARK=1, LOOK_TAG, SHOTS=<dir>,
// LOOK_PLACES=settings:sync,settings:data,history:trends,history:glucose (comma list).
import { startApp, openDevice, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "/tmp/shots";
const W = Number(process.env.LOOK_WIDTH || 390), dark = process.env.LOOK_DARK === "1";
const tag = (process.env.LOOK_TAG || "") + `${W}${dark ? "-dark" : ""}`;
const places = (process.env.LOOK_PLACES || "settings:sync,settings:data").split(",");
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ settings: { darkMode: dark, darkModeAuto: false } });
const dev = await openDevice(app, { width: W, height: Number(process.env.LOOK_HEIGHT || 3000), mobile: W < 1000, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
for (const p of places) {
  const [view, seg] = p.split(":");
  await dev.tab(view); await sleep(300);
  if (seg) { await dev.eval(`(() => { const b = document.querySelector('#${view === "settings" ? "settings" : "history"}-segmented [data-seg="${seg}"]'); if (b) b.click(); })()`); await sleep(700); }
  await dev.eval(`window.scrollTo(0, 0)`); await sleep(200);
  await dev.shot(`${SHOTS}/look-${view}-${seg || "main"}-${tag}.png`);
  console.log("shot", p);
}
dev.close(); await app.close(); process.exit(0);
