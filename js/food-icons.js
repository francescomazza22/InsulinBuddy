// 2.106.0: a small line icon for every food and recipe in the lists (Calculator, Browse, Library), in place of the
// first letter. The icon is picked from the name first (English or Italian, accents ignored: "Pasta di semola" → pasta,
// "Mela" → apple, "Vino Bianco" → wine), then from the food's category, then a plate. Each icon has a colour from the
// shared tints (style.css .tint--x), chosen for what it shows (fruit red, greens green, drinks teal, dairy blue…).
// 2.113.0: redrawn as one Apple-like set and 12 fruit added (see ICONS below).
// Pure: no DOM, so it can be unit-tested and reused by a native app later.

// 2.113.0: the whole set redrawn in one consistent, Apple-like style (Francesco: "more elegant, consistent and Apple
// looking"), in the manner of SF Symbols' hierarchical rendering. Every icon sits on the same 24-unit grid, sized to the
// same optical box (round shapes about 17 across, tall ones about 18 high), with one stroke weight (1.6, rounded ends
// and joins). Each icon has up to three layers: `b` the main shape, outlined and softly filled; `d` details, line only;
// `o` small solid dots ([x, y, r]). Names never change: a choice saved in the Library must keep working.
const ICONS = {
  // breads, grains and starches
  bread: { b: "M6.5 20.5h11a1 1 0 0 0 1-1v-8.3a3.5 3.5 0 0 0 1.5-2.9A4.3 4.3 0 0 0 15.7 4H8.3A4.3 4.3 0 0 0 4 8.3a3.5 3.5 0 0 0 1.5 2.9v8.3a1 1 0 0 0 1 1z", d: "M8.5 11.5v6" },
  croissant: { b: "M3.2 15.6C3.7 9.9 7.4 6.6 12 6.6s8.3 3.3 8.8 9l-3.4 1.5-2-4.6L12 17.4l-3.4-4.9-2 4.6z", d: "M8.6 12.5 7.9 8.3M15.4 12.5l.7-4.2" },
  flatbread: { b: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z", o: [[8.8, 9.6, 0.9], [14.6, 8.7, 0.9], [15.6, 14.2, 0.9], [9.6, 15.2, 0.9], [12.3, 12, 0.9]] },
  pizza: { b: "M3.8 7.4c5.4-2.9 11-2.9 16.4 0L12 21z", d: "M5.3 10c4.5-2.2 8.9-2.2 13.4 0", o: [[10.2, 12.6, 1.1], [14, 13.2, 1.1], [12, 16.8, 1.1]] },
  pasta: { b: "M3.6 7c2.6.4 5.2 2.4 6.8 4 1-.5 2.2-.5 3.2 0 1.6-1.6 4.2-3.6 6.8-4 .9 3.3.9 6.7 0 10-2.6-.4-5.2-2.4-6.8-4-1 .5-2.2.5-3.2 0-1.6 1.6-4.2 3.6-6.8 4-.9-3.3-.9-6.7 0-10z", d: "M10.4 11c.5.7.5 1.3 0 2M13.6 11c-.5.7-.5 1.3 0 2M6.4 9.6v4.8M17.6 9.6v4.8" },
  rice: { b: "M3.5 11h17c0 4.7-3.8 8.5-8.5 8.5S3.5 15.7 3.5 11z", d: "M5.8 11c0-3 2.8-5.4 6.2-5.4s6.2 2.4 6.2 5.4M9.5 21.2h5", o: [[9.6, 8.6, 0.7], [12.6, 7.9, 0.7], [14.6, 9.4, 0.7], [11.6, 9.9, 0.7]] },
  grain: { b: "M12 9.6c-2.6 0-4-1.6-4-3.8 2.6 0 4 1.6 4 3.8zM12 9.6c2.6 0 4-1.6 4-3.8-2.6 0-4 1.6-4 3.8zM12 13.6c-2.6 0-4-1.6-4-3.8 2.6 0 4 1.6 4 3.8zM12 13.6c2.6 0 4-1.6 4-3.8-2.6 0-4 1.6-4 3.8zM12 17.6c-2.6 0-4-1.6-4-3.8 2.6 0 4 1.6 4 3.8zM12 17.6c2.6 0 4-1.6 4-3.8-2.6 0-4 1.6-4 3.8zM12 6.3c-1.3-1-1.3-2.7 0-3.8 1.3 1.1 1.3 2.8 0 3.8z", d: "M12 21.5V6.3" },
  cereal: { b: "M3.5 11h17c0 4.7-3.8 8.5-8.5 8.5S3.5 15.7 3.5 11z", d: "M9.5 21.2h5M9.4 7.4a1.5 1.5 0 1 0 0 .01M14.6 7.4a1.5 1.5 0 1 0 0 .01M12 4.4a1.5 1.5 0 1 0 0 .01" },
  flour: { b: "M7 8h10l1.4 11.8a1 1 0 0 1-1 1.2H6.6a1 1 0 0 1-1-1.2z", d: "M7 8l1.2-4.5h7.6L17 8M9.5 13.5h5M10.5 16.5h3" },
  potato: { b: "M6.4 18.6c-3-2.8-2.4-9.4 2.6-12.2 4.6-2.6 11-1.6 11 4.2 0 5.6-5.2 9.4-9.4 9.4-1.7 0-3.1-.5-4.2-1.4z", o: [[9.4, 11.4, 0.8], [14.6, 9.4, 0.8], [14.2, 14.6, 0.8]] },
  fries: { b: "M5.5 11h13l-1.4 9.1a1 1 0 0 1-1 .9H7.9a1 1 0 0 1-1-.9z", d: "M8.4 11 7.8 4.6M11 11V3.4M13.6 11l.4-6.1M16 11l.9-5" },
  corn: { b: "M12 3c2.8 0 4 3.6 4 8.5s-1.2 7.4-4 9c-2.8-1.6-4-4.1-4-9S9.2 3 12 3z", d: "M8.3 8h7.4M8 12h8M8.6 16h6.8M12 3v17.4" },
  // fruit
  apple: { b: "M12 8c-1.6-1.2-3.5-1.4-5-.8-2.5 1-3.3 3.8-2.8 6.6.6 3.5 3 7.2 5.4 7.2 1 0 1.4-.5 2.4-.5s1.4.5 2.4.5c2.4 0 4.8-3.7 5.4-7.2.5-2.8-.3-5.6-2.8-6.6-1.5-.6-3.4-.4-5 .8zM13.4 5.7c.5-1.8 2-2.8 4-2.6-.5 1.9-2 2.8-4 2.6z", d: "M12 8c0-1.8.4-3 1.4-3.9" },
  pear: { b: "M12 6.8c-1.8 0-2.8 1.4-3 3.3-.1 1.3-.6 2-1.5 3C6.4 14.3 6 15.4 6 16.6c0 2.6 2.6 4.4 6 4.4s6-1.8 6-4.4c0-1.2-.4-2.3-1.5-3.5-.9-1-1.4-1.7-1.5-3-.2-1.9-1.2-3.3-3-3.3zM13.1 5.2c.6-1.6 2.1-2.3 3.8-1.9-.6 1.6-2.1 2.3-3.8 1.9z", d: "M12 6.8c0-1.4.3-2.4 1.1-3.2" },
  banana: { b: "M5.2 4.6C4 12.6 9.5 19.6 17.5 19.4c1.2 0 2-.4 2.4-.9.3-.4 0-1-.5-1.1C13 15.9 8.6 11.3 7.8 5z", d: "M5.6 4.7 5.3 3.2" },
  citrus: { b: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z", d: "M12 18.4a6.4 6.4 0 1 0 0-12.8 6.4 6.4 0 0 0 0 12.8zM12 5.6v12.8M6.5 8.8l11 6.4M6.5 15.2l11-6.4" },
  lemon: { b: "M5.4 18.6C3.7 13 7 7.2 12.6 5.6c2.2-.6 4.3-.6 5.9-.1.5 1.6.5 3.7-.1 5.9C16.8 17 11 20.3 5.4 18.6zM18.5 5.5c.1-1.6 1.2-2.6 2.8-2.7-.1 1.6-1.2 2.6-2.8 2.7z" },
  berries: { b: "M8 20.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2zM16 20.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2zM12 13a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z", d: "M7.1 16.9h1.8M8 16v1.8M15.1 16.9h1.8M16 16v1.8M11.1 9.4h1.8M12 8.5v1.8" },
  cherries: { b: "M7.5 20.6a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8zM16.2 20.9a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8zM14.6 3.6c1.8-.9 3.8-.6 5.2.8-1.8.9-3.8.6-5.2-.8z", d: "M7.5 13.8c1-4.1 3.5-7.6 7.1-10.2M16.2 14.1c-.4-4-.9-7.5-1.6-10.5" },
  grapes: { b: "M7.4 11.4a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6zM12 11.4a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6zM16.6 11.4a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6zM9.7 15.4a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6zM14.3 15.4a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6zM12 19.4a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z", d: "M12 6.8V3.2M12 4.6c1.2-1.1 2.8-1.3 4.2-.7" },
  strawberry: { b: "M12 21c-3.8-1.6-7.5-6-7.5-9.8 0-2.8 2.3-4.4 4.6-4.4 1.2 0 2 .3 2.9.7.9-.4 1.7-.7 2.9-.7 2.3 0 4.6 1.6 4.6 4.4 0 3.8-3.7 8.2-7.5 9.8z", d: "M8.4 6.8c1.1-.3 2.4 0 3.6.8 1.2-.8 2.5-1.1 3.6-.8M12 7.6V3.6", o: [[9.6, 11.4, 0.65], [14.4, 11.4, 0.65], [12, 13.6, 0.65], [10.3, 16, 0.65], [13.7, 16, 0.65]] },
  peach: { b: "M12 7.6c-3.4-2-8 .1-8 5.3 0 4.6 3.6 8.1 8 8.1s8-3.5 8-8.1c0-5.2-4.6-7.3-8-5.3zM12 7.6c-.2-2 .9-3.6 3.1-4.2.3 2-.9 3.6-3.1 4.2z", d: "M12 7.6c-1.6 2.6-1.6 6.6 0 9.4" },
  plum: { b: "M12 21c3.8 0 6.6-3.4 6.6-7.6 0-4.4-2.8-7.4-6.6-7.4s-6.6 3-6.6 7.4C5.4 17.6 8.2 21 12 21z", d: "M12 6c.1-1.2.6-2.1 1.6-2.7M12 6c-1.3 2.5-1.3 5.6.2 8.2" },
  kiwi: { b: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z", d: "M12 14.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2z", o: [[12, 7.2, 0.65], [15.4, 8.6, 0.65], [16.8, 12, 0.65], [15.4, 15.4, 0.65], [12, 16.8, 0.65], [8.6, 15.4, 0.65], [7.2, 12, 0.65], [8.6, 8.6, 0.65]] },
  pineapple: { b: "M12 9.1c3.3 0 5.6 2.6 5.6 6.1s-2.3 6.1-5.6 6.1-5.6-2.6-5.6-6.1 2.3-6.1 5.6-6.1z", d: "M12 9.1V3.2M12 9.1c-.6-2.2-2-3.6-4-4.2M12 9.1c.6-2.2 2-3.6 4-4.2M9.1 10.1l8 8M6.7 14.4l5.6 6.8M6.9 17.9l8-8M11.7 21.2l5.6-6.8" },
  watermelon: { b: "M3 10h18a9 9 0 0 1-18 0z", d: "M5.4 10a6.6 6.6 0 0 0 13.2 0", o: [[9, 12.4, 0.75], [12, 14.4, 0.75], [15, 12.4, 0.75]] },
  melon: { b: "M3 9.5c1.4 6.3 4.9 10 9 10s7.6-3.7 9-10c-2.6 1.2-5.6 1.8-9 1.8S5.6 10.7 3 9.5z", d: "M5.6 13.6c1.7 2.6 3.8 3.9 6.4 3.9s4.7-1.3 6.4-3.9", o: [[9, 12.6, 0.65], [12, 13, 0.65], [15, 12.6, 0.65]] },
  mango: { b: "M6.4 19.4c-2.6-2.4-2.3-7.3 1-10.9 3.1-3.3 7.6-4.6 10.2-2.6 2.5 1.9 2 6.2-.9 9.6-3.1 3.6-7.6 6.1-10.3 3.9zM15.6 6.2c.6-1.8 2.2-2.9 4.2-2.8-.6 1.8-2.2 2.9-4.2 2.8z" },
  avocado: { b: "M12 3c-3 0-4.8 4.4-6.2 8.6a6.4 6.4 0 1 0 12.4 0C16.8 7.4 15 3 12 3z", d: "M12 17.6a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6z" },
  // vegetables and pulses
  tomato: { b: "M12 7.6c-4.6-.6-8.5 2.2-8.5 6.4 0 4.1 3.8 7 8.5 7s8.5-2.9 8.5-7c0-4.2-3.9-7-8.5-6.4z", d: "M8.4 6.4c1.3.2 2.5.6 3.6 1.4 1.1-.8 2.3-1.2 3.6-1.4M12 7.8c-.5 1-1.4 1.6-2.5 1.8M12 7.8c.5 1 1.4 1.6 2.5 1.8M12 7.8V4" },
  leaf: { b: "M5 19C5 10.5 10 5 19.5 4.5 19 14 13.5 19 5 19z", d: "M5 19l9.2-9.2" },
  carrot: { b: "M15.8 8.2c-2-2-5.1-1.3-6.6 1L3.8 20.2l11.2-5.4c2.3-1.5 3-4.6.8-6.6z", d: "M15.8 8.2l2.8-2.8M15.8 8.2c1-1.4 2.7-2 4.7-1.6M15.8 8.2c-.5-1.8.1-3.5 1.6-4.7M8.6 14l1.4 1.4M10.9 11.4l1 1" },
  legume: { b: "M4 19.5c2.5-9 8.5-14 16-15.5-1 7.5-6 13.5-14 16z", d: "M9.2 16.3a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM12.4 13.1a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM15.6 9.9a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2z" },
  nut: { b: "M12 3a4.6 4.6 0 0 0-3 8.1c.6.5.6 1.3 0 1.8A4.6 4.6 0 1 0 15 12.9c-.6-.5-.6-1.3 0-1.8A4.6 4.6 0 0 0 12 3z", o: [[10.6, 7, 0.65], [13.4, 7.6, 0.65], [10.6, 16.2, 0.65], [13.4, 17, 0.65]] },
  // dishes
  soup: { b: "M3.5 11h17c0 4.7-3.8 8.5-8.5 8.5S3.5 15.7 3.5 11z", d: "M9.5 21.2h5M8.5 8c0-1.5 1-2 1-3.5M12 8c0-1.5 1-2 1-3.5M15.5 8c0-1.5 1-2 1-3.5" },
  plate: { b: "M12 17.2a5.2 5.2 0 1 0 0-10.4 5.2 5.2 0 0 0 0 10.4z", d: "M12 14.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2zM3.4 4v4.4a1.6 1.6 0 0 0 3.2 0V4M5 4v16.5M20.6 20.5V4c-1.7.9-2.6 3-2.6 6.3h2.6" },
  // dairy and eggs
  milk: { b: "M8 8.6 9.5 5h5L16 8.6V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z", d: "M9.5 5V3.4h5V5M8 8.6h8M8 13.2c1.3.9 2.7.9 4 0s2.7-.9 4 0" },
  yogurt: { b: "M5.6 9h12.8l-1.3 10.7a1.5 1.5 0 0 1-1.5 1.3H8.4a1.5 1.5 0 0 1-1.5-1.3zM5 5h14a.6.6 0 0 1 .6.6v2.8a.6.6 0 0 1-.6.6H5a.6.6 0 0 1-.6-.6V5.6A.6.6 0 0 1 5 5z", d: "M9.6 14.4h4.8" },
  cheese: { b: "M3 11 16.5 5 21 11v7.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z", d: "M3 11h18M8.2 15.8a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6zM14.6 16.8a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6z" },
  egg: { b: "M12 3c-3.4 0-6.4 5.4-6.4 10a6.4 6.4 0 0 0 12.8 0C18.4 8.4 15.4 3 12 3z", d: "M8.8 13.6a3.2 3.2 0 0 0 2 2.9" },
  butter: { b: "M3.5 15.5 8 10.5h12.5v3.6L16 19H3.5z", d: "M3.5 15.5H16l4.5-5M16 15.5V19" },
  // meat and fish
  meat: { b: "M4 13.5C4 8.5 8 4.5 13 4.5c4 0 7 2.8 7 6 0 6-6 9.5-11 9.5-3 0-5-2.6-5-6.5z", d: "M14 11.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z" },
  chicken: { b: "M11.1 12.9a5.5 4.2-45 0 1 7.8-7.8 5.5 4.2-45 0 1-7.8 7.8z", d: "M11.6 12.4 7.3 16.7M5.6 19.9a1.5 1.5 0 1 0 0-.01M4.1 18.4a1.5 1.5 0 1 0 0-.01" },
  fish: { b: "M21.5 12c-1.6-3.6-4.4-6-8-6s-6.4 2.4-8.5 6c2.1 3.6 4.9 6 8.5 6s6.4-2.4 8-6zM5 12 2.5 8.2v7.6z", d: "M13.6 8.6c.9 2.2.9 4.6 0 6.8", o: [[17.4, 10.9, 0.9]] },
  // sauces, oils and sweet things
  oil: { b: "M10 3.5h4v3l1.8 2.6a3 3 0 0 1 .5 1.7V20a1 1 0 0 1-1 1H8.7a1 1 0 0 1-1-1v-9.2a3 3 0 0 1 .5-1.7L10 6.5z", d: "M10 6.5h4M12 12.6c1.2 1.5 1.8 2.5 1.8 3.4a1.8 1.8 0 0 1-3.6 0c0-.9.6-1.9 1.8-3.4z" },
  sauce: { b: "M8.5 9.6h7a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-9.4a1 1 0 0 1 1-1z", d: "M9.4 9.6 10.4 6h3.2l1 3.6M12 6V3M10 14h4" },
  jar: { b: "M6.5 9.2h11V19a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2zM6.8 5h10.4a.8.8 0 0 1 .8.8v2.6a.8.8 0 0 1-.8.8H6.8a.8.8 0 0 1-.8-.8V5.8a.8.8 0 0 1 .8-.8z", d: "M9 13h6v4H9z" },
  bar: { b: "M3.4 11.8 17.4 5.3l3.2 6.9-14 6.5z", d: "M5.45 10.86l3.22 6.89M15.33 6.25l3.22 6.89" },
  cake: { b: "M4 12h16v7.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5zM12 7c-1-.9-1-2.2 0-3.5 1 1.3 1 2.6 0 3.5z", d: "M4 15.6c1.4 1.2 2.6 1.2 4 0s2.6-1.2 4 0 2.6 1.2 4 0 2.6-1.2 4 0M12 12V8.8" },
  cookie: { b: "M20.8 12.6A8.8 8.8 0 1 1 11.4 3.2a3 3 0 0 0 3.4 3.4 3 3 0 0 0 2.6 3.4 3 3 0 0 0 3.4 2.6z", o: [[8.4, 10, 0.9], [9.4, 15.6, 0.9], [14.6, 15.2, 0.9], [12.2, 12.4, 0.9]] },
  chocolate: { b: "M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3z", d: "M6.5 9h11M6.5 15h11M12 3v18" },
  icecream: { b: "M7 11.6c-.6-3.7 1.7-7.1 5-7.1s5.6 3.4 5 7.1zM7.6 11.6h8.8L12 21.4z", d: "M9.4 14l4.3 3.8M14.6 14l-4.3 3.8" },
  // 2.144.0: a carrier bag, for shop-bought foods whose name says nothing
  bag: { b: "M5.6 8.5h12.8l1.1 11a1.4 1.4 0 0 1-1.4 1.5H5.9a1.4 1.4 0 0 1-1.4-1.5z", d: "M8.7 11.6V7a3.3 3.3 0 0 1 6.6 0v4.6" },
  // drinks
  coffee: { b: "M5 8.5h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z", d: "M16 10h1.3a2.2 2.2 0 0 1 0 4.4H16M4 21h13M9 5.8c0-1 .8-1.4.8-2.4M12.2 5.8c0-1 .8-1.4.8-2.4" },
  wine: { b: "M7.6 3.5h8.8c.4 4.6-1.3 8.2-4.4 8.2S7.2 8.1 7.6 3.5z", d: "M12 11.7v8.3M8.5 20.5h7M7.8 7.2h8.4" },
  beer: { b: "M5 8.2h10v11.3a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 5 19.5z", d: "M5 8.2c0-1.7 1.2-3 2.6-3 .6-1 1.6-1.6 2.6-1.6 1.6 0 2.9 1.3 3 2.9 1 .2 1.8 1 1.8 1.7M15 10.6h2a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-2M8.5 11.6v6M11.5 11.6v6" },
  drink: { b: "M6 8h12l-1.4 12a1.2 1.2 0 0 1-1.2 1H8.6a1.2 1.2 0 0 1-1.2-1z", d: "M13 8l1.4-4.8h3.1M6.5 12.2h11" }
};

// Icon → colour (a .tint--x name).
const TINT = {
  bread: "brown", croissant: "orange", flatbread: "brown", pizza: "red", pasta: "orange", rice: "brown", grain: "brown",
  cereal: "orange", flour: "grey", potato: "brown", fries: "yellow", corn: "yellow",
  apple: "red", pear: "green", banana: "yellow", citrus: "orange", lemon: "yellow", berries: "indigo", cherries: "red",
  grapes: "purple", strawberry: "red", peach: "orange", plum: "purple", kiwi: "green", pineapple: "yellow", watermelon: "pink",
  melon: "green", mango: "orange", avocado: "green",
  tomato: "red", leaf: "green", carrot: "orange", legume: "green", nut: "brown", soup: "orange", plate: "grey",
  milk: "blue", yogurt: "blue", cheese: "yellow", egg: "orange", butter: "yellow", meat: "red", chicken: "orange", fish: "teal",
  oil: "green", sauce: "red", jar: "orange", bar: "indigo", cake: "pink", cookie: "brown", chocolate: "brown", icecream: "pink",
  coffee: "brown", wine: "purple", beer: "orange", drink: "teal", bag: "indigo"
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
  ["lemon", "limon|lemon|lime\\b|limes\\b|cedr"],
  ["citrus", "aranc|orange|mandarin|clementin|pompelm|grapefruit|satsuma|tangerin"],
  ["strawberry", "fragol|strawberr"],
  ["cherries", "ciliegi|cherr|amaren"],
  ["grapes", "uva\\b|uvett|grapes?\\b|raisin|sultan"],
  ["berries", "berr|blueberr|raspberr|blackberr|gooseberr|goji|lampon|mirtill|ribes|frutti di bosco|cranberr|melagran|pomegranat|mora\\b|more\\b"],
  ["watermelon", "anguria|cocomer|watermelon"],
  ["melon", "melon|cantaloup|honeydew"],
  ["pineapple", "ananas|pineapple"],
  ["kiwi", "kiwi"],
  ["mango", "mango|mangoes"],
  ["pear", "pera\\b|pere\\b|pears?\\b"],
  ["peach", "pesca\\b|pesche|peach|nectarin|albicocc|apricot|percoc"],
  ["plum", "prugn|plums?\\b|susin|prune"],
  ["apple", "mela\\b|mele\\b|apple|fico|fichi|figs?\\b|dattero|datteri|dates?\\b|papaya|macedonia|fruit|frutta|cachi|kaki"],
  ["carrot", "carot|carrot|zucca|squash|butternut|pumpkin|rapa|turnip|beetroot|barbabietol|radicchi|ravanell|radish"],
  ["leaf", "insalat|salad|lattug|lettuce|spinac|spinach|rucol|rocket|cavol|cabbage|kale|broccol|zucchin|courgette|melanzan|aubergine|eggplant|pepero|pepper|verdur|vegetabl|veg\\b|minestron|asparag|carciof|artichoke|fagiolin|green bean|sedano|celery|cetriol|cucumber|cipoll|onion|aglio|garlic|funghi|mushroom|finocchi|fennel|olive\\b|olive"],
  ["soup", "zupp|soup|minestr|brodo|broth|vellutat|stew|spezzatin|curry|chili|chilli"]
];
const FOLD = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const COMPILED = RULES.map(([icon, pat]) => [icon, new RegExp("(^|[^a-z])(" + FOLD(pat) + ")", "i")]);

// Category → icon when nothing in the name matches (the categories in app.js CATEGORIES).
const CATEGORY_ICON = { fruits: "apple", vegetables: "leaf", grains: "grain", protein: "meat", dairy: "milk", beverages: "drink", snacks: "cookie", bought: "bag", other: "plate" };

// 2.112.0: names shown in the icon picker (Library > Edit food / recipe).
export const FOOD_ICON_LABELS = {
  bread: "Bread", croissant: "Croissant", flatbread: "Flatbread", pizza: "Pizza", pasta: "Pasta", rice: "Rice", grain: "Grain",
  cereal: "Cereal", flour: "Flour", potato: "Potato", fries: "Chips", corn: "Corn",
  apple: "Apple", pear: "Pear", banana: "Banana", citrus: "Orange", lemon: "Lemon", berries: "Berries", cherries: "Cherries",
  grapes: "Grapes", strawberry: "Strawberry", peach: "Peach", plum: "Plum", kiwi: "Kiwi", pineapple: "Pineapple",
  watermelon: "Watermelon", melon: "Melon", mango: "Mango", avocado: "Avocado",
  tomato: "Tomato", leaf: "Greens", carrot: "Root veg", legume: "Pulses", nut: "Nuts", soup: "Soup and bowls", plate: "Plate",
  milk: "Milk", yogurt: "Yogurt", cheese: "Cheese", egg: "Egg", butter: "Butter", meat: "Meat", chicken: "Chicken", fish: "Fish",
  oil: "Oil", sauce: "Sauce", jar: "Sweets and jam", bar: "Bar", cake: "Cake", cookie: "Biscuit", chocolate: "Chocolate",
  icecream: "Ice cream", coffee: "Coffee and tea", wine: "Wine", beer: "Beer", drink: "Drink", bag: "Shop-bought"
};

// The picker's order: grouped loosely by kind so a 6-across grid reads well.
export const FOOD_ICON_ORDER = [
  "bread", "croissant", "flatbread", "pizza", "pasta", "rice", "grain", "cereal", "flour", "potato", "fries", "corn",
  "apple", "pear", "banana", "citrus", "lemon", "peach", "plum", "cherries", "strawberry", "berries", "grapes", "kiwi",
  "pineapple", "watermelon", "melon", "mango", "avocado", "tomato", "leaf", "carrot", "legume", "nut", "soup", "plate",
  "milk", "yogurt", "cheese", "egg", "butter", "oil", "meat", "chicken", "fish", "sauce", "jar", "bar",
  "cake", "cookie", "chocolate", "icecream", "coffee", "drink", "wine", "beer", "bag"
];

// A stored choice is used only if it names one of our drawings (anything else, e.g. from an imported file, is ignored).
export const isFoodIcon = v => typeof v === "string" && Object.prototype.hasOwnProperty.call(ICONS, v);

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

export const FOOD_ICON_NAMES = Object.keys(ICONS);

// The round tile for one icon name (fixed strings only: the name is checked against ICONS). The main shape is outlined
// and softly filled (fill-opacity), details are lines, dots are solid: all in the tile's ink colour.
export function iconTileHtml(icon, extraClass = "") {
  const i = isFoodIcon(icon) ? icon : "plate", g = ICONS[i];
  const dots = (g.o || []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`).join("");
  return `<span class="food-tile tint--${TINT[i]}${extraClass ? " " + extraClass : ""}" data-icon="${i}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path class="food-tile__body" d="${g.b}" fill="currentColor" fill-opacity="0.18"/>${g.d ? `<path d="${g.d}"/>` : ""}${dots}</svg></span>`;
}

// The round tinted tile drawn at the start of a row. Only fixed strings go into the markup (icon names come from ICONS).
export function foodTileHtml(name, category, isRecipe = false, extraClass = "", chosen = null) {
  return iconTileHtml(foodIcon(name, category, isRecipe, chosen).icon, extraClass);
}
