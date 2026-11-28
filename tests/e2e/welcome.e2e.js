// First-run welcome and setup (2.106.0). A new device opens on it; a device already in use never does; signing in to an
// existing account takes that account's settings (no setup); the dosing step starts empty and refuses to go on until
// every number is typed; `?welcome` on a device in use is a preview that saves nothing.
// WE_WIDTH (default 390), WE_DARK=1, SHOTS=<dir>.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.WE_WIDTH || 390);
const dark = process.env.WE_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS });

const visible = dev => dev.eval(`!document.getElementById("welcome-screen").hidden`);
const step = dev => dev.eval(`(() => { const s = [...document.querySelectorAll("#welcome-screen [data-wstep]")].find(x => !x.hidden); return s ? s.dataset.wstep : ""; })()`);
const settings = dev => dev.eval(`(JSON.parse(localStorage.getItem("insulinBuddy.v2") || "{}").settings) || null`);
const next = async dev => { await dev.click("#welcome-next"); await sleep(500); };
const type = (dev, id, v) => dev.eval(`(() => { const i = document.getElementById(${JSON.stringify(id)}); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const dismissDialog = dev => dev.eval(`(() => { const b = document.querySelector(".dialog-backdrop .dialog__btn"); if (!b) return false; b.click(); return true; })()`);
const noErrors = async dev => (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0;
const shot = async (dev, name) => { if (SHOTS) await dev.shot(`${SHOTS}/welcome-${name}-${tag}.png`); };
const H = W >= 1000 ? 800 : W >= 700 ? 1180 : 844;
const open = (inject, path) => openDevice(app, { width: W, height: H, mobile: W < 1000, dark, inject, welcome: true, wait: 2500, ...(path ? { path } : {}) });

async function fillDosing(dev, values) {
  const ids = await dev.eval(`[...document.querySelectorAll("#welcome-ratios input[data-ratio-id]")].map(i => i.id)`);
  for (let i = 0; i < ids.length; i++) await type(dev, ids[i], values.ratios[i]);
  for (const [id, v] of Object.entries(values.fields)) await type(dev, id, v);
}

// ---------------------------------------------------------------- 1. A new device, this device only
t.section(`NEW DEVICE, USED WITHOUT AN ACCOUNT (${tag})`);
be.row = null;
let dev = await open(fakeSupabaseSource({ signedIn: false }));
await dev.waitFor(`!document.getElementById("welcome-screen").hidden`, 6000).catch(() => {});
t.check("a new device opens on the welcome", await visible(dev));
t.check("it starts on the first screen", (await step(dev)) === "welcome", await step(dev));
t.check("the welcome lists what the app does", /Dose calculator[\s\S]*Live glucose[\s\S]*Insights[\s\S]*On every device/.test(await dev.text("#welcome-screen [data-wstep=welcome]")));
await shot(dev, "1-welcome");
await dev.click("#welcome-local"); await sleep(400);
t.check("Use it on this device only goes straight to dosing", (await step(dev)) === "dosing", await step(dev));
const empties = await dev.eval(`[...document.querySelectorAll("#welcome-screen [data-wstep=dosing] input")].map(i => i.value)`);
t.check("every dosing field starts empty", empties.length >= 9 && empties.every(v => v === ""), JSON.stringify(empties));
const before = await settings(dev);
await next(dev);
t.check("Continue with empty fields stays on dosing", (await step(dev)) === "dosing");
t.check("and says what is missing", /Morning: type how many grams[\s\S]*Type your target glucose/.test(await dev.text("#welcome-dosing-error")), await dev.text("#welcome-dosing-error"));
t.check("the missing fields are marked", (await dev.eval(`document.querySelectorAll("#welcome-screen .field__row.is-invalid").length`)) >= 7);
t.check("nothing was saved", JSON.stringify((await settings(dev)) || {}) === JSON.stringify(before || {}));
await shot(dev, "2-dosing-errors");
await dev.click("#welcome-units-mmol"); await sleep(200);
t.check("switching to mmol/L relabels the glucose fields", (await dev.eval(`[...document.querySelectorAll("#welcome-screen .welcome-unit")].map(s => s.textContent).join(",")`)) === "mmol/L,mmol/L");
await fillDosing(dev, { ratios: ["12", "6", "9,5", "10"], fields: { "welcome-target": "9,2", "welcome-isf": "2,2", "welcome-max": "40", "welcome-basal-am": "10", "welcome-basal-pm": "" } });
await shot(dev, "3-dosing-filled");
await next(dev);
t.check("filled in, Continue moves on to Connect your data", (await step(dev)) === "connect", await step(dev));
let s = await settings(dev);
t.check("ratios saved", (s.timeRatios || []).map(r => r.ratio).join("/") === "12/6/9.5/10", (s.timeRatios || []).map(r => r.ratio).join("/"));
t.check("units, target, correction and max saved", s.units === "mmol" && s.target === 9.2 && s.isf === 2.2 && s.maxDose === 40, JSON.stringify({ u: s.units, t: s.target, i: s.isf, m: s.maxDose }));
t.check("usual basal saved, the empty one left unset", s.basalBaseline && s.basalBaseline.am === 10 && s.basalBaseline.pm == null, JSON.stringify(s.basalBaseline));
await type(dev, "welcome-ns", "https://not a link");
await next(dev);
t.check("a broken Nightscout link is refused", (await step(dev)) === "connect" && /doesn't look like/.test(await dev.text("#welcome-ns-status")));
await shot(dev, "4-connect");
await dev.click("#welcome-skip"); await sleep(400);
t.check("Skip for now goes to the look", (await step(dev)) === "look");
t.check("the skipped link wasn't saved", !(await settings(dev)).nightscoutUrl);
await dev.click("#welcome-look-dark"); await sleep(200);
await dev.click('#welcome-palettes .palette-card[data-id="greenMint"]'); await sleep(300);
t.check("picking dark and a theme changes the app at once", (await dev.eval(`document.documentElement.getAttribute("data-theme") + "/" + document.documentElement.getAttribute("data-palette")`)) === "dark/greenMint");
await shot(dev, "5-look");
await next(dev);
t.check("Finish shows the done screen", (await step(dev)) === "done");
await shot(dev, "6-done");
await next(dev);
t.check("Open the Calculator closes the welcome", !(await visible(dev)));
t.check("the Calculator is showing", await dev.eval(`!document.getElementById("view-calculator").hidden`));
s = await settings(dev);
t.check("the look was saved", s.darkMode === true && s.palette === "greenMint");
t.check("the dose card uses the new ratio", /1u:12g|1u:6g|1u:9\.5g|1u:10g/.test(await dev.eval(`document.body.innerText`)));
await dev.go(); await sleep(800);
t.check("after a reload the welcome stays away", !(await visible(dev)));
t.check("no JS errors", await noErrors(dev), (await dev.eval("window.__errs")).join(" | "));
dev.close();

// ---------------------------------------------------------------- 2. A device already in use
t.section(`DEVICE ALREADY IN USE (${tag})`);
const used = seedLocal(stateBlob({ history: [meal("m1", Date.now() - 3600_000)], settings: { target: 165 } }));
dev = await open(`if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); ${used} }` + fakeSupabaseSource({ signedIn: false }));
await sleep(800);
t.check("a device with meals never sees the welcome", !(await visible(dev)));
dev.close();
be.row = { user_id: "user-1", data: stateBlob({ history: [meal("cloud-1", Date.now() - 3600_000)], settings: { target: 165 } }), updated_at: be.stamp() };
dev = await open(fakeSupabaseSource({ signedIn: true }));
await sleep(800);
t.check("a signed-in device never sees the welcome", !(await visible(dev)));
dev.close();

// ---------------------------------------------------------------- 3. Preview on a device in use
t.section(`PREVIEW WITH ?welcome (${tag})`);
dev = await open(`if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); ${used} }` + fakeSupabaseSource({ signedIn: false }), "index.html?welcome");
await sleep(800);
t.check("?welcome opens it on a device in use", await visible(dev));
t.check("as a preview, and says so", await dev.eval(`!document.getElementById("welcome-preview").hidden`));
const pv = await settings(dev);
await dev.click("#welcome-local"); await sleep(300);
await fillDosing(dev, { ratios: ["20", "20", "20", "20"], fields: { "welcome-target": "120", "welcome-isf": "30", "welcome-max": "10" } });
await next(dev);
t.check("the preview goes on to the next step", (await step(dev)) === "connect");
t.check("but saved nothing", JSON.stringify(await settings(dev)) === JSON.stringify(pv));
await dev.click("#welcome-skip"); await sleep(300);
await dev.click('#welcome-palettes .palette-card[data-id="redOrange"]'); await sleep(200);
await next(dev); await next(dev);
t.check("closing the preview puts the theme back", (await dev.eval(`document.documentElement.getAttribute("data-palette")`)) === (pv.palette || "blueIndigo"));
t.check("and still saved nothing", JSON.stringify(await settings(dev)) === JSON.stringify(pv));
t.check("no JS errors", await noErrors(dev), (await dev.eval("window.__errs")).join(" | "));
dev.close();

// ---------------------------------------------------------------- 4. New device, signing in to an existing account
t.section(`NEW DEVICE, SIGNING IN (${tag})`);
const ACCOUNT = {
  target: 165, maxDose: 40, nightscoutUrl: "https://mysite.ns.example.com?token=secret-123",
  timeRatios: [{ id: "tr-morning", name: "Morning", ratio: 12, start: "05:30", end: "11:00", color: "#C93400" }, { id: "tr-lunch", name: "Lunch", ratio: 6, start: "11:00", end: "05:30", color: "#248A3D" }],
  basalBaseline: { am: 10, pm: 18 }
};
be.row = { user_id: "user-1", data: stateBlob({ history: [meal("cloud-1", Date.now() - 3600_000)], settings: ACCOUNT, settingsUpdatedAt: Date.now() - 86400000 }), updated_at: be.stamp() };
dev = await open(fakeSupabaseSource({ signedIn: false }));
await sleep(500);
t.check("a new, signed-out device sees the welcome", await visible(dev));
await dev.click("#welcome-skip"); await sleep(300);
t.check("I already have an account opens Sign in", (await step(dev)) === "account" && (await dev.text("#welcome-next")) === "Sign in");
await next(dev);
t.check("signing in with no email or password is refused", /Type your email and password/.test(await dev.text("#welcome-account-error")));
await type(dev, "welcome-email", "test@example.com"); await type(dev, "welcome-password", "pw-123456");
await shot(dev, "7-sign-in");
await next(dev);
// Signing in waits for the account to load (and for its code screen, when it has one) before moving on.
await dev.waitFor(`(() => { const s = document.querySelector("#welcome-screen [data-wstep=done]"); return s && !s.hidden; })()`, 10000).catch(() => {});
t.check("after signing in it goes straight to done (no setup)", (await step(dev)) === "done", await step(dev));
t.check("done says the settings come from the account", /come from your account/.test(await dev.text("#welcome-done-text")));
await dev.waitFor(`(() => { try { return JSON.parse(localStorage.getItem("insulinBuddy.v2")).history.some(h => h.id === "cloud-1"); } catch (e) { return false; } })()`, 8000).catch(() => {});
await sleep(1200);
s = await settings(dev);
t.check("this device has the account's ratios, target, max dose, basal and Nightscout link",
  s.timeRatios.map(r => r.ratio).join("/") === "12/6" && s.target === 165 && s.maxDose === 40 && s.basalBaseline.pm === 18 && s.nightscoutUrl === ACCOUNT.nightscoutUrl, JSON.stringify({ r: s.timeRatios.map(r => r.ratio), t: s.target, m: s.maxDose }));
t.check("the cloud copy kept the account's settings", be.row.data.settings.target === 165 && be.row.data.settings.timeRatios[0].ratio === 12);
await next(dev);
t.check("Open the Calculator closes the welcome", !(await visible(dev)));
t.check("no JS errors", await noErrors(dev), (await dev.eval("window.__errs")).join(" | "));
dev.close();

// ---------------------------------------------------------------- 5. New account, email still to confirm, app closed half-way
t.section(`NEW ACCOUNT, CLOSED BEFORE DOSING (${tag})`);
be.row = null;
const prof = `/tmp/ib-chrome-welcome-${Date.now()}`;
dev = await openDevice(app, { width: W, height: H, mobile: W < 1000, dark, inject: fakeSupabaseSource({ signedIn: false }), welcome: true, wait: 2500, profile: prof });
await sleep(500);
await next(dev);
t.check("Get started opens Create your account", (await step(dev)) === "account" && (await dev.text("#welcome-next")) === "Create account");
await type(dev, "welcome-email", "new@example.com"); await type(dev, "welcome-password", "a-long-password");
await dev.click("#welcome-next"); await sleep(600);
t.check("it says to confirm the email", /Check your email/.test(await dev.eval(`(document.querySelector(".dialog-backdrop") || {}).textContent || ""`)));
await dismissDialog(dev); await sleep(500);
t.check("with the email still to confirm there's no two-step step: dosing next", (await step(dev)) === "dosing", await step(dev));
await dev.close();
dev = await openDevice(app, { width: W, height: H, mobile: W < 1000, dark, inject: fakeSupabaseSource({ signedIn: false }), welcome: true, wait: 2500, profile: prof });
await sleep(600);
t.check("reopened, it picks up again at dosing", (await visible(dev)) && (await step(dev)) === "dosing", await step(dev));
await dev.close();

await app.close();
process.exit(t.summary() ? 0 : 1);
