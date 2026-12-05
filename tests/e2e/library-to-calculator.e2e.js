// 2.112.0: an edit in Settings > Library shows in the Calculator list as soon as you go back to it (before, a renamed food kept
// its old name there until something else redrew the list). Proven failing on 2.111.0 first.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker(); const sleep = ms => new Promise(r => setTimeout(r, ms));
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({}); blob.library.push({ id: "mystery", name: "Sanape", category: "snacks", carbs: 55, kcal: 450, usageCount: 5 });
const dev = await openDevice(app, { width: 390, height: 1000, mobile: true, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1800 });
await dev.tab("calculator"); await sleep(300);
await dev.tab("library"); await sleep(400);
await dev.eval(`document.querySelector('#lib-foods-list [data-act="edit"][data-id="mystery"]').click()`); await sleep(400);
await dev.eval(`(() => { const n = document.getElementById("fs-name"); n.value = "Sanape renamed"; })()`);
await dev.eval(`document.getElementById("fs-save").click()`); await sleep(500);
await dev.tab("calculator"); await sleep(300);
const names = await dev.eval(`[...document.querySelectorAll("#cc-food-list .food-pick-item__name")].map(e => e.textContent)`);
t.check("a renamed food shows its new name in the Calculator list", names.includes("Sanape renamed"), JSON.stringify(names));
dev.close(); await app.close(); process.exit(t.summary() ? 0 : 1);
