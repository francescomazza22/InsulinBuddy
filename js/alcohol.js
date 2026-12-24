// Spots an alcoholic drink among logged foods (2.154.0), for one reminder on the Calculator: alcohol can bring glucose down
// hours later, often overnight. Names only (English and Italian) plus the beer and wine rules of js/drink-servings.js.
// It never changes a dose, a figure or an entry.
import { drinkKind } from "./drink-servings.js";

const NOT = /\b(alcohol[- ]?free|non[- ]?alcoholic|no alcohol|analcolic[oai]|senza alcol|0[.,]0\s?%?|zero alcohol|ginger beer|root beer|wine gums?|vinegar|aceto|batter(ed)?|pie|sauce|sugo|risotto|penne|pasta|cake|chocolates?)\b/i;
const YES = /\b(beer|birra|lager|ale|stout|cider|sidro|wine|vino|prosecco|champagne|cava|spumante|franciacorta|lambrusco|gin|g&t|vodka|rum|whisk(e)?y|bourbon|tequila|mezcal|brandy|cognac|grappa|vermouth|martini|negroni|americano cocktail|spritz|aperol|campari|limoncello|amaro|sambuca|baileys|liqueur|liquore|sake|sherry|margarita|mojito|daiquiri|bellini|mimosa|cocktail|mulled wine|bombardino)\b/i;

/** Is this logged item an alcoholic drink? `category` (from the Library, when known) rules out food cooked with it. */
export function isAlcohol(item, category = null) {
  const name = String((item && item.name) || "");
  if (!name || NOT.test(name)) return false;
  if (category && category !== "beverages" && category !== "other") return false;
  if (YES.test(name)) return true;
  const kind = drinkKind({ ...item, unitBased: false, category: category || (item && item.category) });
  return kind === "beer" || kind === "wine";
}

/** 10:00 local on the morning after a drink had at `ts` (the same morning when it was had after midnight). */
export function reminderEnds(ts) {
  const d = new Date(ts);
  const ten = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 10).getTime();
  return ts < ten ? ten : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 10).getTime();
}

/**
 * The reminder to show now, or null: { until, names, ts }. `until` names the evening, so one Dismiss covers all its drinks.
 * categoryOf(item) gives the food's Library category, or null.
 */
export function alcoholReminder(history, { now = Date.now(), categoryOf = () => null } = {}) {
  const names = [];
  let until = null, ts = null;
  for (const e of history || []) {
    if (!e || !Number.isFinite(e.ts) || e.ts > now || now - e.ts > 26 * 3600000 || !Array.isArray(e.items)) continue;
    const end = reminderEnds(e.ts);
    if (end <= now) continue;
    for (const i of e.items) {
      if (!i || !isAlcohol(i, categoryOf(i))) continue;
      if (!names.includes(i.name)) names.push(i.name);
      until = end; ts = Math.max(ts || 0, e.ts);
    }
  }
  return names.length ? { until, names, ts } : null;
}
