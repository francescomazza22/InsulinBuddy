// 2.128.0: pens shown in boxes of 5, with his real London pens: bolus 5, 5, 12, 5, 15, 5 and Levemir 5, 4, 5.
// Env: PB_WIDTH (default 390), PB_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.PB_WIDTH || 390), DARK = process.env.PB_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const now = Date.now(), D = 86400000;
const bol = [[5, "2026-12-31"], [5, "2027-05-31"], [12, "2027-08-31"], [5, "2027-11-30"], [15, "2028-01-31"], [5, "2028-02-29"]];
const lev = [[5, "2027-05-01"], [4, "2027-07-30"], [5, "2027-11-30"]];
const supplies = { enabled: true, countNeedles: false,
  places: [{ id: "london", name: "London" }, { id: "bologna", name: "Bologna" }, { id: "travel", name: "Travel kit" }],
  active: "london", usedFrom: [{ at: now - 20 * D, place: "london" }], holiday: null,
  boxes: [...bol.map(([c, e], i) => ({ id: `bol${i}`, place: "london", item: "bolusPen", count: c, expiry: e, addedAt: now - 9 * D })),
    ...lev.map(([c, e], i) => ({ id: `lev${i}`, place: "london", item: "basalPen", insulin: "levemir", count: c, expiry: e, addedAt: now - 9 * D }))],
  events: [] };
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ history: [], settings: { supplies } }))} }`, wait: 1500 });
await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(300);
await dev.eval(`document.getElementById("supply-card").scrollIntoView({ block: "start" })`); await sleep(200);
const card = await dev.text('[data-supply-place="london"]');
t.section(`PLACE CARD (${W}px${DARK ? ", dark" : ""})`);
t.check("bolus: 47 spare pens, 9 boxes + 1 open", /47 spare pens\s*9 boxes \+ 1 open/.test(card), card);
t.check("Levemir: 14 spare pens, 2 boxes + 1 open", /14 spare pens\s*2 boxes \+ 1 open/.test(card), card);
await dev.click('[data-supply-place="london"]'); await sleep(400);
const lots = await dev.text("#supplace-lots");
t.section("PLACE SHEET");
t.check("bolus header: 47 pens, 9 boxes + 1 open", /Bolus pens\s*47 pens, 9 boxes \+ 1 open/.test(lots), lots);
t.check("Aug 2027 (12): 2 full boxes + an open box with 2", /2 full boxes \+ an open box with 2 \(12 pens\)/.test(lots), lots);
t.check("Jan 2028 (15): 3 full boxes", /3 full boxes \(15 pens\)/.test(lots), lots);
t.check("Levemir Jul 2027 (4): an open box with 4", /An open box with 4 \(4 pens\)/.test(lots), lots);
const row12 = `document.querySelector('[data-batch="bol2"]')`;
t.check("12 drawn as 2 full boxes and 1 open box, 2 pens in it", await dev.eval(`(() => { const r = ${row12}; const b = [...r.querySelectorAll(".pen-box")]; return b.length === 3 && b.filter(x => x.classList.contains("is-open")).length === 1 && r.querySelectorAll(".pen-box.is-open .pen-glyph.is-full").length === 2 && /open/i.test(r.querySelector(".pen-box__tag").textContent); })()`));
if (SHOTS) await dev.shot(`${SHOTS}/pen-boxes-place-${sfx}.png`);
await dev.click('[data-batch="bol2"]'); await sleep(400);
const b = await dev.text("#supbatch-body");
t.check("box sheet: 12 pens with this date, 2 full boxes + an open box with 2", /12 pens with this date: 2 full boxes \+ an open box with 2\./.test(b) && /Pens with this date/.test(b), b);
await dev.click('[data-lot-dec="bol2"]'); await sleep(300);
t.check("one pen less: 11 = 2 full boxes + an open box with 1", /11 pens with this date: 2 full boxes \+ an open box with 1\./.test(await dev.text("#supbatch-body")), await dev.text("#supbatch-body"));
await dev.click('[data-lot-inc="bol2"]'); await sleep(300);
if (SHOTS) await dev.shot(`${SHOTS}/pen-boxes-batch-${sfx}.png`);
await dev.click("#supbatch-close"); await sleep(300);
await dev.click("#supplace-add"); await sleep(400);
await dev.click('[data-sup-item="bolusPen"]'); await sleep(200);
t.check("Add a box for pens: chips in whole boxes and the 5-a-box hint", (await dev.eval(`[...document.querySelectorAll("#supbox-chips [data-sup-n]")].map(b => b.textContent).join(",")`)) === "5,10,15,20" && /A box holds 5 pens/.test(await dev.text("#supbox-hint")));
t.check("no JS errors", dev.errors.length === 0, JSON.stringify(dev.errors));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
