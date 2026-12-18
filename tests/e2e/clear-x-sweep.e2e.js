// 2.135.0: every clearable text box on every screen and the main sheets: type in it, check the X doesn't move or resize it.
import { startApp, openDevice, seedLocal, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";
const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker(); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (const width of [393, 820, 1280]) {
const mobile = width < 700;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ history: [meal("m1", Date.now() - 3600e3)] });
blob.recipes = [{ id: "r1", name: "Franco Manca: No.2 Margherita", category: "grains", notes: "", favorite: false, usageCount: 0, rawWeight: null, finalWeight: 347, items: [{ foodId: "s1", name: "Pane comune", grams: 180, carbsPer100g: 58, kcalPer100g: 290 }] }];
const dev = await openDevice(app, { width, height: 900, mobile, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1800 });
const SWEEP = `(() => {
  const out = [];
  const vis = i => { const r = i.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !i.closest("[hidden]"); };
  const scope = document.querySelector(".sheet-backdrop:not([hidden]) .sheet") || document;
  const inputs = [...scope.querySelectorAll("input")].filter(i => /^(text|search|number|email|url|tel|)$/.test((i.getAttribute("type")||"text").toLowerCase()) && !i.readOnly && !i.disabled && vis(i));
  for (const i of inputs) {
    const old = i.value; if (!old) i.value = i.type === "number" || i.inputMode === "decimal" ? "12" : "Test";
    i.dispatchEvent(new Event("input", { bubbles: true }));
    const a = i.getBoundingClientRect();
    i.focus(); i.dispatchEvent(new FocusEvent("focusin", { bubbles: true })); i.dispatchEvent(new Event("input", { bubbles: true }));
    const b = i.getBoundingClientRect(), x = document.querySelector(".field-clear");
    const id = i.id || i.className || i.name || i.placeholder;
    const bad = Math.abs(a.height - b.height) > 1 || Math.abs(a.width - b.width) > 1 || Math.abs(a.left - b.left) > 1;
    let xOut = false;
    if (x && x.isConnected) { const xr = x.getBoundingClientRect(); xOut = xr.top < b.top - 2 || xr.bottom > b.bottom + 2 || xr.right > b.right + 2; }
    out.push({ id: String(id).slice(0, 50), h: [Math.round(a.height), Math.round(b.height)], w: [Math.round(a.width), Math.round(b.width)], x: !!(x && x.isConnected), bad, xOut });
    i.blur(); i.dispatchEvent(new FocusEvent("focusout", { bubbles: true })); i.value = old; i.dispatchEvent(new Event("input", { bubbles: true }));
  }
  return out;
})()`;
const all = [];
async function sweep(where) { await sleep(300); const r = await dev.eval(SWEEP); r.forEach(x => all.push({ where, ...x })); }
const closeSheet = () => dev.eval(`(() => { const b = document.querySelector(".sheet-backdrop:not([hidden])"); if (!b) return; const c = b.querySelector("[id$=-cancel], [id$=-close], .sheet__close, [aria-label=Close]"); if (c) c.click(); else b.remove(); })()`);
await dev.tab("calculator"); await sweep("calculator");
await dev.tab("history"); await sweep("history");
for (const seg of ["trends", "glucose"]) { await dev.eval(`(document.querySelector('[data-seg="${seg}"]')||{click(){}}).click()`); await sweep("history/" + seg); }
await dev.tab("settings");
for (const seg of ["ratios", "library", "calories", "sync", "general"]) { await dev.eval(`document.querySelector('${seg === "general" ? "#settings-cog" : `#settings-segmented [data-seg="${seg}"]`}').click()`); await sweep("settings/" + seg); }
await dev.tab("library");
await dev.eval(`document.querySelector("[data-act=edit][data-id=s1]").click()`); await sweep("sheet: edit food"); await closeSheet(); await sleep(300);
await dev.eval(`document.getElementById("lib-add-btn").click()`); await sweep("sheet: new food"); await closeSheet(); await sleep(300);
await dev.eval(`document.querySelector("[data-seg=recipes]").click()`); await sleep(200);
await dev.eval(`document.querySelector("[data-act=edit][data-id=r1]").click()`); await sweep("sheet: edit recipe"); await closeSheet(); await sleep(300);
await dev.eval(`document.getElementById("lib-add-btn").click()`); await sweep("sheet: new recipe"); await closeSheet(); await sleep(300);
await dev.tab("history"); await sleep(300);
await dev.eval(`(() => { const e = document.querySelector("[data-act=edit], .history-item, .log-entry"); if (e) e.click(); })()`); await sweep("sheet: edit meal (if opened)"); await closeSheet();
t.section(`CLEAR X at ${width} px: it never moves, resizes or sits outside the box it clears`);
t.check("the sweep reached every screen and sheet", new Set(all.map(a => a.where)).size >= 10, [...new Set(all.map(a => a.where))].join(", "));
t.check("the X showed in many boxes", all.filter(x => x.x).length >= 20, String(all.filter(x => x.x).length));
for (const b of all) if (b.bad || b.xOut) t.check(`${b.where}: ${b.id}`, false, JSON.stringify(b));
t.check("the name at the top of Edit food / Edit recipe keeps its height while typing", all.filter(a => /^(fs|rs)-name$/.test(a.id)).every(a => a.x && a.h[0] === a.h[1]));
dev.close(); await app.close();
}
process.exit(t.summary() ? 0 : 1);
