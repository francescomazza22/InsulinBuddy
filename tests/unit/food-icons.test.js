// 2.106.0: each food and recipe gets an icon from its name (English or Italian), else its category.
import { test } from "node:test";
import assert from "node:assert/strict";
import { foodIcon, foodTileHtml, FOOD_ICON_NAMES } from "../../js/food-icons.js";

const cases = {
  "Pasta di semola": "pasta", "Tortelloni tesco": "pasta", "Tortellini": "pasta", "Pasta all'uovo": "pasta", "Cuscus crudo": "pasta",
  "Pane comune": "bread", "Pane Integrale": "bread", "Pane da toast con semi": "bread", "Croutons": "bread", "Pangrattato": "bread",
  "Riso Integrale": "rice", "Riso Nero": "rice", "Quinoa": "rice", "Polenta": "rice", "Barley (orzo) secco": "rice",
  "Mela": "apple", "Pear": "pear", "Pesca": "peach", "Mango": "mango", "Ananas": "pineapple", "Dried apricot": "peach", "Macedonia": "apple",
  "Banana": "banana", "Orange": "citrus", "Lemon": "lemon", "Fragole": "strawberry", "Ciliegie": "cherries", "Uva": "grapes", "Berries": "berries",
  // 2.113.0: common fruit have their own icons
  "Pere": "pear", "Pera Abate": "pear", "Pears": "pear", "Pearl barley": "rice", "Torta di pere": "cake", "Kiwi": "kiwi", "Anguria": "watermelon", "Watermelon": "watermelon",
  "Melone": "melon", "Melon": "melon", "Prugne secche": "plum", "Plums": "plum", "Plum cake (slice)": "cake", "Albicocche": "peach", "Nectarine": "peach", "Peaches": "peach",
  "Mirtilli": "berries", "Lamponi": "berries", "Blueberries": "berries", "Grapefruit": "citrus", "Pompelmo": "citrus", "Mandarino": "citrus", "Limone": "lemon", "Lime": "lemon",
  "Uvetta": "grapes", "Grapes": "grapes", "Raisins": "grapes", "Strawberries": "strawberry", "Cherries": "cherries", "Amarene": "cherries", "Mango fresco": "mango",
  "Pineapple chunks": "pineapple", "Succo d'ananas": "drink", "Yogurt alla fragola": "yogurt", "Fichi": "apple", "Pesce spada": "fish",
  "Apple Juice": "drink", "Succo di Limone": "drink",
  "Torta di mele": "cake", "Torta di riso": "cake", "Muffin Banana": "cake", "Plum cake": "cake", "Crostata": "cake", "Colomba Bauli": "cake", "Tenerina": "cake",
  "Cornetto Algida": "icecream", "Gelato": "icecream", "Croissant (Gails)": "croissant", "Ham & Cheese croissant (Gails)": "croissant",
  "Nutella": "chocolate", "Lindor": "chocolate", "Ferrero Rocher (each)": "chocolate", "Cacao": "chocolate", "Cioccolata": "chocolate",
  "Brutti ma buoni": "cookie", "Cracker misura": "cookie", "Sfrappole": "cookie", "Fette Biscottate (each)": "cookie",
  "Barrette Glucidiche Decathlon": "bar", "Special K": "cereal", "Oat": "cereal", "Latte d'Avena": "milk", "Latte semiskimmed": "milk", "Yogurt": "yogurt",
  "Mozzarella": "cheese", "Ricotta": "cheese", "Cheddar cheese": "cheese", "Parmiggiano Reggiano": "cheese",
  "Uova (per single piece)": "egg", "Salmone Fresco": "fish", "Tonno in scatola (sott'olio)": "fish", "Sea bass": "fish", "Bastoncini Findus (fish finger)": "fish",
  "Petto di pollo": "chicken", "Meatballs Polpette": "meat", "Polpette di ceci": "legume",
  "Ceci cotti": "legume", "Fagioli": "legume", "Lenticchie bollite": "legume", "Piselli (frozen)": "legume", "Hummus": "legume",
  "Passata di Pomodoro": "tomato", "Sugo al pomodoro": "tomato", "Sugo al ragu": "sauce", "Salsa di soya": "sauce",
  "Patate gialle": "potato", "Patate dolci": "potato", "Gnocchi di patate": "potato", "Parsnip": "potato", "Proper Chips": "fries",
  "Corn on Cobs": "corn", "Avocado": "avocado", "Butternut squash": "carrot",
  "Vino Bianco": "wine", "Beer Lager": "beer", "Flat white": "coffee",
  "Peanut Butter": "nut", "Dry roasted peanuts": "nut", "Burro": "butter", "Olio d’oliva (1 table spoon is 14 grams)": "oil",
  "Zucchero": "jar", "Additional sugar": "jar", "Miele": "jar", "Marmellata": "jar", "Farina": "flour",
  "Piadina": "flatbread", "Tortilla": "flatbread", "Wrap": "flatbread", "Pappadomos": "flatbread", "Zuppa mista secca": "soup", "Pub-style cheeseburger and chips": "meat", "Classic chicken pad thai": "pasta"
};

test("names pick the icon that shows the food (English and Italian)", () => {
  const wrong = Object.entries(cases).filter(([n, want]) => foodIcon(n, "other").icon !== want).map(([n, want]) => `${n}: ${foodIcon(n, "other").icon} (want ${want})`);
  assert.deepEqual(wrong, []);
});

test("no false friends: words only match at their start", () => {
  assert.notEqual(foodIcon("Tegamino", "other").icon, "coffee");
  assert.notEqual(foodIcon("Colazione", "other").icon, "drink");
  assert.equal(foodIcon("Tortelloni", "other").icon, "pasta");
});

test("nothing recognisable: the category decides, then a plate; a recipe gets a bowl", () => {
  assert.equal(foodIcon("Sanape", "snacks").icon, "cookie");
  assert.equal(foodIcon("Xyz", "fruits").icon, "apple");
  assert.equal(foodIcon("Xyz", "vegetables").icon, "leaf");
  assert.equal(foodIcon("Xyz", "dairy").icon, "milk");
  assert.equal(foodIcon("Xyz", "beverages").icon, "drink");
  assert.equal(foodIcon("Xyz", "nonsense").icon, "plate");
  assert.equal(foodIcon("Torta salata mamma", "other", true).icon, "cake");
  assert.equal(foodIcon("Dish of the day", "other", true).icon, "soup");
});

test("every icon has a drawing and a tint, and the tile never carries the name", () => {
  for (const n of FOOD_ICON_NAMES) assert.ok(foodIcon(n === "plate" ? "zzz" : n, "other"));
  const html = foodTileHtml("<img src=x onerror=alert(1)>", "other");
  assert.ok(!html.includes("<img"));
  assert.match(html, /class="food-tile tint--[a-z]+"/);
});

// 2.112.0: an icon picked by hand wins over the automatic one; an unknown name is ignored.
import { autoFoodIcon, isFoodIcon, iconTileHtml, FOOD_ICON_LABELS, FOOD_ICON_ORDER } from "../../js/food-icons.js";
import { readRecipeForm, recipeFingerprint, parseRecipeDraft } from "../../js/recipe-draft.js";
import { parseLibraryFile } from "../../js/core/library.js";
import { validateFood, validateRecipe } from "../../js/core/schema.js";

test("a chosen icon replaces the automatic one, everywhere the tile is drawn", () => {
  assert.equal(foodIcon("Pasta di semola", "grains").icon, "pasta");
  assert.deepEqual(foodIcon("Pasta di semola", "grains", false, "pizza"), { icon: "pizza", tint: "red" });
  assert.equal(foodIcon("Pasta di semola", "grains", false, null).icon, "pasta");
  assert.equal(foodIcon("Pasta di semola", "grains", false, "").icon, "pasta");
  assert.match(foodTileHtml("Pasta di semola", "grains", false, "", "fish"), /data-icon="fish"/);
  assert.equal(autoFoodIcon("Pasta di semola", "grains").icon, "pasta");
});

test("an unknown or unsafe icon name is never drawn", () => {
  for (const bad of ["zzz", "constructor", "__proto__", 'pasta" onload="x', 3, {}]) {
    assert.equal(isFoodIcon(bad), false);
    assert.equal(foodIcon("Mela", "fruits", false, bad).icon, "apple");
    assert.doesNotMatch(foodTileHtml("Mela", "fruits", false, "", bad), /onload|zzz/);
  }
  assert.match(iconTileHtml("nope"), /data-icon="plate"/);
});

test("the picker lists every icon once, each with a name", () => {
  assert.equal(FOOD_ICON_ORDER.length, FOOD_ICON_NAMES.length);
  assert.deepEqual([...FOOD_ICON_ORDER].sort(), [...FOOD_ICON_NAMES].sort());
  for (const i of FOOD_ICON_NAMES) assert.ok(FOOD_ICON_LABELS[i], i);
});

test("a recipe keeps its chosen icon through autosave, drafts and the change check", () => {
  const form = { name: "Lasagne", category: "other", icon: "pasta", notes: "", favorite: false, rawText: "", finalText: "800", slicesText: "" };
  const items = [{ foodId: "f1", name: "Pasta", grams: 300, carbsPer100g: 70, kcalPer100g: 350 }];
  const { payload } = readRecipeForm(form, items);
  assert.equal(payload.icon, "pasta");
  assert.equal(readRecipeForm({ ...form, icon: "" }, items).payload.icon, null);
  assert.equal(readRecipeForm({ ...form, icon: "bogus" }, items).payload.icon, null);
  assert.notEqual(recipeFingerprint(payload), recipeFingerprint({ ...payload, icon: "pizza" }));
  const d = parseRecipeDraft(JSON.stringify({ recipeId: null, form, items, at: Date.now() }));
  assert.equal(d.form.icon, "pasta");
  assert.equal(parseRecipeDraft(JSON.stringify({ recipeId: null, form: { ...form, icon: "x<y" }, items, at: Date.now() })).form.icon, "");
});

test("library files carry the icon; an older file without the column leaves it alone", () => {
  const withCol = parseLibraryFile("Food_export.csv", "name,carbs_per_100g,category,icon\nMela,12,fruits,berries\nPane,50,grains,\nRiso,78,grains,nonsense\n");
  assert.deepEqual(withCol.foods.map(f => f.icon), ["berries", null, null]);
  const without = parseLibraryFile("Food_export.csv", "name,carbs_per_100g,category\nMela,12,fruits\n");
  assert.equal("icon" in without.foods[0], false);
  const rec = parseLibraryFile("Recipe_export.csv", 'name,ingredients,final_weight,icon\nLasagne,"[]",800,pasta\n');
  assert.equal(rec.recipes[0].icon, "pasta");
});

test("the data contract accepts a known icon and warns about an unknown one", () => {
  assert.deepEqual(validateFood({ name: "Mela", carbs: 12, icon: "apple" }), []);
  assert.deepEqual(validateFood({ name: "Mela", carbs: 12, icon: null }), []);
  assert.equal(validateFood({ name: "Mela", carbs: 12, icon: "zzz" })[0].severity, "warn");
  assert.equal(validateRecipe({ name: "Lasagne", items: [], icon: "zzz" })[0].path, "recipe.icon");
});
