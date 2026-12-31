// Scan a barcode (2.161.0), with a made-up camera and a made-up Open Food Facts. BC_WIDTH (390), BC_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";
import { eanBits } from "../ean.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker(), sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "", W = Number(process.env.BC_WIDTH || 390), dark = process.env.BC_DARK === "1", tag = `${W}${dark ? "-dark" : ""}`;
const CODE = "3017620422003", NEW = "8001505005707", DRINK = "96385074";
const DB = {
  [CODE]: { product_name: "Crema di nocciole", brands: "Testa", product_quantity: 400, product_quantity_unit: "g", serving_quantity: 15, nutriments: { carbohydrates_100g: 65, "energy-kcal_100g": 539, proteins_100g: 6.3, fat_100g: 30.9, salt_100g: 0.1 } },
  [DRINK]: { product_name: "Aranciata", product_quantity: 330, product_quantity_unit: "ml", nutriments: { carbohydrates_100g: 10, "energy-kcal_100g": 42 } }
};
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const inject = `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(stateBlob({ settings: { darkMode: dark, darkModeAuto: false } }))} }
  window.__asked = []; window.__net = "ok"; window.__cam = "ok"; window.__bits = ${JSON.stringify(eanBits(CODE))}; window.__turn = false; window.__tracks = [];
  const DB = ${JSON.stringify(DB)}, realFetch = window.fetch.bind(window);
  window.fetch = async (u, o) => { const m = /openfoodfacts\\.org\\/api\\/v2\\/product\\/(\\d+)\\.json/.exec(String(u)); if (!m) return realFetch(u, o);
    window.__asked.push(m[1]); await new Promise(r => setTimeout(r, 150)); if (window.__net === "off") throw new TypeError("offline");
    const p = DB[m[1]]; return new Response(JSON.stringify(p ? { code: m[1], status: 1, product: p } : { code: m[1], status: 0 }), { status: p ? 200 : 404 }); };
  const draw = (c, w, h) => { const x = c.getContext("2d"); c.width = w; c.height = h; x.fillStyle = "#ddd"; x.fillRect(0, 0, w, h); x.save(); if (window.__turn) { x.translate(w / 2, h / 2); x.rotate(Math.PI / 2); x.translate(-w / 2, -h / 2); }
    x.fillStyle = "#222"; const px = 5, b = window.__bits; [...b].forEach((v, i) => { if (v === "1") x.fillRect((w - b.length * px) / 2 + i * px, h * 0.3, px, h * 0.4); }); x.restore(); };
  window.__draw = draw;
  navigator.mediaDevices.getUserMedia = async () => { if (window.__cam === "denied") throw new DOMException("no", "NotAllowedError");
    const c = document.createElement("canvas"); draw(c, 1280, 720); setInterval(() => draw(c, 1280, 720), 60); const s = c.captureStream(15); window.__tracks.push(...s.getTracks()); return s; };`;
const dev = await openDevice(app, { width: W, height: 844, mobile: W < 1000, dark, inject, wait: 1500 });
const txt = sel => dev.eval(`((document.querySelector(${JSON.stringify(sel)}) || {}).textContent || "").replace(/\\s+/g, " ").trim()`);
const val = sel => dev.eval(`(document.querySelector(${JSON.stringify(sel)}) || {}).value`);
const set = async (sel, v) => { await dev.eval(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(80); };
const disabled = () => dev.eval(`document.getElementById("lb-add").disabled`);
const live = () => dev.eval(`window.__tracks.filter(x => x.readyState === "live").length`);
const shot = async n => { if (SHOTS) { await sleep(250); await dev.shot(`${SHOTS}/bc-${n}-${tag}.png`); } };
const fits = sel => dev.eval(`(() => { const s = document.querySelector(${JSON.stringify(sel)}); return s.scrollWidth <= s.clientWidth + 1; })()`);
const label = () => dev.waitFor(`!!document.getElementById("lb-src")`, 9000);
await dev.tab("calculator"); await dev.waitFor(`document.getElementById("cc-food-list").children.length > 1`);
await dev.eval(`[...document.getElementById("cc-food-list").children].find(c => /Pane/.test(c.textContent)).click()`); await sleep(200);
t.check("the scan button makes way once a food is picked", await dev.eval(`document.getElementById("cc-scan-btn").hidden`));
await set("#cc-grams", "60"); await dev.click("#cc-add-btn"); await sleep(300);
const refDose = await txt("#cc-dose-number");      // 39 g carbs
await dev.click("#cc-clear-all-btn"); await sleep(300); await dev.eval(`(() => { const d = document.querySelector(".dialog-backdrop .btn--danger, .dialog-backdrop .btn--primary"); if (d) d.click(); })()`); await sleep(300);

t.section(`CAMERA (${tag})`);
await shot("calc");
await dev.eval(`window.__bits = ""`);
await dev.click("#cc-scan-btn"); await sleep(1200);
t.check("camera on, nothing read from an empty picture", (await live()) === 1 && (await dev.eval(`!!document.querySelector(".scan-sheet")`)));
t.check("no sideways overflow in the scan sheet", await fits(".scan-sheet"));
await shot("scan");
await dev.click("#sc-close"); await sleep(200);
t.check("closing turns the camera off", (await live()) === 0);
await dev.eval(`window.__bits = ${JSON.stringify(eanBits(CODE))}`);
await dev.click("#cc-scan-btn"); await label(); await sleep(200);
t.check("the bars are read and that number asked once", (await dev.eval(`window.__asked.join()`)) === CODE, await dev.eval(`window.__asked.join()`));
t.check("camera off after the read", (await live()) === 0);
t.check("figures filled in", (await val("#lb-name")) === "Testa Crema di nocciole" && (await val("#lb-carbs")) === "65" && (await val("#lb-weight")) === "400" && (await val("#lb-salt")) === "0.1");
t.check("says where they come from, and to check", /Open Food Facts.*Check the carbs/.test(await txt("#lb-src")));
t.check("no amount assumed: Add is off", (await val("#lb-amount")) === "" && (await disabled()));
t.check("serving and whole pack to tap", /Serving 15 g.*Pack 400 g/.test(await txt("#lb-chips")), await txt("#lb-chips"));
t.check("no sideways overflow in the label sheet", await fits(".label-sheet"));
await shot("filled");
await dev.eval(`document.querySelector('#lb-chips [data-portion="15"]').click()`); await sleep(80);
t.check("a serving is 9.8 g carbs", (await txt("#lb-add")) === "Add 9.8 g carbs", await txt("#lb-add"));
await dev.eval(`document.querySelector('[data-by="unit"]').click()`); await sleep(80);
t.check("in packs: one pack, 260 g", (await txt("#lb-add")) === "Add 260 g carbs", await txt("#lb-add"));
await dev.eval(`document.querySelector('[data-by="g"]').click()`); await sleep(80);
t.check("back to grams empties the amount", await disabled());
await set("#lb-amount", "60"); await dev.click("#lb-save"); await sleep(80);
await dev.click("#lb-add"); await sleep(400);
t.check("60 g at 65 per 100 g doses like 39 g of anything", (await txt("#cc-dose-number")) === refDose, `${await txt("#cc-dose-number")} vs ${refDose}`);
let st = await localState(dev);
const f = st.library.find(x => x.name === "Testa Crema di nocciole");
t.check("saved per 100 g with its barcode", f && f.barcode === CODE && f.carbs === 65 && f.unitBased === false && f.category === "bought", JSON.stringify(f));

t.section("AGAIN, SIDEWAYS, OFFLINE: FROM THE LIBRARY");
await dev.eval(`window.__net = "off"; window.__turn = true`);
await dev.click("#cc-scan-btn"); await dev.waitFor(`!document.querySelector(".scan-sheet")`, 9000); await sleep(200);
t.check("picks the saved food without asking the internet", (await val("#cc-search")) === "Testa Crema di nocciole" && !(await dev.eval(`document.getElementById("cc-grams").hidden`)) && (await dev.eval(`window.__asked.length`)) === 1);
await dev.click("#cc-search-clear"); await sleep(200);
await dev.eval(`window.__turn = false; window.__cam = "denied"`);

t.section("NO CAMERA: TYPED, AND A PHOTO");
await dev.click("#cc-scan-btn"); await sleep(500);
t.check("a refused camera says what to do instead", /isn't allowed/.test(await txt("#sc-status")) && (await dev.eval(`document.getElementById("sc-view").hidden`)));
await shot("denied");
await set("#sc-code", "8001505005708"); await dev.click("#sc-look"); await sleep(80);
t.check("a wrong digit is caught", /doesn't add up/.test(await txt("#sc-status")));
await set("#sc-code", NEW); await dev.click("#sc-look"); await label();
t.check("offline is said, and the label can still be typed", /Couldn't reach/.test(await txt("#lb-src")) && (await val("#lb-amount")) === "1");
await dev.click("#lb-cancel"); await sleep(200);
await dev.eval(`window.__net = "ok"`);
await dev.click("#cc-scan-btn"); await sleep(400); await set("#sc-code", NEW); await dev.click("#sc-look"); await label();
t.check("not in the database is said", /isn't in Open Food Facts/.test(await txt("#lb-src")));
await shot("unknown");
await dev.click("#lb-cancel"); await sleep(200);
await dev.click("#cc-scan-btn"); await sleep(400);
await dev.eval(`(async () => { window.__bits = ${JSON.stringify(eanBits(DRINK))}; const c = document.createElement("canvas"); window.__draw(c, 3000, 2000); const b = await new Promise(r => c.toBlob(r, "image/jpeg", 0.8));
  const d = new DataTransfer(); d.items.add(new File([b], "p.jpg", { type: "image/jpeg" })); const i = document.getElementById("sc-photo"); i.files = d.files; i.dispatchEvent(new Event("change", { bubbles: true })); })()`);
await label();
t.check("a photo works too, and a drink goes by ml", (await val("#lb-name")) === "Aranciata" && /ml/.test(await txt("#lb-unit")) && /Pack 330 ml/.test(await txt("#lb-chips")), await txt("#lb-chips"));
await dev.eval(`document.querySelector('#lb-chips [data-portion="330"]').click()`); await sleep(80);
t.check("330 ml at 10 is 33 g", (await txt("#lb-add")) === "Add 33 g carbs");
await dev.click("#lb-cancel"); await sleep(200);

t.section("ADD FROM A LABEL IS AS BEFORE");
await dev.click("#cc-label-btn"); await sleep(300);
t.check("starts by packs with 1, no scan note", (await val("#lb-amount")) === "1" && !(await dev.eval(`!!document.getElementById("lb-src")`)) && (await txt("#lb-chips")) === "All1/21/31/4", await txt("#lb-chips"));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | ") + dev.errors.join());
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
