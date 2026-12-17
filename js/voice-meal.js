// Say what you ate (2.141.0): "pasta 90 grams, a pint of beer and an apple" turned into foods from his own library.
//
// Pure functions only. The text comes from the phone's own dictation (the keyboard mic) or the browser's speech
// recognition, or is simply typed. Nothing here decides a dose: each part only picks a library food and an amount
// written the way the Calculator's amount box takes it ("90", "2", "1/2", "1/8", "2 slices", "pint", "2 can"). The app
// then runs that amount through the same parsers as a typed amount, shows every food for checking, and only adds what
// he confirms; the dose still comes from computeDose as for any meal.
//
// English and Italian both work, and can be mixed. A part that matches no food is returned as unmatched, never guessed.

import { foodNameMatches } from "./food-search.js";
import { drinkKind } from "./drink-servings.js";

const fold = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// ----- Numbers said as words -----
const EN_NUM = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30,
  forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90
};
const IT_UNITS = { uno: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9 };
const IT_TEENS = { dieci: 10, undici: 11, dodici: 12, tredici: 13, quattordici: 14, quindici: 15, sedici: 16, diciassette: 17, diciotto: 18, diciannove: 19 };
const IT_TENS = { venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, sessanta: 60, settanta: 70, ottanta: 80, novanta: 90 };

/** An Italian number written as one word ("centocinquanta", "duecento", "novanta", "ventitre"), or null. */
export function italianNumber(word) {
  let w = fold(word), total = 0;
  if (!w) return null;
  const hm = /^(due|tre|quattro|cinque|sei|sette|otto|nove)?cento/.exec(w);
  if (hm) { total += (hm[1] ? IT_UNITS[hm[1]] : 1) * 100; w = w.slice(hm[0].length); if (!w) return total; }
  if (IT_TEENS[w] != null) return total + IT_TEENS[w];
  for (const [t, v] of Object.entries(IT_TENS)) {
    const stem = t.slice(0, -1);                    // "vent", "trent": "ventuno", "trentotto" drop the vowel
    if (w === t) return total + v;
    for (const head of [t, stem]) {
      if (w.startsWith(head)) {
        const rest = w.slice(head.length);
        if (IT_UNITS[rest] != null) return total + v + IT_UNITS[rest];
        if (rest === "tre") return total + v + 3;
      }
    }
  }
  if (IT_UNITS[w] != null && w !== "uno") return total + IT_UNITS[w];
  return total > 0 && !w ? total : null;
}

/** Number words to digits: "one hundred and fifty" → "150", "centocinquanta" → "150", "one and a half" → "1.5". */
export function numbersToDigits(text) {
  const toks = text.split(" ");
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const en = EN_NUM[t];
    if (en != null || t === "hundred" && /^\d+$/.test(out[out.length - 1] || "")) {
      let cur = 0, j = i;
      if (t === "hundred") { cur = Number(out.pop()) * 100; j = i + 1; }
      for (; j < toks.length; j++) {
        const w = toks[j];
        if (EN_NUM[w] != null) {
          // "twenty five" adds; "five five" doesn't
          if (cur % 100 !== 0 && cur % 10 === 0 && EN_NUM[w] < 10) cur += EN_NUM[w];
          else if (cur === 0 || cur % 100 === 0 && cur > 0) cur += EN_NUM[w];
          else break;
        } else if (w === "hundred") cur = (cur || 1) * 100;
        else if (w === "and" && cur >= 100 && cur % 100 === 0 && EN_NUM[toks[j + 1]] != null) continue;
        else break;
      }
      out.push(String(cur));
      i = j - 1;
      continue;
    }
    const it = italianNumber(t);
    if (it != null) { out.push(String(it)); continue; }
    out.push(t);
  }
  return out.join(" ")
    // "1 and a half", "2 e mezzo", "1 and half" → 1.5
    .replace(/\b(\d+) (?:and a half|and half|e mezzo|e mezza)\b/g, (m, n) => String(Number(n) + 0.5));
}

// ----- Cleaning what was said -----
// Filler that isn't a food: "I had", "ho mangiato", "some", "the", "for lunch".
const FILLER = [
  "i had", "i ate", "i have had", "i've had", "ive had", "i drank", "i am having", "i'm having", "im having", "i'll have", "ill have",
  "having", "had", "ate", "eating", "drank", "for breakfast", "for lunch", "for dinner", "for a snack", "as a snack",
  "ho mangiato", "ho bevuto", "mangiato", "bevuto", "a colazione", "a pranzo", "a cena", "per colazione", "per pranzo", "per cena", "di merenda",
  "a bit of", "a little", "a portion of", "portion of", "a serving of", "serving of", "some", "about", "around", "roughly",
  "un po di", "un po' di", "un po'", "circa", "una porzione di", "porzione di", "please", "grazie", "thanks"
].map(fold).sort((a, b) => b.length - a.length);
const LEAD_ARTICLES = /^(?:the|il|lo|la|i|gli|le|l'|of|di|del|dello|della|dei|degli|delle)\s+/;

function clean(text) {
  let s = " " + fold(text)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/(\d),(\d)/g, "$1.$2")                       // decimal comma: "1,5 pints"
    .replace(/[!?;:"()[\]{}]/g, " ")
    .replace(/(\d)\s*(g|gr|kg|ml)\b/g, "$1 $2")
    .replace(/\s+/g, " ").trim() + " ";
  for (const f of FILLER) s = s.split(" " + f + " ").join(" ");
  return s.replace(/\s+/g, " ").trim();
}

// Where one food ends and the next begins.
const SEPARATOR = /\s*(?:,|\.(?=\s|$)|\n|\band\b|\be\b|\bwith\b|\bcon\b|\bplus\b|\bpiu\b|\bthen\b|\bpoi\b|\balso\b|\banche\b|&|\+)\s*/;

// ----- Amounts -----
const COUNT_WORDS = { a: 1, an: 1, one: 1, un: 1, una: 1, uno: 1, "un'": 1, single: 1, "a couple of": 2, "couple of": 2, "a couple": 2, "un paio di": 2, "paio di": 2, "a few": 3, "qualche": 3 };
const HALF_WORDS = /^(?:half(?: an?| of)?|a half(?: of)?|mezz[oa](?: di)?|meta(?: di)?)\s+/;
const FRACTION_WORDS = [
  [/^(?:a |one |un )?(?:third|terzo)(?: of| di)?\s+/, [1, 3]], [/^(?:a |one |un )?(?:quarter|quarto)(?: of| di)?\s+/, [1, 4]],
  [/^(?:a |one |un )?(?:fifth|quinto)(?: of| di)?\s+/, [1, 5]], [/^(?:a |one |un )?(?:sixth|sesto)(?: of| di)?\s+/, [1, 6]],
  [/^(?:an |one |un )?(?:eighth|ottavo)(?: of| di)?\s+/, [1, 8]], [/^(?:two thirds|2 thirds|due terzi|2 terzi)(?: of| di)?\s+/, [2, 3]],
  [/^(?:three quarters|3 quarters|tre quarti|3 quarti)(?: of| di)?\s+/, [3, 4]]
];
const GRAM_UNITS = "g|gr|grams?|grammes?|grammi|grammo|gm|ml|millilitres?|milliliters?|millilitri";
const KILO_UNITS = "kg|kilos?|kilograms?|chili|chilo|litres?|liters?|litri|litro|l";
const SERVING_NOUNS = "pints?|pinta|pinte|cans?|lattin[ae]|bottles?|bottigli[ae]|glass(?:es)?|bicchier[ei]|calic[ei]";
const SERVING_SINGULAR = w => /^pint/.test(w) ? "pint" : /^(can|lattin)/.test(w) ? "can" : /^(bottl|bottigli)/.test(w) ? "bottle" : "glass";
const SLICE_NOUNS = "slices?|fett[ae]|pieces?|pezz[oi]";
const WHOLE_WORDS = /^(?:the whole|a whole|whole|all of the|all the|all|tutt[oa] (?:il|la|l')|intero|intera)\s+/;

const num = s => Number(String(s).replace(",", "."));

/**
 * Takes the amount out of one part of what was said.
 * @returns {{food:string, amount:null|{kind:"grams"|"count"|"number"|"fraction"|"slices"|"serving"|"whole", value?:number, n?:number, d?:number, text?:string}}}
 */
export function splitAmount(partText) {
  let s = " " + partText + " ";
  let amount = null;
  const take = (re, build) => {
    if (amount) return;
    const m = re.exec(s);
    if (!m) return;
    const a = build(m);
    if (!a) return;
    amount = a;
    s = s.slice(0, m.index) + " " + s.slice(m.index + m[0].length);
  };
  const countOf = w => w == null ? 1 : /^\d/.test(w) ? num(w) : /^half/.test(w) || /^mezz/.test(w) ? 0.5 : COUNT_WORDS[w] ?? null;

  // A drink serving: "a pint of", "2 cans of", "half a pint", "a large glass of", "can 440 ml", "440 ml can".
  take(new RegExp(` (?:(\\d+(?:\\.\\d+)?|a|an|one|un|una|un'|half(?: a)?|mezza)\\s+)?(?:(small|large|big|tall|medium|piccol[oa]|grande)\\s+)?(?:(\\d{3})\\s*ml\\s+)?(${SERVING_NOUNS})(?:\\s+(?:of\\s+)?(\\d{3})\\s*ml)?(?:\\s+(?:of|di|da))?(?= )`), m => {
    const noun = SERVING_SINGULAR(m[4]);
    const size = m[3] || m[5];
    const adj = m[2] ? ({ piccolo: "small", piccola: "small", grande: "large", big: "large" }[m[2]] || m[2]) : "";
    const isHalf = m[1] && /^(half|mezza)/.test(m[1]);
    const count = isHalf ? (noun === "pint" ? null : 0.5) : countOf(m[1]);
    if (count == null && !isHalf) return null;
    const core = [adj, noun, size ? `${size} ml` : ""].filter(Boolean).join(" ");
    const text = isHalf && noun === "pint" ? "half pint" : count === 1 ? core : `${count} ${core}`;
    return { kind: "serving", text, value: count ?? 0.5 };
  });
  // Weight: "90 grams", "90 g of", "0.5 kg", "a kilo".
  take(new RegExp(` (\\d+(?:\\.\\d+)?|a|an|half a|mezzo)\\s*(${KILO_UNITS})(?:\\s+(?:of|di))?(?= )`), m => {
    const n = /^\d/.test(m[1]) ? num(m[1]) : /^(half|mezzo)/.test(m[1]) ? 0.5 : 1;
    return { kind: "grams", value: Math.round(n * 1000 * 10) / 10 };
  });
  take(new RegExp(` (\\d+(?:\\.\\d+)?)\\s*(?:${GRAM_UNITS})(?:\\s+(?:of|di))?(?= )`), m => ({ kind: "grams", value: num(m[1]) }));
  // Slices: "2 slices of", "a slice of", "una fetta di".
  take(new RegExp(` (\\d+(?:\\.\\d+)?|a|an|one|un|una|uno|un'|a couple of|half a)\\s+(?:${SLICE_NOUNS})(?:\\s+(?:of|di))?(?= )`), m => {
    const v = /^half/.test(m[1]) ? 0.5 : countOf(m[1]);
    return v ? { kind: "slices", value: v } : null;
  });
  // A written fraction: "1/8 of the lasagne", "1/2".
  take(/ (\d+)\s*\/\s*(\d+)(?:\s+(?:of|di))?(?= )/, m => ({ kind: "fraction", n: Number(m[1]), d: Number(m[2]) }));

  let food = s.replace(/\s+/g, " ").trim();
  if (!amount) {
    // Words at the start: "half the lasagne", "a quarter of the cake", "the whole pizza", "2 eggs", "an apple", "a couple of".
    const lead = food;
    for (const [re, [n, d]] of FRACTION_WORDS) {
      const m = re.exec(lead + " ");
      if (m) { amount = { kind: "fraction", n, d }; food = (lead + " ").slice(m[0].length).trim(); break; }
    }
    if (!amount) { const m = HALF_WORDS.exec(lead + " "); if (m) { amount = { kind: "fraction", n: 1, d: 2, half: true }; food = (lead + " ").slice(m[0].length).trim(); } }
    if (!amount) { const m = WHOLE_WORDS.exec(lead + " "); if (m) { amount = { kind: "whole" }; food = (lead + " ").slice(m[0].length).trim(); } }
    if (!amount) {
      const m = /^(\d+(?:\.\d+)?)\s+(?:x\s+)?(.+)$/.exec(lead);
      if (m) { amount = { kind: "number", value: num(m[1]) }; food = m[2]; }
    }
    if (!amount) {
      const words = Object.keys(COUNT_WORDS).sort((a, b) => b.length - a.length);
      for (const w of words) {
        if (lead.startsWith(w + " ") || w.endsWith("'") && lead.startsWith(w)) {
          amount = { kind: "count", value: COUNT_WORDS[w] };
          food = lead.slice(w.length).trim();
          break;
        }
      }
    }
    if (!amount) {
      // A number at the end: "pasta 90", "eggs 2".
      const m = /^(.+?)\s+(\d+(?:\.\d+)?)$/.exec(food);
      if (m) { amount = { kind: "number", value: num(m[2]) }; food = m[1]; }
    }
  }
  food = food.replace(/^(?:of|di|da)\s+/, "");
  let prev;
  do { prev = food; food = food.replace(LEAD_ARTICLES, ""); } while (food !== prev);
  food = food.replace(/\s+(?:of|di|please)$/, "").trim();
  return { food, amount };
}

// ----- Matching a food name -----
const singular = w => w.length > 4 && w.endsWith("ies") ? w.slice(0, -3) + "y"
  : w.length > 4 && /(ches|shes|oes)$/.test(w) ? w.slice(0, -2)
  : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
const words = s => fold(s).replace(/[^a-z0-9' ]+/g, " ").split(" ").filter(w => w && w.length > 1 || /\d/.test(w));
const STOP = new Set(["of", "di", "the", "a", "an", "and", "e", "with", "con", "al", "alla", "allo", "ai", "alle", "in", "my", "mia", "mio"]);

function wordHits(name, w) {
  return foodNameMatches(name, w) || foodNameMatches(name, singular(w));
}

/** How well a library item fits what was said, 0..100+. */
export function matchScore(item, phrase) {
  const n = fold(item.name).replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
  const p = fold(phrase).replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
  if (!p || !n) return 0;
  if (n === p || n === p.split(" ").map(singular).join(" ")) return 100;
  const pw = words(p).filter(w => !STOP.has(w)), nw = words(n).filter(w => !STOP.has(w));
  if (!pw.length || !nw.length) return 0;
  const nwS = nw.map(singular);
  const direct = pw.filter(w => nw.includes(w) || nwS.includes(singular(w))).length;
  const hits = pw.filter(w => wordHits(item.name, w)).length;
  const nameCovered = nw.filter(w => pw.includes(w) || pw.map(singular).includes(singular(w))).length / nw.length;
  let score = 0;
  if (hits === pw.length) score = 62 + 20 * (direct / pw.length) + 15 * nameCovered;          // every word said is in the name
  else if (nameCovered === 1) score = 55 + 10 * (direct / pw.length);                           // the whole name was said, with more words
  else if (hits > 0) score = 45 * (hits / pw.length) + 10 * nameCovered;                        // part of it
  return Math.round(score * 10) / 10;
}

const MATCH_MIN = 30;

/** The best library items for a phrase: [{ item, score }], best first (used items and favourites break ties). */
export function bestMatches(items, phrase, max = 4) {
  const scored = [];
  for (const item of items) {
    const score = matchScore(item, phrase);
    if (score >= MATCH_MIN) scored.push({ item, score, rank: score + Math.min(4, Math.log2(1 + (item.usageCount || 0))) + (item.favorite ? 1 : 0) });
  }
  scored.sort((a, b) => b.rank - a.rank || a.item.name.localeCompare(b.item.name));
  return scored.slice(0, max).map(({ item, score }) => ({ item, score }));
}

// ----- Amount text for the Calculator's amount box -----
const fmt = n => String(Math.round(n * 100) / 100);

/**
 * The amount as the Calculator's box takes it for this item, or null when it wasn't said in a way that fits (the app
 * then offers last time's amount, or asks).
 */
export function amountTextFor(item, amount) {
  if (!item) return null;
  const isRecipe = item.refType === "recipe";
  const isDrink = !!drinkKind(item);
  if (item.unitBased) {
    if (!amount) return "1";
    switch (amount.kind) {
      case "count": case "number": case "slices": return amount.value > 0 && amount.value <= 100 ? fmt(amount.value) : null;
      case "fraction": return amount.n > 0 && amount.d > 0 ? (amount.n === 1 ? `1/${amount.d}` : `${amount.n}/${amount.d}`) : null;
      case "grams": return item.gramsPerUnit > 0 ? fmt(Math.round(amount.value / item.gramsPerUnit * 10) / 10) : null;
      case "serving": return amount.value > 0 ? fmt(amount.value) : null;
      case "whole": return "1";
    }
    return null;
  }
  if (!amount) return null;
  switch (amount.kind) {
    case "grams": return fmt(amount.value);
    case "serving": return isDrink ? amount.text : null;
    case "fraction": return isRecipe ? `${amount.n}/${amount.d}` : isDrink && amount.half ? null : null;
    case "slices": return isRecipe ? `${fmt(amount.value)} slice${amount.value === 1 ? "" : "s"}` : null;
    case "whole": return isRecipe ? "Whole" : null;
    case "number": return amount.value >= 5 ? fmt(amount.value) : null;      // "pasta 90" is grams; "pasta 2" isn't
    case "count": return null;
  }
  return null;
}

// ----- The whole sentence -----
/**
 * @param {string} text   what was said or typed
 * @param {object[]} items  the Calculator's pickable items (foods and recipes)
 * @returns {{ parts: Array<{said:string, food:string, amount:object|null, item:object|null, score:number,
 *            alternatives:object[], amountText:string|null}>, unmatched: string[] }}
 */
export function parseSpokenMeal(text, items) {
  const cleaned = numbersToDigits(clean(text));
  if (!cleaned) return { parts: [], unmatched: [] };
  // Split into pieces, remembering what joined them so "fish and chips" can be put back together.
  const raw = [];
  let rest = cleaned;
  while (rest) {
    const m = SEPARATOR.exec(rest);
    if (!m) { raw.push({ text: rest.trim(), sep: null }); break; }
    raw.push({ text: rest.slice(0, m.index).trim(), sep: m[0].trim() });
    rest = rest.slice(m.index + m[0].length);
  }
  const pieces = raw.filter(p => p.text);

  const parts = [];
  for (let i = 0; i < pieces.length; i++) {
    // A name with "and"/"with" in it ("fish and chips", "pasta con pesto") beats two separate foods when it fits well.
    let joined = null;
    for (let j = Math.min(i + 2, pieces.length - 1); j > i; j--) {
      const said = pieces.slice(i, j + 1).map((p, k, arr) => p.text + (k < arr.length - 1 ? " " + (pieces[i + k].sep || "") : "")).join(" ");
      if (/,|\./.test(pieces.slice(i, j).map(p => p.sep).join(""))) continue;   // a comma always splits
      const { food, amount } = splitAmount(said);
      const best = bestMatches(items, food, 1)[0];
      if (best && best.score >= 95) { joined = { said, food, amount, j }; break; }
    }
    let said, food, amount;
    if (joined) { ({ said, food, amount } = joined); i = joined.j; }
    else { said = pieces[i].text; ({ food, amount } = splitAmount(said)); }

    // Only an amount ("pasta, 90 grams"): it belongs to the food before it.
    if (!food && amount) {
      const prev = parts[parts.length - 1];
      if (prev && !prev.amount) { prev.amount = amount; prev.said += ", " + said; prev.amountText = amountTextFor(prev.item, amount); }
      continue;
    }
    if (!food) continue;
    const matches = bestMatches(items, food, 4);
    const top = matches[0] || null;
    parts.push({
      said, food, amount,
      item: top ? top.item : null, score: top ? top.score : 0,
      alternatives: matches.map(m => m.item),
      amountText: top ? amountTextFor(top.item, amount) : null
    });
  }
  return {
    parts: parts.filter(p => p.item),
    unmatched: parts.filter(p => !p.item).map(p => p.said)
  };
}
