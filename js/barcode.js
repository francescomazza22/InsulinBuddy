// Scan a barcode (2.161.0): the number under the bars, and what Open Food Facts (a free database filled in by volunteers)
// says about it. Pure except lookupBarcode, whose fetch is passed in. No dose here: the figures go into the label sheet
// (js/food-label.js) for checking, and from there the same way as any label typed by hand.

/** The number as Open Food Facts keeps it: 13 digits (a 12-digit UPC gets its leading 0) or 8. Null if a digit is wrong. */
export function normalizeBarcode(text) {
  let d = String(text ?? "").replace(/[\s-]/g, "");
  if (!/^\d+$/.test(d)) return null;
  if (d.length === 12) d = "0" + d;
  if (d.length !== 13 && d.length !== 8) return null;
  // The last digit is a check on the others: counting back from it, weights 3, 1, 3, 1…
  const sum = [...d.slice(0, -1)].reverse().reduce((s, c, i) => s + Number(c) * (i % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === Number(d.at(-1)) ? d : null;
}

/** A misread that passes the check digit is rare but would bring up another food, so a code counts once it's read twice in a row. */
export function makeReadGate(times = 2, withinMs = 2000) {
  let last = null, n = 0, at = 0;
  return (code, now) => {
    if (!code) return null;
    n = code === last && now - at <= withinMs ? n + 1 : 1;
    last = code; at = now;
    return n >= times ? code : null;
  };
}

/** Each pixel averaged with those above and below it: bars run that way, so grain goes and their edges stay. */
export function steady({ gray, w, h }, reach = 4) {
  const out = new Uint8ClampedArray(gray.length);
  for (let x = 0; x < w; x++) {
    let sum = 0, n = 0;
    for (let y = 0; y < Math.min(reach, h); y++) { sum += gray[y * w + x]; n++; }
    for (let y = 0; y < h; y++) {
      if (y + reach < h) { sum += gray[(y + reach) * w + x]; n++; }
      if (y - reach > 0) { sum -= gray[(y - reach - 1) * w + x]; n--; }
      out[y * w + x] = sum / n;
    }
  }
  return { gray: out, w, h };
}

const FIELDS = ["product_name", "product_name_en", "product_name_it", "brands", "quantity", "product_quantity", "product_quantity_unit", "serving_quantity", "nutriments"];
export const productUrl = code => `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${FIELDS.join(",")}`;

const num = (v, max) => { const n = typeof v === "string" && v.trim() ? Number(v) : v; return typeof n === "number" && n >= 0 && n <= max ? Math.round(n * 100) / 100 : null; };
const plain = s => String(s ?? "").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

/**
 * The product as the label sheet takes it: { name, liquid, carbs, kcal, protein, fat, salt (per 100 g or ml), weight, serving },
 * null for anything missing or impossible (a figure is never guessed).
 */
export function readProduct(p) {
  const n = (p && p.nutriments) || {};
  const title = plain(p.product_name) || plain(p.product_name_en) || plain(p.product_name_it);
  const brand = plain(String(p.brands ?? "").split(",")[0]);
  const name = (brand && !title.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${title}` : title).trim().slice(0, 80);
  const kj = num(n["energy-kj_100g"], 4000);
  const unit = String(p.product_quantity_unit ?? "").toLowerCase();
  const amount = v => num(v, 5000) || null;   // 0 means not filled in
  return {
    name,
    liquid: unit ? unit === "ml" : /\d\s*(ml|cl|l)\b/i.test(String(p.quantity ?? "")),
    carbs: num(n.carbohydrates_100g, 100),
    kcal: num(n["energy-kcal_100g"], 1000) ?? (kj == null ? null : Math.round(kj / 4.184)),
    protein: num(n.proteins_100g, 100), fat: num(n.fat_100g, 100), salt: num(n.salt_100g, 100),
    weight: amount(p.product_quantity), serving: amount(p.serving_quantity)
  };
}

/** { status: "found" | "no-carbs" | "unknown" | "offline" | "error", product? } */
export async function lookupBarcode(code, { fetch: get = globalThis.fetch, timeoutMs = 10000 } = {}) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), timeoutMs);
  try {
    let res;
    // Only the barcode is sent: no cookies, and not which app is asking.
    try { res = await get(productUrl(code), { signal: stop.signal, credentials: "omit", referrerPolicy: "no-referrer" }); }
    catch (e) { return { status: "offline" }; }
    if (res.status === 404) return { status: "unknown" };
    if (!res.ok) return { status: "error" };
    let json;
    try { json = await res.json(); } catch (e) { return { status: stop.signal.aborted ? "offline" : "error" }; }
    if (!json || !json.product || Number(json.status) === 0) return { status: "unknown" };
    // Never show one product's figures under another's number.
    if (json.code != null && normalizeBarcode(json.code) !== code) return { status: "error" };
    const product = readProduct(json.product);
    return { status: product.carbs == null ? "no-carbs" : "found", product };
  } finally { clearTimeout(timer); }
}

/** The line at the top of the label sheet after a scan. */
export function lookupMessage(status) {
  return {
    found: "From Open Food Facts, filled in by volunteers. Check the carbs against the pack.",
    "no-carbs": "Open Food Facts knows this product but not its carbs. Type them from the label.",
    unknown: "This product isn't in Open Food Facts. Type the figures from the label.",
    offline: "Couldn't reach Open Food Facts. Type the figures from the label, or try again when you're online.",
    error: "Open Food Facts didn't give a usable answer. Type the figures from the label."
  }[status];
}
