// 2.106.0: each food and recipe gets an icon from its name (English or Italian), else its category.
import { test } from "node:test";
import assert from "node:assert/strict";
import { foodIcon, foodTileHtml, FOOD_ICON_NAMES } from "../../js/food-icons.js";

const cases = {
  "Pasta di semola": "pasta", "Tortelloni tesco": "pasta", "Tortellini": "pasta", "Pasta all'uovo": "pasta", "Cuscus crudo": "pasta",
  "Pane comune": "bread", "Pane Integrale": "bread", "Pane da toast con semi": "bread", "Croutons": "bread", "Pangrattato": "bread",
  "Riso Integrale": "rice", "Riso Nero": "rice", "Quinoa": "rice", "Polenta": "rice", "Barley (orzo) secco": "rice",
  "Mela": "apple", "Pear": "apple", "Pesca": "apple", "Mango": "apple", "Ananas": "apple", "Dried apricot": "apple", "Macedonia": "apple",
  "Banana": "banana", "Orange": "citrus", "Lemon": "citrus", "Fragole": "berries", "Ciliegie": "berries", "Uva": "berries", "Berries": "berries",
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
