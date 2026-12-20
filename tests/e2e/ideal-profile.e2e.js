// 2.153.0: Trends works out the ideal ratio from the meals of the dosing profile in use, and on a wide touch screen (iPad)
// an opened Settings > Dosing section keeps its cards under its header. IP_WIDTH (default 1106), SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.IP_WIDTH || 1106), SHOTS = process.env.SHOTS;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const d = new Date(); const at = (k, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - k, h).getTime();
// London meals were dosed too strongly (each followed by a 20 g low treatment); Bologna meals were right.
const hist = [];
for (let k = 1; k <= 10; k++) {
  hist.push(meal(`lon${k}`, at(k, 8), { ratioLabel: "Morning", ratioValue: 10, totalCarbs: 40, mealDose: 4, profile: "London" }));
  hist.push({ ...meal(`low${k}`, at(k, 9), { totalCarbs: 20, mealDose: 0, noInsulin: true, ratioLabel: "", ratioValue: null, mealType: "snack" }), profile: "London" });
  hist.push(meal(`bol${k}`, at(k + 10, 8), { ratioLabel: "Morning", ratioValue: 10, totalCarbs: 40, mealDose: 4, profile: "Bologna" }));
}
hist.sort((a, b) => b.ts - a.ts);
const ratios = [{ id: "tr-morning", name: "Morning", start: "00:00", end: "23:59", ratio: 10, color: "#C93400" }];
const profiles = { active: "bologna", list: [
  { id: "london", name: "London", timeRatios: ratios, activityRatios: [], basalBaseline: { am: 10, pm: 18 } },
  { id: "bologna", name: "Bologna", timeRatios: ratios, activityRatios: [], basalBaseline: { am: 10, pm: 18 } }] };
const settings = { timeRatios: ratios, activityRatios: [], dosingProfiles: profiles, idealRule: { lowCheck: "all" } };
const dev = await openDevice(app, { width: W, height: 830, mobile: false, input: "touch",
  inject: `if (!localStorage.getItem("insulinBuddy.v2")) { localStorage.setItem("insulinBuddy.dosingOpen", "{}"); ${seedLocal(stateBlob({ history: hist, settings }))} }`, wait: 1500 });

t.section("IDEAL RATIO FROM THE PROFILE IN USE");
await dev.tab("history"); await dev.click('#history-segmented [data-seg="trends"]'); await sleep(400);
await dev.eval(`(() => { const b = document.querySelector('#trends-range [data-days="30"], [data-trange="30"]'); if (b) b.click(); })()`); await sleep(600);
const card = await dev.text("#trend-card-ideal");
t.check("the card says it uses the Bologna meals and left the London ones out", /From meals logged with the Bologna profile \(10 meals from other profiles left out\)/.test(card), card.slice(0, 200));
t.check("Bologna's meals were right: About right, ideal 1u:10g", /About right/.test(card) && /Ideal\s*1u:10g/.test(card), card.slice(0, 400));
t.check("the London lows don't pull it down", !/Less insulin needed/.test(card));
if (SHOTS) await dev.shot(`${SHOTS}/ideal-profile-${W}.png`);

t.section("…AND FROM LONDON'S WHEN LONDON IS IN USE");
await dev.eval(`(() => { const s = JSON.parse(localStorage.getItem("insulinBuddy.v2")); s.settings.dosingProfiles.active = "london"; localStorage.setItem("insulinBuddy.v2", JSON.stringify(s)); location.reload(); })()`); await sleep(1800);
await dev.tab("history"); await dev.click('#history-segmented [data-seg="trends"]'); await sleep(600);
const card2 = await dev.text("#trend-card-ideal");
t.check("London: less insulin needed, from London's meals only", /From meals logged with the London profile \(\d+ meals? from other profiles left out\)/.test(card2) && /Less insulin needed/.test(card2), card2.slice(0, 300));

t.section(`SETTINGS > DOSING ON A WIDE TOUCH SCREEN (${W}px)`);
await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(400);
await dev.eval(`document.getElementById("dose-head-suggest").scrollIntoView()`); await sleep(100);
await dev.click("#dose-head-suggest"); await sleep(600);
const geo = JSON.parse(await dev.eval(`(() => { const r = e => e.getBoundingClientRect(); const h = r(document.getElementById("dose-head-suggest")), c = r(document.getElementById("ideal-rule-card")), x = r(document.querySelector('[data-dose-close="suggest"]')), n = r(document.getElementById("dose-head-reminders")); return JSON.stringify({ hb: h.bottom, hl: h.left, hw: h.width, ct: c.top, cl: c.left, cb: c.bottom, xt: x.top, nt: n.top, pw: r(document.getElementById("panel-ratios")).width }); })()`));
t.check("the opened card sits right under its header", geo.ct >= geo.hb && geo.ct - geo.hb < 40 && Math.abs(geo.cl - geo.hl) < 2, JSON.stringify(geo));
t.check("the header spans the panel", geo.hw > geo.pw - 4, JSON.stringify(geo));
t.check("Close comes after the card, the next section after Close", geo.xt >= geo.cb - 1 && geo.nt > geo.xt, JSON.stringify(geo));
if (SHOTS) await dev.shot(`${SHOTS}/dosing-suggest-${W}.png`);
t.check("no sideways scroll", await dev.eval(`document.documentElement.scrollWidth <= innerWidth + 1`));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
