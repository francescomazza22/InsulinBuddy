// 2.122.0: sortLibraryItems, shared by Settings > Library (foods and recipes) and the Browse sheet's Most used tab.
import test from "node:test";
import assert from "node:assert/strict";
import { sortLibraryItems } from "../../js/core/library.js";

const items = [
  { name: "Zuppa", usageCount: 0, carbs: 10 },
  { name: "minestrone", usageCount: 7, carbs: 15 },
  { name: "Lasagne", usageCount: 3, carbs: 25 },
  { name: "Brodo", usageCount: 3, carbs: null },
  { name: "Apple pie", carbs: 40 }
];
const names = a => a.map(i => i.name);

test("most used first, ties by name, missing count as 0", () => {
  assert.deepEqual(names(sortLibraryItems(items, "usage")), ["minestrone", "Brodo", "Lasagne", "Apple pie", "Zuppa"]);
});
test("name sort ignores case", () => {
  assert.deepEqual(names(sortLibraryItems(items, "name")), ["Apple pie", "Brodo", "Lasagne", "minestrone", "Zuppa"]);
});
test("carbs per 100 g, highest first, unknown last", () => {
  assert.deepEqual(names(sortLibraryItems(items, "carbs")), ["Apple pie", "Lasagne", "minestrone", "Zuppa", "Brodo"]);
});
test("carbsOf reads recipes' own figure", () => {
  const r = [{ name: "A", per: 5 }, { name: "B", per: 50 }];
  assert.deepEqual(names(sortLibraryItems(r, "carbs", x => x.per)), ["B", "A"]);
});
test("does not change the list it was given", () => {
  const copy = items.slice(); sortLibraryItems(items, "usage"); assert.deepEqual(items, copy);
});
