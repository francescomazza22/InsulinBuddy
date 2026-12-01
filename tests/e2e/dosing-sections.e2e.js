// 2.116.0: Settings > Dosing in five sections with coloured headers, one-line summaries, open/close kept on this device,
// long explanations behind More. Env: DS_WIDTH (default 390), DS_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.DS_WIDTH || 390), DARK = process.env.DS_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const now = Date.now();
const pens = { bolus: { enabled: true, capacity: 300, prime: 2, startedAt: now - 3600000, startUnits: null, discardDays: null }, basal: { enabled: false, capacity: 300, prime: 2, startedAt: null, startUnits: null, discardDays: null } };
const settings = { pens, basalPlan: { insulin: "lantus", perDay: 1, onceSlot: "pm" }, basalBaseline: { am: null, pm: 22 }, checkAfterHours: 2 };
// A brand-new device: no saved open sections (the harness opens them all unless a suite says otherwise)
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK,
  inject: `if (!sessionStorage.getItem("ds-e2e")) { localStorage.setItem("insulinBuddy.dosingOpen", "{}"); sessionStorage.setItem("ds-e2e", "1"); } if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ history: [], settings }))} }`, wait: 1500 });
const goDosing = async () => { await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(300); };
const open = k => dev.eval(`document.getElementById("dose-head-${k}").getAttribute("aria-expanded") === "true" && !document.getElementById("dose-sec-${k}").hidden`);
const sum = k => dev.text(`#dose-sum-${k}`);

t.section(`OVERVIEW (${W}px${DARK ? ", dark" : ""})`);
await goDosing();
t.check("six sections, all closed on a new device", (await dev.eval(`document.querySelectorAll("#panel-ratios .dose-sec").length`)) === 6 && !(await open("meal")) && !(await open("reminders")));
t.check("meal summary", (await sum("meal")) === "4 meal ratios · 1u lowers 50 mg/dL · target 100 mg/dL", await sum("meal"));
t.check("basal summary", (await sum("basal")) === "Lantus, once a day · usual 22u", await sum("basal"));
t.check("pens summary", (await sum("pens")) === "Bolus 300u left · Basal off", await sum("pens"));
t.check("supplies summary", (await sum("supplies")) === "Not tracked", await sum("supplies"));
t.check("reminders summary", (await sum("reminders")) === "Glucose check 2 hours after meals", await sum("reminders"));
t.check("fits on one phone screen when closed", (await dev.eval(`document.getElementById("dose-head-reminders").getBoundingClientRect().bottom`)) < 900);
if (SHOTS) await dev.shot(`${SHOTS}/dosing-closed-${sfx}.png`);

t.section("OPEN, CLOSE, REMEMBERED");
await dev.click("#dose-head-pens"); await sleep(300);
t.check("pens opens", await open("pens"));
t.check("its cards show", await dev.eval(`document.getElementById("pen-bolus-card").offsetParent !== null`));
t.check("others stay closed", !(await open("meal")));
await sleep(300);
t.check("the pen picture is full for a new pen, the basal one hidden (not tracked)", (await dev.eval(`document.querySelector("#pen-bolus-graphic .pen-svg__liquid").style.transform`)) === "scaleX(1)" && await dev.eval(`document.getElementById("pen-basal-graphic").hidden || !document.getElementById("pen-basal-graphic").offsetParent`));
t.check("2.127.0: the bolus pen in NovoRapid colours (Novo blue body, orange)", await dev.eval(`(() => { const g = document.getElementById("pen-bolus-graphic"); const cs = getComputedStyle(g.querySelector(".pen-svg__body")), lq = getComputedStyle(g.querySelector(".pen-svg__liquid")); return g.classList.contains("pen-graphic--novorapid") && cs.fill === "rgb(1, 33, 105)" && lq.fill === "rgb(255, 130, 0)"; })()`));
t.check("the basal pen follows the insulin: Lantus", await dev.eval(`document.getElementById("pen-basal-graphic").classList.contains("pen-graphic--lantus")`));
await dev.eval(`(() => { const s = document.getElementById("basal-plan-insulin"); s.value = "levemir"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(300);
t.check("…then Levemir (green), not Lantus", await dev.eval(`(() => { const g = document.getElementById("pen-basal-graphic"); return g.classList.contains("pen-graphic--levemir") && !g.classList.contains("pen-graphic--lantus") && getComputedStyle(g.querySelector(".pen-svg__liquid")).fill === "rgb(0, 171, 132)"; })()`));
await dev.eval(`(() => { const s = document.getElementById("basal-plan-insulin"); s.value = "lantus"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(300);
t.check("open state saved on this device", JSON.parse(await dev.eval(`localStorage.getItem("insulinBuddy.dosingOpen")`)).pens === true);
await dev.eval(`(() => { const s = document.getElementById("pen-bolus-size"); s.value = "600"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(300);
t.check("summary follows a change", /Bolus 600u left/.test(await sum("pens")), await sum("pens"));
if (SHOTS) await dev.shot(`${SHOTS}/dosing-pens-${sfx}.png`);
await dev.click('[data-dose-close="pens"]'); await sleep(300);
t.check("Close at the end closes it", !(await open("pens")));
await dev.click("#dose-head-meal"); await sleep(300);
await dev.eval(`location.reload()`); await sleep(1800); await goDosing();
t.check("after a reload, meal is still open", await open("meal"));

t.section("MORE / LESS");
const hintBtn = `#dose-sec-meal .hint-more-btn`;
t.check("long explanations are shortened", await dev.eval(`document.querySelectorAll("#panel-ratios .hint-more-btn").length >= 4`), String(await dev.eval(`document.querySelectorAll("#panel-ratios .hint-more-btn").length`)));
await dev.click(hintBtn); await sleep(150);
t.check("More shows the rest", await dev.eval(`!document.querySelector("${hintBtn}").previousElementSibling.hidden || !document.querySelector("#dose-sec-meal .hint-more").hidden`) && (await dev.text(hintBtn)) === "Less");
t.check("dose-changing switches are marked", (await dev.eval(`document.querySelectorAll("#dose-sec-meal .dose-chip").length`)) === 2);

t.section("PAGE");
t.check("no sideways scroll", await dev.eval(`document.documentElement.scrollWidth <= innerWidth + 1`));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
