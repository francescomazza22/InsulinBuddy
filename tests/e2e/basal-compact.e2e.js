// 2.107.0: Log basal fits a phone screen. His screenshot (iPhone, 4 Dec): the keyboard opened by itself over a dose that
// was already filled in, the title was scrolled off the top and "Taken at" sat under the Log dose bar.
// Now: no keyboard when a dose is prefilled, insulin + Morning/Evening on one row, "Taken" as a chip.
// Env: SHOTS=<dir> for screenshots.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });

const open = async dev => { await dev.tab("history"); await dev.click('[data-seg="log"]'); await sleep(250); await dev.click("#btn-log-basal"); await sleep(600); };
const close = async dev => { await dev.click("#basal-cancel"); await sleep(400); };
const focused = dev => dev.eval(`document.activeElement ? (document.activeElement.id || document.activeElement.className) : ""`);

for (const [w, h, dark] of [[375, 667, true], [390, 844, false], [820, 1180, true], [1280, 800, false]]) {
  const settings = { darkMode: dark, darkModeAuto: false, basalBaseline: { am: 15, pm: 17 }, basalPlan: { insulin: "levemir", perDay: 2 } };
  const dev = await openDevice(app, { width: w, height: h, mobile: w < 700, inject: seedLocal(stateBlob({ history: [], settings })), wait: 1500 });
  t.section(`${w}x${h}${dark ? ", dark" : ""}`);
  await open(dev);
  t.check("dose prefilled from the usual dose", ["15", "17"].includes(await dev.eval(`document.getElementById("basal-units").value`)));
  t.check("the dose box does not take the focus (no keyboard)", (await focused(dev)) !== "basal-units", await focused(dev));
  t.check("focus is inside the sheet", await dev.eval(`!!document.activeElement.closest(".basal-sheet")`));
  const g = await dev.eval(`(() => { const r = s => document.querySelector(s).getBoundingClientRect(); const sh = document.querySelector(".basal-sheet");
    return { sel: r("#basal-insulin").top, slots: r(".basal-slots").top, sheetTop: r(".basal-sheet").top, scroll: sh.scrollHeight - sh.clientHeight,
      title: r("#basal-title").top, save: r("#basal-save").bottom, vh: innerHeight, chip: document.getElementById("basal-when-chip").textContent }; })()`);
  t.check("insulin and Morning/Evening share one row", Math.abs(g.sel - g.slots) < 2, JSON.stringify(g));
  t.check("the whole sheet shows: nothing to scroll, title and Log dose on screen", g.scroll <= 1 && g.title >= 0 && g.save <= g.vh, JSON.stringify(g));
  t.check("'Taken' chip says Now and the time", /^Now · \d{1,2}[:.]\d{2}/.test(g.chip), g.chip);
  t.check("the full time field is folded away", await dev.eval(`document.getElementById("basal-time-field").hidden`));
  t.check("hint and pen on one short line", /^Usual 1[57]u · no Levemir (morning|evening) dose logged yet$/.test(await dev.text("#basal-hint")), await dev.text("#basal-hint"));
  if (SHOTS) await dev.shot(`${SHOTS}/basal-compact-${w}${dark ? "-dark" : ""}.png`);
  await dev.click("#basal-when-chip"); await sleep(250);
  t.check("tapping the chip opens the date and time field", await dev.eval(`!document.getElementById("basal-time-field").hidden && document.getElementById("basal-when").hidden`));
  await close(dev);
  t.check("no JS errors", dev.errors.length === 0 && (await dev.eval("window.__errs.length")) === 0, dev.errors.join("|"));
  dev.close();
}

t.section("NO USUAL DOSE: the empty box still takes the cursor");
{
  const dev = await openDevice(app, { width: 390, height: 844, mobile: true, inject: seedLocal(stateBlob({ history: [], settings: { basalBaseline: {} } })), wait: 1500 });
  await open(dev);
  t.check("empty dose box", (await dev.eval(`document.getElementById("basal-units").value`)) === "");
  t.check("…and it has the focus", (await focused(dev)) === "basal-units", await focused(dev));
  await dev.eval(`(() => { const e = document.getElementById("basal-units"); e.value = "16"; e.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  // A time an hour ago: the chip follows it
  await dev.eval(`(() => { const e = document.getElementById("basal-time"); const d = new Date(Date.now() - 3600000); const p = n => String(n).padStart(2, "0");
    e.value = d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()); e.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
  const chip = await dev.text("#basal-when-chip");
  t.check("chip follows a changed time (Today/Yesterday, not Now)", /^(Today|Yesterday) · /.test(chip), chip);
  // A future time: the field opens by itself with the error
  await dev.eval(`(() => { const e = document.getElementById("basal-time"); const d = new Date(Date.now() + 3 * 3600000); const p = n => String(n).padStart(2, "0");
    e.value = d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()); e.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
  await dev.click("#basal-save"); await sleep(300);
  t.check("a future time shows the error and opens the time field", /future/.test(await dev.text("#basal-error")) && await dev.eval(`!document.getElementById("basal-time-field").hidden`), await dev.text("#basal-error"));
  t.check("no JS errors", dev.errors.length === 0 && (await dev.eval("window.__errs.length")) === 0, dev.errors.join("|"));
  dev.close();
}
await app.close();
process.exit(t.summary() ? 0 : 1);
