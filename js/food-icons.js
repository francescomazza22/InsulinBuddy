// 2.106.0: a small line icon for every food and recipe in the lists (Calculator, Browse, Library), in place of the
// first letter. The icon is picked from the name first (English or Italian, accents ignored: "Pasta di semola" → pasta,
// "Mela" → apple, "Vino Bianco" → wine), then from the food's category, then a plate. Each icon has a colour from the
// shared tints (style.css .tint--x), chosen for what it shows (fruit red, greens green, drinks teal, dairy blue…).
// Pure: no DOM, so it can be unit-tested and reused by a native app later.

// 24×24 line drawings, stroke 1.8, drawn to read at 18–20 px.
const PATHS = {
  bread: "M6 20.5V10.6A3.3 3.3 0 0 1 4 7.5 3.5 3.5 0 0 1 7.5 4h9A3.5 3.5 0 0 1 20 7.5a3.3 3.3 0 0 1-2 3.1v9.9zM10 10.5l2 2M13 9.5l2 2",
  croissant: "M3 15.5c1.5-5 5-8.5 9-8.5s7.5 3.5 9 8.5l-3.5 1.5-2-4.5L12 17l-3.5-4.5-2 4.5zM8.5 12.5 7.4 8.6M15.5 12.5l1.1-3.9",
  pasta: "M15 3v5a2.5 2.5 0 0 0 5 0V3M17.5 3v5M17.5 10.5V21M3.5 7c2 0 2 2 4 2s2-2 4-2M3.5 11.5c2 0 2 2 4 2s2-2 4-2M3.5 16c2 0 2 2 4 2s2-2 4-2",
  grain: "M12 21V8M12 8c-2-1-3-2.6-3-4.6 2 0 3 1.4 3 3 0-1.6 1-3 3-3 0 2-1 3.6-3 4.6zM12 13.5c-2.2-.8-3.2-2.3-3.2-4.2 2 0 3.2 1.4 3.2 3M12 13.5c2.2-.8 3.2-2.3 3.2-4.2-2 0-3.2 1.4-3.2 3M12 18.5c-2.2-.8-3.2-2.3-3.2-4.2 2 0 3.2 1.4 3.2 3M12 18.5c2.2-.8 3.2-2.3 3.2-4.2-2 0-3.2 1.4-3.2 3",
  rice: "M3 12h18a9 9 0 0 1-18 0zM6.5 9.5c.6-.9 1.6-.9 2.2 0M10.9 8.4c.6-.9 1.6-.9 2.2 0M15.3 9.5c.6-.9 1.6-.9 2.2 0",
  pizza: "M3.5 6.5c5.4-2.6 11.6-2.6 17 0L12 21.5zM5 9.5c4.6-2 9.4-2 14 0M10 12.5h.01M14.5 12h.01M12 16.5h.01",
  cake: "M4 20.5h16v-7.5H4zM4 15.5c1.4 1.2 2.6 1.2 4 0s2.6-1.2 4 0 2.6 1.2 4 0 2.6-1.2 4 0M12 13V9.5M12 7c-.9-.9-.9-2.2 0-3.5.9 1.3.9 2.6 0 3.5z",
  cookie: "M20.8 12.6A8.8 8.8 0 1 1 11.4 3.2a3 3 0 0 0 3.4 3.4 3 3 0 0 0 2.6 3.4 3 3 0 0 0 3.4 2.6zM8.5 10h.01M9.5 15.5h.01M14.5 15h.01M12 12.5h.01",
  chocolate: "M6.5 3h11v18h-11zM6.5 9h11M6.5 15h11M12 3v18",
  icecream: "M8 11l4 10.5 4-10.5M7 11a5 5 0 0 1 10 0zM9.5 14.5h5",
  jar: "M7 8.5h10v10a2.5 2.5 0 0 1-2.5 2.5h-5A2.5 2.5 0 0 1 7 18.5zM6.5 4.5h11v4h-11zM10 14h4",
  apple: "M12 7.5c-2-1.8-7-1.4-7 3.8 0 4.9 3.3 9.2 4.8 9.2 1 0 1.3-.6 2.2-.6s1.2.6 2.2.6c1.5 0 4.8-4.3 4.8-9.2 0-5.2-5-5.6-7-3.8zM12 7.5c0-2 .8-3.4 2.6-4.2",
  banana: "M5 5.5c-.5 8 4.5 13.5 13.5 13 1.2-.1 1.3-1.6.2-2-6.4-1.6-9.7-5.6-10.2-11.5M4 4.5l2 1.2",
  citrus: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 21a6 6 0 0 0 0-18M12 12V3M12 12l7.8 4.5M12 12l-7.8 4.5",
  berries: "M7.5 20.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16.5 18.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7.5 14.5c.8-4 3-7.5 7-10.5M16.5 12.5c-.4-3.2-1-5.8-2-8.5M14.5 4c2-.6 4 .3 5 1.8",
  leaf: "M5 19c0-8.5 5-14 14.5-14.5C19 14 13.5 19 5 19zM5 19l8.5-8.5",
  carrot: "M15.5 8.5c-2-2-5-1.2-6.4.9L3.5 20.5l11.1-5.6c2.1-1.4 2.9-4.4.9-6.4zM15.5 8.5l3-3M15.5 8.5h5M15.5 8.5v-5M9 13l1.5 1.5M11.5 10.5l1 1",
  potato: "M6.2 17.5C3.4 14.6 4.4 8.6 9.3 6.2s10.7-.6 10.7 4.5-4.8 9.3-9 9.3c-2 0-3.6-.9-4.8-2.5zM10 11h.01M14.5 14h.01M15 9h.01",
  fries: "M6.5 10.5l1.2 10h8.6l1.2-10zM8.5 10.5V4M11 10.5V3M13.5 10.5V4.5M16 10.5V6M6.5 14h11",
  legume: "M4 19.5c2.5-9 8.5-14 16-15.5-1 7.5-6 13.5-14 16zM9 15h.01M12.2 11.8h.01M15.4 8.6h.01",
  corn: "M12 3c3 0 4.2 4 4.2 9s-1.2 8-4.2 9c-3-1-4.2-4-4.2-9S9 3 12 3zM8 12h8M8.3 8h7.4M8.3 16h7.4M12 3v18",
  avocado: "M12 3c-3 0-5 6-6.2 9.2a6.2 6.2 0 0 0 12.4 0C17 9 15 3 12 3zM12 17.5a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2z",
  tomato: "M12 21a8 8 0 1 0 0-14.5A8 8 0 0 0 12 21zM8.5 5l3.5 2.5L15.5 5M12 7.5V3.5",
  cheese: "M3 17.5v-7l12.5-6.5L21 10.5v7zM3 10.5h18M8 14h.01M13.5 13.5h.01M17.5 15.2h.01",
  milk: "M8 8.5l1.2-4.5h5.6L16 8.5v12H8zM8 12.5h8",
  yogurt: "M5 8.5h14l-1.8 12H6.8zM4 5h16v3.5H4zM9.5 14.5h5",
  egg: "M12 3c-3.5 0-6.2 6-6.2 10.2a6.2 6.2 0 0 0 12.4 0C18.2 9 15.5 3 12 3z",
  meat: "M4 13.5C4 8.5 8 4.5 13 4.5c4 0 7 2.8 7 6 0 6-6 9.5-11 9.5-3 0-5-2.6-5-6.5zM14 10.5a1.5 1.5 0 1 0 0-.01",
  chicken: "M15 3.5a5.2 5.2 0 0 1 3.6 8.9 5.2 5.2 0 0 1-4.9 1.3L10 17.4M10 17.4l-2.4 2.4a1.8 1.8 0 1 1-2.5-2.5 1.8 1.8 0 1 1 2.5-2.5L10 12.4l.4-3.7A5.2 5.2 0 0 1 15 3.5z",
  fish: "M2.5 7.5l3 4.5-3 4.5M5.5 12c3-4 6-6 9.5-6s5.5 3 7 6c-1.5 3-3.5 6-7 6s-6.5-2-9.5-6zM17 11h.01",
  coffee: "M5 8.5h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V8.5zM16 9.5h1.5a2.3 2.3 0 0 1 0 4.6H16M8 3.5v2M11 3.5v2M4 21h13",
  wine: "M8 3h8c0 5.5-1.5 8.5-4 8.5S8 8.5 8 3zM12 11.5v9M8.5 20.5h7M8.3 6.5h7.4",
  beer: "M5.5 8h9.5v12.5H5.5zM15 10.5h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M5.5 8a2.5 2.5 0 0 1 4.7-1.4A2.5 2.5 0 0 1 15 8M8.8 11.5v5.5M11.8 11.5v5.5",
  drink: "M6 7.5h12l-1.5 13.5h-9zM13 7.5l2-4.5h3M6.5 11.5h11",
  oil: "M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z",
  butter: "M3 15.5l4-6h14l-4 6zM3 15.5v3.5h14v-3.5M17 19l4-6v-3.5",
  nut: "M12 2.8a4.5 4.5 0 0 0-3 7.9c.6.6.6 1.6 0 2.2a4.6 4.6 0 1 0 6 0c-.6-.6-.6-1.6 0-2.2a4.5 4.5 0 0 0-3-7.9zM10.5 7h.01M13.5 16h.01",
  cereal: "M3 11h18a9 9 0 0 1-18 0zM7 8.5h.01M10 7h.01M13 8.5h.01M16 7h.01M11.5 4.5h.01",
  soup: "M3 11h18a9 9 0 0 1-18 0zM8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5",
  bar: "M3 9.5 16 4l5 10.5-13 5.5zM8.2 7.3l5 11M11.6 5.9l5 11",
  flatbread: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 9.5h.01M15 8.5h.01M10.5 15h.01M15.5 14h.01M12 11.5h.01",
  flour: "M6.5 8h11l1 13h-13zM8.5 3.5h7l-1 4.5h-5zM10 14h4",
  sauce: "M10 3h4v4l2 3v11H8V10l2-3zM8 14h8",
  plate: "M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM3.5 3.5v5a1.5 1.5 0 0 0 3 0v-5M5 8.5v12M20 3.5c-1.5 1-2 3-2 6.5h2v10.5"
};

// Icon → colour (a .tint--x name).
const TINT = {
  bread: "brown", croissant: "orange", pasta: "orange", grain: "brown", rice: "brown", pizza: "red", cake: "pink",
  cookie: "brown", chocolate: "brown", icecream: "pink", jar: "orange", apple: "red", banana: "orange", citrus: "orange",
  berries: "red", leaf: "green", carrot: "orange", potato: "brown", fries: "orange", legume: "green", corn: "orange",
  avocado: "green", tomato: "red", cheese: "orange", milk: "blue", yogurt: "blue", egg: "orange", meat: "red",
  chicken: "orange", fish: "teal", coffee: "brown", wine: "purple", beer: "orange", drink: "teal", oil: "green",
  butter: "orange", nut: "brown", cereal: "orange", soup: "orange", bar: "indigo", flatbread: "brown", flour: "grey",
  sauce: "red", plate: "grey"
};

// Name rules, first match wins, so the more particular come first ("Apple juice" is a drink, "Torta di mele" a cake,
// "Cornetto Algida" an ice cream, "Peanut butter" a nut). Each pattern matches at the start of a word.
const RULES = [
  ["icecream", "gelat|ice ?cream|algida|magnum|sorbet|sorbett|ghiacciol|cornetto algida"],
  ["drink", "succo|juice|smoothie|frullat|spremut|aranciat|cola\\b|coca|lemonade|limonata|soda|tonic|squash drink"],
  ["nut", "peanut|arachid|noci|nocciol|mandorl|almond|walnut|hazelnut|cashew|anacard|pistacch|pistachio|nuts?\\b"],
  ["cake", "torta\\b|torte\\b|cake|muffin|crostat|colomba|panettone|pandoro|brownie|cheesecake|tiramis|tenerina|plum ?cake|strudel|pie\\b|tart\\b|sbrisolon|ciambell|cupcake|donut|doughnut|krapfen|bomboloni"],
  ["cookie", "biscott|biscuit|cookie|frollin|brutti ma buoni|amaretti|cantucci|savoiard|wafer|sfrappol|chiacchier|cracker|crackers|grissin|tarall"],
  ["chocolate", "cioccolat|chocolate|nutella|ferrero|lindor|kinder|cacao|cocoa|pralin|tartufon|mars\\b|snickers|twix|kitkat|kit kat"],
  ["bar", "barrett|bar\\b|bars\\b|flapjack|granola bar|energy"],
  ["croissant", "croissant|cornett|brioche|pain au|sfogliat|danish"],
  ["pizza", "pizz|focacci|calzon"],
  ["flatbread", "piadin|tortilla|wrap|pita|naan|chapati|pappad|papad|crepe|crêpe|pancake|waffle|crespell"],
  ["meat", "cheeseburger|hamburger|burger"],
  ["fries", "chips|fries|patatin|crisps|frites"],
  ["potato", "patat|potato|gnocch|parsnip|pastinac|sweet potato|yam|purè|pure\\b|mash"],
  ["pasta", "pasta|spaghett|penne|fusill|tagliatell|tortell|tortellon|ravioli|lasagn|maccheron|rigaton|linguin|noodle|ramen|udon|farfall|orecchiett|cannellon|gnocchett|mezze|paccher|bucatin|cuscus|couscous|pad thai"],
  ["rice", "riso|rice|risott|sushi|paella|arancin|basmati|quinoa|orzo|barley|farro|bulgur|polenta|miglio|millet"],
  ["yogurt", "yogurt|yoghurt|kefir|skyr"],
  ["milk", "latte|milk|panna|cream\\b|cappuccin|milkshake"],
  ["cereal", "oat|avena|porridge|muesli|cereal|cornflakes|special k|granola|fette biscottat|rusk|weetabix|bran"],
  ["bread", "pane|panin|bread|toast|bun\\b|bagel|baguette|ciabatt|rosett|michett|crouton|crostin|bruschett|sandwich|tramezzin|pangrattat|breadcrumb|roll\\b"],
  ["flour", "farin|flour|semol|amido|starch|maizena|lievit|yeast"],
  ["tomato", "pomodor|tomato|passata|pelati|ketchup"],
  ["sauce", "sugo|salsa|sauce|ragu|ragù|pesto|soya|gravy|mayo|maionese|dressing|condiment|aceto|vinegar|senape|mustard"],
  ["legume", "ceci|chickpea|fagiol|bean|lenticch|lentil|pisell|pea\\b|peas\\b|hummus|edamame|fave|soia|soy|tofu|lupin"],
  ["corn", "mais|corn\\b|corn on|sweetcorn|popcorn"],
  ["avocado", "avocad|guacamol"],
  ["cheese", "formagg|cheese|mozzarell|parmigian|parmiggian|grana|pecorin|ricott|cheddar|gorgonzol|stracchin|scamorz|provol|feta|brie|camembert|mascarpon|burrat|halloumi|fontina|asiago|emmental"],
  ["coffee", "caff|coffee|espresso|flat white|latte macchiato|americano|mocha|tea\\b|the verde|tisana|camomill|infus"],
  ["wine", "vino|wine|prosecc|champagne|spumant|lambrusc|sangria|aperol|spritz|martini|vermouth"],
  ["beer", "birr|beer|lager|ale\\b|stout|cider|sidro"],
  ["egg", "uov|egg|frittat|omelet"],
  ["fish", "pesc[ei]\\b|fish|salmon|salmone|tonno|tuna|merluzz|cod\\b|baccal|branzin|sea bass|orata|sgombr|mackerel|sardin|acciug|anchov|gamber|prawn|shrimp|calamar|squid|polpo|cozze|mussel|vongol|bastoncin|findus|sushi"],
  ["chicken", "pollo|chicken|tacchin|turkey|nugget|wings"],
  ["meat", "carne|meat|manzo|beef|maiale|pork|vitell|veal|agnell|lamb|prosciutt|ham\\b|salam|salsicc|sausage|bacon|pancett|speck|bresaol|mortadell|polpett|meatball|hamburger|burger|bistecc|steak|cotolett|kebab|wurstel"],
  ["butter", "burro|butter\\b|margarin|lard|strutt"],
  ["oil", "olio|oil\\b|olive oil"],
  ["jar", "zuccher|sugar|miele|honey|marmellat|jam\\b|confettur|sciropp|syrup|caramell|caramel|candy|caramell|gomm|gummy|sweets|dolcific|marshmallow|meringa|meringue|crema pasticc|custard"],
  ["banana", "banan"],
  ["citrus", "aranc|orange|limon|lemon|lime\\b|mandarin|clementin|pompelm|grapefruit|satsuma|tangerin"],
  ["berries", "fragol|strawberr|berr|lampon|mirtill|ribes|ciliegi|cherr|uva\\b|grape|frutti di bosco|cranberr|melagran|pomegranat"],
  ["apple", "mela\\b|mele\\b|apple|pera\\b|pere\\b|pear|pesc[ah]\\b|pesche|peach|albicocc|apricot|prugn|plum\\b|susin|nectarin|kiwi|mango|ananas|pineapple|melon|anguria|watermelon|cocomer|fico|fichi|fig\\b|dattero|datteri|date\\b|papaya|macedonia|fruit|frutta|cachi|kaki"],
  ["carrot", "carot|carrot|zucca|squash|butternut|pumpkin|rapa|turnip|beetroot|barbabietol|radicchi|ravanell|radish"],
  ["leaf", "insalat|salad|lattug|lettuce|spinac|spinach|rucol|rocket|cavol|cabbage|kale|broccol|zucchin|courgette|melanzan|aubergine|eggplant|pepero|pepper|verdur|vegetabl|veg\\b|minestron|asparag|carciof|artichoke|fagiolin|green bean|sedano|celery|cetriol|cucumber|cipoll|onion|aglio|garlic|funghi|mushroom|finocchi|fennel|olive\\b|olive"],
  ["soup", "zupp|soup|minestr|brodo|broth|vellutat|stew|spezzatin|curry|chili|chilli"]
];
const FOLD = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const COMPILED = RULES.map(([icon, pat]) => [icon, new RegExp("(^|[^a-z])(" + FOLD(pat) + ")", "i")]);

// Category → icon when nothing in the name matches (the categories in app.js CATEGORIES).
const CATEGORY_ICON = { fruits: "apple", vegetables: "leaf", grains: "grain", protein: "meat", dairy: "milk", beverages: "drink", snacks: "cookie", other: "plate" };

// 2.112.0: names shown in the icon picker (Library > Edit food / recipe).
export const FOOD_ICON_LABELS = {
  bread: "Bread", croissant: "Croissant", pasta: "Pasta", grain: "Grain", rice: "Rice", pizza: "Pizza", cake: "Cake",
  cookie: "Biscuit", chocolate: "Chocolate", icecream: "Ice cream", jar: "Sweets and jam", apple: "Fruit", banana: "Banana",
  citrus: "Citrus", berries: "Berries", leaf: "Greens", carrot: "Root veg", potato: "Potato", fries: "Chips",
  legume: "Pulses", corn: "Corn", avocado: "Avocado", tomato: "Tomato", cheese: "Cheese", milk: "Milk", yogurt: "Yogurt",
  egg: "Egg", meat: "Meat", chicken: "Chicken", fish: "Fish", coffee: "Coffee and tea", wine: "Wine", beer: "Beer",
  drink: "Drink", oil: "Oil", butter: "Butter", nut: "Nuts", cereal: "Cereal", soup: "Soup and bowls", bar: "Bar",
  flatbread: "Flatbread", flour: "Flour", sauce: "Sauce", plate: "Plate"
};

// The picker's order: grouped loosely by kind so a 6-across grid reads well.
export const FOOD_ICON_ORDER = [
  "bread", "croissant", "flatbread", "pizza", "pasta", "rice", "grain", "cereal", "flour", "potato", "fries", "corn",
  "apple", "banana", "citrus", "berries", "avocado", "tomato", "leaf", "carrot", "legume", "nut", "soup", "plate",
  "milk", "yogurt", "cheese", "egg", "butter", "oil", "meat", "chicken", "fish", "sauce", "jar", "bar",
  "cake", "cookie", "chocolate", "icecream", "coffee", "drink", "wine", "beer"
];

// A stored choice is used only if it names one of our drawings (anything else, e.g. from an imported file, is ignored).
export const isFoodIcon = v => typeof v === "string" && Object.prototype.hasOwnProperty.call(PATHS, v);

// The icon worked out from the name, else the category (what "Automatic" shows).
export function autoFoodIcon(name, category, isRecipe = false) {
  const n = FOLD(name);
  for (const [icon, re] of COMPILED) if (re.test(n)) return { icon, tint: TINT[icon] };
  const icon = isRecipe ? "soup" : (CATEGORY_ICON[category] || "plate");
  return { icon, tint: TINT[icon] };
}

// Which icon a food or recipe gets: { icon, tint }. One chosen by hand (2.112.0) wins; otherwise the automatic one.
// A recipe with nothing recognisable gets a steaming bowl.
export function foodIcon(name, category, isRecipe = false, chosen = null) {
  if (isFoodIcon(chosen)) return { icon: chosen, tint: TINT[chosen] };
  return autoFoodIcon(name, category, isRecipe);
}

export const FOOD_ICON_NAMES = Object.keys(PATHS);

// The round tile for one icon name (fixed strings only: the name is checked against PATHS).
export function iconTileHtml(icon, extraClass = "") {
  const i = isFoodIcon(icon) ? icon : "plate";
  return `<span class="food-tile tint--${TINT[i]}${extraClass ? " " + extraClass : ""}" data-icon="${i}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${PATHS[i]}"/></svg></span>`;
}

// The round tinted tile drawn at the start of a row. Only fixed strings go into the markup (icon names come from PATHS).
export function foodTileHtml(name, category, isRecipe = false, extraClass = "", chosen = null) {
  return iconTileHtml(foodIcon(name, category, isRecipe, chosen).icon, extraClass);
}
