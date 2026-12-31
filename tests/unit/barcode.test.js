// Scan a barcode (2.161.0): the right number, the right product, and never a guessed figure.
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeBarcode, makeReadGate, steady, readProduct, lookupBarcode, lookupMessage, productUrl } from "../../js/barcode.js";
import { readLabel, labelPickItem, labelLibraryFood } from "../../js/food-label.js";
import { validateFood } from "../../js/core/schema.js";
import { decodeGray } from "../../vendor/barcode.js";
import { eanGray } from "../ean.js";

const NUTELLA = "3017620422003";
const answer = (body, status = 200) => async () => ({ ok: status < 400, status, json: async () => body });

test("the check digit catches every single wrong digit", () => {
  assert.equal(normalizeBarcode("3017 6204-22003"), NUTELLA);
  assert.equal(normalizeBarcode("036000291452"), "0036000291452");   // UPC-A
  assert.equal(normalizeBarcode("96385074"), "96385074");
  for (let i = 0; i < 13; i++) for (let d = 0; d < 10; d++) if (String(d) !== NUTELLA[i]) assert.equal(normalizeBarcode(NUTELLA.slice(0, i) + d + NUTELLA.slice(i + 1)), null);
  for (const bad of ["", null, "abc", "123", "12345678901234567", "3017620422003x"]) assert.equal(normalizeBarcode(bad), null);
});

test("a code counts only when read twice in a row", () => {
  const g = makeReadGate();
  assert.equal(g("a", 0), null); assert.equal(g("b", 100), null); assert.equal(g(null, 200), null); assert.equal(g("b", 300), "b");
  const late = makeReadGate(); late("a", 0); assert.equal(late("a", 5000), null);
});

test("the reader reads clean, blurred, noisy and pale bars, and nothing from an empty picture", () => {
  for (const code of [NUTELLA, "0036000291452", "8001505005707", "96385074"]) for (const o of [{}, { px: 3, blur: 1 }, { noise: 20 }, { px: 6, blur: 2, noise: 15, dark: 90, light: 170 }, { px: 4, blur: 2 }, { noise: 40 }]) {
    const raw = eanGray(code, o), read = [raw, steady(raw)].map(p => normalizeBarcode(decodeGray(p.gray, p.w, p.h, true)));
    assert.ok(read.includes(code) && read.every(r => r === code || r === null), `${code} ${JSON.stringify(o)}`);
  }
  assert.equal(decodeGray(new Uint8ClampedArray(200 * 100).fill(200), 200, 100, true), null);
});

test("the product's figures, as they are", () => {
  const p = readProduct({ product_name: "Biscotti &quot;Frollini&quot;", brands: "Mulino, Barilla", quantity: "350 g", product_quantity: "350", product_quantity_unit: "g", serving_quantity: 25,
    nutriments: { carbohydrates_100g: "68.5", "energy-kcal_100g": 478, proteins_100g: 7, fat_100g: 19.123, salt_100g: 0 } });
  assert.deepEqual(p, { name: 'Mulino Biscotti "Frollini"', liquid: false, carbs: 68.5, kcal: 478, protein: 7, fat: 19.12, salt: 0, weight: 350, serving: 25 });
  assert.equal(readProduct({ product_name: "Barilla Spaghetti", brands: "Barilla" }).name, "Barilla Spaghetti");
});

test("missing or impossible figures stay empty", () => {
  for (const c of [undefined, null, "", "n/a", -1, 150, NaN]) assert.equal(readProduct({ nutriments: { carbohydrates_100g: c } }).carbs, null, String(c));
  const p = readProduct({ product_quantity: 0, serving_quantity: "0", nutriments: { "energy-kj_100g": 418.4 } });
  assert.equal(p.weight, null); assert.equal(p.serving, null); assert.equal(p.kcal, 100); assert.equal(p.name, "");
  assert.equal(readProduct({ quantity: "33 cl" }).liquid, true); assert.equal(readProduct({ quantity: "500 g" }).liquid, false);
});

test("lookup: every answer has its own outcome and message", async () => {
  const good = { code: NUTELLA, status: 1, product: { product_name: "X", nutriments: { carbohydrates_100g: 57.5 } } };
  const run = f => lookupBarcode(NUTELLA, { fetch: f, timeoutMs: 40 });
  assert.equal((await run(answer(good))).product.carbs, 57.5);
  const cases = { "no-carbs": answer({ code: NUTELLA, status: 1, product: { product_name: "X" } }), unknown: answer({ status: 0 }), error: answer({}, 500), offline: async () => { throw new TypeError("network"); } };
  for (const [status, f] of Object.entries(cases)) { assert.equal((await run(f)).status, status); assert.ok(lookupMessage(status)); }
  assert.equal((await run(answer({ status: 0 }, 404))).status, "unknown");
  assert.equal((await run(answer({ ...good, code: "96385074" }))).status, "error", "another product's figures are never shown");
  assert.equal((await run((u, o) => new Promise((_, no) => o.signal.addEventListener("abort", () => no(new Error("aborted")))))).status, "offline");
  let sent; await run(async (u, o) => { sent = { u, o }; throw 0; });
  assert.equal(sent.u, productUrl(NUTELLA)); assert.equal(sent.o.credentials, "omit"); assert.equal(sent.o.referrerPolicy, "no-referrer");
});

test("by grams: per 100 g needs no pack weight, and the saved food is per 100 g with its barcode", () => {
  const r = readLabel({ basis: "100g", byGrams: true, carbs: "57.5", name: "X" });
  assert.equal(r.ok, true); assert.equal(r.food.carbs, 57.5);
  const pick = labelPickItem(r.food, null, true);
  assert.equal(pick.unitBased, false); assert.equal(pick.gramsPerUnit, null);
  assert.equal(readLabel({ basis: "pack", byGrams: true, carbs: "30" }).ok, false);
  assert.equal(readLabel({ basis: "pack", byGrams: true, carbs: "30", weight: "60" }).food.carbs, 50);
  assert.equal(readLabel({ basis: "100g", carbs: "57.5" }).ok, false, "by packs it still does");
  const f = labelLibraryFood(r.food, r.weightKnown, { byGrams: true, barcode: NUTELLA });
  assert.equal(f.barcode, NUTELLA); assert.equal(f.unitBased, false); assert.equal(f.notes, "");
  assert.deepEqual(validateFood({ id: "food-1", ...f }), []);
  assert.equal("barcode" in labelLibraryFood(r.food, true), false);
});
