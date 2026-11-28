// 2.107.1: the app opens on this device's own copy at once and merges the cloud copy in when it arrives.
// Guards: it really opens before the cloud answers; a meal logged in that gap survives the merge (and reaches the cloud);
// a meal logged elsewhere arrives once the cloud answers; Nightscout sending waits for the sign-in, then goes via the proxy.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, meal, stateBlob, localHistoryIds, cloudHistoryIds } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DELAY = 2500;   // every cloud call takes this long: a slow mobile connection
const NS = "https://demo.ns.example.com/?token=tok-abcdef-123456";

const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const now = Date.now();
be.row = { user_id: "user-1", data: stateBlob({ history: [meal("old-1", now - 86400000)], settings: { nightscoutUrl: NS } }), updated_at: be.stamp() };

t.section("FIRST OPEN on a new device: no local copy, so it waits for the cloud as before");
const dev = await openDevice(app, { inject: fakeSupabaseSource({ userId: "user-1", delayMs: DELAY }), wait: 300 });
t.check("the loading cover is up while the cloud answers", await dev.eval(`!document.getElementById("loading-screen").hidden`));
await dev.waitFor(`document.getElementById("loading-screen").hidden && document.getElementById("cc-food-list").children.length > 0`, 15000);
await dev.waitFor(`(JSON.parse(localStorage.getItem("insulinBuddy.v2") || "{}").history || []).length === 1`, 8000).catch(() => {});
t.check("the account's meal is on this device", JSON.stringify(await localHistoryIds(dev)) === JSON.stringify(["old-1"]), JSON.stringify(await localHistoryIds(dev)));

t.section("REOPEN: opens on the local copy before the cloud answers");
// Meanwhile another device logged a meal.
be.row = { ...be.row, data: { ...be.row.data, history: [meal("other-device", now - 3600000), ...be.row.data.history] }, updated_at: be.stamp() };
const nsBefore = be.ns.treatments.length;
const t0 = Date.now();
await dev.go("index.html", 0);
await dev.waitFor(`document.readyState !== "loading" && document.getElementById("loading-screen").hidden && document.getElementById("cc-food-list").children.length > 0`, 6000);
const openedMs = Date.now() - t0;
t.check(`the Calculator is up well before the ${DELAY} ms cloud answer (${openedMs} ms)`, openedMs < DELAY - 800, openedMs);
t.check("it shows this device's copy meanwhile (the other device's meal isn't here yet)", !(await localHistoryIds(dev)).includes("other-device"), JSON.stringify(await localHistoryIds(dev)));

t.section("A MEAL LOGGED BEFORE THE CLOUD ANSWERS survives the merge");
await dev.eval(`document.getElementById("cc-food-list").children[0].click()`);
await dev.eval(`(() => { const g = document.getElementById("cc-grams"); g.value = "100"; g.dispatchEvent(new Event("input", { bubbles: true })); })()`);
await dev.click("#cc-add-btn"); await sleep(100);
const logBtn = await dev.text("#cc-log-btn");
await dev.click("#cc-log-btn"); await sleep(200);
const afterLog = await localHistoryIds(dev);
t.check("logged while still waiting for the cloud", Date.now() - t0 < DELAY && afterLog.length === 2, `${Date.now() - t0} ms, ${JSON.stringify(afterLog)} (${logBtn})`);
const mine = afterLog.find(id => id !== "old-1");
t.check("Nightscout has not been sent anything yet (signed-out sends would skip the proxy)", be.ns.treatments.length === nsBefore, be.ns.treatments.length);

await dev.waitFor(`(JSON.parse(localStorage.getItem("insulinBuddy.v2") || "{}").history || []).some(h => h.id === "other-device")`, 12000).catch(() => {});
await sleep(DELAY + 1500);
const local = await localHistoryIds(dev);
t.check("after the merge: the meal just logged is still there", local.includes(mine), JSON.stringify(local));
t.check("…and the other device's meal arrived", local.includes("other-device"), JSON.stringify(local));
t.check("…and the older one", local.includes("old-1") && local.length === 3, JSON.stringify(local));
await dev.waitFor(`true`); await sleep(DELAY + 500);
t.check("the cloud has all three", ["old-1", "other-device", mine].every(id => cloudHistoryIds(be).includes(id)), JSON.stringify(cloudHistoryIds(be)));
t.check("the Meals list shows all three", (await dev.eval(`(async () => { document.querySelector('[data-target="history"]').click(); await new Promise(r => setTimeout(r, 300)); return document.querySelectorAll(".history-entry--meal").length; })()`)) === 3);

t.section("NIGHTSCOUT: sent once signed in, through the proxy");
await dev.waitFor(`true`); await sleep(DELAY * 2 + 1000);
t.check("the meal reached Nightscout", be.ns.treatments.length > nsBefore, be.ns.treatments.length);
const diagText = await dev.eval(`JSON.stringify(localStorage)`);
t.check("no Nightscout request went out signed out (no direct attempt, no 'not signed in' proxy failure)", !/via direct|directly|not signed in/.test(diagText), (diagText.match(/.{80}(via direct|directly|not signed in).{40}/) || [""])[0]);

t.section("NO LOCAL MEALS: a device with an empty copy still waits for the cloud");
await dev.eval(`localStorage.setItem("insulinBuddy.v2", JSON.stringify({ ...JSON.parse(localStorage.getItem("insulinBuddy.v2")), history: [] }))`);
await dev.go("index.html", 300);
t.check("the loading cover is up while the cloud answers", await dev.eval(`!document.getElementById("loading-screen").hidden`));

t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, JSON.stringify(await dev.eval("window.__errs")) + dev.errors.join("|"));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
