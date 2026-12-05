// 2.108.0: "Morning/Evening basal · Log 15u" on the Calculator. Seeds three days of doses at a time of day just after
// (or well before) now, so the card is due (or late) whenever the test runs. Never sends anything to Nightscout:
// no Nightscout is set up here. Env: SHOTS=<dir> for screenshots.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });

const now = Date.now();
const hour = new Date(now).getHours();
const slot = hour < 14 ? "am" : "pm";
const name = slot === "am" ? "Morning" : "Evening";
const DAY = 86400000;
// Doses on the last three days at (now + offsetMin) time of day
const dosesAt = offsetMin => [1, 2, 3].map(d => ({
  id: `h-b${d}`, ts: now - d * DAY + offsetMin * 60000, entryType: "basal", mealType: "basal", periodName: slot === "am" ? "morning" : "evening",
  basalDose: 15, basalSlot: slot, basalInsulin: "levemir", basalPerDay: 2,
  items: [], totalCarbs: 0, totalKcal: 0, glycemicLoad: null, mealDose: 0, correctionDose: 0, noInsulin: false, glucose: null, ratioLabel: "", ratioValue: null
}));
const settings = { basalPlan: { insulin: "levemir", perDay: 2 }, basalBaseline: { [slot]: 15 } };
const histLen = dev => dev.eval(`JSON.parse(localStorage.getItem("insulinBuddy.v2")).history.filter(e => e.entryType === "basal").length`);
const card = dev => dev.eval(`(() => { const b = document.getElementById("cc-basal-due"); return { hidden: b.hidden, cls: b.className, text: b.textContent.replace(/\\s+/g, " ").trim() }; })()`);

// Slot edges (13:00–15:00, 23:00–02:00) make the seeded times cross into the other slot or day: skip, say so
if ((hour >= 13 && hour < 15) || hour >= 23 || hour < 2) {
  console.log(`basal-due: skipped near a slot edge (${hour}:xx); run it at another time`);
  await app.close(); process.exit(0);
}

for (const dark of [true, false]) {
  t.section(`DUE${dark ? " (dark)" : ""}`);
  const dev = await openDevice(app, { width: 390, height: 844, mobile: true, inject: seedLocal(stateBlob({ history: dosesAt(20), settings: { ...settings, darkMode: dark, darkModeAuto: false } })), wait: 1500 });
  await sleep(300);
  let c = await card(dev);
  t.check("card shows on the Calculator", !c.hidden, JSON.stringify(c));
  t.check(`says ${name} basal, Levemir, due about…`, new RegExp(`${name} basal.*Levemir · due about \\d\\d:\\d\\d`).test(c.text), c.text);
  t.check("button logs the usual dose", (await dev.text("#basal-due-log")) === "Log 15u", await dev.text("#basal-due-log"));
  t.check("not amber yet", !/late/.test(c.cls));
  if (SHOTS) await dev.shot(`${SHOTS}/basal-due${dark ? "-dark" : ""}.png`);
  const before = await histLen(dev);
  await dev.click("#basal-due-log"); await sleep(500);
  t.check("one tap logged one dose", (await histLen(dev)) === before + 1);
  const e = await dev.eval(`JSON.parse(localStorage.getItem("insulinBuddy.v2")).history[0]`);
  t.check("…15u, right slot, Levemir, now", e.entryType === "basal" && e.basalDose === 15 && e.basalSlot === slot && e.basalInsulin === "levemir" && Math.abs(e.ts - Date.now()) < 60000, JSON.stringify(e).slice(0, 200));
  c = await card(dev);
  t.check("card says logged, with Undo", /basal 15u logged/.test(c.text) && /Undo/.test(c.text) && /done/.test(c.cls), c.text);
  t.check("the usual undo toast shows too", /Basal 15u logged/.test(await dev.eval(`document.body.textContent`)));
  if (SHOTS && dark) await dev.shot(`${SHOTS}/basal-due-done-dark.png`);
  await dev.click("#basal-due-undo"); await sleep(500);
  t.check("Undo on the card takes it out", (await histLen(dev)) === before);
  c = await card(dev);
  t.check("…and the card is due again", !c.hidden && /Log 15u/.test(c.text), c.text);
  // Tapping the card opens the sheet on this slot with the dose filled in
  await dev.click("#basal-due-open"); await sleep(600);
  t.check("tapping the card opens Log basal", await dev.eval(`!!document.querySelector(".basal-sheet")`));
  const sh = await dev.eval(`JSON.stringify({ u: document.getElementById("basal-units").value, p: document.querySelector('.basal-sheet [data-slot="${slot}"]').getAttribute("aria-pressed") })`);
  t.check(`…on ${name}, with 15u`, sh === JSON.stringify({ u: "15", p: "true" }), sh);
  await dev.click("#basal-save"); await sleep(600);
  t.check("logging from the sheet hides the card", (await card(dev)).hidden);
  t.check("no JS errors", dev.errors.length === 0 && (await dev.eval("window.__errs.length")) === 0, dev.errors.join("|"));
  dev.close();
}

t.section("LATE");
{
  const dev = await openDevice(app, { width: 390, height: 844, mobile: true, inject: seedLocal(stateBlob({ history: dosesAt(-150), settings })), wait: 1500 });
  const c = await card(dev);
  t.check("amber, 'not logged · usually …'", !c.hidden && /late/.test(c.cls) && /Not logged · usually \d\d:\d\d/.test(c.text), JSON.stringify(c));
  if (SHOTS) await dev.shot(`${SHOTS}/basal-due-late.png`);
  dev.close();
}

t.section("NO BASAL LOGGED IN THE APP");
{
  const dev = await openDevice(app, { width: 390, height: 844, mobile: true, inject: seedLocal(stateBlob({ history: [], settings })), wait: 1500 });
  t.check("no card", (await card(dev)).hidden);
  t.check("no JS errors", dev.errors.length === 0 && (await dev.eval("window.__errs.length")) === 0, dev.errors.join("|"));
  dev.close();
}

t.section("ALREADY LOGGED TODAY");
{
  const h = [...dosesAt(20), { ...dosesAt(20)[0], id: "h-today", ts: now - 30 * 60000 }];
  const dev = await openDevice(app, { width: 390, height: 844, mobile: true, inject: seedLocal(stateBlob({ history: h, settings })), wait: 1500 });
  t.check("no card", (await card(dev)).hidden);
  dev.close();
}

await app.close();
process.exit(t.summary() ? 0 : 1);
