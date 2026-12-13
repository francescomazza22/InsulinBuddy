// Drink servings (2.135.0): beer by the pint or can, wine by the glass, soft drinks by the can or bottle, as well as grams.
//
// Francesco asked for drinks to come in the sizes they're sold in, not only an amount. A serving is turned into grams
// straight away, and from then on everything works on grams exactly as before: the carbs, the dose (computeDose), the
// log, Nightscout and Apple Health all see an ordinary gram amount. The serving's name is kept only as the label the log
// shows ("2 pints").
//
// 1 ml is counted as 1 g. Drink labels give carbs per 100 ml, and that's what goes into the library, so this is exact
// for those figures (beer is about 1.01 g/ml and cola about 1.04, a difference of 1 to 4%).
//
// Which foods are drinks: the same icon rules that already draw a beer, a wine glass or a drink for a food (by name,
// an icon picked by hand, or the Beverages category). Coffee and tea are left out: they aren't had by the pint.

import { foodIcon } from "./food-icons.js";
import { parseDecimalInput } from "./util.js";

// UK sizes. `words` are what can be typed (singular; a plural "s" is accepted too).
const BEER = [
  { label: "Half pint", ml: 284, words: ["half pint", "half a pint", "1/2 pint", "½ pint", "mezza pinta"] },
  { label: "Pint", ml: 568, words: ["pint", "pinta"] },
  { label: "Can 330 ml", ml: 330, words: ["can 330 ml", "can 330", "330 ml can", "small can", "can", "lattina"] },
  { label: "Can 440 ml", ml: 440, words: ["can 440 ml", "can 440", "440 ml can", "large can", "big can", "tall can"] },
  { label: "Bottle 330 ml", ml: 330, words: ["bottle 330 ml", "bottle 330", "330 ml bottle", "bottle", "bottiglia"] },
];
const WINE = [
  { label: "Small glass 125 ml", ml: 125, words: ["small glass 125 ml", "small glass", "125 ml glass", "glass 125"] },
  { label: "Glass 175 ml", ml: 175, words: ["glass 175 ml", "glass", "medium glass", "175 ml glass", "glass 175", "bicchiere", "calice"] },
  { label: "Large glass 250 ml", ml: 250, words: ["large glass 250 ml", "large glass", "250 ml glass", "glass 250"] },
  { label: "Bottle 750 ml", ml: 750, words: ["bottle 750 ml", "bottle", "750 ml bottle", "bottiglia"] },
];
const SOFT = [
  { label: "Glass 250 ml", ml: 250, words: ["glass 250 ml", "glass", "250 ml glass", "bicchiere"] },
  { label: "Can 330 ml", ml: 330, words: ["can 330 ml", "can 330", "330 ml can", "can", "lattina"] },
  { label: "Bottle 500 ml", ml: 500, words: ["bottle 500 ml", "bottle 500", "500 ml bottle", "bottle", "bottiglia"] },
];
const BY_KIND = { beer: BEER, wine: WINE, drink: SOFT };

/** "beer" | "wine" | "drink" for a food that's a drink, else null. Recipes and foods logged by quantity are never drinks here. */
// Beers the icon rules don't know by name (a "Peroni" saved under Beverages would otherwise get soft-drink sizes).
const BEER_NAMES = /\b(peroni|moretti|nastro azzurro|menabrea|ichnusa|heineken|guinness|stella|corona|carlsberg|budweiser|beck'?s|amstel|san miguel|estrella|asahi|kirin|tiger|camden|pilsner|pils|ipa|pale ale|bitter|porter|weiss|weizen|lambic|kronenbourg|birra)\b/i;

export function drinkKind(item) {
  if (!item || item.refType === "recipe" || item.unitBased) return null;
  if (BEER_NAMES.test(item.name || "")) return "beer";
  const { icon } = foodIcon(item.name || "", item.category || "other", false, item.icon || null);
  return BY_KIND[icon] ? icon : null;
}

/** The serving buttons for a drink, in order: [{ label, ml, grams }]. Empty for anything that isn't a drink. */
export function drinkServings(item) {
  const list = BY_KIND[drinkKind(item)] || [];
  return list.map(s => ({ label: s.label, ml: s.ml, grams: s.ml }));
}

const norm = s => String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ").replace(/(\d) ?ml\b/g, "$1 ml");
const plural = w => w.replace(/\b(pint|can|bottle|glass)\b/, m => m === "glass" ? "glasses" : m + "s");
const COUNT_WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, half: 0.5 };

/**
 * A drink amount typed or put there by a button: "Pint", "2 pints", "1 can", "half pint", "1,5 pints", "2 x can 440 ml".
 * Plain grams aren't handled here (the caller tries grams first).
 * @returns {{ok:true, grams:number, label:string}|{ok:false}}   ok:false = not a serving of this drink
 */
export function parseDrinkServing(text, item) {
  const list = BY_KIND[drinkKind(item)];
  if (!list) return { ok: false };
  const s = norm(text);
  if (!s) return { ok: false };
  // Longest wording first, so "can 440 ml" isn't read as "can".
  const all = list.flatMap(sv => sv.words.flatMap(w => [w, plural(w)]).map(w => ({ w: norm(w), sv })))
    .sort((a, b) => b.w.length - a.w.length);
  for (const { w, sv } of all) {
    if (s === w) return result(1, sv);
    if (!s.endsWith(" " + w)) continue;
    let head = s.slice(0, -w.length - 1).trim().replace(/\s*[x×]$/, "").trim();
    let n = COUNT_WORDS[head];
    if (n == null) n = /^\d+(?:[.,]\d+)?$/.test(head) ? parseDecimalInput(head) : NaN;
    if (!(n > 0) || n > 20) continue;
    return result(n, sv);
  }
  return { ok: false };
}

function result(n, sv) {
  const grams = Math.round(n * sv.ml * 10) / 10;
  const label = n === 1 ? sv.label : `${String(n).replace(".", ",")} × ${sv.label}`;
  return { ok: true, grams, label };
}
