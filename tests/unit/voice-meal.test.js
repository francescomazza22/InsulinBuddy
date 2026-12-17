// Say what you ate (2.141.0): spoken or typed meals turned into library foods and amounts the Calculator's box accepts.
// Nothing here doses: every amount must pass the same parsers as a typed amount, and unknown foods are never guessed.
import test from "node:test";
import assert from "node:assert/strict";
import { parseSpokenMeal, numbersToDigits, italianNumber, splitAmount, amountTextFor, matchScore } from "../../js/voice-meal.js";
import { parsePortion, parseQuantity } from "../../js/portion.js";
import { parseDrinkServing, drinkKind } from "../../js/drink-servings.js";

const F = (name, o = {}) => ({ id: "food:" + name, refType: "food", refId: name, name, category: o.category || "other", carbsPer100g: 20,
  unitBased: !!o.unit, unitLabel: o.unit || null, gramsPerUnit: o.gpu || null, usageCount: o.u || 0, icon: null });
const R = (name, o = {}) => ({ id: "recipe:" + name, refType: "recipe", refId: name, name, category: "other", carbsPer100g: 20,
  dishWeight: 1200, slices: o.slices || null, unitBased: false, usageCount: 0 });
const LIB = [
  F("Pasta (dry)", { u: 40 }), F("Penne integrali"), F("Beer Peroni", { category: "beverages" }), F("Apple", { unit: "apple", gpu: 150 }),
  F("Egg", { unit: "egg", gpu: 55 }), F("Pane comune", { u: 10 }), F("Vino Bianco e Rosso", { category: "beverages" }),
  F("Coca Cola", { category: "beverages" }), F("Mozzarella"), F("Fish and chips"), R("Lasagne", { slices: 8 }), R("Torta di mele", { slices: 10 }),
  F("Banana", { unit: "banana", gpu: 120 }), F("Rice basmati"), F("Pizza margherita")
];
const said = text => parseSpokenMeal(text, LIB).parts.map(p => [p.item.name, p.amountText]);

// The amount must be one the Calculator accepts for that item, exactly as if typed.
function accepted(item, text) {
  if (item.unitBased) return parseQuantity(text).ok;
  const p = parsePortion(text, item.refType === "recipe" ? { dishWeight: item.dishWeight, slices: item.slices } : {});
  if (p.ok) return true;
  return !!drinkKind(item) && parseDrinkServing(text, item).ok;
}

test("number words in English and Italian", () => {
  assert.equal(numbersToDigits("two hundred and fifty grams"), "250 grams");
  assert.equal(numbersToDigits("ninety five g"), "95 g");
  assert.equal(numbersToDigits("one and a half bananas"), "1.5 bananas");
  assert.equal(numbersToDigits("centocinquanta grammi"), "150 grammi");
  assert.equal(numbersToDigits("2 e mezzo"), "2.5");
  assert.equal(italianNumber("ventitre"), 23);
  assert.equal(italianNumber("trentotto"), 38);
  assert.equal(italianNumber("duecento"), 200);
  assert.equal(italianNumber("pasta"), null);
});

test("the example from the idea: pasta, a pint of beer and an apple", () => {
  assert.deepEqual(said("pasta 90 grams, a pint of beer and an apple"), [["Pasta (dry)", "90"], ["Beer Peroni", "pint"], ["Apple", "1"]]);
});

test("Italian, and English and Italian mixed", () => {
  assert.deepEqual(said("ho mangiato pasta 90 grammi e una birra"), [["Pasta (dry)", "90"], ["Beer Peroni", null]]);
  assert.deepEqual(said("centocinquanta grammi di riso"), [["Rice basmati", "150"]]);
  assert.deepEqual(said("100 g of pane"), [["Pane comune", "100"]]);
  assert.deepEqual(said("bread 60g"), [["Pane comune", "60"]]);
});

test("counts, slices and fractions go to the right kind of food", () => {
  assert.deepEqual(said("I had 2 eggs and two slices of lasagne"), [["Egg", "2"], ["Lasagne", "2 slices"]]);
  assert.deepEqual(said("half the lasagne"), [["Lasagne", "1/2"]]);
  assert.deepEqual(said("an eighth of torta di mele"), [["Torta di mele", "1/8"]]);
  assert.deepEqual(said("one and a half bananas"), [["Banana", "1.5"]]);
  assert.deepEqual(said("2 cans of coke"), [["Coca Cola", "2 can"]]);
  assert.deepEqual(said("a bottle of beer, 3 bananas"), [["Beer Peroni", "bottle"], ["Banana", "3"]]);
});

test("a name with 'and' in it stays one food; a comma still splits", () => {
  assert.deepEqual(said("fish and chips"), [["Fish and chips", null]]);
  assert.deepEqual(said("vino bianco e rosso"), [["Vino Bianco e Rosso", null]]);
  assert.deepEqual(said("Pasta, 90 grams. Beer, 1 pint"), [["Pasta (dry)", "90"], ["Beer Peroni", "pint"]]);
});

test("an unknown food is returned as unmatched, never guessed", () => {
  const r = parseSpokenMeal("some sushi and an apple", LIB);
  assert.deepEqual(r.parts.map(p => p.item.name), ["Apple"]);
  assert.deepEqual(r.unmatched, ["sushi"]);
  assert.deepEqual(parseSpokenMeal("", LIB), { parts: [], unmatched: [] });
  assert.deepEqual(parseSpokenMeal("caviale", LIB).parts, []);
});

test("an amount that doesn't fit the food is left for him to fill, not invented", () => {
  assert.equal(amountTextFor(F("Pasta"), { kind: "count", value: 2 }), null);       // "2 pastas" isn't grams
  assert.equal(amountTextFor(F("Pasta"), { kind: "number", value: 2 }), null);
  assert.equal(amountTextFor(F("Pasta"), { kind: "number", value: 90 }), "90");
  assert.equal(amountTextFor(F("Pasta"), { kind: "fraction", n: 1, d: 2 }), null);  // fractions are for recipes
  assert.equal(amountTextFor(F("Pasta"), { kind: "serving", text: "pint", value: 1 }), null);
  assert.equal(amountTextFor(F("Apple", { unit: "apple", gpu: 150 }), null), "1");
  assert.equal(amountTextFor(F("Apple", { unit: "apple", gpu: 150 }), { kind: "grams", value: 300 }), "2");
});

test("every amount produced is accepted by the Calculator's own parsers", () => {
  const sentences = [
    "pasta 90 grams, a pint of beer and an apple", "2 eggs and two slices of lasagne", "half the lasagne", "an eighth of torta di mele",
    "one and a half bananas", "2 cans of coke", "a bottle of beer", "half a pint of beer", "a large glass of wine", "2 x can 440 ml of beer",
    "the whole lasagne", "a slice of torta di mele", "300 g of apple", "mezza pinta di birra", "un bicchiere di vino"
  ];
  let checked = 0;
  for (const s of sentences) for (const p of parseSpokenMeal(s, LIB).parts) {
    if (p.amountText == null) continue;
    assert.ok(accepted(p.item, p.amountText), `${s} → ${p.item.name} "${p.amountText}"`);
    checked++;
  }
  assert.ok(checked >= 15, `checked ${checked}`);
});

test("drink servings: half pint, sizes and Italian words", () => {
  assert.deepEqual(splitAmount("half a pint of beer").amount, { kind: "serving", text: "half pint", value: 0.5 });
  assert.equal(splitAmount("a large glass of wine").amount.text, "large glass");
  assert.equal(splitAmount("2 x can 440 ml of beer").amount?.kind, "serving");
  assert.equal(splitAmount("mezza pinta di birra").amount.text, "half pint");
  assert.equal(splitAmount("una lattina di coca").amount.text, "can");
});

test("matching prefers the whole name and the food used most", () => {
  assert.equal(matchScore(F("Apple"), "apples"), 100);
  assert.ok(matchScore(F("Pasta (dry)"), "pasta") > matchScore(F("Pizza margherita"), "pasta"));
  const two = [F("Pasta fresca"), F("Pasta (dry)", { u: 50 })];
  assert.equal(parseSpokenMeal("pasta 80 g", two).parts[0].item.name, "Pasta (dry)");
});
