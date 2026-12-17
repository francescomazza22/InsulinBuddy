import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { drinkKind, drinkServings, parseDrinkServing } from "../../js/drink-servings.js";

const beer = { refType: "food", name: "Birra Moretti", category: "beverages" };
const wine = { refType: "food", name: "Vino rosso", category: "beverages" };
const cola = { refType: "food", name: "Coca Cola", category: "beverages" };

test("drinks are recognised by kind; coffee, food, recipes and per-unit foods are not drinks", () => {
  assert.equal(drinkKind(beer), "beer");
  assert.equal(drinkKind({ name: "Peroni", category: "beverages" }), "beer", "a beer brand saved under Beverages gets beer sizes");
  assert.equal(drinkKind({ name: "Guinness" }), "beer");
  assert.equal(drinkKind(wine), "wine");
  assert.equal(drinkKind({ name: "Prosecco" }), "wine");
  assert.equal(drinkKind(cola), "drink");
  assert.equal(drinkKind({ name: "Orange juice" }), "drink");
  assert.equal(drinkKind({ name: "Flat white", category: "beverages" }), null);
  assert.equal(drinkKind({ name: "Pasta", category: "grains" }), null);
  assert.equal(drinkKind({ refType: "recipe", name: "Beer bread" }), null);
  assert.equal(drinkKind({ name: "Beer", unitBased: true, unitLabel: "can", gramsPerUnit: 330 }), null, "a drink already logged by quantity keeps its own unit");
});

test("beer comes in pints, half pints, cans and bottles (UK sizes, 1 ml = 1 g)", () => {
  assert.deepEqual(drinkServings(beer).map(s => [s.label, s.grams]),
    [["Half pint", 284], ["Pint", 568], ["Can 330 ml", 330], ["Can 440 ml", 440], ["Bottle 330 ml", 330]]);
  assert.deepEqual(drinkServings(wine).map(s => s.grams), [125, 175, 250, 750]);
  assert.deepEqual(drinkServings(cola).map(s => s.grams), [250, 330, 500]);
  assert.deepEqual(drinkServings({ name: "Pane" }), []);
});

test("every serving button reads back to its own size", () => {
  for (const item of [beer, wine, cola]) for (const s of drinkServings(item)) {
    const p = parseDrinkServing(s.label, item);
    assert.equal(p.ok, true, s.label);
    assert.equal(p.grams, s.grams, s.label);
    assert.equal(p.label, s.label);
  }
});

test("typed servings: counts, plurals, half, decimal comma, and the longer wording wins", () => {
  const g = (t, item = beer) => { const p = parseDrinkServing(t, item); return p.ok ? [p.grams, p.label] : null; };
  assert.deepEqual(g("pint"), [568, "Pint"]);
  assert.deepEqual(g("2 pints"), [1136, "2 × Pint"]);
  assert.deepEqual(g("1,5 pints"), [852, "1,5 × Pint"]);
  assert.deepEqual(g("half pint"), [284, "Half pint"]);
  assert.deepEqual(g("can"), [330, "Can 330 ml"]);
  assert.deepEqual(g("2 cans 440 ml"), [880, "2 × Can 440 ml"]);
  assert.deepEqual(g("large can"), [440, "Can 440 ml"]);
  assert.deepEqual(g("2 x can"), [660, "2 × Can 330 ml"]);
  assert.deepEqual(g("glass", wine), [175, "Glass 175 ml"]);
  assert.deepEqual(g("2 large glasses", wine), [500, "2 × Large glass 250 ml"]);
  assert.deepEqual(g("bottle", wine), [750, "Bottle 750 ml"]);
  assert.deepEqual(g("bottle", cola), [500, "Bottle 500 ml"]);
});

test("anything that isn't a serving is refused, never guessed", () => {
  for (const t of ["", "80", "pint of", "0 pints", "-1 pint", "25 pints", "slice", "pints please"]) assert.equal(parseDrinkServing(t, beer).ok, false, t);
  assert.equal(parseDrinkServing("pint", wine).ok, false, "wine has no pint");
  assert.equal(parseDrinkServing("pint", { name: "Pasta" }).ok, false);
});

test("the Calculator still turns everything into grams: servings go through the same add path as grams", () => {
  const src = fs.readFileSync(new URL("../../app.js", import.meta.url), "utf8");
  assert.match(src, /const p = portionOrServing\(text, item\);[\s\S]{0,200}grams = p\.grams;/);
  // 2.141.0: the typed amount and Say what you ate both go through buildMealItem
  assert.match(src, /buildMealItem\(item, gramsInput\.value, batchWeightG\)/);
});
