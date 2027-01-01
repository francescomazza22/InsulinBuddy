// 2.91.0: needles and spare pens. Places (London, Bologna, travel kit), boxes with expiry dates, holiday mode, the
// Calculator notice and the toast after logging. Env: SUP_WIDTH (default 390), SUP_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";
import { suppliesRule, replay } from "../../js/supplies.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.SUP_WIDTH || 390), DARK = process.env.SUP_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const now = Date.now(), H = 3600000, D = 24 * H;
const iso = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const meal = (id, ago, dose) => ({ id, ts: now - ago, mealType: "lunch", periodName: "Lunch", items: [{ refType: "food", refId: "s1", name: "Pane comune", grams: 60, carbs: 39, kcal: 180 }],
  totalCarbs: 39, totalKcal: 180, mealDose: dose, correctionDose: 0, noInsulin: false, glucose: null, ratioLabel: "Lunch", ratioValue: 10 });
// 4 injections a day for the last 6 days
const hist = [];
for (let d = 0; d < 6; d++) for (const h of [2, 6, 10, 14]) hist.push(meal(`m${d}-${h}`, d * D + h * H, 4));
const supplies = {
  enabled: true,
  places: [{ id: "london", name: "London" }, { id: "bologna", name: "Bologna" }, { id: "travel", name: "Travel kit" }],
  active: "london", usedFrom: [{ at: now - 20 * D, place: "london" }], holiday: null,
  boxes: [
    { id: "bx-old", place: "london", item: "needles", count: 30, expiry: iso(now + 10 * D), addedAt: now - 7 * D },   // expires soon, used first
    { id: "bx-new", place: "london", item: "needles", count: 100, expiry: iso(now + 400 * D), addedAt: now - 7 * D },
    { id: "bx-pen", place: "london", item: "bolusPen", count: 2, expiry: iso(now - 2 * D), addedAt: now - 7 * D },   // past expiry
    { id: "bx-bol", place: "bologna", item: "needles", count: 50, expiry: null, addedAt: now - 7 * D }
  ],
  events: []
};
// Bolus pen of 130u started 6 days ago: 96u used, 34u left, about 2.1 days at 16u a day (no priming counted, 2.93.1)
const pens = { bolus: { enabled: true, capacity: 130, prime: 2, startedAt: now - 6 * D - 15 * H, startUnits: null, discardDays: null },
  basal: { enabled: false, capacity: 300, prime: 2, startedAt: null, startUnits: null, discardDays: null } };
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ history: hist, settings: { supplies, pens } }))} }`, wait: 1500 });
const goSettings = async () => { await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(300); };
const saved = async () => (await localState(dev)).settings.supplies;
const typeIn = (sel, v) => dev.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`);
const refillFrom = async id => { await dev.click(`[data-supply-place="${id}"]`); await sleep(400); await dev.click(`#supplace-body [data-supply-where="${id}"]`); await sleep(300); await dev.click("#supplace-close"); await sleep(300); };
const first = () => dev.eval(`document.querySelector("#supply-places [data-supply-place]").dataset.supplyPlace`);
const placeText = id => dev.text(`[data-supply-place="${id}"]`);

t.section(`CALCULATOR NOTICE (${W}px${DARK ? ", dark" : ""})`);
await dev.tab("calculator"); await sleep(300);
const notice = () => dev.text("#cc-pen-notice");
t.check("expired bolus pens flagged with Throw away", /Bolus pens past expiry in London/.test(await notice()) && await dev.eval(`!!document.querySelector('#cc-pen-notice [data-supply-throw="bx-pen"]')`), await notice());
t.check("needles expiring soon flagged", /Needles expiring soon in London/.test(await notice()), await notice());
t.check("no low-needle warning: 106 left at 4 a day", !/Needles running low/.test(await notice()));
if (SHOTS) await dev.shot(`${SHOTS}/supplies-notice-${sfx}.png`);

t.section("SETTINGS: places and counts from the log");
await goSettings();
await dev.eval(`document.getElementById("supply-card").scrollIntoView({ block: "start" })`); await sleep(200);
// 24 injections since the boxes were added: 30 from the early box, so 6 from the new one -> 106 left
t.check("London: 106 needles, about 27 days", /106\s*needles/.test(await placeText("london")) && /about 27 days/.test(await placeText("london")), await placeText("london"));
t.check("London marked as where the borsino refills from", /Refills your borsino/.test(await placeText("london")));
t.check("Bologna untouched: 50 needles", /50\s*needles/.test(await placeText("bologna")), await placeText("bologna"));
t.check("travel kit hidden while empty and at home", !(await dev.eval(`!!document.querySelector('[data-supply-place="travel"]')`)));
t.check("expired box shown on London", /1 box past expiry/.test(await placeText("london")));
t.check("and it comes first", (await first()) === "london");
t.check("settings are folded", !(await dev.eval(`document.getElementById("supply-set").open`)));
await dev.click("#supply-set summary");   // open from here on: Places and Count every needle are in it
if (SHOTS) await dev.shot(`${SHOTS}/supplies-settings-${sfx}.png`);

t.section("ADD A BOX: Lantus pens with an expiry date");
await dev.click("#supply-add"); await sleep(400);
await dev.click('[data-sup-item="basalPen"]'); await sleep(100);
t.check("insulin choice shows for basal pens", !(await dev.eval(`document.getElementById("supbox-ins-field").hidden`)));
t.check("count prefilled with 5 pens", (await dev.eval(`document.getElementById("supbox-count").value`)) === "5");
await dev.eval(`(() => { const s = document.getElementById("supbox-ins"); s.value = "lantus"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
await typeIn("#supbox-exp", iso(now + 300 * D));
if (SHOTS) await dev.shot(`${SHOTS}/supplies-addbox-${sfx}.png`);
await typeIn("#supbox-count", "0");
await dev.click("#supbox-save"); await sleep(200);
t.check("0 refused with a message", !(await dev.eval(`document.getElementById("supbox-error").hidden`)));
await typeIn("#supbox-count", "5");
await dev.click("#supbox-save"); await sleep(400);
let s = await saved();
t.check("box saved", s.boxes.some(b => b.item === "basalPen" && b.insulin === "lantus" && b.count === 5 && b.expiry === iso(now + 300 * D) && b.place === "london"), JSON.stringify(s.boxes.slice(-1)));
t.check("London shows 5 spare Lantus pens", /5\s*Lantus pens/.test(await placeText("london")), await placeText("london"));
t.check("toast says what was added", /Added 5 Lantus pens in London/.test(await dev.text("#undo-toast-message")), await dev.text("#undo-toast-message"));

t.section("PLACE SHEET: boxes, throw away");
await dev.click('[data-supply-place="london"]'); await sleep(400);
const lots = () => dev.text("#supplace-lots");
t.check("big totals by type at the top, each in its colour", (await dev.eval(`[...document.querySelectorAll(".shelf-stat")].map(x => x.className.match(/lot-tone--(\\w+)/)[1] + ":" + x.querySelector(".shelf-stat__n").textContent).join(" ")`)) === "needles:106 bolus:2 lantus:5", await dev.eval(`[...document.querySelectorAll(".shelf-stat")].map(x => x.textContent).join(" | ")`));
t.check("needles first: the box expiring soon is amber, the other full", /Needles\s*106 needles, 2 boxes/.test(await lots()) && await dev.eval(`!!document.querySelector(".lot-tone--needles .shelf-row--soon .needle-bar") && /6 of 30 left/.test(document.querySelector(".lot-tone--needles .shelf-row--soon").textContent)`) && /Full box of 100/.test(await lots()), await lots());
t.check("expired pens marked, drawn one per pen", /Bolus pens\s*2 pens, 1 open/.test(await lots()) && await dev.eval(`document.querySelectorAll(".lot-tone--bolus .shelf-row--bad .pen-glyph.is-full").length === 2 && /Past its date/.test(document.querySelector(".lot-tone--bolus .shelf-row--bad").textContent)`), await lots());
t.check("Lantus pens in their own group", await dev.eval(`!!document.querySelector(".shelf.lot-tone--lantus")`) && /Lantus pens\s*5 pens, 1 box/.test(await lots()), await lots());
t.check("a calendar chip per row", (await dev.eval(`document.querySelectorAll("#supplace-lots .shelf-row .cal-chip").length`)) === 4);
// A row opens its own sheet: − / + there
await dev.click('[data-batch="bx-new"]'); await sleep(400);
const batch = () => dev.text("#supbatch-body");
t.check("the box's sheet: expiry, what's left, the actions", /Expires[\s\S]*100 of 100 needles in this box[\s\S]*Left in this box[\s\S]*Change date or count[\s\S]*Throw away/.test(await batch()), await batch());
await dev.click('[data-lot-dec="bx-new"]'); await sleep(200); await dev.click('[data-lot-dec="bx-new"]'); await sleep(200); await dev.click('[data-lot-inc="bx-new"]'); await sleep(200);
t.check("− − + updates the box: 99 of 100, the list behind too", /99 of 100 needles/.test(await batch()) && /99 of 100 left/.test(await lots()), await batch());
t.check("one correction for the taps in the same minute", (await saved()).events.filter(e => e.type === "fix" && e.lot === "bx-new").length === 1);
await dev.click('[data-lot-inc="bx-new"]'); await sleep(200);
if (SHOTS) await dev.shot(`${SHOTS}/supplies-batch-${sfx}.png`);
await dev.click("#supbatch-close"); await sleep(300);
if (SHOTS) await dev.shot(`${SHOTS}/supplies-place-${sfx}.png`);
await dev.click('[data-batch="bx-pen"]'); await sleep(400);
await dev.click('#supbatch-body [data-supply-throw="bx-pen"]'); await sleep(300);
await dev.eval(`(() => { const b = [...document.querySelectorAll(".dialog-backdrop button")].find(b => /throw away/i.test(b.textContent)); b.click(); })()`); await sleep(400);
t.check("thrown away: its sheet closes and the pens are gone from the list", !(await dev.eval(`!!document.getElementById("supbatch-body")`)) && !/Bolus pens/.test(await lots()), await lots());
await dev.click("#supplace-close"); await sleep(300);
t.check("no expiry warning left on London for the pens", !/past expiry/.test(await placeText("london")), await placeText("london"));

t.section("SWITCH PLACE");
await refillFrom("bologna");
s = await saved();
t.check("Bologna in use from now", s.active === "bologna" && s.usedFrom.slice(-1)[0].place === "bologna" && Math.abs(s.usedFrom.slice(-1)[0].at - Date.now()) < 120000);   // switches count from the start of their minute
t.check("it comes first now", (await first()) === "bologna");
await refillFrom("london");

t.section("TRAVEL KIT: pack, use, merge");
const kit = async act => { if (act === "pack" && await dev.eval(`!!document.querySelector('.supply-pack')`)) return dev.click(".supply-pack"); if (!(await dev.eval(`!!document.getElementById("supply-kit")`))) { await dev.click('[data-supply-place="travel"]'); await sleep(400); } await dev.click(`#supplace-body [data-kit="${act}"]`); };
await kit("pack"); await sleep(400);
const takeSum = () => dev.text("#suptake-sum");
t.check("7 days at 4.4 a day (the log so far), twice: 61 needles", /Taking 61 needles/.test(await takeSum()), await takeSum());
await typeIn("#suptake-days", "3"); await sleep(100);
t.check("3 days: 26 needles", /Taking 26 needles/.test(await takeSum()), await takeSum());
await typeIn('[data-take-row="1"] input', "500");
await dev.click("#suptake-save"); await sleep(200);
t.check("more than a box has is refused", /Only 100 in the/.test(await dev.text("#suptake-error")), await dev.text("#suptake-error"));
await typeIn('[data-take-row="0"] input', "0"); await typeIn('[data-take-row="1"] input', "30");
if (SHOTS) await dev.shot(`${SHOTS}/supplies-holiday-${sfx}.png`);
await dev.click("#suptake-save"); await sleep(400);
s = await saved();
t.check("travel kit in use", s.active === "travel" && s.holiday && s.holiday.home === "london");
t.check("travel kit shows 30 needles", /30\s*needles/.test(await placeText("travel")), await placeText("travel"));
t.check("the packed pen went too (box added this same minute)", /1\s*Lantus pen/.test(await placeText("travel")) && /4\s*Lantus pens/.test(await placeText("london")), await placeText("travel"));
t.check("London down to 76", /76\s*needles/.test(await placeText("london")), await placeText("london"));
t.check("the travel kit comes first", (await first()) === "travel");
if (SHOTS) await dev.shot(`${SHOTS}/supplies-away-${sfx}.png`);

t.section("LOG A DOSE WHILE AWAY: needle from the travel kit");
await dev.tab("history"); await dev.click('[data-seg="log"]'); await sleep(250); await dev.click("#btn-log-basal"); await sleep(500);
await dev.eval(`(() => { const t = document.getElementById("basal-time"); const d = new Date(); const p = n => String(n).padStart(2, "0"); t.value = d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()); t.dispatchEvent(new Event("input", { bubbles: true })); t.dispatchEvent(new Event("change", { bubbles: true })); })()`);
await dev.eval(`(() => { const i = document.getElementById("basal-units"); i.value = "14"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(100);
await dev.click("#basal-save"); await sleep(600);
const sumDialog = await dev.eval(`(() => { const b = [...document.querySelectorAll(".dialog-backdrop button")].find(b => /log|save|yes|continue/i.test(b.textContent)); if (b) { b.click(); return true; } return false; })()`);
if (sumDialog) await sleep(500);
await goSettings(); await dev.eval(`document.getElementById("supply-card").scrollIntoView({ block: "start" })`); await sleep(200);
{
  const st = await localState(dev), dose = st.history.find(e => e.entryType === "basal"), since = st.settings.supplies.holiday.since;
  t.check("a dose taken now, in the same minute as leaving, counts as on holiday", dose.ts >= since, `${dose.ts} ${since}`);
  t.check("its needle came from the travel kit (29), not London (76)", /29\s*needles/.test(await placeText("travel")) && /76\s*needles/.test(await placeText("london")), (await placeText("travel")) + " | " + (await placeText("london")));
}

await kit("merge"); await sleep(400);
t.check("merge sheet says what's left", /Left in the kit: 29 needles/.test(await dev.text("#supmerge-body")), await dev.text("#supmerge-body"));
await dev.click("#supmerge-save"); await sleep(200);
t.check("you must say which stash", /Pick the stash/.test(await dev.text("#supmerge-error")));
await dev.click('#supmerge-body [data-sup-to="london"]'); await sleep(100);
t.check("it says what London will have", /London will have 105 needles/.test(await dev.text("#supmerge-after")), await dev.text("#supmerge-after"));
if (SHOTS) await dev.shot(`${SHOTS}/supplies-back-${sfx}.png`);
await dev.click("#supmerge-save"); await sleep(400);
s = await saved();
t.check("home again: London in use", s.active === "london" && s.holiday === null);
t.check("kit merged into London", !(await dev.eval(`!!document.querySelector('[data-supply-place="travel"]')`)) && /105\s*needles/.test(await placeText("london")), await placeText("london"));
await dev.click("#undo-toast-btn"); await sleep(300);
t.check("the kit's sheet closed with it", !(await dev.eval(`!!document.getElementById("supplace-body")`)));
t.check("undo puts the kit back", (await saved()).active === "travel");
await kit("merge"); await sleep(400); await dev.click('#supmerge-body [data-sup-to="london"]'); await dev.click("#supmerge-save"); await sleep(400);

t.section("PLACES: add, rename, remove");
await dev.click("#supply-places-btn"); await sleep(400);
await dev.click("#supplaces-add"); await sleep(300);
await dev.eval(`(() => { const i = document.querySelector(".dialog-backdrop input"); i.value = "Office"; i.dispatchEvent(new Event("input", { bubbles: true })); const b = [...document.querySelectorAll(".dialog-backdrop button")].find(b => /add/i.test(b.textContent)); b.click(); })()`); await sleep(400);
t.check("Office added", /Office/.test(await dev.text("#supplaces-list")) && /Office/.test(await dev.text("#supply-places")));
const officeId = (await saved()).places.find(p => p.name === "Office").id;
await dev.click(`[data-place-remove="${officeId}"]`); await sleep(400);
t.check("empty place removed", !/Office/.test(await dev.text("#supplaces-list")));
await dev.click(`[data-place-remove="london"]`); await sleep(300);
t.check("the place in use can't be removed", /Switch to another place first/.test(await dev.text(".dialog-backdrop")));
await dev.eval(`document.querySelector(".dialog-backdrop button").click()`); await sleep(200);
await dev.click("#supplaces-close"); await sleep(300);

t.section("START A NEW PEN: pick the box");
await dev.click("#supply-add"); await sleep(400);
await dev.click('[data-sup-item="bolusPen"]'); await sleep(100);
await typeIn("#supbox-exp", iso(now + 200 * D));
await dev.click("#supbox-save"); await sleep(300);
await dev.click("#supply-add"); await sleep(400);
await dev.click('[data-sup-item="bolusPen"]'); await sleep(100);
await typeIn("#supbox-exp", iso(now + 20 * D));
await dev.click('[data-sup-where="bologna"]');
await dev.click("#supbox-save"); await sleep(300);
await dev.tab("calculator"); await sleep(300);
t.check("notice says to start a new pen", /Bolus pen running low: start a new one/.test(await notice()) && /Start new pen/.test(await notice()), await notice());
await dev.click('#cc-pen-notice [data-pen-new="bolus"]'); await sleep(400);
const picks = () => dev.text(".supply-picks");
t.check("sheet lists London's box first, marked Use first, then Bologna, then Not from my supplies", /Use first[\s\S]*5 bolus pens left in this box, London[\s\S]*Somewhere else[\s\S]*Bologna[\s\S]*Not from my supplies/.test(await picks()), await picks());
t.check("London's box is picked for you", await dev.eval(`document.querySelector(".supply-pick.is-active .supply-tag") !== null`));
if (SHOTS) await dev.shot(`${SHOTS}/supplies-newpen-${sfx}.png`);
const bolLot = await dev.eval(`[...document.querySelectorAll("[data-pen-lot]")].find(b => /Bologna/.test(b.textContent)).dataset.penLot`);
await dev.click(`[data-pen-lot="${bolLot}"]`); await sleep(100);
await dev.click("#supnew-save"); await sleep(400);
t.check("toast says what's left in that box", /New bolus pen started: 130u, 4 left in that box \(Bologna\)/.test(await dev.text("#undo-toast-message")), await dev.text("#undo-toast-message"));
t.check("pen notice gone (new pen)", !/Bolus pen running low/.test(await notice()));
await goSettings(); await dev.eval(`document.getElementById("supply-card").scrollIntoView({ block: "start" })`); await sleep(200);
t.check("taken from Bologna, London untouched", /4\s*bolus pens/.test(await placeText("bologna")) && /5\s*bolus pens/.test(await placeText("london")), (await placeText("bologna")) + " | " + (await placeText("london")));
await dev.click("#undo-toast-btn"); await sleep(300);
t.check("undo: pen and box back", /5\s*bolus pens/.test(await placeText("bologna")) && (await localState(dev)).settings.pens.bolus.capacity === 130 && (await localState(dev)).settings.pens.bolus.startedAt < now - D);
await dev.click("#pen-bolus-new"); await sleep(400);
await dev.click('[data-pen-lot="none"]'); await sleep(100);
await dev.click("#supnew-save"); await sleep(400);
t.check("Not from my supplies: nothing taken", /5\s*bolus pens/.test(await placeText("bologna")) && /5\s*bolus pens/.test(await placeText("london")) && /^130u left/.test(await dev.text("#pen-bolus-status")), await dev.text("#pen-bolus-status"));

t.section("NEEDLES KEPT AS BOXES");
await dev.click("#supply-count-needles"); await sleep(300);
t.check("off: needles shown as boxes, not one by one", /\d+\s*needle box(es)?/.test(await placeText("london")) && (await saved()).countNeedles === false, await placeText("london"));
// 2.126.0: the row says whether a box is in use, so the needles left come from the saved state
t.check("off: no box in use yet", !/Needle box in use/.test(await placeText("london")), await placeText("london"));
const boxesOnly = await (async () => { const r = suppliesRule(await saved()); return replay(r, [], Date.now()).lots.filter(l => l.place === "london" && l.item === "needles").reduce((t, l) => t + l.left, 0); })();
await dev.click("#supply-count-needles"); await sleep(300);
t.check("back on: counting restarts from the boxes as they are (no injections taken off afterwards)", new RegExp(`${boxesOnly}\\s*needles`).test(await placeText("london")) && (await saved()).countNeedles === true, await placeText("london"));

t.section("SWITCH OFF");
await dev.click("#supply-toggle"); await sleep(300);
t.check("fields hidden, record kept", (await dev.eval(`document.getElementById("supply-fields").hidden`)) && (await saved()).boxes.length >= 5);
await dev.tab("calculator"); await sleep(300);
t.check("no supply notices when off", !/Needles|pens/.test(await notice()));

t.check("no sideways scroll", await dev.eval(`document.documentElement.scrollWidth <= innerWidth + 1`));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
