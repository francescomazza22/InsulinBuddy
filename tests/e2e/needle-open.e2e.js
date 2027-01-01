// 2.126.0: needles kept as whole boxes. "Start using this box" puts a box In use; opening the next one marks the one in
// use as finished. Env: NO_WIDTH (default 390), NO_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.NO_WIDTH || 390), DARK = process.env.NO_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const now = Date.now(), D = 86400000;
const supplies = {
  enabled: true, countNeedles: false,
  places: [{ id: "london", name: "London" }, { id: "bologna", name: "Bologna" }, { id: "travel", name: "Travel kit" }],
  active: "london", usedFrom: [{ at: now - 20 * D, place: "london" }], holiday: null,
  boxes: [
    { id: "nb-jun", place: "london", item: "needles", count: 100, expiry: "2030-06-30", addedAt: now - 9 * D },
    { id: "nb-aug1", place: "london", item: "needles", count: 100, expiry: "2030-08-31", addedAt: now - 9 * D },
    { id: "nb-aug2", place: "london", item: "needles", count: 100, expiry: "2030-08-31", addedAt: now - 9 * D },
    { id: "bx-pen", place: "london", item: "bolusPen", count: 5, expiry: "2027-08-31", addedAt: now - 9 * D }
  ],
  events: []
};
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ history: [], settings: { supplies } }))} }`, wait: 1500 });
const saved = async () => (await localState(dev)).settings.supplies;
const lots = () => dev.text("#supplace-lots");
const batch = () => dev.text("#supbatch-body");
const toast = () => dev.text("#undo-toast-message");

await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(300);
await dev.eval(`document.getElementById("supply-card").scrollIntoView({ block: "start" })`); await sleep(200);
t.section(`PLACE CARD (${W}px${DARK ? ", dark" : ""})`);
t.check("3 boxes, none in use yet", /3\s*needle boxes[\s\S]*No needle box in use yet/.test(await dev.text('[data-supply-place="london"]')), await dev.text('[data-supply-place="london"]'));

t.section("FIRST BOX OPENED");
await dev.click('[data-supply-place="london"]'); await sleep(400);
t.check("no In use row yet; the first box says Open next", !(await dev.eval(`!!document.querySelector(".shelf-row--inuse")`)) && /Open next/.test(await lots()), await lots());
await dev.click('[data-batch="nb-jun"]'); await sleep(400);
t.check("the box's sheet offers Start using this box (no box in use to finish)", /Start using this box\s*Moves it to In use$/m.test(await batch()) || (/Start using this box/.test(await batch()) && !/marked finished/.test(await batch())), await batch());
await dev.click('[data-needle-open="nb-jun"]'); await sleep(400);
t.check("its sheet closes", !(await dev.eval(`!!document.getElementById("supbatch-body")`)));
t.check("toast: box of needles in use", /Box of needles in use/.test(await toast()), await toast());
t.check("In use row at the top of Needles, with the pill and when it was opened",
  await dev.eval(`(() => { const r = document.querySelector(".shelf.lot-tone--needles .shelf__rows").firstElementChild; return r.classList.contains("shelf-row--inuse") && r.dataset.batch === "nb-jun" && /In use/.test(r.textContent) && /Opened today/.test(r.textContent); })()`), await lots());
t.check("shelf total: 2 boxes + 1 in use; the stat tile counts spares", /2 boxes \+ 1 in use/.test(await lots()) && (await dev.eval(`document.querySelector(".shelf-stat.lot-tone--needles .shelf-stat__n").textContent`)) === "2", await lots());
t.check("saved as an open event", (await saved()).events.some(e => e.type === "open" && e.lot === "nb-jun"));
if (SHOTS) await dev.shot(`${SHOTS}/needle-open-place-${sfx}.png`);

t.section("NEXT BOX OPENED: the one in use is finished");
await dev.click('[data-batch="nb-aug1,nb-aug2"]'); await sleep(400);
t.check("the sheet says the Jun 2030 box will be marked finished", /The Jun 2030 box is marked finished/.test(await batch()), await batch());
if (SHOTS) await dev.shot(`${SHOTS}/needle-open-batch-${sfx}.png`);
await dev.click('#supbatch-body [data-needle-open]'); await sleep(400);
t.check("toast names the finished box", /New box of needles in use · the Jun 2030 box finished/.test(await toast()), await toast());
t.check("Jun 2030 box gone; an Aug 2030 box in use; 1 spare left",
  !/Jun|JUN/i.test(await dev.eval(`[...document.querySelectorAll("#supplace-lots .cal-chip__m")].map(x => x.textContent).join(" ")`)) && /1 box \+ 1 in use/.test(await lots())
  && await dev.eval(`/nb-aug/.test(document.querySelector(".shelf-row--inuse").dataset.batch)`), await lots());
await dev.click("#undo-toast-btn"); await sleep(300);
t.check("Undo brings the Jun 2030 box back in use", await dev.eval(`document.querySelector(".shelf-row--inuse").dataset.batch === "nb-jun"`) && /2 boxes \+ 1 in use/.test(await lots()), await lots());

t.section("FINISHED THIS BOX");
await dev.click('.shelf-row--inuse'); await sleep(400);
t.check("in-use sheet: title, pill, Finished this box, no Start using", /Needles in use/.test(await dev.text("#supbatch-title")) && /In use/.test(await batch()) && /Finished this box/.test(await batch()) && !/Start using/.test(await batch()), await batch());
if (SHOTS) await dev.shot(`${SHOTS}/needle-open-inuse-${sfx}.png`);
await dev.click('[data-needle-done="nb-jun"]'); await sleep(400);
t.check("finished: no box in use, 2 spare boxes", !(await dev.eval(`!!document.querySelector(".shelf-row--inuse")`)) && /2 boxes/.test(await lots()) && /Box of needles finished/.test(await toast()), await lots());
await dev.click("#supplace-close"); await sleep(300);
t.check("place card: 2 boxes, none in use", /2\s*needle boxes[\s\S]*No needle box in use yet/.test(await dev.text('[data-supply-place="london"]')), await dev.text('[data-supply-place="london"]'));
t.check("no errors on the page", dev.errors.length === 0, JSON.stringify(dev.errors));

dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
