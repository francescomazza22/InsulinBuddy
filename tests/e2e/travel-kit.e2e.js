// 2.142.0: the travel kit with stock like his: pick what's taken from London, pack ahead, use it, open a box in it, merge
// into Bologna. Env: TK_WIDTH (default 390), TK_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname, t = makeChecker(), sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.TK_WIDTH || 390), DARK = process.env.TK_DARK === "1", SHOTS = process.env.SHOTS, sfx = `${W}${DARK ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const D = 86400000, now = Date.now(), iso = d => { const x = new Date(now + d * D); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const box = (id, item, count, days, insulin = null) => ({ id, place: "london", item, count, insulin, expiry: days == null ? null : iso(days), addedAt: now - 15 * D });
const supplies = { enabled: true, countNeedles: false, places: [{ id: "london", name: "London" }, { id: "bologna", name: "Bologna" }, { id: "travel", name: "Travel kit" }],
  active: "london", usedFrom: [{ at: now - 20 * D, place: "london" }], holiday: null, events: [{ id: "o1", at: now - 7 * D, type: "open", lot: "n3" }],
  boxes: [box("b1", "bolusPen", 4, 5), box("b2", "bolusPen", 5, 164), box("b3", "bolusPen", 12, 256), box("l1", "basalPen", 5, 134, "levemir"), box("l2", "basalPen", 3, 224, "levemir"),
    box("n3", "needles", 100, 1290), box("n4", "needles", 100, 1352), box("n5", "needles", 100, 1352), box("n6", "needles", 100, 1443), box("n7", "needles", 100, 1500), box("n8", "needles", 100, 1600), box("s1", "sensors", 6, null, "libre3"), box("s2", "sensors", 1, null, "libre2")] };
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, wait: 1500, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ history: [], settings: { supplies, basalPlan: { insulin: "levemir", perDay: 2 }, sensor: { enabled: true, type: "libre3", startedAt: now - D } } }))} }` });
const saved = async () => (await localState(dev)).settings.supplies;
const place = id => dev.text(`[data-supply-place="${id}"]`), kit = a => dev.click(`#supply-kit [data-kit="${a}"]`);
const card = () => dev.eval(`document.getElementById("supply-card").scrollIntoView({ block: "start" })`);
const row = text => dev.eval(`[...document.querySelectorAll(".take-row")].findIndex(r => r.querySelector("[data-take-n]").getAttribute("aria-label").includes(${JSON.stringify(text)}))`);
const n = async i => Number(await dev.eval(`document.querySelector('[data-take-n="${i}"]').value`));
const shot = async x => { if (SHOTS) { await sleep(350); await dev.shot(`${SHOTS}/kit-${x}-${sfx}.png`); } };
const MON = d => { const [y, m, dd] = iso(d).split("-").map(Number); return `${dd} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][m - 1]} ${y}`; };

await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(300); await card();
t.section(`PACK (${W}px${DARK ? ", dark" : ""})`);
t.check("no kit yet: one button, no Travel kit in the switch", (await dev.text("#supply-kit-btns")) === "Pack travel kit" && !/Travel/.test(await dev.text("#supply-where")));
await shot("empty");
await kit("pack"); await sleep(400);
const soon = await row(`Bolus pens, expires ${MON(5)}`), late = await row(`Bolus pens, expires ${MON(256)}`), mid = await row(`Bolus pens, expires ${MON(164)}`);
t.check("pens expiring before you're back aren't suggested, and say so", (await n(soon)) === 0 && (await n(mid)) === 1 && /Expires before you're back/.test(await dev.text(`[data-take-row="${soon}"]`)), await dev.text(`[data-take-row="${soon}"]`));
t.check("the box of needles in use is listed, not suggested", /The box in use/.test(await dev.text('[data-take-row="0"]')) && (await n(0)) === 0);
await shot("pack");
const hiddenRows = () => dev.eval(`document.querySelectorAll(".lot-tone--needles .take-row[hidden]").length`);
t.check("a long list is folded: 2 more needle dates, shown on tap", (await hiddenRows()) === 2 && /Show 2 more/.test(await dev.text(".lot-tone--needles .take-more")));
await dev.click(".lot-tone--needles .take-more"); t.check("all needle dates listed", (await hiddenRows()) === 0);
await dev.click(`[data-take-dec="${mid}"]`); for (let i = 0; i < 3; i++) await dev.click(`[data-take-inc="${late}"]`);
t.check("− and + pick the very boxes; the row says what stays", (await n(mid)) === 0 && (await n(late)) === 3 && /12 pens, leaves 9/.test(await dev.text(`[data-take-row="${late}"]`)), await dev.text(`[data-take-row="${late}"]`));
await dev.eval(`(() => { const i = document.getElementById("suptake-days"); i.value = "14"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
t.check("changing the days leaves what you changed by hand", (await n(late)) === 3 && (await n(mid)) === 0);
const sum = await dev.text("#suptake-sum");
t.check("summary in plain words", /Taking 2 boxes of needles, 3 bolus pens, 1 Levemir pen and 2 .*3s sensors from London/.test(sum), sum);
await dev.eval(`document.getElementById("suptake-use").click()`); await shot("pack-bottom");
t.check("no sideways scroll in the sheet", await dev.eval(`(() => { const s = document.querySelector(".supply-sheet"); return s.scrollWidth <= s.clientWidth + 1; })()`));
await dev.click("#suptake-save"); await sleep(400);
t.check("London goes down, the kit has it", /18 spare pens/.test(await place("london")) && /3 spare pens/.test(await place("travel")), `${await place("london")} | ${await place("travel")}`);
t.check("packed ahead: still using London", (await saved()).active === "london" && /still using London/.test(await dev.text("#supply-kit-text")), await dev.text("#supply-kit-text"));
await card(); await shot("packed");
t.section("USE, ADD, OPEN A BOX");
await kit("use"); await sleep(300);
t.check("in use", (await saved()).active === "travel" && /in use since/.test(await dev.text("#supply-kit-title")));
await kit("pack"); await sleep(400);
const late2 = await row(`Bolus pens, expires ${MON(256)}`);
t.check("Edit kit opens with what's in it", (await dev.text("#suptake-title")) === "Edit the travel kit" && (await n(late2)) === 3 && /No changes yet/.test(await dev.text("#suptake-sum")) && /9 pens in London/.test(await dev.text(`[data-take-row="${late2}"]`)), await dev.text(`[data-take-row="${late2}"]`));
await dev.click("#suptake-save"); await sleep(150); t.check("no change is refused", /Nothing changed/.test(await dev.text("#suptake-error")));
await shot("edit");
await dev.click(".lot-tone--bolus .take-more"); const mid2 = await row(`Bolus pens, expires ${MON(164)}`);
await dev.click(`[data-take-inc="${mid2}"]`); await dev.click(`[data-take-inc="${mid2}"]`); await dev.click(`[data-take-dec="${late2}"]`);
t.check("says what's added and put back", /Adding 2 bolus pens from London\. Putting 1 bolus pen back in London/.test(await dev.text("#suptake-sum")), await dev.text("#suptake-sum"));
await shot("edit-changed");
await dev.click("#suptake-save"); await sleep(400);
t.check("kit 4 pens, London 17, kit still in use", /4 spare pens/.test(await place("travel")) && /17 spare pens/.test(await place("london")) && (await saved()).active === "travel", await place("travel"));
await dev.click("#undo-toast-btn"); await sleep(300); t.check("undo: 3 pens again", /3 spare pens/.test(await place("travel")));
await kit("pack"); await sleep(400); await dev.click(`[data-take-inc="${await row(`Bolus pens, expires ${MON(256)}`)}"]`); await dev.click("#suptake-save"); await sleep(400);
await dev.click('[data-supply-place="travel"]'); await sleep(400);
t.check("the pens from one box stay one row", (await dev.eval(`document.querySelectorAll("#shelf-bolus .shelf-row").length`)) === 1);
await dev.click("#shelf-needles .shelf-row"); await sleep(400); await dev.click("[data-needle-open]"); await sleep(400);
if (await dev.eval(`!!document.getElementById("supbatch-close")`)) { await dev.click("#supbatch-close"); await sleep(300); }
t.check("Start using this box works in the kit", /In use/.test(await dev.text("#supplace-lots")) && (await saved()).events.some(e => e.type === "open" && e.lot.includes("~")), await dev.text("#supplace-lots"));
await dev.click("#supplace-close"); await sleep(300); await card(); await shot("away");
t.section("MERGE");
await kit("merge"); await sleep(400); await dev.click('#supmerge-body [data-sup-to="bologna"]'); await sleep(100); await shot("merge");
t.check("says what Bologna will have", /Bologna will have 2 boxes of needles, 4 bolus pens, 1 Levemir pen and 2 .* and is used from now/.test(await dev.text("#supmerge-after")), await dev.text("#supmerge-after"));
await dev.click("#supmerge-save"); await sleep(400);
t.check("Bologna has it and is in use; the kit is gone", (await saved()).active === "bologna" && /4 spare pens/.test(await place("bologna")) && !(await dev.eval(`!!document.querySelector('[data-supply-place="travel"]')`)), await place("bologna"));
await dev.click("#supply-move"); await sleep(400); await shot("move");
t.check("Move: the same list, from and to", (await dev.text("#suptake-title")) === "Move supplies" && /Nothing picked/.test(await dev.text("#suptake-sum")));
await dev.click("#suptake-save"); await sleep(150); t.check("nothing picked is refused", /Tap \+/.test(await dev.text("#suptake-error")));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close(); process.exit(t.summary() ? 0 : 1);
