// 2.115.0: dosing profiles (London / Bologna). Set up from Settings > Dosing, switch by hand (card or the Calculator's
// ratio picker) with a check that lists what changes, Undo, and the ratio pill naming a profile other than the first.
// Env: PR_WIDTH (default 390), PR_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.PR_WIDTH || 390), DARK = process.env.PR_DARK === "1", SHOTS = process.env.SHOTS;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const hh = h => String((h + 24) % 24).padStart(2, "0") + ":00";
const H = new Date().getHours();
const ranges = r => [{ id: "tr-now", name: "Now", start: hh(H - 1), end: hh(H + 2), ratio: r, color: "#C93400" }, { id: "tr-rest", name: "Rest", start: hh(H + 2), end: hh(H - 1), ratio: 12, color: "#248A3D" }];
const acts = r => [{ id: "ar-bike", name: "Bike", ratio: r, color: "#5856D6" }];
const goSettings = async () => { await dev.tab("settings"); await dev.click('#settings-segmented [data-seg="ratios"]'); await sleep(300); };
const dialogText = () => dev.eval(`(document.querySelector(".dialog") || {}).textContent || ""`);
const dialogOk = async () => { await dev.eval(`document.querySelector(".dialog .dialog__btn--primary, .dialog .dialog__btn--danger").click()`); await sleep(400); };
const saved = async () => (await localState(dev)).settings;

// ---------- 1. set up from nothing ----------
let dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ settings: { timeRatios: ranges(10), activityRatios: acts(15), basalBaseline: { am: 7, pm: 8 } } }))} }`, wait: 1500 });
t.section(`SET UP (${W}px${DARK ? ", dark" : ""})`);
await goSettings();
t.check("the card offers London and Bologna", /Set up London and Bologna/.test(await dev.text("#profiles-card")));
if (SHOTS) await dev.shot(`${SHOTS}/profiles-off-${W}${DARK ? "-dark" : ""}.png`);
await dev.click("#profiles-start"); await sleep(500);
let s = await saved();
t.check("two profiles saved, London in use", s.dosingProfiles && s.dosingProfiles.list.map(p => p.name).join() === "London,Bologna" && s.dosingProfiles.active === "london", JSON.stringify(s.dosingProfiles && s.dosingProfiles.list.map(p => p.name)));
t.check("Bologna is a copy of the ratios in use", s.dosingProfiles.list[1].timeRatios[0].ratio === 10 && s.dosingProfiles.list[1].basalBaseline.am === 7);
t.check("the card shows a switch with London on", (await dev.eval(`document.querySelector('#profiles-card [data-profile-switch="london"]').classList.contains("is-active")`)) === true);
await dev.click('#profiles-card [data-profile-switch="bologna"]'); await sleep(400);
t.check("switching to an identical copy says nothing changes yet", /Nothing changes yet/.test(await dialogText()), await dialogText());
await dev.eval(`document.querySelector(".dialog .dialog__btn--ghost").click()`); await sleep(300);
t.check("Cancel leaves London in use", (await saved()).dosingProfiles.active === "london");
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close();

// ---------- 2. switch between different profiles ----------
const london = { id: "london", name: "London", timeRatios: ranges(10), activityRatios: acts(15), basalBaseline: { am: 7, pm: 8 } };
const bologna = { id: "bologna", name: "Bologna", timeRatios: ranges(6), activityRatios: acts(11), basalBaseline: { am: 9, pm: 10 } };
const seeded = { timeRatios: ranges(10), activityRatios: acts(15), basalBaseline: { am: 7, pm: 8 }, dosingProfiles: { active: "london", list: [london, bologna] } };
const app2 = app;
dev = await openDevice(app2, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: `localStorage.clear(); localStorage.setItem("insulinBuddy.welcomeDone", "e2e"); ${seedLocal(stateBlob({ settings: seeded }))}`, wait: 1500 });
t.section("SWITCH from the Calculator");
await dev.tab("calculator"); await sleep(300);
t.check("in London the pill says Ratio 1u:10g", /^Ratio\s+1u:10g$/.test((await dev.text("#cc-ratio-pill")).trim()), await dev.text("#cc-ratio-pill"));
await dev.click("#cc-ratio-pill"); await sleep(300);
t.check("the ratio picker lists the profiles", (await dev.eval(`document.querySelectorAll("#cc-ratio-picker [data-profile-switch]").length`)) === 2);
if (SHOTS) await dev.shot(`${SHOTS}/profiles-picker-${W}${DARK ? "-dark" : ""}.png`);
await dev.click('#cc-ratio-picker [data-profile-switch="bologna"]'); await sleep(400);
const msg = await dialogText();
t.check("the check lists the ratio and basal changes", /Now: 1u:10g → 1u:6g/.test(msg) && /Bike: 1u:15g → 1u:11g/.test(msg) && /Usual morning basal: 7 → 9 u/.test(msg), msg);
t.check("and says correction, target and max dose stay", /Correction factor, target and maximum dose stay the same/.test(msg));
await dialogOk();
s = await saved();
t.check("Bologna in use; its ratios are now the live ones", s.dosingProfiles.active === "bologna" && s.timeRatios[0].ratio === 6 && s.activityRatios[0].ratio === 11 && s.basalBaseline.am === 9);
t.check("London's copy kept", s.dosingProfiles.list[0].timeRatios[0].ratio === 10 && s.dosingProfiles.list[0].basalBaseline.am === 7);
t.check("shared settings untouched", s.isf === 50 && s.target === 100 && s.maxDose === 15);
const pill = (await dev.text("#cc-ratio-pill")).trim();
t.check("the pill names Bologna with its ratio", /^Bologna\s+1u:6g$/.test(pill), pill);
if (SHOTS) await dev.shot(`${SHOTS}/profiles-bologna-${W}${DARK ? "-dark" : ""}.png`);
const pillFits = await dev.eval(`(() => { const p = document.getElementById("cc-ratio-pill"); return p.scrollWidth <= p.clientWidth + 1 && p.getBoundingClientRect().right <= innerWidth; })()`);
t.check("the pill fits", pillFits);
t.check("the Undo toast says Using Bologna", /Using Bologna/.test(await dev.text("#undo-toast-message")));
await dev.click("#undo-toast-btn"); await sleep(500);
s = await saved();
t.check("Undo puts London back", s.dosingProfiles.active === "london" && s.timeRatios[0].ratio === 10 && s.basalBaseline.am === 7);
t.check("…and Bologna keeps its own values", s.dosingProfiles.list[1].timeRatios[0].ratio === 6);
t.check("the pill says Ratio again", /^Ratio\s+1u:10g$/.test((await dev.text("#cc-ratio-pill")).trim()));

t.section("SWITCH from Settings, then edit Bologna's basal");
await goSettings();
await dev.click('#profiles-card [data-profile-switch="bologna"]'); await sleep(400);
await dialogOk();
t.check("the card shows Bologna in use", /In use: Bologna/.test(await dev.text("#profiles-card")));
t.check("the ratio list shows Bologna's ratio", /1u:6g/.test(await dev.text("#time-ratio-list")), await dev.text("#time-ratio-list"));
await dev.eval(`(() => { const e = document.getElementById("basal-usual-am"); e.focus(); e.value = "8.5"; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); e.blur(); })()`);
await sleep(400);
s = await saved();
t.check("the edit is saved to Bologna only", s.dosingProfiles.list[1].basalBaseline.am === 8.5 && s.dosingProfiles.list[0].basalBaseline.am === 7, JSON.stringify(s.dosingProfiles.list.map(p => p.basalBaseline)));
if (SHOTS) await dev.shot(`${SHOTS}/profiles-settings-${W}${DARK ? "-dark" : ""}.png`, { full: true });

t.section("COPY: London back into Bologna (2.116.0)");
await dev.click('#profiles-card [data-profile-copy="bologna"]'); await sleep(400);
const cmsg = await dialogText();
t.check("with one other profile it goes straight to the check, listing the changes", /Copy London into Bologna/.test(cmsg) && /Now: 1u:6g → 1u:10g/.test(cmsg) && /Usual morning basal: 8.5 → 7 u/.test(cmsg) && /is in use/.test(cmsg), cmsg);
await dialogOk();
s = await saved();
t.check("Bologna (in use) now has London's values, live too", s.dosingProfiles.active === "bologna" && s.timeRatios[0].ratio === 10 && s.basalBaseline.am === 7 && s.dosingProfiles.list[1].timeRatios[0].ratio === 10);
t.check("London unchanged", s.dosingProfiles.list[0].timeRatios[0].ratio === 10 && s.dosingProfiles.list[0].basalBaseline.am === 7);
t.check("the toast says it", /Bologna now matches London/.test(await dev.text("#undo-toast-message")));
await dev.click("#undo-toast-btn"); await sleep(500);
s = await saved();
t.check("Undo puts Bologna's own values back", s.timeRatios[0].ratio === 6 && s.basalBaseline.am === 8.5 && s.dosingProfiles.list[1].timeRatios[0].ratio === 6);
await dev.click('#profiles-card [data-profile-copy="london"]'); await sleep(400);
t.check("copying an identical-or-not profile into London asks first", /Copy Bologna into London/.test(await dialogText()));
await dev.eval(`document.querySelector(".dialog .dialog__btn--ghost").click()`); await sleep(300);
t.check("Cancel changes nothing", (await saved()).dosingProfiles.list[0].timeRatios[0].ratio === 10);

t.section("COPY with three profiles: pick the source");
await dev.click("#profiles-add"); await sleep(400);
await dev.eval(`(() => { const i = document.querySelector(".dialog .dialog__input"); i.value = "Holiday"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
await dialogOk();
t.check("Holiday added as a copy of Bologna (in use)", ((await saved()).dosingProfiles.list[2] || {}).name === "Holiday" && (await saved()).dosingProfiles.list[2].timeRatios[0].ratio === 6);
await dev.click('#profiles-card [data-profile-copy="holiday"]'); await sleep(500);
t.check("a sheet offers London and Bologna", (await dev.eval(`[...document.querySelectorAll("[data-profile-src]")].map(b => b.textContent).join()`)) === "London,Bologna");
if (SHOTS) await dev.shot(`${SHOTS}/profiles-copy-${W}${DARK ? "-dark" : ""}.png`);
await dev.click('[data-profile-src="london"]'); await sleep(500);
t.check("then the check for London into Holiday", /Copy London into Holiday/.test(await dialogText()) && !/is in use/.test(await dialogText()), await dialogText());
await dialogOk();
s = await saved();
t.check("Holiday took London's values; Bologna (in use) untouched", s.dosingProfiles.list[2].timeRatios[0].ratio === 10 && s.timeRatios[0].ratio === 6 && s.dosingProfiles.active === "bologna");
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
