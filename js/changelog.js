// What changed in each release, newest first. Each has the day it was released (`date`, YYYY-MM-DD, 2.117.0; older dates
// come from git, under the old numbers for releases before the 2 Dec 2026 renumbering). The Settings version card is drawn from js/release.js, which
// tools/make-diagnose.mjs writes from CHANGELOG[0], so the badge and the summary can never drift (versioning.test.js checks).
// Bump CHANGELOG[0].version here (and CACHE_VERSION in sw.js) on every release.
// Numbering: docs/VERSIONING.md (MAJOR.MINOR.PATCH). Released numbers are never changed or reused; tests/unit/versioning.test.js
// checks every step is exactly one patch, one minor or one major up from the release below it.
export const CHANGELOG = [
  {
    version: "2.162.0",
    date: "2027-01-01",
    summary: "Your borsino is now drawn as the pouch it is, and the next prescription is a line of months.",
    changes: [
      "My borsino is a picture: the pens you're using, each with its real level, and a slot for every needle it takes. Refill it and the new needles drop into their slots.",
      "Stashes are one list, each type with its icon and number. The one your borsino refills from comes first. To change it, open another stash and tap Refill my borsino from here. Move from here is in there too.",
      "Next prescription shows what to ask for next, then a bar for each item that runs to the day to ask for more. Details has how much you have and how long it lasts.",
      "Your stock, the sums and your doses are unchanged.",
    ],
  },
  {
    version: "2.161.2",
    date: "2027-01-01",
    summary: "Borsino and supplies: shorter, in order, and each thing shown only once.",
    changes: [
      "Track my supplies now reads top to bottom: what's in your borsino and the stash it refills from, your other stashes, then the next prescription. It's a good deal shorter on a phone.",
      "Each stash is one row with a figure per type. Tap it for its boxes. The travel kit is a row like the others: how long it lasts, Edit kit, Merge and Use it now are inside it.",
      "Next prescription is one list: a bar for each item, and either Enough, with the day until which you needn't ask, or Ask now.",
      "Months to keep, prescription time, needle counting, places and your daily use are folded under Supply settings at the end.",
      "Your stock, the sums and your doses are unchanged.",
    ],
  },
  {
    version: "2.161.1",
    date: "2027-01-01",
    summary: "Next prescription: what you have enough of no longer tells you to ask for more.",
    changes: [
      "Next prescription: when your reserve of something is enough, its card says Enough and the day until which you needn't ask for more. Only what has run down to your reserve shows how much to ask for.",
      "The line at the top says how many to ask for next, and by when. The sums behind it are the same as before.",
    ],
  },
  {
    version: "2.161.0",
    date: "2026-12-31",
    summary: "Scan a barcode on the Calculator: the label's figures are filled in for you to check.",
    changes: [
      "New: Scan a barcode, next to Add from a label. Point the camera at the bars, take a photo of them, or type the number. The name, carbs and other figures come from Open Food Facts, a free database filled in by volunteers, so check the carbs against the pack.",
      "After a scan the amount is in grams (or ml) and starts empty, with one tap for a serving or the whole pack when their weights are known.",
      "Save a scanned food to your Library and the next scan picks it straight from there, with your own figures, even offline.",
      "Add from a label can now go by grams too, not only by packs.",
      "The camera is on only while the scan sheet is open, and turns off after a minute. Only the barcode number is sent. Doses are worked out as before.",
    ],
  },
  {
    version: "2.160.0",
    date: "2026-12-31",
    summary: "Active insulin & carbs: the glucose graph now carries on into the likely next 2 hours, with a cleaner look.",
    changes: [
      "New: on Glucose (3, 6 and 12 hours) the graph runs on past now with the likely range for the next 2 hours, the same one as on the Now tab. Slide into it to read the range at any time.",
      "The sentence under the graph says where your glucose usually ends up from here. The comparison with insulin alone shows when you switch on Expected.",
      "If similar moments often went low, the Glucose tab now shows the same red line as Now.",
      "A quieter look for all three tabs: no more grey boxes and outlined buttons, one large figure, and colour only for glucose out of range, the line, insulin and carbs.",
      "The likely range is not dosing advice. No dose is worked out differently.",
    ],
  },
  {
    version: "2.159.0",
    date: "2026-12-31",
    summary: "Active insulin & carbs: the glucose graph is redrawn, bigger, and you can slide along it to read values.",
    changes: [
      "New: slide along the Glucose graph (or tap it) and the big figure becomes the glucose at that time.",
      "New: the big figure also says how far your glucose moved in the last 30 minutes.",
      "The graph matches the Day graph: green in range, orange above and red below, with the highest and lowest written on it. Under it, how much of the time was low, in range and high.",
      "The graphs on Now, Today and Glucose are taller, using the space that was empty at the bottom.",
      "Fixed: the sentence could give a figure like \"131 mg/dL above\" that meant nothing, because the comparison stops at 40 mg/dL. It now says \"Well above\" when that happens.",
      "Fixed: an icon's details now follow the panel's mg/dL or mmol/L switch.",
      "No dose is worked out differently.",
    ],
  },
  {
    version: "2.158.1",
    date: "2026-12-31",
    summary: "Opening the app uses far less data.",
    changes: [
      "Improved: every time the app opened, it downloaded all of its own files again in the background, about 0.8 MB, even when nothing had changed. It now asks whether each file has changed and downloads only the ones that have. Updates still arrive as before.",
      "Improved: this list of changes is no longer read every time the app starts, only when you open it. It still works offline.",
      "Nothing about doses, your data or the look of the app has changed."
    ]
  },
  {
    version: "2.158.0",
    date: "2026-12-31",
    summary: "Workouts that arrive as just \"Other\", like skiing, can be named in one tap.",
    changes: [
      "New: when Apple Health's workout comes through without its name, the log shows \"What was this?\". Pick the sport and it is named, along with the day's other unnamed workouts. You can untick that, and undo it.",
      "Skiing is now an activity of its own, in Log activity too. If the name does come through, skiing is recognised by itself.",
      "Naming a workout changes only its name: the times, calories and how hard it was stay as they came.",
      "No dose is worked out differently.",
    ],
  },
  {
    version: "2.157.0",
    date: "2026-12-31",
    summary: "The Day graph is redrawn: a big figure at the top, highs and lows filled in, and a calmer line.",
    changes: [
      "A big figure under the date: your latest glucose today, or the lowest to highest on earlier days. Tap the graph and it becomes the glucose at that time.",
      "New: hold on the graph, then slide your finger to read along the line. A quick swipe still changes the day.",
      "Time above 180 mg/dL is filled in orange and time below 70 mg/dL in red. In range, the line is green.",
      "Tap an icon to see what you logged and the glucose then, without the page moving away.",
      "Under the graph: how much of the day was low, in range and high, in the line's colours. It replaces the list of icon names, which the log below already shows.",
      "The line is drawn with the sensor's small jitter calmed. Lows, the day's highest, and every number you read stay exactly as the sensor sent them.",
      "No dose is worked out differently.",
    ],
  },
  {
    version: "2.156.0",
    date: "2026-12-31",
    summary: "The Day graph is easier to read, and you can tap it to see the glucose at any time.",
    changes: [
      "New: tap the Day graph (or point at it with a mouse) and the time and glucose there show under the title.",
      "The line is orange above 180 mg/dL and red below 70 mg/dL, and the day's highest and lowest are written on it.",
      "Each icon now leads to a dot on the line at that moment, instead of a dashed line down the whole graph.",
      "Stretches of over 30 minutes with no readings are shaded and explained under the graph.",
      "The graph is taller, with fewer numbers crowding 70 and 180, and the hours sit right under their marks.",
      "No dose is worked out differently.",
    ],
  },
  {
    version: "2.155.1",
    date: "2026-12-30",
    summary: "Text sizes and spacing checked on every screen: chart labels you can read, and the same spacing everywhere.",
    changes: [
      "Charts: the numbers, days and times along the edges are now as large as the smallest text elsewhere (they were down to 7 or 8 points on the iPhone). The same goes for the ratio dial, the sensor dial and the small Now and Open tags.",
      "Full and short reports: the glucose chart is drawn to fit the page. On an iPad or a computer its labels were two to three times too large. The line under it no longer runs into the chart, and sub-headings are smaller than the headings above them.",
      "Settings and the pop-up panels: small text that runs over two or more lines has the same room between lines as in Insights.",
      "Cards end the same distance under their last line, and lines that touched (the pen and sensor status, the totals in Edit meal and Edit recipe) have space between them.",
      "Small fixes: units sit a little apart from their number, supply names such as Levemir pens aren't cut short, and the last time on the computer's Last 3 hours chart isn't cut off."
    ]
  },
  {
    version: "2.155.0",
    date: "2026-12-30",
    summary: "The Day graph has a title with the date, and several faults on that screen are fixed.",
    changes: [
      "Glucose, Day: the graph now has the day as its title, with the unit under it.",
      "Fixed: the colours under the graph didn't match the icons. Each meal now has its own colour there, and only what's on that day is listed.",
      "Fixed: coming back to the app left the graph as it was. It now catches up, and moves to the new day if you left it on Today.",
      "Fixed: the hours under the graph now use the same clock (24-hour or AM/PM) as the times in the list. Daily pattern too.",
      "Fixed: when time in range is under target, its number is amber like its icon. It was showing green.",
      "Tidier: larger numbers on the graph, full-width lines, and dashed guides behind the glucose line instead of over it.",
      "No dose is worked out differently.",
    ],
  },
  {
    version: "2.154.0",
    date: "2026-12-24",
    summary: "See what came before your lows, log a drink or snack with no insulin, and compare nights before and after changing background insulin.",
    changes: [
      "New in Trends: Before my lows. It starts from each low and looks back: a bolus in the 4 hours before, activity in the 6 hours before, both or neither. It shows how often lows came in hours like those, the time of day, and your latest lows. It's in the full report too.",
      "New on the Calculator: No Insulin, beside Treating a Low. For a drink or a snack you have without a dose. It isn't counted as a treated low, so your low figures stay true.",
      "Edit meal: Treated low is now No insulin, with a Treating a low switch. Turn it off to put an older drink or snack right.",
      "After you log an alcoholic drink, the Calculator reminds you until 10:00 the next morning that alcohol can cause lows later. Dismiss hides it on all your devices.",
      "New in Trends: Background insulin. Nights with a low, glucose overnight and on waking, and time in range. When you go from Levemir to Lantus, or to once a day, it shows before and after side by side.",
      "Fixed: the Overnight card never saw your basal doses, so it always asked you to log more than one amount. It now compares nights by dose.",
      "No dose is worked out differently.",
    ],
  },
  {
    version: "2.153.0",
    date: "2026-12-20",
    summary: "Ratio suggestions now use only the meals from the dosing profile you're in, and Dosing no longer jumps around on the iPad.",
    changes: [
      "Ratio by time of day (Trends) and the full report work out the ideal ratio from the meals logged with the profile in use. In Bologna it looks at Bologna meals only; in London, London meals only. The card says how many meals from other profiles were left out.",
      "Meals logged before profiles were switched on count as London (your first profile), which started as a copy of those settings.",
      "Lows and corrections after a meal from another profile stay with that meal, so they never land on a meal of the profile in use.",
      "Fixed on the iPad: opening a Dosing section (such as Ratio suggestions) put its cards at the top of the other column, away from its header, so it looked empty and the page reshuffled on every tap. Each section now opens right under its header, as on the computer.",
    ],
  },
  {
    version: "2.152.0",
    date: "2026-12-18",
    summary: "Switching profile now shows its basal, ready to change, and Dosing is easier to find your way around.",
    changes: [
      "Switch profile: a sheet shows that profile's usual morning and evening basal beside the one you're leaving. Change them there, or tap Same as London. They're saved in the new profile only, and each profile keeps its own.",
      "A profile with no basal yet starts from the one in use, so it's never lost by switching.",
      "Edit any profile's basal without switching to it: in Basal insulin, or in Manage profiles.",
      "The Dosing profile card shows the basal and ratio in use. Copy, rename, add and remove are under Manage profiles.",
      "Dosing is in three groups: Your doses (meal ratios, corrections and limits, basal), What you carry (borsino and supplies, pens, sensor) and Fine-tuning (insulin and carb timing, ratio suggestions, reminders).",
      "Fixed: clearing the Safety cap box switched the cap off without saying so. Now an empty box keeps your cap; only typing 0 turns it off.",
      "Corrected: the insulin timing card said it never changes a dose. It does when Subtract active insulin from corrections is on.",
    ],
  },
  {
    version: "2.151.0",
    date: "2026-12-18",
    summary: "See My borsino together with the stash it refills from.",
    changes: [
      "Needles, pens and sensors: one card at the top shows what's in your borsino and, right under it, what's in London, Bologna or the travel kit, whichever it refills from. Switch it there and the card follows.",
      "The places you're not refilling from are listed below as Your other stashes.",
    ],
  },
  {
    version: "2.150.1",
    date: "2026-12-18",
    summary: "General settings moved to a cog at the top right of Settings.",
    changes: [
      "Settings: General (theme, background, layout, dark mode, privacy and app version) opens from the cog beside the Synced pill. Tap the cog again to go back to the tab you were on.",
      "The tabs are now Dosing, Library, Calories and Data, with more room for each.",
    ],
  },
  {
    version: "2.150.0",
    date: "2026-12-18",
    summary: "My borsino is always in use: London, Bologna and the travel kit are where it's refilled from.",
    changes: [
      "My borsino is at the top of Needles, pens and sensors and is always in use, at home and away. There's nothing to set up or switch off: the pens you're using are in it already. Count the needles once and each injection takes one.",
      "Using stock from is now Refill my borsino from: pick London, Bologna or the travel kit. New pens, sensors and needles come from there.",
      "The travel kit always counts your borsino in its days.",
    ],
  },
  {
    version: "2.149.0",
    date: "2026-12-18",
    summary: "My borsino: the pens you're using and the needles you carry, always with you.",
    changes: [
      "Settings, Dosing, Needles, pens and sensors: set up My borsino with the number of needles in it. It shows them beside the pens you're using and the units left in each.",
      "Each injection you log takes one needle from it, in London, in Bologna or away. Edit puts the number right.",
      "Refill takes needles from the box in use where you are, and opens the next box when that one runs out. You can take them from another stash, or from none.",
      "With 3 needles or fewer left, the Calculator and the message after a dose say so.",
      "The travel kit counts it in its days, so there's no need to add the pens you're using one by one.",
      "Needles kept as boxes: the box in use now shows about how many are left in it.",
    ],
  },
  {
    version: "2.148.0",
    date: "2026-12-18",
    summary: "Count the sensor you're wearing in the travel kit too.",
    changes: [
      "Packing or editing the travel kit: The sensor you're wearing, with the time left on it, is at the top of your sensors, with a switch like the pens in use. It's on when you pack a new kit.",
    ],
  },
  {
    version: "2.147.0",
    date: "2026-12-18",
    summary: "Count the pens you're already using in the travel kit.",
    changes: [
      "Packing or editing the travel kit: The pen you're using, with the units left in it, is at the top of your bolus and basal pens. Switch it on to count it in the days the kit lasts. It's on when you pack a new kit.",
      "It's used first, then the spares, and it counts only up to the days an opened pen may be kept. The units left follow the doses you log.",
      "The kit's card says which pens in use are counted. No spare pen is taken from a stash for it.",
    ],
  },
  {
    version: "2.146.0",
    date: "2026-12-18",
    summary: "See how many days the travel kit lasts, and take a box of needles you've already opened.",
    changes: [
      "The travel kit says about how many days it lasts and what runs out first, with the days for needles, bolus pens, basal pens and sensors.",
      "Set your own use a day: type the needles and units you use, and their days are shown beside the app's estimate from your last 4 weeks. Packing suggestions go by your numbers too. It never changes a dose.",
      "Packing and editing the kit show the days as you tap − and +, in red when it's shorter than your trip. Pens count up to their expiry date, and no longer than an opened pen may be kept.",
      "Opened boxes of needles: the box in use can go in the kit with the needles left in it. The app suggests a number from the injections logged since you opened it; type the real one if you count them.",
      "Turn off I'm taking the box itself to take only some needles out of it: the box stays in use where it is.",
    ],
  },
  {
    version: "2.145.0",
    date: "2026-12-18",
    summary: "Edit the travel kit after you've packed it: add more, or put things back.",
    changes: [
      "Edit kit (it was Add more) shows what's in the travel kit by expiry date. + takes more from the stash you packed from, − puts it back there, in the box it came from.",
      "Nothing moves until you tap Save changes. It says what you're adding and putting back first, and you can undo it.",
      "Add from London lists the dates that aren't in the kit yet. You can change the kit with Bologna too.",
      "Edit kit is also in the travel kit's Boxes. Used or lost something? Correct it there instead, so it isn't counted back in a stash.",
    ],
  },
  {
    version: "2.144.0",
    date: "2026-12-18",
    summary: "Foods you save from a label are marked Shop-bought, so they're easy to find next time.",
    changes: [
      "Add from a label: with Save to my Library on, the food is saved under a new category, Shop-bought.",
      "It says Shop-bought in the Calculator's food list, in Browse and in your Library. Type \"shop\" in any of them to list them all, or pick Shop-bought in the Library's Category filter.",
      "Any food you already have can be marked too: open it in the Library and pick Shop-bought as its category.",
    ],
  },
  {
    version: "2.143.0",
    date: "2026-12-18",
    summary: "Add a food straight from its label, like a shop sandwich, without putting it in your Library.",
    changes: [
      "Calculator: Add from a label, under the search box. Type the carbs printed on the pack and add it to the meal as it is. If you searched for it first, the name is filled in.",
      "Figures can be per pack, per serving or per 100 g (with the pack's weight). Calories, protein, fat and salt are optional and count in your daily totals.",
      "Had only part of it? Pick 1/2, 1/3 and so on, or type how many packs or servings.",
      "It checks what you type: more carbs than the pack weighs is refused, and calories that look like the kJ figure are pointed out.",
      "It's used for this meal only, and stays in your log (Use again works). Turn on Save to my Library to keep it for next time.",
    ],
  },
  {
    version: "2.142.0",
    date: "2026-12-18",
    summary: "Travel kit: pick exactly what you take from a stash, then merge what's left into London or Bologna.",
    changes: [
      "Pack travel kit (Settings, Dosing, Needles, pens and sensors) now lists the boxes in the stash you take from, by expiry date, each with − and +. What you take leaves that stash, and the list shows how many stay behind.",
      "Amounts are filled in for the days you're away, as before, but pens that expire before you're back are no longer suggested. Backup sensors and your other basal insulin are in the list too.",
      "You can pack ahead: turn off Use the kit from now, then tap Use it now when you leave. The travel kit is also in the Using stock from switch, and you can add more to it from either stash.",
      "Merge puts what's left into the stash you choose. It shows what that stash will have, and pens that go back to London rejoin the box they came from.",
      "Fixed: in the travel kit, or any box moved from another place, Start using this box, Throw away and − / + did nothing.",
      "Move uses the same list, so you choose which boxes move there too.",
    ],
  },
  {
    version: "2.141.1",
    date: "2026-12-17",
    summary: "The carbs total on the dose card no longer has a half ring around it.",
    changes: [
      "Dose card: since the carbs total became plain text, by day a leftover glass highlight still drew a thin arc over it, so it looked like a broken pill. It's now plain text by day too, as it already was at night.",
    ],
  },
  {
    version: "2.141.0",
    date: "2026-12-17",
    summary: "Say what you ate: speak or type a meal and Insulin Buddy finds the foods and amounts.",
    changes: [
      "Calculator: a mic button beside Browse opens Say what you ate. On iPhone and iPad tap the box and use the mic on your keyboard; on a computer tap Listen (English or Italiano). Typing works too.",
      "Say it the way you would: \"pasta 90 g, a pint of beer and an apple\", \"2 slices of lasagne\", \"half the torta\", \"ho mangiato 150 grammi di riso e una birra\". Amounts in grams, slices, fractions of a recipe, pints, cans and glasses, and numbers said as words.",
      "Only your own foods and recipes are used. Each one is shown with its amount and carbs to check: change the amount, switch to another of your foods with a similar name, or leave it out. Nothing is added until you tap Add, and the dose is worked out as for any meal.",
      "When no amount was said (\"fish and chips\"), last time's amount is filled in and marked as such. Anything not in your library is listed with a Search button, never guessed.",
      "Added foods can be undone from the message that follows.",
      "To make room for the mic, the search box now just says Search foods (it still finds your recipes too).",
    ],
  },
  {
    version: "2.140.0",
    date: "2026-12-16",
    summary: "Dismiss a notice on one device and it's gone on all of them.",
    changes: [
      "Calculator notices (sensor ending or ended, pen low or empty, needles and spare pens, expiry dates, asking for a prescription): Dismiss now syncs with your account, so dismissing on the iPhone also hides it on the iPad and PC the next time they sync (when you open or come back to the app). Answering No to \"New sensor?\" syncs too.",
      "A notice still comes back when things change (a new sensor or pen, or the sensor going from its last hours to ended), as before.",
      "Anything you dismissed before this update stays dismissed on that device."
    ]
  },
  {
    version: "2.139.0",
    date: "2026-12-16",
    summary: "More like iPhone Settings: correction settings save on their own, fewer footnotes and decorations.",
    changes: [
      "Settings > Dosing > Correction settings: no Save button. Each box saves when you leave it, and a choice saves when you pick it (\"Saved.\" shows briefly). A blank or unreadable box puts back the saved value. Switching glucose units converts and saves the target and correction factor; switching straight back still restores the exact numbers.",
      "Calculator: the medical note at the bottom is gone (Settings > General keeps it).",
      "Insights: the line under the summary tiles is just the dates and the days averaged. The workout line under the activity chips is folded behind \"What counts as near a workout?\" (the chips already show the counts).",
      "Calories, with no details set: the average is a headline (Average eaten, 480 kcal / day) instead of one small tile.",
      "Settings > Dosing: cards no longer have a coloured line along their top; the tinted section header is enough.",
    ],
  },
  {
    version: "2.138.0",
    date: "2026-12-16",
    summary: "A calmer, less generated look: quieter dose card, plain icons, shorter explanations, fewer coloured pills.",
    changes: [
      "Dose card: mostly your theme's main colour, with its second colour only as a soft tint in the far corner (no full blue-to-violet sweep). The glass sheen stays, day and night.",
      "Card titles and Insights summary tiles show their icon on its own, in its colour, without a round tinted disc. Settings > Dosing section headers keep their square tiles; switches inside a section no longer repeat an icon.",
      "Labels that aren't buttons are plain text: the carbs total on the dose card, GI, times used and Recipe.",
      "One colour per kind of number: carbs stay green; kcal and the carbs in the current meal are in normal text.",
      "Foods whose note only says the figures are a typical estimate show a short \"estimate\" after the figures instead of a sentence.",
      "Long explanations in Settings and Insights show their first sentence; tap More for the rest.",
    ],
  },
  {
    version: "2.137.1",
    date: "2026-12-15",
    summary: "PC: normal-sized text again; a computer with a mouse or touchpad no longer gets the big touch layout.",
    changes: [
      "A PC whose touchscreen reports itself as the main pointer now still gets the compact mouse layout, as long as it has a mouse or touchpad. Before, it got the large touch layout with oversized text.",
      "On very wide screens the touch layout no longer jumps to an even bigger text size (20 px). It stays at the size iPad landscape uses.",
    ],
  },
  {
    version: "2.137.0",
    date: "2026-12-14",
    summary: "Active insulin & carbs > Glucose: your meals, insulin and basal show on the chart; tap one for the details.",
    changes: [
      "Glucose chart in Active insulin & carbs: everything you logged in the window (meals, corrections, treated lows, basal and activities) is a small icon above the line, with a faint guide down to the moment it happened. The key under the chart says which colour is which.",
      "Tap an icon to see the details under the chart: the foods with their amounts and carbs, total carbs, the insulin (split into meal and correction), the ratio used, your glucose at the time, the highest and lowest in the 3 hours after and the reading 2 hours later. Tap it again, or the X, to close. It stays open when a new reading arrives or you switch Expected on.",
      "Basal used to be a small triangle only when Expected was on; it is now its own icon all the time.",
      "The sheet stays the same size: the icons take a little of the chart's height, and the details card takes the place of the key and sentence while it's open.",
      "Nothing about doses, the maths, Nightscout or Apple Health changed.",
    ],
  },
  {
    version: "2.136.0",
    date: "2026-12-13",
    summary: "A full check of every screen and form: long names fit, rows stay in their cards, small links are easier to tap.",
    changes: [
      "Every screen and sheet (34 in all) was checked by machine at iPhone, iPad portrait and landscape, laptop, desktop and wide-screen sizes, in day and night mode: text centred in its box, nothing cut off, nothing sticking out, no text on top of other text, every text box at least 16 px on touch (so iPhone never zooms in), and every button big enough to tap. Then the screenshots were looked over by eye.",
      "Edit recipe: a long ingredient name pushed the ingredient rows out past the right edge of their card, and the sheet could slide sideways. The rows now stay inside, and long ingredient names wrap onto two lines.",
      "Edit recipe / Edit food: a long name at the top (\u201cClassic chicken pad thai\u201d) was cut off. Its text now shrinks to fit.",
      "Food list on the Calculator and Add from your library: long names wrap onto a second line instead of ending in \u201c\u2026\u201d. \u201cper 100g\u201d no longer splits over two lines, and a recipe's kcal is a whole number (208 kcal, not 208.1).",
      "Swap foods on a phone: the food's name had about 70 px (\u201cPane c\u2026\u201d). The name now has its own line, with the amount, carbs and Adjust underneath.",
      "Bigger tap areas, same look: the More links, Manage your library, the day's carbs bar under the dose, the range chips in Insights (7d, 14d, Morning\u2026) and the X in Swap foods.",
      "Nothing about doses, the maths, Nightscout or Apple Health changed.",
    ],
  },
  {
    version: "2.135.0",
    date: "2026-12-13",
    summary: "Drinks in pints, cans and glasses; deleted ready-made recipes can come back; the name box no longer balloons.",
    changes: [
      "Drinks now offer the sizes they come in, under the Grams box. Beer and cider: Half pint, Pint, Can 330 ml, Can 440 ml, Bottle 330 ml. Wine: glasses of 125, 175 and 250 ml and a 750 ml bottle. Soft drinks and juice: Glass 250 ml, Can 330 ml, Bottle 500 ml. Tap one, or type it: 2 pints, half pint, 2 cans 440 ml. The log shows the size (for example 2 \u00d7 Pint). 1 ml counts as 1 g, which matches the carbs per 100 ml on drink labels.",
      "Beer brands are recognised even when they're saved under Beverages (Peroni, Moretti, Guinness, Heineken and others). Coffee and tea stay in grams. A drink you already log by quantity keeps its own unit.",
      "Settings > Library > Recipes: if you delete a ready-made recipe (the Franco Manca Margherita, pad thai, pub cheeseburger or Where Pancakes Are), a \u201cBring back\u201d button now appears at the end of the list. Before, a deleted one was gone for good. The button can be undone.",
      "Fixed: typing in the name at the top of Edit recipe or Edit food made the box grow to about 230 points tall. The clear (\u00d7) button set the box's width in a way that turned into its height there. Every text box on every screen and sheet was then checked at phone, tablet and desktop widths, and one more fix came out of it: in the recipe editor the \u00d7 in the ingredient grams box was drawn as a blue button outside the box.",
      "Nothing about doses, the maths, Nightscout or Apple Health changed. A drink size is turned into grams before anything else sees it.",
    ],
  },
  {
    version: "2.134.0",
    date: "2026-12-13",
    summary: "New ready-made recipe: a Franco Manca sourdough Margherita.",
    changes: [
      "Recipes now include \u201cFranco Manca: No.2 Margherita\u201d: about 109 g carbs and 790 kcal for the whole pizza (347 g), so about 31 g carbs per 100 g. Log the whole pizza or a portion such as 1/2.",
      "It's an estimate: Franco Manca doesn't publish carbs. The base was sized from the calories it lists for the Marinara (about 600 kcal), and almost all the carbs are in the base. Edit the amounts if yours looks bigger or smaller.",
      "It's added once; if you delete it, it won't come back. Nothing about doses, the maths, Nightscout or Apple Health changed.",
    ],
  },
  {
    version: "2.133.1",
    date: "2026-12-12",
    summary: "Date and time boxes now have their text centred top to bottom, like every other box.",
    changes: [
      "On iPhone, date and time boxes put their text near the top of the box. They're now centred everywhere: pen and sensor start dates, supply expiry dates, basal and activity times, and ratio hours. Before, only Edit meal's Logged time was fixed.",
    ],
  },
  {
    version: "2.133.0",
    date: "2026-12-11",
    summary: "Bolus over time redrawn with FreeStyle-style ranges, and a night dose banner with real depth.",
    changes: [
      "Bolus over time now offers 7, 14, 30, 60 and 90 days, 6 months and 1 year, like the FreeStyle reports, starting at 14 days. Each range runs up to yesterday.",
      "The card leads with your average units a day in large type, how it compares with the period before (for example ▲ 5% vs the 14 days before) and your highest day.",
      "Up to 90 days each day is a bar: meal insulin in your theme's colours with corrections stacked on top in red, as in Daily insulin dose. From 30 days the smoothed 7-day average runs over the bars. For 6 months and 1 year the 7-day average is a smooth line over a soft shaded area, with each day as a faint dot.",
      "Tap a day to read it (with a guide line, and its bar stays lit). With a mouse, just move over the chart. Gaps in the log stay as gaps.",
      "Night mode: the dose banner is now lit from its top-right corner with a bright, saturated version of your theme's colour, fading to a deep version of the other colour bottom-left, with a soft coloured glow under the card. White text stays at least 5.5:1. Day mode is unchanged.",
      "Nothing about doses, the maths, Nightscout or Apple Health changed."
    ]
  },
  {
    version: "2.132.0",
    date: "2026-12-11",
    summary: "New Bolus over time chart in Insights, and a deeper, calmer dose banner at night in every theme.",
    changes: [
      "Insights > Trends has a new Bolus over time card, just under Daily insulin dose: each day's total bolus (meal + correction insulin, no basal) as a dot, the 7-day average as a line and the period's average dashed. Pick 3 months, 6 months, 1 year or All; it remembers your choice and doesn't follow the 7/14/30 days above.",
      "The top line tells you your average and how the last week compares with the start of the period. Tap the chart to read any day (with its meal and correction split); tap it again to go back.",
      "Days with nothing logged are left out rather than counted as zero, and today is left out until it's over.",
      "Night mode: each theme's two banner colours now have their own dark companion, the same hues at one shared deep shade, so the dose banner sits calmly on the black screen in every theme and white text reads even more clearly. Day mode is unchanged.",
      "Nothing about doses, the maths, Nightscout or Apple Health changed."
    ]
  },
  {
    version: "2.131.2",
    date: "2026-12-11",
    summary: "Meals log on a computer: Use again, Edit and Delete are now small round icons beside the dose, which stays in view.",
    changes: [
      "Pointing at a meal shows three small round buttons (a circular arrow to use it again, a pencil to edit, a bin to delete) just left of the dose and carbs, in soft green, blue and red; hover one to see its name.",
      "Nothing on the row is covered or hidden any more, and nothing shifts: the space for the buttons is always kept.",
      "iPhone and iPad are unchanged (swipe a row left for the buttons)."
    ]
  },
  {
    version: "2.131.1",
    date: "2026-12-11",
    summary: "Meals log on a computer: the Use again / Edit / Delete buttons no longer clash with the dose and kcal.",
    changes: [
      "Pointing at a meal in the log on a computer (window under about 1000px wide) showed the buttons in a thin strip, with the dose pill poking out above and the kcal below.",
      "The buttons now sit on a panel that fills the right of the row from top to bottom, the dose, carbs and kcal fade out while it shows, and Delete keeps a gap from the edge."
    ]
  },
  {
    version: "2.131.0",
    date: "2026-12-10",
    summary: "Tap a meal in Today's calories to see everything counted in it, food by food.",
    changes: [
      "Today's calories, By meal: tap a meal (breakfast, lunch, a snack...) and it opens to list every food in it with its amount, carbs and kcal, plus the every-day extras counted with that meal, biggest first.",
      "Each line has a small bar and the % of the meal it makes up; foods without a calorie figure are marked, and a meal saved as a total only shows the rest as one line.",
      "Tap again to close; several meals can be open at once and stay open when you switch between the UK and Italian guide."
    ]
  },
  {
    version: "2.130.0",
    date: "2026-12-10",
    summary: "Ratio by time of day tells lows from snacks, and its assumptions are now settings you can change.",
    changes: [
      "Carbs eaten with no insulin used to count as a low treatment every time, so a snack at 6 or 7 mmol/L after breakfast made the Morning ratio look too strong. Now they count only when glucose was low (4.5 mmol/L or lower) in the 20 minutes before. On your last 14 days this leaves 12 snacks out, and Morning's suggestion goes from 1u:21g to about 1u:18.5g",
      "New in Settings > Dosing > Meal and correction: \"Ratio suggestions in Trends\". You can set what counts as low, how far back to look, what to do when there's no reading, whether corrections, the next meal's correction and insulin added by hand are counted, how many meals are needed before a change is offered, what counts as \"About right\" and when a halfway step is offered. \"Back to the defaults\" puts them back",
      "The card's \"How it's worked out\" says which assumptions were used and how many snacks were left out, with a button to change them. The full report uses the same assumptions",
      "While your glucose readings load, the card says it's checking them instead of showing a figure that would change a moment later",
      "Nothing about your doses changes: these settings only decide what the suggestion counts"
    ]
  },
  {
    version: "2.129.1",
    date: "2026-12-09",
    summary: "Lighter on the battery: the app wakes the phone far less often while it's open, and sends much less over the network. Nothing you see has changed.",
    changes: [
      "One clock instead of five: the app used to wake the phone about 8 times a minute to redraw and check things; now it's twice a minute at most, and on-screen times and active insulin are redrawn once a minute (nothing on screen shows seconds)",
      "Glucose is fetched only once a new reading could exist. Your sensor reads every 2 to 3 minutes, so asking every minute mostly came back empty; the app now learns the sensor's rhythm and skips those requests (a one-minute sensor is still asked every minute). A new reading never shows later than before, and opening the app, a glucose screen or Fetch still asks straight away",
      "The last 26 hours of glucose are re-read in full every 2 hours instead of every 20 minutes, unless there's a gap to fill; readings go to your glucose history once instead of all 26 hours again each time",
      "Logging a meal sends your data to the cloud once, not again a second later when Nightscout confirms it: the confirmation goes with the next upload, or as you leave the app",
      "The saved glucose copy and the diagnostics log are no longer rewritten every minute when nothing has changed",
      "Glass surfaces sitting on other glass (switch thumbs, range buttons, pills on the dose card) no longer run a second live blur, which made scrolling heavier for no visible difference (checked pixel by pixel on phone, tablet and PC, light and dark)"
    ]
  },
  {
    version: "2.129.0",
    date: "2026-12-09",
    summary: "Active insulin & carbs: Now, Today and Glucose share one tidy layout, so the sheet no longer changes size or fills with text.",
    changes: [
      "Every tab has the same slots in the same place: three figures at the top, one row of controls, one chart with its key, and one sentence. The sheet keeps one height whichever tab is open",
      "The long explanations are folded under \"How this is worked out\" at the bottom of each tab",
      "Now: the likely range by a time, insulin and carbs on board, and a bar showing insulin pulling down against carbs pushing up (in mg/dL or mmol/L). The chart is the next 2 hours; without one, the insulin and carbs chart takes its place",
      "Today: carbs, insulin and basal logged today, and insulin (u) and carbs (g) on board since midnight as two charts, each on its own scale, so they can be compared",
      "Glucose: the latest reading in colour, the average and time in range for the window. Expected (what the logged insulin alone would do) is now a dashed line you switch on, on the same chart, instead of a second chart",
      "mg/dL / mmol/L is a small chip next to the close button. Glucose is teal in this sheet, so blue always means insulin; time labels no longer run into each other"
    ]
  },
  {
    version: "2.128.0",
    date: "2026-12-09",
    summary: "Insulin pens are shown in boxes of 5: 12 pens with one date is 2 full boxes and an open box with 2.",
    changes: [
      "Each row in Boxes draws its pens in boxes of 5. An open box has a dashed outline and an OPEN tag, and the pens already taken from it show empty",
      "Rows say it in words, e.g. \"2 full boxes + an open box with 2 (12 pens)\". The headings and place card show the total as boxes too, e.g. \"47 pens, 9 boxes + 1 open\"",
      "Add a box for pens: quick picks of 5, 10, 15 and 20, and a note that a box holds 5 pens, so you can put in all the pens with one date at once"
    ]
  },
  {
    version: "2.127.0",
    date: "2026-12-09",
    summary: "Active insulin & carbs: a switch to show glucose in mg/dL or mmol/L.",
    changes: [
      "Under the Now / Today / Glucose tabs: \"Glucose in mg/dL | mmol/L\". Every number, chart axis and explanation in the sheet follows it",
      "It only changes what this sheet shows, and it's remembered on this device. Your dosing unit in Settings, and the target and correction factor stored in it, stay exactly as they are",
      "The explanations now give your correction factor in the unit shown"
    ]
  },
  {
    version: "2.126.0",
    date: "2026-12-09",
    summary: "Needles: opening a box now puts it \"In use\", and the box you were using is marked finished for you.",
    changes: [
      "In a place's Boxes, tap a box of needles and choose Start using this box. It moves to the top of Needles with a green In use label and the day you opened it",
      "When you start the next box, the one in use is marked finished on its own. The box sheet tells you which one before you tap, and Undo puts it back",
      "Tap the box in use for Finished this box, if you run out before opening another",
      "The place card shows spare boxes and whether one is in use; the box to open next is marked Open next"
    ]
  },
  {
    version: "2.125.0",
    date: "2026-12-09",
    summary: "Settings > Data > Nightscout sync now shows your site address and token, with Copy buttons and a Show button for the token.",
    changes: [
      "Under the Nightscout URL box: your site address and your token (API secret), each with its own Copy button, plus \"Copy full link\" for the site and token together",
      "The token shows as dots with its last 4 characters until you tap Show, and hides itself again after 30 seconds or when you change the link",
      "Appears only once a link with a token is saved"
    ]
  },
  {
    version: "2.124.0",
    date: "2026-12-08",
    summary: "You choose how many days ahead the \"pen running low\" notice comes up, for each pen.",
    changes: [
      "Settings > Dosing > Insulin pens: new \"Warn me when fewer than … days are left\" box for the bolus pen and the basal pen. It starts at 3, as before; 0 turns the days warning off",
      "Whatever you set, the Calculator still warns when a pen can't cover your next usual dose, is probably empty or is past its throw-away day"
    ]
  },
  {
    version: "2.123.1",
    date: "2026-12-08",
    summary: "Glucose > Statistics reads more cleanly: calmer type, figures lined up with their labels, and two columns on a wide screen.",
    changes: [
      "Statistics rows: names in regular weight, figures in semibold with even-width digits, units (mg/dL, %, u, g) and the small explanations in the softer grey, so the number itself reads first",
      "A figure now sits level with the middle of its row when the name has a second line of explanation (it was stuck to the top line)",
      "Each row is at least 44 points tall, as Apple's guidelines ask, and the first row starts right under the card title",
      "On a computer or iPad in landscape, the Glucose, Low and high events and Insulin and food cards sit two to a row, so a name and its figure are no longer a whole screen apart",
      "Night mode: the amber for variability above 36% and the green for on-target figures are brighter, so they stay readable on the dark card"
    ]
  },
  {
    version: "2.123.0",
    date: "2026-12-08",
    summary: "Short gaps in glucose readings are joined by a faint dotted line, and a second tidy-up brings the rest of the app in line with the new look.",
    changes: [
      "Glucose charts (Day view, the Calculator's last hours, the glucose graph): when readings stop for 15 to 30 minutes, a faint dotted line joins them, so the day doesn't look broken while it's still clear nothing was read there. Longer gaps stay empty. The Day view legend explains the dotted line when there is one",
      "Every dashed button (Add Time Range, Add Activity, + Add an item, Set a passphrase and the rest) is now a soft blue button, as in Settings > Data",
      "Delete Account & All Data is red text on a soft red, as iOS Settings shows actions that delete things, instead of a big solid red bar",
      "Settings: single number and choice settings (correction factor, target, safety cap, insulin timing, units, rounding, everyday moving) sit on one line, the name on the left and the value on the right, like iOS Settings",
      "No more \" · \" strings across the app (Day view tiles and list, supplies, pens, sensors, basal, calories, Trends readouts, Dosing summaries, backups, sync status): facts are joined with commas. Snack rows say Morning snack, Afternoon snack, Evening snack; the ratio card offers \"Halfway to 1u:12g\""
    ]
  },
  {
    version: "2.122.1",
    date: "2026-12-08",
    summary: "Edit meal: the logged date and time sit in the middle of their row on iPhone, level with \"Logged\".",
    changes: [
      "On iPhone the date and time in the Logged row sat at the top of the row; they are now centred, level with the label"
    ]
  },
  {
    version: "2.122.0",
    date: "2026-12-08",
    summary: "A fresh, Apple-style look for the screens that still looked old: Edit meal, Settings > Data, the glucose insights, the Glucose tab and the food pickers.",
    changes: [
      "Edit meal opens with the result in big figures (insulin and carbs), then the meal type as four icon tiles, the ratio as a row, each food with its icon, its carbs and its amount, and the options as switches. The dose shown is the dose saved",
      "Settings > Data: each card is one tidy list with icons and a chevron, and buttons are soft blue instead of dashed boxes",
      "Glucose insights: each card starts with one plain sentence saying what it shows (for example where glucose peaks after meals), with no more dot-separated strings",
      "Glucose tab: the Daily pattern says when glucose is highest and lowest; shorter view names (Pattern, In range, Stats, Day); a compact Bands button",
      "Swap foods and Add from your library show each food's icon, like every other food list",
      "On an empty Calculator the greyed Log bar steps aside until there is something to log"
    ]
  },
  {
    version: "2.121.1",
    date: "2026-12-07",
    summary: "Library filters fixed: Sort by and Category now work on Recipes too, and the filter panel looks like the rest of Settings.",
    changes: [
      "Recipes now follow Sort by (Most used, Name, Carbs per 100g) and the Category filter; before, they stayed in the order they were saved",
      "Most used puts equal counts in name order, in the Library and in the Calculator's Browse > Most used, so the list no longer shuffles",
      "Favorites only is now a switch like the other settings, and so is Problems only in the Event log (both were plain white boxes)",
      "The Category and Sort by boxes line up, are the same width, and their text matches the labels"
    ]
  },
  {
    version: "2.121.0",
    date: "2026-12-07",
    summary: "Today's calories by meal now shows the ideal for each meal, a share of what you need today following the UK or Italian guidance.",
    changes: [
      "Each meal's bar has a shaded part for its ideal: a share of the calories you need today (the same figure as the calories bar, so a day with more activity gives bigger meals)",
      "UK guide (default): breakfast 20%, lunch 30%, dinner 30%, and 20% for snacks (5% morning, 10% afternoon, 5% evening), the split behind the 400-600-600 rule. Italian guide: colazione 20%, spuntino 5%, pranzo 40%, merenda 5%, cena 30%. Switch with the two chips under the meals",
      "Each meal now says how far it is from its ideal (amber when well over), with its usual still shown beside it"
    ]
  },
  {
    version: "2.120.0",
    date: "2026-12-07",
    summary: "Today's calories can now be read by meal, with the snacks split into morning, afternoon and evening, each against its usual.",
    changes: [
      "Tap the calories bar in the Calculator: Today's calories now opens By meal. Breakfast, lunch and dinner, and the snacks of the morning (before 12:00), afternoon (before 18:00) and evening, each with its calories, what was in it and the extras that go with it",
      "Each meal has a bar with a mark at its usual (its average over your last 4 weeks of logged days) and says how far above or below that it is: a meal well over its usual turns amber, for example \u201c+300 vs usual\u201d",
      "Extras that go with no meal (like a daily flat white) are shown apart, and a meal not eaten yet shows its usual",
      "By kind shows the old list (food, extras, later). The app remembers which one you picked"
    ]
  },
  {
    version: "2.119.0",
    date: "2026-12-07",
    summary: "The screens for a food and a recipe in Settings > Library are redesigned: clearer, more visual and quicker to fill in.",
    changes: [
      "A food or recipe now opens with its icon, its name as the title and a star for favourites. Tap the icon to change it",
      "Categories are a row of chips with their icons instead of a drop-down list",
      "A food's figures per 100 g are six tiles (carbs, calories, protein, fat, salt, GI). Values filled from typical figures are marked \u2248 until you change them, and a small bar shows how the energy splits between carbs, protein and fat",
      "\u201cWhere the figures come from\u201d is three chips, and \u201cHow you log it\u201d is a By weight / By piece switch with a live example (for example 1 slice = 30 g \u2192 14.4 g carbs)",
      "A recipe shows its totals at the top as you edit: carbs and calories for the whole dish, per 100 g and per slice. Each ingredient has its icon, its carbs and a bar for its share of the dish, and the raw, cooked and slices weights are tiles that also say how much cooking took off",
      "In the Library list, tap anywhere on a food or recipe to open it (the pencil still works)"
    ]
  },
  {
    version: "2.118.0",
    date: "2026-12-07",
    summary: "Daily extras: pick the foods that replace an extra from a list of your foods, instead of typing words.",
    changes: [
      "Settings > Calories > Daily extras: open an extra that goes with meals and tap Choose foods. A list of your foods and recipes opens, with the ones you usually have at that meal on top and a search; tick the ones that take its place and Save",
      "The chosen foods show as chips with their icon; tap the x on one to take it off, or Change foods to tick more",
      "The extra's summary line now says it without opening it (for example \u201cLunch \u00b7 weekdays \u00b7 not with Pasta di semola +3\u201d)",
      "Foods are matched as your library foods, so renaming one doesn't break it. The words typed in 2.111.0 still work and show as \u201cAny \u2026\u201d chips until you remove them"
    ]
  },
  {
    version: "2.117.0",
    date: "2026-12-07",
    summary: "Every version in What's changed now shows the day it was released.",
    changes: [
      "Settings > What's changed: each version has its release date next to it (for example v2.116.1 \u00b7 7 Dec 2026), and the version card shows today's version with its date",
      "The dates come from the app's history; versions from before 25 Sep 2026 share the day the list of changes was started"
    ]
  },
  {
    version: "2.116.1",
    date: "2026-12-07",
    summary: "Ratio by time of day lays out properly on iPad and computer screens.",
    changes: [
      "On a wide screen each time range was squeezed into a narrow column on the left, with the verdict, figures and buttons out of line and a lot of empty space. Now each range reads across the card: name and verdict, then Set now \u2192 Ideal, then the explanation with the Change buttons under it, lined up row to row",
      "On iPad the name sits on top, with the figures on the left and the explanation and buttons beside them. iPhone is unchanged"
    ]
  },
  {
    version: "2.116.0",
    date: "2026-12-07",
    summary: "Copy one dosing profile into another, for example to put Bologna back to London's ratios.",
    changes: [
      "Each profile in Settings > Dosing > Dosing profiles has a \u201cCopy from\u2026\u201d button. It gives that profile the same time-based ratios, activity ratios and usual basal doses as another one; the name stays",
      "With two profiles it goes straight to the check; with more, you pick which profile to copy from first",
      "Before anything is saved you see exactly what changes, and you're told when the profile is the one in use (so your next dose uses the copied ratios). Undo puts the profile's own values back"
    ]
  },
  {
    version: "2.115.0",
    date: "2026-12-07",
    summary: "Dosing profiles: keep your London ratios and basal doses, and switch to a separate set in Bologna or when travelling.",
    changes: [
      "Settings > Dosing has a new Dosing profiles card. Tap \u201cSet up London and Bologna\u201d: both start as a copy of your settings now, with London in use",
      "Each profile keeps its own time-based ratios (Sunday included), activity ratios and usual basal doses. Correction factor, target and maximum dose are the same in every profile",
      "Switching is always by hand: in the card, or from the ratio pill on the Calculator. Before switching you see exactly which ratios and basal doses change, and Undo puts the previous profile back",
      "While a profile other than London is in use, the Calculator's ratio pill shows its name instead of \u201cRatio\u201d, with a brighter outline",
      "Meals logged with profiles on remember the profile, shown next to the ratio used when you open the meal. Your other devices are told when the profile changes",
      "Add, rename or remove profiles (up to 6); \u201cStop using profiles\u201d keeps the one in use"
    ]
  },
  {
    version: "2.114.0",
    date: "2026-12-06",
    summary: "Glucose opens faster and uses less battery and data; on the iPad and computer, the last 3 hours sit beside the dose.",
    changes: [
      "Your glucose history is now kept on the device. Before, every look at 30 days (Next 2 hours, Insights, Trends) downloaded about 20,000 readings again: 22 requests, each time the app opened and every 10 minutes on the Now tab. Now only the readings added since the last look are fetched, usually one small request. The full window is still downloaded once a day, so nothing can drift",
      "If you use a passphrase, the kept copy stays in memory only and is never stored in plain form. Signing out or deleting everything removes it",
      "On the iPad and computer, the empty space under the dose and Log button now shows your glucose over the last 3 hours, with what you ate and dosed marked on it (\u201c45 g \u00b7 4 u\u201d), and the totals underneath. Tap it to open the glucose details. The phone layout is unchanged",
      "Behind the scenes: a new index on the glucose table answers the \u201cwhat\u2019s new\u201d question quickly, and tests check the kept copy always matches a fresh download (late readings, corrected values, a slow write, another account, a failed connection)"
    ]
  },
  {
    version: "2.113.2",
    date: "2026-12-05",
    summary: "Trends checked end to end: every tile, chip and card now follows the same rules.",
    changes: [
      "Tapping a day on the Daily carbs chart now says how much of it was a best guess (\u2248 X g a guess). It never did: the Trends screen added up the days with its own copy of the maths, which had fallen behind",
      "The Average per meal card's carbs per unit now follows the Without activity / Near activity / All meals and best-guess chips, like the Carbs per unit tile above it, so the two always agree. Its averages still count every meal",
      "Switching to a period with no meals no longer leaves the chips from the period before on screen",
      "Behind the scenes: a stress test runs thousands of random histories (every kind of entry, clock changes, midnight edges) through all three periods and every chip, and a second one taps through the real screen and checks each number. Your own last 30 days give the same figures as your screenshot (43 meals, 271.5 g, 21.4 u, 10.6 g/u with All meals)"
    ]
  },
  {
    version: "2.113.1",
    date: "2026-12-05",
    summary: "Trends: the Without activity / Near activity / All meals chips now change Carbs per unit.",
    changes: [
      "Tapping Without activity, Near activity or All meals in Insights > Trends seemed to do nothing, because the tiles right under the chips always used every meal; the choice only reached the ratio and glucose cards further down, and the tiles were not even redrawn. Carbs per unit now follows the chip (as it already did for best-guess carbs), the tiles are redrawn on every tap, and the line under them says which meals carbs per unit used. Daily carbs, daily dose, corrections and lows are day totals, so they still count every meal.",
      "The chip counts now count the same meals as Meals logged (no low treatments, no correction-only entries), so All meals matches Meals logged instead of showing 97 next to 43."
    ]
  },
  {
    version: "2.113.0",
    date: "2026-12-05",
    summary: "Food icons redrawn in one calm, Apple-like style, with 12 new fruit.",
    changes: [
      "Every food icon is redrawn to the same rules: one line weight, the same size, rounded ends and a soft fill inside the main shape, in the manner of Apple's own symbols",
      "New fruit: pear, cherries, grapes, strawberry, peach (also apricot and nectarine), plum, kiwi, pineapple, watermelon, melon, lemon (and lime) and mango. They're picked from the name in English or Italian (Pere, Ciliegie, Uva, Fragole, Albicocche, Prugne, Anguria, Melone, Limone…)",
      "Pasta is now a farfalle bow, so it no longer looks like a fork in a nest",
      "A new soft yellow for bananas, lemons, pineapple, corn, chips, cheese and butter",
      "Icons you picked by hand keep working: the names behind them haven't changed"
    ]
  },
  {
    version: "2.112.0",
    date: "2026-12-05",
    summary: "Choose the icon for any food or recipe yourself.",
    changes: [
      "Settings > Library: Edit a food or a recipe and tap the new Icon row under the name. Pick any of the 44 icons, or Automatic to go back to the one chosen from the name or category",
      "Your choice shows everywhere the food appears: the Calculator list, Browse and the Library",
      "Library exports and imports keep the icon (a file from before this version leaves your icons as they are)",
      "Fixed: after editing a food or recipe in the Library, the Calculator list still showed the old row (a renamed food kept its old name) until something else redrew it"
    ]
  },
  {
    version: "2.111.0",
    date: "2026-12-05",
    summary: "A daily extra can skip a meal that has a food taking its place: no mozzarella on a pasta lunch.",
    changes: [
      "Settings > Calories > Daily extras: an extra that goes with meals has a new \u201cNot with\u201d row. Add the foods that replace it (for example Pasta for the mozzarella at lunch), by typing or by tapping one of the foods you have most often in those meals",
      "When that meal is logged with one of those foods, the extra isn't counted that day: calories and nutrients drop to match, and Today's calories says why (\u201cleft out: lunch had Pasta di semola\u201d)",
      "A word finds any food whose name contains it, ignoring capitals and accents: \u201cpasta\u201d covers Pasta di semola and Pasta al pomodoro",
      "The calories bar in the Calculator already leaves it out while you build a pasta lunch",
      "If you set the amount for that day by hand in Today's extras, your number wins"
    ]
  },
  {
    version: "2.110.0",
    date: "2026-12-05",
    summary: "A meal followed by sport is now noticed afterwards and counted as a Sport meal.",
    changes: [
      "When you log a meal at your everyday ratio and a workout starts within 3 hours (from 15 min before), the meal gets a teal \u201cSport\u201d tag in the log. Workouts imported from Apple Health later count too",
      "A workout means moderate or hard activity of 30 min or more (pieces joined), so a short easy commute ride doesn't count",
      "Opening the meal says which workout followed it and when. In Trends, Ratio by time of day counts it with Sport instead of its time-of-day range, so the Sport ideal ratio also learns from unplanned sport. Activity ratios vs everyday does the same",
      "Edit Meal has a \u201cSport after this meal\u201d tick: untick it if the workout was unrelated, or tick it for sport you didn't log",
      "The ratio used, the dose and what is sent to Gluroo and Apple Health stay exactly as logged"
    ]
  },
  {
    version: "2.109.0",
    date: "2026-12-05",
    summary: "Groundwork for a real iPhone app. Nothing changes on the web.",
    changes: [
      "The app can now run inside a real iPhone app built on a Mac. There it writes your doses and carbs straight to Apple Health (no Shortcut), after-meal reminders arrive even with the app closed, and exports open the share sheet. The steps are in docs/IOS-PORT.md",
      "Inside the iPhone app the Apple Health Shortcut is skipped, so nothing reaches Health twice",
      "The checks a future Swift version must pass now cover every feature: 660 worked examples (pens, sensors, supplies, calories, activities and more were added), giving the same answers in any time zone from Hawaii to New Caledonia",
      "The description of everything the app saves is up to date, including pens, sensors, supplies, the basal plan and every key kept on the device",
    ],
  },
  {
    version: "2.108.0",
    date: "2026-12-05",
    summary: "Log your basal in one tap from the Calculator.",
    changes: [
      "From about an hour before your usual time, the Calculator shows \"Evening basal · Levemir · due about 22:30\" with a Log 17u button. Your usual time is worked out from when you have logged that dose over the last two weeks",
      "Log 17u logs your usual dose (or, with none set, your last one) straight away, with the same Nightscout, Apple Health and pen updates as the Log basal sheet. The card then shows \"17u logged\" with Undo",
      "Tap the rest of the card to open Log basal for a different dose, insulin or time. The sheet opens by itself instead of logging when something needs a look: activity before the dose, a time that looks like the other slot, or a dose the sheet would question",
      "The card turns amber (\"Not logged · usually 22:30\") two hours after your usual time and goes at midnight. It goes as soon as the dose is logged anywhere. With no basal logged in the app for two weeks, it never shows",
    ],
  },
  {
    version: "2.107.0",
    date: "2026-12-04",
    summary: "Log basal fits a phone screen, with no keyboard in the way.",
    changes: [
      "Log basal no longer opens the keyboard when your usual or last dose is already filled in, so the whole sheet shows and − / + or Log dose is one tap. Tap the number to type a different dose. An empty dose box still gets the cursor",
      "The insulin and Morning/Evening share one row, and your usual dose and the pen sit on one short line (\"Usual 17u · last Fri 22:27 · Pen 175u → 158u\"). A pen warning still shows in full",
      "\"Taken at\" is now a small chip (\"Now · 22:27\"); tap it to pick another date or time. It opens by itself if the time needs fixing",
    ],
  },
  {
    version: "2.106.0",
    date: "2026-12-03",
    summary: "Food icons, and the same tidy look for every food list.",
    changes: [
      "Every food and recipe now has a small icon for what it is instead of its first letter: bread, pasta, rice, fruit, cheese, fish, wine, cake and so on, picked from the name in English or Italian (or from its category when the name gives no clue)",
      "Settings > Library and the Calculator's Browse sheet now look like the Calculator's list: one glass panel with thin dividers, the icon, the full name and the figures underneath",
      "In the Library, category, GI and times used sit on one quiet line, the favourite star sits beside the name, and Edit, Duplicate and Delete stay on the right. Estimated figures still show a clear Estimate tag",
    ],
  },
  {
    version: "2.105.0",
    date: "2026-12-03",
    summary: "A fresh look for the Calculator's food search and list.",
    changes: [
      "Calculator: the search bar is a rounded glass bar with a magnifier, and Browse a round button beside it. Grams and + take the same rounded shape once a food is picked",
      "The foods under it are one tidy glass list with thin dividers instead of a stack of separate boxes. Each food has a round tile with its first letter (recipes a bowl), its full name on its own line (no more names cut short by the figures) and its carbs and kcal underneath",
      "What you type is picked out in blue in the names, and when nothing matches the list says so",
    ],
  },
  {
    version: "2.104.1",
    date: "2026-12-03",
    summary: "A quieter \"Not sure of the carbs\" tick.",
    changes: [
      "Calculator: the tick is now a small single line under the dose, a thin circle and soft text, with no panel behind it. It brightens when ticked, and the carbs pill still shows \u2248. It is just as easy to tap",
    ],
  },
  {
    version: "2.104.0",
    date: "2026-12-03",
    summary: "Log a meal with its carbs marked as a best guess.",
    changes: [
      "Calculator: a new \"Not sure of the carbs\" tick under the dose, once there is food. Tick it when you don't really know the carbs or how much you ate (a shared dish, food you can't look up). The dose is worked out exactly as before; the meal is just marked, and the carbs show as \u224852g",
      "Insights > Meals: guessed meals show a \"Guess\" chip and \u2248 before their carbs. Edit can tick or untick it later, and searching \"guess\" finds them",
      "Insights > Trends: when the period has guessed meals, a new choice at the top, Counted carbs (the default) or With guesses, decides whether carbs per unit, the ideal ratio and the glucose insights use them. A guessed meal says little about how much insulin the carbs needed",
      "Daily carbs and calories still count guesses (a best guess is nearer than nothing); the carbs card says how much of the total was guessed",
      "The reports leave guessed meals out of the ideal ratio and glucose patterns and count them in Dosing & food",
      "Nothing changes in what is sent to Nightscout or Apple Health",
    ],
  },
  {
    version: "2.103.2",
    date: "2026-12-03",
    summary: "A tidier layout on a big computer screen.",
    changes: [
      "Plain text on a big computer screen was still at iPad size (up to 20px) next to the smaller 14px labels; it now matches them everywhere",
      "Settings > Dosing: each section stays in one piece. Its header spans the page and its cards sit in two columns underneath, with Close at the bottom; before, a section could start in one column and carry on in the other",
      "Calculator: on a wide screen the food list shows two foods to a row instead of very wide rows with the name at one end and the count at the other",
      "Insights > Meals: the log is a narrower reading column with slightly tighter rows, so the foods, dose and carbs sit closer together",
      "Insights > Trends: protein, carbs, fat and salt are shown two by two",
      "iPhone and iPad look exactly as before",
    ],
  },
  {
    version: "2.103.1",
    date: "2026-12-03",
    summary: "A computer with a touchscreen now gets the smaller computer layout.",
    changes: [
      "On a Windows laptop with a touchscreen the app used the large iPad-size layout, so everything looked too big on the screen. It now picks the computer layout (smaller text, tighter rows, hover actions) whenever the main pointer is a mouse or touchpad",
      "iPhone and iPad are unchanged and always keep the touch layout, even with a trackpad attached",
      "Settings > General > Layout still lets you force Touch or Mouse on any one device",
    ],
  },
  {
    version: "2.103.0",
    date: "2026-12-02",
    summary: "Ratio by time of day, easier to read, and a ratio can be changed from it.",
    changes: [
      "Each time range now shows what's set now next to the ideal ratio, in two boxes with an arrow, and says in words what it means: Less insulin needed, More insulin needed, About right, Too few meals or No meals",
      "One plain sentence says why, e.g. \"About 25% less insulin for the same carbs would have suited these meals. 8 of 12 meals were followed by a low.\" How the meals were actually dosed shows only when it differs from what's set",
      "Change the ratio from the card: \"Change to 1u:16g\" (rounded to a half gram), and for a big step also \"Halfway\". It asks first, showing the range, from and to, and how much more or less insulin that means, then saves with Undo. Offered only for ranges still in Settings with at least 3 meals and a difference of 5% or more",
      "The long explanation is folded under How it's worked out; range names no longer get cut off"
    ]
  },
  {
    version: "2.102.0",
    date: "2026-12-02",
    summary: "Icons and colours across the app.",
    changes: [
      "Every card in Insights and in Settings > Data, Calories and General now has a small coloured icon, like the Dosing sections. The colours mean the same everywhere: carbs green, insulin blue, basal indigo, meals and ratios orange, glucose purple, activity teal, Apple Health pink",
      "The summary tiles in Trends, Glucose and Day have an icon in their colour. A zero (no corrections, no lows) is shown soft grey, and ordinary figures like your average glucose or A1c are never shown in red",
      "System status shows an icon for each service (cloud, Nightscout read and write, offline) coloured by how it's doing, instead of a small dot. Red is kept for something that actually failed",
      "Backup and import rows lost their side stripe (it took width, as in Dosing); their round icon carries the colour instead",
      "Long explanations in Data, Calories and General are shortened to their first sentence with More, as in Dosing",
      "Empty screens (no meals yet, no glucose history) show a soft icon above the message"
    ]
  },
  {
    version: "2.101.0",
    date: "2026-12-02",
    summary: "Next prescription: when to ask for more, to keep 3 months.",
    changes: [
      "Settings > Dosing > Needles, pens and sensors now has Next prescription: the date to ask for more of each thing so you always have at least 3 months, and how much to ask for (needles in whole boxes of 100)",
      "Each row has a bar of how long what you hold lasts, with a line at 3 months. Everything you have counts: every place and the travel kit, the pen or sensor in use, and boxes that would expire before you got to them are left out. Backup sensors of another type are shown but not counted",
      "It goes by your use over the last 4 weeks of doses: one needle an injection, pens by units (or the days a pen may be kept open, if that's sooner), sensors by how long each lasts",
      "When it's time, the Calculator says what to ask for; \"I've asked\" hides it until you add the new boxes. You can change the months to keep and how many days a prescription takes to arrive (7 to start with)"
    ]
  },
  {
    version: "2.100.6",
    date: "2026-12-02",
    summary: "Every version renumbered to one rule.",
    changes: [
      "Every release since 1.0.0 now has the number the rule gives it: minor for something new, patch for fixes and adjustments. 40 releases that only fixed or adjusted things became patches, and 12 that added something became minor releases",
      "Every number after the first change moved with them, so this version is 2.100.6, not 2.128.3. The list of changes shows the new numbers; docs/VERSION-MAP.md has the old number for each"
    ]
  },
  {
    version: "2.100.5",
    date: "2026-12-02",
    summary: "Version numbers checked.",
    changes: [
      "The list of changes had lost the note for 2.71.1 (the release 2.71.2 undid). It's back, so every version from 1.0.0 to now is listed",
      "Version numbers now follow one written rule (major for changes older versions can't read, minor for something new, patch for fixes), and a check stops a version being skipped, repeated or out of order"
    ]
  },
  {
    version: "2.100.4",
    date: "2026-12-02",
    summary: "The glucose pill always matches the glucose screen.",
    changes: [
      "The glucose pill on the Calculator now updates as soon as any screen gets a new reading. Before, it could still show an old reading (168 ↑) while the glucose screen it opens showed the current one (76)",
      "A reading more than 15 minutes old now says how old it is, e.g. \"168 mg/dL · 1h 40m ago\", with no trend arrow, so it can't pass for the current glucose",
      "Coming back to the app marks an old reading straight away, before the new one arrives"
    ]
  },
  {
    version: "2.100.3",
    date: "2026-12-01",
    summary: "Sensors in FreeStyle Libre yellow.",
    changes: [
      "Sensors now use the FreeStyle Libre yellow everywhere: the Glucose sensor section, the dial showing the time left, and the sensors in your boxes. Icons on the yellow are dark so they stay readable",
      "In its last day the sensor dial turns orange (it was amber, too close to the yellow); when it has ended it is still red. Backup sensors stay grey and needles stay green"
    ]
  },
  {
    version: "2.100.2",
    date: "2026-12-01",
    summary: "Pens in their makers' colours.",
    changes: [
      "The bolus pen picture is now NovoRapid's colours: the dark Novo blue pen with orange. The basal pen follows the insulin set in Basal insulin: Levemir is Novo blue with green, and Lantus is grey with purple (colours from the makers' leaflets). Any other basal insulin keeps the purple",
      "The same colours are used for the pens in your boxes: bolus pens orange, Levemir green, Lantus purple. Backup sensors are now grey, so they aren't confused with the orange NovoRapid",
      "A pen running low keeps its own colour (the words already say it's low). An empty pen still turns red"
    ]
  },
  {
    version: "2.100.1",
    date: "2026-12-01",
    summary: "Full-width Dosing sections and redone activity ratios.",
    changes: [
      "Settings > Dosing: the coloured line down the side of each open section is gone, so cards use the full width again. The open section's header is now tinted in its colour and each card in it has a thin coloured edge along the top",
      "Activity ratios now look and work like the time-based ratios: a row with an activity icon in its colour, the name and the ratio (like 1u:20g). Tap it to change the name or the grams of carbs per unit",
      "Delete is inside the activity's panel, asks first, and has an Undo. A new activity opens ready for its ratio"
    ]
  },
  {
    version: "2.100.0",
    date: "2026-12-01",
    summary: "Time-based ratios, redrawn as a 24-hour dial.",
    changes: [
      "Settings > Dosing > Time-based ratios now opens with a 24-hour clock: each range is an arc in its colour (midnight at the top, 06 on the right, 12 at the bottom, 18 on the left), the hand shows now, and the middle shows the ratio in use. Beside it: the range in use, until when, and the one that comes next",
      "Day chips under the dial show another day's ratios, so your Sunday ranges can be seen where they apply. A dot marks the days with their own ranges",
      "Each range has an icon for its time of day (sunrise, sun, sunset, moon) in its colour, its hours on one line, and NOW on the one in use",
      "Tap a range to edit it: name, From / To, the ratio, the days. Delete is now inside the edit panel and asks first, with an Undo, so a stray tap can't remove a range",
      "Nothing about doses or the maths changed: the same ranges, ratios and days are used exactly as before"
    ]
  },
  {
    version: "2.99.0",
    date: "2026-12-01",
    summary: "Your supplies, redrawn: one colour and icon per type, boxes in batches with a calendar for the expiry.",
    changes: [
      "Each type keeps one colour and one icon everywhere: needles green, bolus pens blue, basal pens purple, your sensors teal and backup sensors orange",
      "A place's card shows a small tile per type with its icon and number. Tapping it opens the place: big totals at the top (tap one to jump to it), then each type's boxes",
      "Boxes are shown as batches: identical full boxes are one row with ×3, each row has a little calendar with the expiry month and year (amber when it expires within 30 days, red past its date), the boxes drawn (pens one by one, sensors as discs, needle boxes as small boxes) and Use first on the one to use next. On iPad and PC the rows sit two by two",
      "Tapping a row opens that box: its expiry and what's in it, − / + for what's left, Change date or count, Throw away (and Opened a box for needles kept as boxes). No more small buttons in the list to hit by mistake",
      "The sensors are named FreeStyle Libre 2s and 3s",
      "Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.98.0",
    date: "2026-12-01",
    summary: "Libre 2 and Libre 3 last 15 days, and another sensor type is kept as a backup.",
    changes: [
      "FreeStyle Libre 2 and Libre 3 now last 15 days (they were 14). Your sensor's days left, the dial and the warnings use the new length straight away",
      "Sensors of a type you don't wear (your Libre 2 while you wear Libre 3) are backups: London shows them marked backup, New sensor lists them last under Backup and only picks one when you have no sensor of your own type left. Picking one makes the new sensor that type",
      "With no spare of your own type, the warning says how many backups you still have",
      "Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.97.0",
    date: "2026-12-01",
    summary: "Needles can be kept as whole boxes instead of counted per injection.",
    changes: [
      "New switch in Settings > Dosing > Needles, pens and sensors: Count a needle for each injection. Off, your needles are kept as whole boxes (\"14 boxes\") and injections don't take one each; when you open a box, throw it away under Boxes with the bin",
      "Switching it back on starts counting from the boxes as they are then, so earlier injections aren't taken off all at once",
      "With it off there's no \"needles running low\" warning by days; you're still told when a place has no needles left",
      "Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.96.0",
    date: "2026-12-01",
    summary: "The sensor's start is found by itself, from Nightscout or from your readings.",
    changes: [
      "With Track my sensor on, Insulin Buddy looks in Nightscout for the latest \"Sensor Change\" or \"Sensor Start\" (what Nightscout's sensor age uses). A newer one than the start you have is used straight away, with one spare sensor of your type taken from the supplies, and an Undo",
      "If Nightscout has none, it watches your stored readings: a pause of 40 minutes to 4 hours between steady readings is what a new sensor's warm-up looks like. Near the end of your sensor, the Calculator then asks \"New sensor?\" with the time; Yes uses it, No never asks about that pause again (a phone left off looks the same, so it always asks)",
      "It checks when the app opens or comes back, at most every 30 minutes, and Check now in Settings > Dosing > Glucose sensor checks straight away and says what it found",
      "Only sensor changes are read from Nightscout (nothing is written), and a Nightscout that doesn't keep them never marks your sync as failing. Nothing about doses or the maths changed"
    ]
  },
  {
    version: "2.95.0",
    date: "2026-12-01",
    summary: "Track your glucose sensor: days left on the one you wear, and spare sensors in stock.",
    changes: [
      "New in Settings > Dosing > Glucose sensor: switch on Track my sensor, pick the sensor (FreeStyle Libre 3 or Libre 2, 14 days; Dexcom G7, 10 days plus 12 hours of grace; Dexcom G6; Simplera; or Other with its own number of days) and when it started. A dial shows the time left, one tick per day: teal, amber in its last day or grace period, red once it has ended",
      "The Calculator says \"Sensor ends in 13 h: have a new one ready\" in its last day, and \"Sensor ended: start a new one\" after, with Start new sensor and Dismiss",
      "Sensors are now a supply, like needles and pens (the section is now Needles, pens and sensors): Add a box of sensors with its expiry date and which sensor it is, so Libre 2 and Libre 3 are kept apart, each in its own colour and drawn one disc per sensor",
      "New sensor (on the Calculator or in Settings) asks which box it comes from, offering only boxes of the sensor you wear (or with no type set), the one expiring first picked for you. Undo puts the sensor and the box back",
      "The Calculator warns when the place you're in has no spare sensor of your type while the one you wear has under 3 days left. Holiday packing now suggests sensors too: twice what the trip needs at your sensor's length",
      "Insulin Buddy doesn't read the sensor itself and nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.94.0",
    date: "2026-12-01",
    summary: "Your boxes, drawn: grouped by type, in colour, one pen per pen.",
    changes: [
      "Tapping a place now shows its boxes grouped by type, each in its own colour: needles green, bolus pens blue, basal pens purple (a second basal insulin pink, so Levemir and Lantus stay apart). A strip at the top gives the totals, and each group says how many it holds and in how many boxes",
      "Every box shows its pens drawn one by one (filled = still in the box, outlined = used), or a bar for needles, with its expiry date. The box to use first is marked; one expiring within 30 days is amber, one past its date red",
      "Updating a box is one tap: − and + change what's left in it (taps in the same minute count as one change). The pencil changes the count or expiry date, the bin throws the box away. A box tapped down to zero gets an Undo",
      "Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.93.1",
    date: "2026-12-01",
    summary: "No more priming shot in the pen counts.",
    changes: [
      "The pens no longer take a priming (safety) shot off with each injection: units left are just the pen size minus the doses you log. The Priming setting is gone from both pens",
      "So the pens, the days left, the basal sheet, the Calculator warnings and the travel suggestions all count only your doses. Your pens may show a few more units left than before",
      "Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.93.0",
    date: "2026-11-30",
    summary: "See your pens: a drawn insulin pen fills to what's left, and Dosing moves a little.",
    changes: [
      "In Settings > Dosing > Insulin pens, each tracked pen is drawn as an insulin pen whose window holds what's left of a full pen: blue for bolus, purple for basal, amber when it's running low, red when it's probably empty. The level glides to its new value when it changes",
      "The Calculator's \"running low: start a new one\" message and the Start a new pen sheet show the same pen",
      "Opening a Dosing section slides its cards in, and its icon tilts a touch. Each movement happens once when you tap: nothing keeps moving, so no extra battery use, and it all stays still if Reduce Motion is on",
      "Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.92.2",
    date: "2026-11-30",
    summary: "Switches fill their space on the iPad and PC.",
    changes: [
      "On wide screens every switch (I'm in, Doses a day, Layout, Foods / Recipes, the Settings and Insights tabs, the date ranges) now spans the full width of its card or page. They used to stop at a fixed width and leave a gap",
      "Going on holiday fills the width of its box when it sits on its own line, as on the iPhone",
      "Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.92.1",
    date: "2026-11-30",
    summary: "Settings > Dosing is easier to find your way around.",
    changes: [
      "Dosing is now five sections, each with a coloured icon: Meal and correction insulin (orange), Basal insulin (purple), Insulin pens (blue), Needles and spare pens (green) and Reminders (red)",
      "Each section shows a one-line summary of what's set (\"4 meal ratios · 1u lowers 50 mg/dL · target 100 mg/dL\", \"Bolus 220u left · Basal off\", \"In London · 100 needles · 47 spare pens\"), so you can see everything at a glance without scrolling. A red dot means something there needs a look (a pen running low, needles running out)",
      "Tap a section to open or close it; a Close button at its end closes a long one. Which are open is remembered on this device. They start closed",
      "Every card has a small icon in its section's colour, and the two switches that change your suggested dose are marked \"Changes your suggested dose\"",
      "Long explanations show their first sentence, with More for the rest",
      "Only the look changed: every setting, dose and calculation is exactly as before"
    ]
  },
  {
    version: "2.92.0",
    date: "2026-11-30",
    summary: "When a pen is nearly finished, start a new one and choose which box it comes from.",
    changes: [
      "When your bolus or basal pen is running low, the Calculator now says \"running low: start a new one\", with a Start new pen button",
      "With Track my supplies on, Start new pen (on the Calculator or in Settings) asks which box the pen comes from: the boxes where you are first, then the ones in your other places. The box expiring first is picked for you, marked Use first. A box past its date is shown in red but never picked for you",
      "Pick another box if you like (say, one you brought from Bologna), or Not from my supplies for a pen you got some other way. The message after says how many are left in that box, and Undo puts the pen and the box back",
      "A new pen taken automatically (when you change basal insulin) also skips boxes past their date. Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.91.0",
    date: "2026-11-30",
    summary: "Keep track of your needles and spare pens, in London, Bologna and a travel kit.",
    changes: [
      "New in Settings > Dosing > Needles and spare pens: switch on Track my supplies, then Add a box for each box you have: needles, bolus pens or basal pens (with which insulin), how many are in it, its expiry date and where it is",
      "Your supplies are kept per place: London, Bologna and a Travel kit (add, rename or remove places under Places). \"I'm in\" says where you are: every injection you log uses one new needle from there, and tapping New pen in Insulin pens takes one spare pen from there. Needles are never counted as reused",
      "The box that expires first is always used first. Each place shows what's left, about how many days the needles last at your recent use, and the next expiry date. Tap a place to see every box, correct what's in one, or throw it away",
      "Going on holiday: tell it how many days, and it fills in twice what you'd use (needles and pens) to pack from where you are. That moves into the Travel kit, which is used until you tap I'm back. Coming back, choose where to (London or Bologna) and whether what's left goes back there",
      "Move lets you send supplies from one place to another (say, needles you take to Bologna); they keep their expiry dates",
      "The Calculator warns you when the place you're in has under a week of needles, no spare pen while the one in use is running down, a box expiring within 30 days, or a box past its expiry date (with Throw away). The message after logging says how many needles are left when they're low",
      "Like the pens, it's worked out from your log every time, so editing, deleting or undoing a dose, or a dose logged on another device, is counted right. Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.90.0",
    date: "2026-11-30",
    summary: "Choose your basal insulin, and whether you take it twice or once a day.",
    changes: [
      "New in Settings > Dosing > Basal insulin and schedule: pick the insulin (Levemir, Lantus, Abasaglar, Semglee, Toujeo, Tresiba, Humulin I, Insulatard, or Other with your own name), Twice a day or Once a day, and for once a day whether it's in the morning or the evening. Change it on the day you switch",
      "Every new basal dose is saved with its insulin and schedule, and the log shows it (\"Levemir · long-acting\", \"Lantus · once a day\"). Doses logged before you chose count as the first insulin you pick",
      "The basal sheet starts from, and checks big changes against, your last dose of the SAME insulin on the same schedule, so your first Lantus dose isn't flagged against Levemir. On the day of a switch you can pick the other insulin on the sheet for a dose from the old pen",
      "Once a day: no Morning/Evening buttons and no time-of-day question; Settings shows just that usual dose",
      "Changing insulin with basal pen tracking on offers to start a new pen of that insulin (at its usual pen size, e.g. 450 units for Toujeo). A basal pen only counts doses of its own insulin",
      "Apple Health Once a day now sends with your last basal of the day: the evening dose when twice a day, your only dose when once a day",
      "Nothing about the bolus maths, Nightscout or what is sent changed. Insulin Buddy still never works out a basal dose"
    ]
  },
  {
    version: "2.89.1",
    date: "2026-11-30",
    summary: "The six new backgrounds, redesigned.",
    changes: [
      "Contours is now a proper topographic map: calm folded terrain, lines shading from one theme color to the other as the ground rises, every fifth line heavier",
      "Pebbles are packed like river stones: a few large ones with smaller ones filling the gaps, all with the same narrow gap between them",
      "Shapes is now Mosaic: a geometric print of quarter discs, half discs, rings and squares on a grid, full in some places and thinning to bare page in others",
      "Glow is now Aurora: a soft wash from one theme color to the other with long curving bands of light behind the glass",
      "Terrazzo has large broken chips, medium ones and fine flecks, as on a real polished floor",
      "Halftone is a printer's dot screen gathered into the top right and bottom left corners, leaving the middle clear",
      "Colors now blend in five steps between your theme's two colors across the screen. Mono uses five shades of grey, so it keeps its light and shade",
      "Your saved choice, size and Color / Mono setting carry over. Grey text stays readable on every theme, day and night. Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.89.0",
    date: "2026-11-29",
    summary: "The new backgrounds are smaller, and can be plain grey.",
    changes: [
      "Contours, Pebbles, Shapes, Glow, Terrazzo and Halftone are drawn about a third smaller at every size. The old Small is roughly the new Medium",
      "New Color / Mono switch under the pattern size (Settings > General > Pattern): Color uses your theme's colors, Mono draws the same pattern in grey only. It shows for those six patterns; Doodles are already one color",
      "Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.88.0",
    date: "2026-11-29",
    summary: "Six new abstract backgrounds that match your theme.",
    changes: [
      "New in Settings > General > Background pattern: Contours (a faint topographic map), Pebbles (soft rounded stones), Shapes (calm circles, arcs and bars), Glow (a few soft washes of colour behind the frosted glass), Terrazzo (small stone chips) and Halftone (a dot screen that swells in slow waves)",
      "They use your theme's two colours, so they change when you change theme, and go darker with night mode",
      "Like Doodles and Abstract, they're drawn for your screen so they never tile, and Small, Medium and Large work for all of them",
      "Kept faint enough that grey text stays readable on every theme and every background colour, day and night. Nothing moves, so no extra battery use",
      "Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.87.0",
    date: "2026-11-29",
    summary: "See how many units are left in your bolus and basal pens.",
    changes: [
      "New in Settings > Dosing > Insulin pens: switch on Track my bolus pen and/or Track my basal pen, choose the pen size (300, 450, 600 or 900 units, or another size) and the priming shot you do before each injection (2 units to start with)",
      "Every dose you log is taken off the pen it came from, plus the priming: meal and correction doses from the bolus pen, basal doses from the basal pen. Treated lows take nothing. It's worked out from your log each time, so editing, deleting or undoing a dose, or a dose logged on the iPad or PC, is always counted right",
      "Tap New pen when you start one (it can be undone), or Set units left to match a pen already in use. You can also change when the pen was started, and set an optional number of days after which to throw it away",
      "Shows units left and about how many days that lasts at your recent use. The basal sheet says what the dose will leave in the pen, and the message after logging says what's left",
      "When a pen can't cover your next usual dose plus priming, has under 3 days left or is past its throw-away day, a notice on the Calculator says so, with New pen and Dismiss buttons",
      "Nothing about doses, the maths, Nightscout or Apple Health changed"
    ]
  },
  {
    version: "2.86.1",
    date: "2026-11-29",
    summary: "Both Apple Health options work side by side, each with its own Shortcut.",
    changes: [
      "After every dose: back to sending one entry to the Shortcut \"Insulin Buddy to Health\", exactly as in 2.85.0, so the Shortcut you built keeps working unchanged",
      "Once a day (evening basal): sends everything not sent yet as a list to a new Shortcut, \"Insulin Buddy to Health Daily\"",
      "Both remember what has been sent, so switching between them never sends anything twice. The Send now button shows with Once a day only"
    ]
  },
  {
    version: "2.86.0",
    date: "2026-11-29",
    summary: "Apple Health can now be sent once a day, when you log the evening basal.",
    changes: [
      "Settings > Apple Health has a choice for this device: Off, Once a day (evening basal), or After every dose",
      "Once a day: logging the evening basal sends everything from the day to Apple Health in one go, each with its own time",
      "Every send includes everything not sent yet, also entries logged on the iPad or PC, or on a day the Shortcut didn't run (up to 3 days back). Nothing is sent twice",
      "New \"Send to Apple Health now\" button and a line showing how many entries are waiting",
      "The Shortcut needs one change (a Repeat loop), as it now receives a list of entries. Nothing about doses, the maths or Nightscout changed"
    ]
  },
  {
    version: "2.85.0",
    date: "2026-11-28",
    summary: "Doses and carbs can go to Apple Health through a Shortcut, straight after logging.",
    changes: [
      "New in Settings: Apple Health > Send to Apple Health after logging (this device). Off by default, and only on the device where you switch it on",
      "When it's on, logging a meal, correction or basal dose opens the Shortcut \"Insulin Buddy to Health\", which adds the insulin and carbs to Apple Health. Tap the back link at the top left to come back",
      "Why: Gluroo only writes doses typed into Gluroo itself to Apple Health. Everything Insulin Buddy sends it arrives as \"System\" and stays out of Health",
      "Edits, deletes and undo aren't sent to Health. Nothing about doses, the maths or Nightscout changed"
    ]
  },
  {
    version: "2.84.3",
    date: "2026-11-28",
    summary: "The glass look is back, a little tidier.",
    changes: [
      "Undid 2.84.1's plain look: the dose card has its colour gradient and sheen again, and cards, the tab bar, switches and sheets are frosted glass again",
      "Tidied within that look: the current meal's rows and the Recently logged chips now match the glass rows around them (they still had the old solid border)",
      "The coloured glow under the dose card is closer and softer (at night it was a wide purple haze)",
      "No more thin blue line along the right edge of the current meal's rows (the Edit button behind them showing through)",
      "The plainer wording from 2.84.1 stays (\"8:00 AM, 1u:10g\", \"Log 9.5 u for 52g carbs\"). Nothing about doses or the maths changed"
    ]
  },
  {
    version: "2.84.2",
    date: "2026-11-28",
    summary: "Opens much faster: straight onto what's on this device, then catches up with the cloud.",
    changes: [
      "Opening used to wait for three things in a row before showing anything: a sign-in check with the server, downloading your whole account copy, and sometimes uploading it back. On mobile data that was 2 to 4 seconds behind the Loading screen. Now the Calculator opens at once on the copy saved on this device, and the cloud copy is merged in a moment later (meals from your other devices appear then)",
      "A meal logged in those first seconds is kept: the merge now reads this device's copy after the cloud's, and the app only counts as signed in once the merge is done. Before, on a slow connection, a meal logged straight after opening could push this device's copy up before the cloud's was merged, and a meal logged on another device could be lost",
      "Nightscout sends, the glucose refresh and the Apple Health import wait for the sign-in to finish (a few seconds at most), so nothing goes to Nightscout without the Supabase proxy",
      "A new device, a passphrase-locked device or one with nothing logged yet still waits for the cloud as before. Nothing about doses or the maths changed"
    ]
  },
  {
    version: "2.84.1",
    date: "2026-11-28",
    summary: "A plainer, calmer look: fewer machine-made tells.",
    changes: [
      "The dose card is one solid colour: no gradient, sheen or coloured glow underneath",
      "Frosted glass is gone everywhere (cards, tab bar, switches, sheets). Everything sits on plain iOS white or dark grey, with no drop shadows under every card. Less for the phone to draw, too",
      "Wording reads like a person wrote it: \"8:00 AM, 1u:10g\" instead of \"8:00 AM · breakfast · 1u:10g\" (the bracket name only shows when it differs from the meal), \"65g carbs, 300 kcal per 100g\", \"Log 9.5 u for 52g carbs\", \"Insulin clears in about 3h22, carbs in 22m\"",
      "No more ≈ and ~ on every number: active insulin, carbs to absorb and calories are shown plainly. Estimated foods are still labelled as estimates",
      "Shorter help lines on the Calculator, no subtitles under the Insights and Settings titles, and search boxes without \"…\"",
      "Nothing about doses or the maths changed"
    ]
  },
  {
    version: "2.84.0",
    date: "2026-11-28",
    summary: "A welcome and setup guide the first time the app opens on a new device.",
    changes: [
      "A new device now opens on a welcome screen that says what the app does, then walks through setting it up: create an account or sign in, turn on two-step sign-in, your dosing, Nightscout and Apple Health, and the look. On an iPad or PC the steps are listed down the side",
      "Signing in to an existing account from the welcome skips the setup: your ratios, target, max dose, usual basal and Nightscout link come from the account, and nothing on the new device replaces them",
      "The dosing step starts empty: nothing is suggested, and it won't go on until every ratio, the target, the correction factor and the largest dose are typed. Numbers that look like a typo or the wrong unit are pointed out",
      "Your devices already in use never see it (anything signed in, logged or locked keeps it away). To look at it without changing anything, open the app with ?welcome at the end of the address: that is a preview and saves nothing"
    ]
  },
  {
    version: "2.83.9",
    date: "2026-11-27",
    summary: "Fixes from a full check-up: ratio cards and protein from extras.",
    changes: [
      "Ratio by time of day: a meal saved at a ratio with no bracket name showed an \"Unnamed\" row saying \"no meals\" and was left out of the totals. It is now counted in that row",
      "Ratio by time of day: an old bracket whose meals were all hidden by the activity filter now still shows its row, with how many meals are hidden",
      "Protein, carbs, fat and salt: a daily extra with figures but no calories (a library food with no kcal) added nothing. It now counts. An extra with 0 kcal and no breakdown is no longer listed as missing",
      "New automatic checks (thousands of random cases) for the workout filter, the ratio cards, calories, nutrients and daily carbs. No change to any dose"
    ]
  },
  {
    version: "2.83.8",
    date: "2026-11-27",
    summary: "Short rides no longer hide your meals from the ratio card.",
    changes: [
      "Ratio by time of day showed Morning, Evening and Night as \"no meals\" because the default Without activity choice left out every meal near ANY logged activity, and your short commute rides sit beside nearly every morning and evening meal. A meal now counts as near activity only if it is near a workout: moderate or hard, 30 minutes or more (pieces within 15 minutes of each other, such as a hard 23 min then a moderate 25 min from Apple Health, join into one workout). Light activity and short rides no longer count. On your last 31 days this changes Morning from 27 of 27 meals hidden to 1, and Evening from 17 of 19 to 4",
      "A row that is still empty because of the choice now says how many meals are hidden, instead of just \"no meals\"",
      "The same rule applies to the glucose cards that use this choice and to Breakfast: active vs quiet mornings"
    ]
  },
  {
    version: "2.83.7",
    date: "2026-11-27",
    summary: "One Ratio by time of day card; the activity choice moves to the top.",
    changes: [
      "Average ratio by time of day and Ideal ratio by time of day said the same thing twice, and could disagree (one counted every meal, the other left out meals near an activity). They are now one card, Ratio by time of day: each row shows the ideal ratio, then what you used on average (with its range) and how many meals were followed by a low or a correction. Both bars and the Set now tick are on one line",
      "The Meals near activity choice is no longer a card of its own. Without activity / Near activity / All meals are chips right under the 7, 14, 30 days switch, with how many meals fall in each, because the ratio and glucose cards below all use it"
    ]
  },
  {
    version: "2.83.6",
    date: "2026-11-27",
    summary: "Ideal ratio: Sport now shows, and \"was\" is spelled out.",
    changes: [
      "Ideal ratio by time of day always said \"no meals\" for Sport. The default \"Without activity\" switch leaves out every meal near a logged activity, and a Sport-ratio meal always is. Meals eaten at an activity ratio are now always included (other meals near activity are still left out, as the note says)",
      "\"was 1u:6g\" now reads \"used 1u:6g on average\": it is the average ratio you actually used for those meals in the period. The white tick is what the ratio is set to now"
    ]
  },
  {
    version: "2.83.5",
    date: "2026-11-16",
    summary: "− and + stay beside the dose number.",
    changes: [
      "− and + could drop onto their own line under the number and stay there (a moment when the screen was narrower, such as coming back to the app, decided it for good). They now go back beside the number by themselves as soon as there is room"
    ]
  },
  {
    version: "2.83.4",
    date: "2026-11-16",
    summary: "The Adjust button is gone: − and + beside the dose do it.",
    changes: [
      "Correction, Treating a Low and Eating Out now share one row (words only on a phone, so nothing gets squeezed)",
      "To add or take off insulin by hand, use − and + beside the dose number; it works exactly as before and is shown apart in the log"
    ]
  },
  {
    version: "2.83.3",
    date: "2026-11-16",
    summary: "Correction: a calmer Calculator.",
    changes: [
      "Picking Correction, Treating a low or Eating out folds the row of four buttons away, like a menu; the chip says what is on, and a tap on it shows the buttons again",
      "“Fetch from Nightscout” and “Enter dose manually” share one line",
      "The correction sum says “rounded to” only when the rounding changed the number"
    ]
  },
  {
    version: "2.83.2",
    date: "2026-11-16",
    summary: "Treating a low switches on again at a new low; an old glucose no longer drives a correction.",
    changes: [
      "The glucose in the Correction box is cleared once it is more than 30 minutes old (it was kept with the rest of an unlogged meal, so reopening the app hours later still worked out a correction from it). A note says so; fetch or type the current one",
      "Merging 4 or more meals: active insulin could be counted from the merged meal's time instead of each dose's own time (carb rounding across many meals). Fixed",
      "If you switched Treating a low off during a low and the low ended while the app was closed, the next low (say the next morning) was taken for the same one and it stayed off. Now any reading of 70 mg/dL or more after you switched it off ends that low, including readings the app only fetches later, and a switch-off lasts at most 3 hours"
    ]
  },
  {
    version: "2.83.1",
    date: "2026-11-16",
    summary: "Treating a low: a calmer Calculator.",
    changes: [
      "When Treating a low switches on by itself at a low, the Correction / Treating a low / Eating out / Adjust buttons stay folded away (tap the amber chip to see them)",
      "One line says it is carbs only, no insulin, instead of two; your usual amount shows once, under Quick add, in fewer words"
    ]
  },
  {
    version: "2.83.0",
    date: "2026-11-15",
    summary: "Merge meals: pick several logged meals and turn them into one.",
    changes: [
      "Insights > Meals: tap Select next to a day, pick the meals, then Merge",
      "The merged meal sits at the time of the first one, with all the foods (the same food added up into one row) and the insulin you took added up; nothing is recalculated",
      "Active insulin and carbs still count each dose from when you actually took it",
      "Nightscout keeps its separate entries at their real times; deleting the merged meal removes them, and Undo brings everything back",
      "Basal doses, activities and eating-out meals can't be merged; treated lows only with other treated lows"
    ]
  },
  {
    version: "2.82.3",
    date: "2026-11-15",
    summary: "Basal dose: − and + keep the keyboard up.",
    changes: [
      "Log basal insulin: the first tap on − or + no longer puts the keyboard away and drops the sheet to the bottom of the screen; the cursor stays in the dose"
    ]
  },
  {
    version: "2.82.2",
    date: "2026-11-13",
    summary: "A layout made for a mouse on your computer; iPhone and iPad stay as they are.",
    changes: [
      "On a computer with a mouse (Chrome on Windows, say) text is a notch smaller and buttons, fields and chips are tighter, so more fits on screen",
      "Point at a meal in the log to see Use again, Edit and Delete on it; click a meal's grams in the Calculator to change them, Enter to finish",
      "Things you can click light up when you point at them; Escape closes any sheet; ← and → move between days in Glucose > Day",
      "iPhone and iPad (anything with a touchscreen) keep the touch layout, even with a keyboard and trackpad attached",
      "Settings > General > Layout: Automatic, Touch or Mouse, saved on that device only"
    ]
  },
  {
    version: "2.82.1",
    date: "2026-11-11",
    summary: "Saving a food from Missing figures now shows what it did; 0 is kept.",
    changes: [
      "A 0 typed for calories, fat, protein or salt is now saved as 0 (it was saved as blank, so the food stayed on the missing list)",
      "After saving a food or recipe opened from Missing figures you come straight back to the panel, refreshed, with a line saying what was saved and what's still missing",
      "The Trends nutrients card and the calories bar update as soon as a food is saved"
    ]
  },
  {
    version: "2.82.0",
    date: "2026-11-11",
    summary: "Missing figures: one place to see what can't be counted.",
    changes: [
      "New Missing figures panel, opened from \u201cCheck missing figures\u201d on the nutrients card in Trends or in Today's calories",
      "It lists foods you've eaten in the last 30 days that lack calories, protein, fat or salt (most eaten first), recipes whose ingredients lack them or were typed in, extras without a breakdown, and logged foods no longer in your library",
      "Tap a food or recipe to open it and fill in what's on the label; tap an extra to go to Settings > Calories",
      "Library foods you haven't eaten lately are tucked under their own heading at the bottom"
    ]
  },
  {
    version: "2.81.0",
    date: "2026-11-11",
    summary: "Protein, carbs, fat and salt against a daily guide.",
    changes: [
      "Insights > Trends has a new card with your daily averages of protein, carbs, fat and salt, each marked lower, about right or higher than the guide (salt: within or above a 6 g maximum)",
      "Today's calories (tap the calories bar) shows the same for the day so far, against the whole day's guide",
      "The guide is the UK Reference Intakes on food labels, with fat and carbs scaled to the calories you need and protein from your weight (0.75 g per kg). Figures come from your library foods and recipes; eating out is estimated from its calories; extras added from your library (and the built-in olive oil and flat white) count too. Anything missing is listed. A general guide, not a diabetes plan"
    ]
  },
  {
    version: "2.80.2",
    date: "2026-11-11",
    summary: "Daily extras take far less space: one line each, tap to change.",
    changes: [
      "Settings > Calories > Daily extras: each extra is now one line with its amount, when it counts and its calories; tap it to open the editor underneath",
      "On iPad and PC the lines sit in columns (extra, a day, when, kcal) so they read like a small table",
      "Days: an extra that counts every day now shows all seven days lit (before, none lit meant every day); tap a day to leave it out",
      "Remove is inside the editor, and a vague unit like \"Unit\" is left out of the summary"
    ]
  },
  {
    version: "2.80.1",
    date: "2026-11-11",
    summary: "Treating a low switches itself off again once the low is over.",
    changes: [
      "Fixed: after switching on by itself at a low, Treating a low stayed on, so the app could open on it hours later at 145 mg/dL",
      "Now, once there is no reading under 70 mg/dL in the last 15 minutes, it switches off by itself, as long as you haven't added any carbs yet",
      "If you've already added carbs for the low, or turned it on yourself, it stays on"
    ]
  },
  {
    version: "2.80.0",
    date: "2026-11-09",
    summary: "Food searches find English or Italian names, with or without accents.",
    changes: [
      "\u201cWine\u201d now finds \u201cVino Bianco e Rosso\u201d (and \u201cbread\u201d finds Pane, \u201ccheese\u201d Mozzarella, \u201ccaffe\u201d Caff\u00e8\u2026), already while you type",
      "Works in every food search: Calculator, Browse, Library, recipe ingredients, Edit Meal and Add from your library",
      "Fixed: in Add from your library the \u201cNothing matches\u201d line was half hidden under the search box"
    ]
  },
  {
    version: "2.79.0",
    date: "2026-11-09",
    summary: "Tap the calories bar for everything counted today.",
    changes: [
      "Today's calories lists each meal with its foods and kcal (eating out shows how its figure was reached), your extras (whole, a share so far, or waiting for their meal), meals logged for later, and how today's need is worked out (resting, everyday moving, each activity)",
      "The headline gives the total counted so far and what's left, the same \u201cleft\u201d as the bar",
      "Change today's extras and See in Trends are at the bottom"
    ]
  },
  {
    version: "2.78.3",
    date: "2026-11-09",
    summary: "At a low, Treating a low now switches on by itself, so no insulin is worked out for the carbs.",
    changes: [
      "Before, the amber \u201cTreating a low\u201d chip was only an offer but looked switched on, so food added during a low still got an insulin dose",
      "Now, with a Nightscout reading under 70 mg/dL from the last 15 minutes, Treating a low is on: the dose is 0.0 and the Log button reads \u201cLog treated low\u201d. The note under the dose says whether it is on or off",
      "Switch it off by hand if you want insulin: it then stays off for that low. A reading of 70 or more ends the low, and the next low switches it on again",
      "At a high it is still only offered, now as an outline reading \u201c+ Correction\u201d, so it never looks switched on"
    ]
  },
  {
    version: "2.78.2",
    date: "2026-11-08",
    summary: "Meals logged for later count in your calories only once their time has passed.",
    changes: [
      "A meal saved with a time later today isn't added to the calories bar or Trends until then, and doesn't bring in its meal extras early. The same goes for an activity logged ahead",
      "Tap today in Trends > Calories (or look at the bar's description) to see \u201cdinner at 20:00 (700 kcal) counts from then\u201d",
      "It starts counting by itself within half a minute of its time"
    ]
  },
  {
    version: "2.78.1",
    date: "2026-11-08",
    summary: "Fix: Treating a low stays on when the app finishes signing in late, so fast carbs are never given an insulin dose.",
    changes: [
      "If sign-in finished a few seconds after the app opened, Treating a low switched on before any carbs were added was quietly dropped while its button still looked on. Adding fast carbs then offered an insulin dose (\u201cLog 1.0 u \u00b7 15g carbs\u201d)",
      "Treating a low now stays on through a late sign-in and when the app is reopened, and the Correction, Treating a low and Eating out buttons always match what will be logged"
    ]
  },
  {
    version: "2.78.0",
    date: "2026-11-08",
    summary: "Daily extras can be set to some days of the week.",
    changes: [
      "In Settings > Calories, each extra has day chips (Mo\u2013Su) under the meal chips. None picked = every day; otherwise it only counts on those days (say mozzarella on weekdays)",
      "On other days it starts at 0 in Today's extras (\u201cnot usual on Sundays\u201d); tap + if you had it anyway",
      "The line under the chips and the total say which days it counts on"
    ]
  },
  {
    version: "2.77.0",
    date: "2026-11-08",
    summary: "The Meal chip offers Treating a low or Correction when your glucose is low or high.",
    changes: [
      "With a Nightscout reading from the last 15 minutes under 70 mg/dL, the chip beside the dose reads \u201cTreating a low\u201d (in amber). One tap turns it on, with the quick-add carbs ready",
      "Over 180 mg/dL it reads \u201cCorrection\u201d. One tap turns Correction on and fills in your latest glucose from Nightscout, so the correction dose shows straight away",
      "Nothing switches on by itself, and once you have chosen a mode the chip goes back to saying what is on",
      "An older reading or one in range leaves the chip as \u201cMeal\u201d"
    ]
  },
  {
    version: "2.76.0",
    date: "2026-11-08",
    summary: "Log the calories of an eating-out meal when you know them.",
    changes: [
      "With Eating Out on, the Calculator has \u201cCalories, if you know them\u201d under the dose. Empty, it shows the estimate from the insulin (e.g. \u2248 640 estimated); typed, your figure is used instead",
      "You can add or change it later in Edit Meal; emptying it goes back to the estimate. The log shows it next to \u201cCarbs not logged\u201d",
      "A typed figure isn't increased by corrections afterwards. \u201c1,100\u201d is read as one thousand one hundred"
    ]
  },
  {
    version: "2.75.0",
    date: "2026-11-08",
    summary: "A daily extra can go with several meals, its amount split between them.",
    changes: [
      "In Settings > Calories, each extra has meal chips (Breakfast, Lunch, Dinner, Snack) instead of one choice. None picked = every day, as before",
      "With more than one meal the amount is split evenly: 2 coffees with breakfast and lunch = 1 each, so a day you only log breakfast counts 1. The line under the chips says how it's split",
      "While you build one of those meals, the calories bar adds its share; Today's extras shows how much has counted so far. Extras set to one meal in 2.74.0 keep working"
    ]
  },
  {
    version: "2.74.0",
    date: "2026-11-08",
    summary: "Daily extras can go with a meal: mozzarella with lunch counts only on days you log lunch.",
    changes: [
      "Each daily extra in Settings > Calories has \u201cCounted\u201d: Every day (as before), or with breakfast, lunch, dinner or snack",
      "A meal extra counts on a day that meal is logged with its foods (an eating-out meal doesn't bring it in: its estimate already covers what you ate)",
      "While you build that meal, the calories bar adds its extras to the +kcal. Today's extras shows \u201cwith lunch\u201d, or \u201ccounts once lunch is logged\u201d until then"
    ]
  },
  {
    version: "2.73.3",
    date: "2026-11-07",
    summary: "Meals log on iPad and computer: one tidy list instead of a jumble of cards.",
    changes: [
      "On a large screen the log is now one list, newest first, reading straight down, instead of three or four cards side by side",
      "Every row has the same columns: name, time and ratio; the foods; the dose; then carbs and kcal. Doses and carbs line up all the way down",
      "Opening a meal makes its row taller in place: no more holes beside it, and its food lines stay a readable width",
      "Food names are no longer cut short: they take a second line if they need it, and on a smaller iPad on its side they sit under the meal name",
      "iPad upright: one column of the usual cards. Phone unchanged"
    ]
  },
  {
    version: "2.73.2",
    date: "2026-11-07",
    summary: "iPad landscape and computer screens: tidier Insights and smoother resizing.",
    changes: [
      "Trends: Daily carbs and Daily insulin dose sit side by side again (the Calories card had pushed the dose chart down to a row of its own)",
      "Glucose insights: the shorter cards pair up two to a row, so the page is about a fifth shorter; the curve, the 3-hour table and the activity summary keep the full width",
      "Glucose tab: as wide as the rest of Insights, the four headline figures in one row, the daily pattern taller as it gets wider, and the band picker no longer stretched across the card",
      "Very wide screens: the six Trends figures in one row",
      "Faster: resizing the window or iPad split view redraws the charts only when the width changes, reuses the glucose readings already loaded instead of fetching them again, and leaves screens you aren't looking at alone. Phone layout unchanged"
    ]
  },
  {
    version: "2.73.1",
    date: "2026-11-07",
    summary: "Vibrant themes: three clearly different ones instead of six look-alikes.",
    changes: [
      "The Vibrant group is now Purple & Orange, Blue & Green and Indigo & Pink, each jumping across the colour wheel so they no longer look alike",
      "If you had picked one of yesterday's six, you get the closest of the new three",
      "Still readable by day (buttons and coloured text at 4.5:1, white text on the dose card at 3:1 or more) and by night (every text check passes)"
    ]
  },
  {
    version: "2.73.0",
    date: "2026-11-07",
    summary: "Six new vibrant colour themes, readable by day and by night.",
    changes: [
      "Settings > General > Color theme has a new Vibrant group: Orange & Pink, Red & Purple, Pink & Red, Indigo & Purple, Indigo & Pink and Cyan & Indigo, each built from two different Apple colours. Your current theme is unchanged",
      "By day their buttons and coloured text meet the 4.5:1 readability standard and white text on the dose card stays clearly readable; at night they get the same darker, readable dose card as the other themes",
      "The text contrast check now covers all twelve themes"
    ]
  },
  {
    version: "2.72.0",
    date: "2026-11-06",
    summary: "Extras: add something just for one day, and fix past days from Trends.",
    changes: [
      "In Today's extras, \u201c+ Add something today\u201d picks a food from your library for that day only (say a biscuit), without adding it to your usual list. \u2212 at 1 removes it",
      "In Insights > Trends > Calories, tap a day and then \u201cChange extras for \u2026\u201d to correct that day's extras if you forgot. The chart updates when you close it",
      "Back to usual clears a day's changes and one-off items together"
    ]
  },
  {
    version: "2.71.2",
    date: "2026-11-06",
    summary: "Today's extras are back.",
    changes: [
      "2.71.1 removed the per-day extras by mistake. They're restored as they were: tap the calories bar to change today's amounts",
      "Per-day changes you made before are counted again"
    ]
  },
  {
    version: "2.71.1",
    date: "2026-11-06",
    summary: "Daily extras are simple again: one usual list, added every day. (Undone by 2.71.2.)",
    changes: [
      "The per-day Today's extras sheet is gone: your usual amounts in Settings > Calories are added to every day you log a meal",
      "Tapping the calories bar opens the Calories card in Trends again",
      "Any per-day changes made since 2.66.0 no longer count. \u201c+ From your library\u201d stays",
      "This entry was missing from the list until 2.100.5: 2.71.2 undid this release and removed its note with it"
    ]
  },
  {
    version: "2.71.0",
    date: "2026-11-06",
    summary: "Add daily extras straight from your food library.",
    changes: [
      "Settings > Calories > Daily extras has a new \u201c+ From your library\u201d button. Search your foods and recipes, pick one and say how much one serving is (it suggests the amount you logged last time); the calories are filled in for you",
      "A food you log by quantity (slices, pieces) is added as one of its units",
      "The new extra starts at 1 a day and stays fully editable. Later changes in the Library don't change it"
    ]
  },
  {
    version: "2.70.0",
    date: "2026-11-06",
    summary: "Settings that decide a dose can no longer change behind your back.",
    changes: [
      "If another device changes a ratio, your target, correction factor, max dose, usual basal or the Nightscout link, this device tells you what changed the moment it syncs (for example \"Target: 165 \u2192 150 mg/dL\"), with a button to check Settings > Dosing",
      "Changes you make on this device, and settings that don't affect a dose (theme, dark mode\u2026), don't trigger it"
    ]
  },
  {
    version: "2.69.1",
    date: "2026-11-06",
    summary: "Signing in on a new device now brings in all your settings, Nightscout included, and can never reset them.",
    changes: [
      "On 6 Nov a device signing in for the first time replaced your settings in the cloud with its factory ones (ratios, target, max dose, usual basal, Nightscout link). Your real settings were put back the same afternoon",
      "Cause: a new device recorded its factory ratios for Ratio over time on its first save, which marked its default settings as \"just changed\", newer than yours",
      "Now a device that has never synced with your account always takes the account's settings when you sign in (password, then code). Meals it logged before signing in are still kept",
      "Recording a ratio for Ratio over time no longer counts as changing your settings, and a new device's factory ratios never get added to that chart"
    ]
  },
  {
    version: "2.69.0",
    date: "2026-11-05",
    summary: "Recipes now tell you when a food in them has changed in your Library, and offer to update.",
    changes: [
      "A recipe keeps its own copy of each ingredient's carbs and kcal. Until now, correcting a food in the Library left the recipes made with it on the old figures without saying so (your Banana Bread still had Farina at 90 g carbs per 100 g)",
      "Recipes that differ from your Library say so in Settings > Library > Recipes, and the recipe itself shows what changed and what it does to the whole dish, with a button to use the Library figures",
      "Editing a food's carbs or kcal asks whether to update the recipes that use it too, with Undo. Meals already logged always keep what they had",
      "Ingredients that weren't linked to a Library food (older imports, the ready-made recipes) are linked to the food of exactly the same name, so they can be checked too. Their figures don't change on their own",
      "Foods can say where their figures come from: pack label or estimate. Estimates show an Estimate badge in the Library",
      "A unit name typed as \"1 bag\" is saved as \"bag\" (it used to read \"50 1 bags\")",
      "A new device no longer starts with the old food list from the first version of the app: your library arrives with sign-in, so deleted foods can't come back"
    ]
  },
  {
    version: "2.68.0",
    date: "2026-11-05",
    summary: "\u2212 and + beside the dose: change it by hand in one tap.",
    changes: [
      "When there's a dose, \u2212 and + sit between the number and the Meal chip. Each tap changes the dose by your rounding step (0.5 u at most)",
      "+ adds on top of the calculated dose; \u2212 can also take insulin off it, never below 0. The line under the dose shows it apart (Meal 4.5 u \u2212 0.5 u less), and the Meal chip lights up",
      "The Extra button under the Meal chip is now Adjust: the same amount, with a box to type an exact figure",
      "Logged as before: an amount taken off shows in the log (4.5 meal \u2212 0.5 less) and can be changed in Edit meal (type -0.5 there to take off)",
      "On a narrow screen, or with a long dose, \u2212 and + go just under the number instead of covering it"
    ]
  },
  {
    version: "2.67.0",
    date: "2026-11-05",
    summary: "Recipes save as you go, and you can add extra insulin on top of the calculated dose.",
    changes: [
      "Recipes: every change is saved a moment after you make it, without pressing anything. The button is now Done, and closing says what was saved, with Undo",
      "A new recipe that isn't complete yet (no final weight, say) is kept on your phone as a draft, even if the app closes, and comes back when you tap + in Recipes",
      "Undo changes puts a recipe back the way it was when you opened it",
      "Calculator: a new Extra button (under the Meal chip) adds the units you choose on top of the calculated dose. The calculated part doesn't change; the line under the dose shows it apart (Meal 4.5 u + extra 1 u), and − / + step by your rounding",
      "The extra is logged with the meal and shown in the log (4.5 meal + 1 extra). You can change or remove it in Edit meal. It counts in active insulin, Nightscout and Apple Health like any insulin, and the ideal ratio counts it as insulin that meal needed",
      "Extra is off again for every new meal, and can't be used with Treating a low or Eating out"
    ]
  },
  {
    version: "2.66.0",
    date: "2026-11-05",
    summary: "Change your daily extras day by day: tap the calories bar.",
    changes: [
      "Tapping the calories bar in the Calculator opens Today's extras. Each day starts at your usual amounts; use + and \u2212 to say what you actually had (say 2 flat whites today, no oil)",
      "Changes are saved at once, for that day only, and the bar's \u201cleft\u201d updates straight away. Back to usual undoes them",
      "Trends uses each day's own amounts, and tapping a day says when its extras were changed. Your usual amounts stay in Settings > Calories"
    ]
  },
  {
    version: "2.65.1",
    date: "2026-11-04",
    summary: "An opened meal in the log shows each food's calories.",
    changes: [
      "When you open a meal, the dose, carbs and kcal move to the top right, beside the meal name",
      "The food lines then use the full width, with each food's kcal in its own column (blank when a food has no kcal on record)",
      "A closed meal looks the same as before"
    ]
  },
  {
    version: "2.65.0",
    date: "2026-11-04",
    summary: "Eating-out calories are now worked out from the insulin you took.",
    changes: [
      "Units \u00d7 that meal's ratio gives the carbs. Any corrections logged in the next 4 hours (until your next meal) are added at the same ratio. Each gram of carbs is 4 kcal, \u00d7 2 for the fat and protein in restaurant food. Your 4 Nov lunch: (14u + 3u) \u00d7 7.5 = 128 g \u2192 510 kcal \u2192 1,020 kcal",
      "Change the multiplier in Settings > Calories > Eating out, which works through your last eating-out meal as an example. The fixed figure (900 kcal) is now only for eating out with no insulin logged",
      "Tap a day in the Calories card to see the working. While you type an eating-out dose, the Calculator's calories bar shows its estimate",
      "Fixed: a correction logged while Eating Out was still switched on no longer counts as a whole extra meal"
    ]
  },
  {
    version: "2.64.6",
    date: "2026-11-03",
    summary: "A calmer dose card with a bigger dose.",
    changes: [
      "The dose number is much larger",
      "The Meal and Ratio chips are outlined instead of dark glassy pills",
      "Active insulin is plain text under a thin line, not a box inside the card",
      "The day bars are thinner and white only: soft up to your average (or allowance), solid past the mark, so they suit every theme"
    ]
  },
  {
    version: "2.64.5",
    date: "2026-11-03",
    summary: "A tidier Calculator: more of the food list on screen, and the Log button says what it will log.",
    changes: [
      "Correction, Treating a low and Eating out now sit behind one chip next to the ratio (it reads \u201cMeal\u201d, or what is on). It opens by itself when one of them is on",
      "Active insulin and carbs are a line inside the dose card instead of a separate card",
      "The carbs pill shows only once there is food, and an empty card says \u201cAdd food to see a dose\u201d",
      "The carbs and calories bars mark the average (or your allowance) once today goes past it, and the part past it turns orange",
      "The food search is full width with Browse beside it; Grams and + appear once you pick a food, with a \u201cLast time\u201d amount you can tap",
      "The Log button shows the dose and carbs it will log, e.g. \u201cLog 2.5 u \u00b7 37.5g carbs\u201d. The dose maths is unchanged"
    ]
  },
  {
    version: "2.64.4",
    date: "2026-11-03",
    summary: "With a long meal, the food search no longer hides under the keyboard.",
    changes: [
      "While you type in the food search or the amount box, a meal with two or more foods folds to one line (\u201c5 foods \u00b7 221g carbs\u201d) and the search moves up, with the matches above the keyboard",
      "It opens again when the keyboard closes, or tap the line (Show) to see the foods",
      "Picking a food from the list keeps it folded, so nothing jumps under your finger"
    ]
  },
  {
    version: "2.64.3",
    date: "2026-11-03",
    summary: "Settings reorganised: Dosing, Library, Calories, Data, General.",
    changes: [
      "Calories has its own tab next to Library, with two cards: Your details (body, everyday moving, eating out) and Daily extras",
      "Dosing now holds only insulin settings, in three groups: Meal and correction insulin, Basal insulin, Reminders",
      "Sync and Data are one Data tab: sync and account first, then backups and files. Five tabs fit on the screen again",
      "Nothing in any setting changed, only where it lives"
    ]
  },
  {
    version: "2.64.2",
    date: "2026-11-03",
    summary: "The calories bar says what's left, instead of \u201cneed\u201d.",
    changes: [
      "The right side now shows the calories left for food today (e.g. \u201c858 left\u201d), or how far over you are. It counts the meal you're building too",
      "What's left = what you need for the day, less your daily extras, less the food you've logged"
    ]
  },
  {
    version: "2.64.1",
    date: "2026-11-03",
    summary: "The calories bar now counts only the food you've logged today.",
    changes: [
      "It used to add the whole day's extras (oil, coffees, chocolate) from the first meal, so at lunch it showed 1,761 kcal when you'd logged 875",
      "Now it shows the food you've logged against what's left for food once the day's extras are set aside: today 875 kcal, need 1,733 (2,619 for the day less 886 of extras)",
      "The Trends Calories card is unchanged: full days still include the extras"
    ]
  },
  {
    version: "2.64.0",
    date: "2026-11-03",
    summary: "A slim calories bar in the dose card, under the carbs one.",
    changes: [
      "It shows today's calories so far (food logged plus your daily extras) against what you need today, which includes any activity logged today. The meal you're building adds a lighter piece with +kcal",
      "The carbs and calories bars line up. Tap the calories bar to open the Calories card in Trends",
      "It appears once your details are set in Settings > Dosing > Calories. All figures are estimates and never change a dose"
    ]
  },
  {
    version: "2.63.0",
    date: "2026-11-03",
    summary: "Eating-out meals now count towards your calories, at a figure you set.",
    changes: [
      "Settings > Dosing > Calories has \u201cEating out, assumed per meal\u201d, starting at 900 kcal. Each eating-out meal counts that much, so those days are full bars and join the averages",
      "Tap a day to see how many eating-out meals it includes at the assumed figure",
      "Empty the box to go back to leaving eating-out days out (shown as dashed outlines with ?)"
    ]
  },
  {
    version: "2.62.2",
    date: "2026-11-03",
    summary: "The Calories card now shows each day's balance at a glance.",
    changes: [
      "Each bar is what you ate minus what you needed: up (orange) when you ate more, down (teal) when you ate less, so you no longer compare bars against floating marks",
      "Averages for eaten, needed and balance sit at the top. The colours are the same in every theme, so a red theme no longer makes every day look like a warning",
      "Eating-out days (?) and today are drawn as dashed outlines, as their totals aren't complete, and stay out of the averages",
      "Shorter notes under the chart, with the method under \u201cHow it's worked out\u201d"
    ]
  },
  {
    version: "2.62.1",
    date: "2026-11-03",
    summary: "Daily extras boxes no longer stretch when you tap them.",
    changes: [
      "In Settings > Dosing > Calories, tapping a filled box in a daily extra (A day, Unit, kcal each) made it twice as tall once the clear \u00d7 appeared. It now stays the same size",
      "Each extra's kcal total now updates as you type, not only after you leave the box"
    ]
  },
  {
    version: "2.62.0",
    date: "2026-11-03",
    summary: "A Calories card in Insights > Trends: what you ate each day against what you needed.",
    changes: [
      "Each day shows the calories of the food you logged, plus your daily extras on top, against an estimate of what the day needed (the dark mark). Tap a day for the breakdown",
      "Needed = resting needs from your sex, age, height and weight (Mifflin-St Jeor) \u00d7 how much you move in a normal day + your logged activity: the Watch's own calories for Apple Health workouts, otherwise estimated from the type, minutes and intensity",
      "Daily extras are the things with no carbs you never log: olive oil and flat whites to start with, each with its own kcal, and you can add more. They count on days you logged a meal",
      "Set your details and extras in Settings > Dosing > Calories, or from the card. Days with an eating-out meal are marked ? and left out of the averages. Never used for a dose"
    ]
  },
  {
    version: "2.61.4",
    date: "2026-11-02",
    summary: "A tidier basal sheet, especially with the keyboard up after activity.",
    changes: [
      "The activity card is shorter: when it ended is the heading, what you did is one line, and Use sits beside the suggestion instead of under the buttons",
      "The dose box no longer draws a second ring around the number while you type (the same fix applies to the correction and grams boxes)",
      "With the keyboard up, the sheet now reaches the keyboard bar, so the log no longer shows through the gap"
    ]
  },
  {
    version: "2.61.3",
    date: "2026-11-02",
    summary: "The black Home Screen icon is back.",
    changes: [
      "The Home Screen icon is the orange on black again. To see it, remove Insulin Buddy from the Home Screen and add it again from Safari (iOS keeps the icon it was added with)"
    ]
  },
  {
    version: "2.61.2",
    date: "2026-11-01",
    summary: "Fixes from a full check of the app: sharper charts on iPad and desktop, easier reading at night, and tidier details.",
    changes: [
      "On an iPad or computer the Daily pattern and Glucose after meals charts were stretched, with labels twice the normal size; they are now drawn to fit, with normal-size text",
      "At night an opened \u201ci\u201d button was white on light grey, and the hint under Log Meal was dim; both are now easy to read",
      "A glucose change that rounds to zero now shows as 0, not \u22120 (Insights > Activity and glucose, Overnight)",
      "Settings > Sync and restored backups now count meals, basal doses and activities separately, instead of calling every entry a meal",
      "At the bottom of the Calculator, the last line no longer hides behind the Log Meal bar",
      "Basal doses in the log are written like meal doses (\u201c10 u\u201d); the clinic report\u2019s buttons are in the same order as the doctor report\u2019s; the Learn from my readings heading matches the other cards; the activity durations fit on one row",
      "The two report buttons have matching names: \u201cGenerate short report\u201d (the one-page summary) and \u201cGenerate full report\u201d (adds the Patterns section), and the reports carry the same names",
      "Card, sheet and setting titles now all use sentence case (\u201cTime-based ratios\u201d, \u201cColor theme\u201d, \u201cEdit meal\u201d), like most of the app already did",
      "Settings > Sync: the \u201cSend each meal as\u201d choices are shorter, so they are no longer cut off on a phone; the Nightscout entry types are named underneath",
      "New Home Screen icon: the orange on a light cream background. To get it on your iPhone, remove Insulin Buddy from the Home Screen and add it again from Safari (iOS keeps the icon it was added with)",
      "The Nightscout URL box is now as wide as the rest of the form",
      "The self-check page (diagnose.html) no longer reports a file as old or broken when it is fine"
    ]
  },
  {
    version: "2.61.1",
    date: "2026-10-30",
    summary: "The clinic report now follows dark mode on screen, like the doctor report.",
    changes: [
      "In dark mode the clinic report used to open as a bright white page; it is now black with light text, matching the doctor report and the rest of the app",
      "Saved PDFs and printouts of both reports are still dark text on a white page",
      "Charts in a PDF saved while in dark mode came out with heavy black gridlines; they now use the same light colours as on paper (the screen goes blank for a moment while the PDF is made)"
    ]
  },
  {
    version: "2.61.0",
    date: "2026-10-30",
    summary: "Usual basal doses: set your normal morning and evening basal, and logging basal starts from it.",
    changes: [
      "New in Settings > Dosing: \u201cUsual basal doses\u201d, one for the morning and one for the evening, with the daily total",
      "Logging basal now starts from your usual dose for that time of day (before, from the last dose you logged), and shows the last one alongside",
      "If you enter something different it says so, for example \u201c2u more than your usual 10u\u201d, with a link to make the new dose your usual one",
      "The \u201ccheck this dose\u201d warning for a big change now compares with your usual dose. After activity, your lower-basal rule starts from it too",
      "Leave a usual dose empty to keep starting from your last dose, as before. Insulin Buddy still never works a basal dose out itself"
    ]
  },
  {
    version: "2.60.1",
    date: "2026-10-30",
    summary: "Edit sheet tidied: the glucose unit sits inside its box like \u201cunits\u201d does, and the title says what you're editing.",
    changes: [
      "\u201cmg/dL\u201d (or mmol/L) was squeezed against the right edge of the glucose box, larger and darker than \u201cunits\u201d above it; now they match",
      "The line under the fields reads \u201cSaved as a correction of 1.0 units\u201d, with one decimal like the dose card (it said \u201c1 units\u201d)",
      "The title follows the entry: Edit Meal, Edit Correction, Edit Treated Low or Edit Eating Out",
      "\u201cCurrent glucose at the time\u201d is now \u201cGlucose at the time\u201d, and its keyboard has a decimal point"
    ]
  },
  {
    version: "2.60.0",
    date: "2026-10-30",
    summary: "Insights > Trends: new \u201cRatio over time\u201d chart, and every change to a ratio in Settings is now saved with its date.",
    changes: [
      "The chart shows the ratio each meal was dosed with, as a line per time range (Morning, Lunch\u2026) over the Trends period, from your whole log",
      "Tap a range to see just that one: it says how often it changed (for example 10 \u2192 11 \u2192 12 \u2192 13) and what it's set to now",
      "From today, changing a ratio in Settings is recorded, and shows on the chart as a dashed line, so you can see what you set against what you used",
      "Recorded changes sync between your devices. Times and colours of ranges aren't recorded, only the ratios and names"
    ]
  },
  {
    version: "2.59.1",
    date: "2026-10-30",
    summary: "Apple Health workouts: calories are no longer counted twice when Health Webhook sends the same data twice.",
    changes: [
      "This morning's 10:02 ride was shown as 78 kcal and Hard; Apple Watch says 39 kcal, which is Moderate. Health Webhook had sent the same delivery twice and both copies were added up",
      "Each calorie reading now counts once, however many times it arrives",
      "Workouts from the last two days that were doubled are corrected automatically on the next delivery (your 08:20 ride: 186 kcal becomes 93). Anything you've changed by hand is left alone"
    ]
  },
  {
    version: "2.59.0",
    date: "2026-10-29",
    summary: "Calculator: a slim bar at the bottom of the dose card shows today's carbs against your average day.",
    changes: [
      "\u201cToday 90 g\u201d on the left, \u201cavg 180 g\u201d on the right, and a thin bar that fills as the day goes on",
      "The meal you're putting together shows as \u201c+46\u201d and a lighter piece of the bar, so you can see where it takes you before logging",
      "The average is your last 14 days with meals, today left out (as in Trends). Basal and activities don't count; carbs for lows do",
      "Tap it to open Trends. It stays hidden until there's an earlier day to compare with"
    ]
  },
  {
    version: "2.58.0",
    date: "2026-10-29",
    summary: "Swap foods: change what you eat after dosing, and see how much of one food keeps the carbs matching your bolus.",
    changes: [
      "Open a meal in Insights > Meals and tap Swap foods. It shows the carbs your insulin covered",
      "Change the grams, add a food or remove one, then tap Adjust on the food that should make up the difference: it tells you how much of it to have (for example \u201cHave 32 g of Bread\u201d)",
      "If the other foods already have more carbs than the bolus covered, it says by how much, so you know to have less of them",
      "Update meal saves the new foods. Total carbs, insulin and ratio stay exactly as they were, so nothing new is sent to Nightscout; Undo puts the meal back"
    ]
  },
  {
    version: "2.57.0",
    date: "2026-10-29",
    summary: "The Now tab's insulin and carbs chart now shows both in glucose terms, so you can see which one is winning.",
    changes: [
      "\"Still on board\" replaces the old chart, which drew units of insulin and grams of carbs on two scales each stretched to fill the chart, so 4 u and 7 g looked about even",
      "Now one scale in mg/dL (or mmol/L): from now on, how far the insulin will still pull glucose down (blue), how far the carbs will still push it up (orange), and the two together (dashed)",
      "Above the chart, in words: e.g. 3.6 u insulin (about 179 mg/dL still to lower) and 5 g carbs (about 34 still to raise); below it, the net",
      "Clock times along the bottom, and it ends when both are spent instead of running hours on at 0.1 u",
      "It counts only what you logged and says so: real glucose usually moves less, and Next 2 hours below shows what usually happens. Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.56.4",
    date: "2026-10-28",
    summary: "Night mode: the glucose reading on the dose card is readable again when it's high or low.",
    changes: [
      "Above range it shows dark text on yellow, below range red text on white, in every theme (before, at night, the yellow and white were hidden and the dark text sat almost invisibly on the card)",
      "In range and in day mode it looks the same as before"
    ]
  },
  {
    version: "2.56.3",
    date: "2026-10-28",
    summary: "Glucose > Day opens at once instead of showing \u201cLoading\u2026\u201d.",
    changes: [
      "Today is drawn straight away from the readings the app already keeps on the phone, then quietly topped up",
      "Other days load only that day's readings (one request) instead of a whole week in several pieces",
      "When you move to another day the date changes at once, and a day you've just looked at comes back instantly"
    ]
  },
  {
    version: "2.56.2",
    date: "2026-10-28",
    summary: "Switching between Calculator, Insights and Settings, or between their tabs, now opens at the top.",
    changes: [
      "Before, the new screen opened as far down as you were on the one you left (from halfway down Settings, Insights opened halfway down)",
      "The same for the tabs inside Insights (Meals, Trends, Glucose) and Settings (Dosing, Library, Sync, Data, General)",
      "Reopening the app still brings you back to where you were on the screen you left"
    ]
  },
  {
    version: "2.56.1",
    date: "2026-10-28",
    summary: "Basal after activity: a workout Apple Health splits into pieces now counts as one.",
    changes: [
      "Moderate and hard activities less than 15 minutes apart are added together as one workout, so a hard 25 min followed by a moderate 26 min counts as 51 min (before, each piece was checked on its own and was under your 30-minute minimum)",
      "The basal sheet names every piece and the total, for example \u201cOther \u00b7 25 min \u00b7 Hard, then Gym / weights \u00b7 26 min \u00b7 Moderate (51 min in all)\u201d",
      "The workout counts if any part of it falls in your look-back time before the dose; the same session logged twice (typed and imported) isn't counted twice",
      "Light activity still doesn't count. Meal doses are calculated exactly as before"
    ]
  },
  {
    version: "2.56.0",
    date: "2026-10-28",
    summary: "When you log basal after exercise, Insulin Buddy can suggest your own reduced dose.",
    changes: [
      "New in Settings > Dosing: \u201cSuggest less basal after activity\u201d. Off until you turn it on and set the percentage (1\u201350%), the shortest activity that counts (30 min to start with) and how far back to look (60 min to start with)",
      "When you log basal, a moderate or hard activity that lasted at least that long and was going on in that time before the dose shows a note in the basal sheet, with your dose less your percentage, rounded to your dose step",
      "Nothing changes unless you tap \u201cUse\u201d, and Undo puts your dose back. Light activity is ignored, and so is anything you log after the dose",
      "Workouts imported from Apple Health count too (their intensity is estimated from calories); the sheet checks for new ones when it opens",
      "Editing a dose already logged shows no suggestion. Meal doses are calculated exactly as before"
    ]
  },
  {
    version: "2.55.0",
    date: "2026-10-28",
    summary: "The Now tab's glucose projection is replaced by \"Next 2 hours\": a likely range built from what your own glucose did at similar moments.",
    changes: [
      "The old projected line worked glucose out from insulin and carbs. Tested on your last 30 days, it was further off than simply assuming no change (about 45 mg/dL wrong at 2 hours) and often showed lows or highs that didn't come",
      "The new chart looks for the 40 past moments most like now (similar glucose, trend, insulin and carbs still active) where you didn't eat or dose again, and shows what your glucose did next: a dashed middle line and a shaded range where 8 in 10 of them stayed",
      "On the same 30 days it was about 24 mg/dL off at 2 hours, closer than both, and its range held the real value about 4 times in 5",
      "Below the chart: where you'll usually be in 2 hours, a warning if similar moments dipped below 70, and how often the range was right on your own last 14 days",
      "It needs about two weeks of stored readings (Cloud Sync) and is never dosing advice. Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.54.0",
    date: "2026-10-28",
    summary: "Two-step sign-in, and a button to sign out your other devices (Settings > Sync > Sign-in security).",
    changes: [
      "Two-step sign-in (optional): turn it on and signing in also needs a 6-digit code from an authenticator app, such as the iPhone's Passwords app or Google Authenticator, so your password alone is no longer enough",
      "The database itself enforces it: once it's on, a sign-in that hasn't given the code can't read or change any of your data",
      "Devices already signed in ask for the code once, before they load anything; after that they stay signed in as before",
      "Sign out other devices: signs out every other phone, tablet and browser using your account, while this one stays signed in",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.53.2",
    date: "2026-10-28",
    summary: "Tidy-up: the app no longer looks for the two old Nightscout functions you deleted from Supabase.",
    changes: [
      "Nightscout reads and writes go through the Supabase proxy, as they already did",
      "If the proxy were ever missing, the app now goes straight to Nightscout instead of trying the old functions first",
      "Nothing changes in what you see; doses are calculated exactly as before"
    ]
  },
  {
    version: "2.53.1",
    date: "2026-10-28",
    summary: "Glucose charts and statistics use your live readings, not a second, smoother copy that was mixed in.",
    changes: [
      "Nightscout (Gluroo) also sends a later copy of your sensor readings, every 5 minutes and without a trend arrow. It was being mixed in with the live readings, so lines zig-zagged and some real lows were averaged away",
      "Charts, time in range, lows and every Insights figure now use the live readings; the copy is used only to fill gaps where no live reading exists (for example a missed hour)",
      "Nothing is deleted: every reading is still stored, so this can be changed later",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.53.0",
    date: "2026-10-28",
    summary: "The Calculator's food list puts what you usually eat at this time of day first.",
    changes: [
      "Foods and recipes are ordered by how many of your meals in the current time range (Morning, Lunch… from your ratio settings) included them, then by how often you use them overall",
      "Pick a range by hand on the ratio pill and the list follows that range; back on automatic it follows the clock, and re-orders by itself when a new range begins",
      "A line above the list says which range it is ordered for, for example \u201cMost eaten in Morning (06:00\u201311:00) first\u201d",
      "The counts beside each food still show your total uses",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.52.7",
    date: "2026-10-27",
    summary: "Your theme colours are back as they were by day; at night they are the same colours, darker.",
    changes: [
      "By day every theme shows its original colours again, exactly as before 2.52.6 (the dose card, buttons, tabs and links)",
      "At night the app no longer swaps to Apple's brighter night colours, which made the dose card hard to read. It uses your day colours made darker for the dose card and buttons, so white text reads, and only a little lighter where the colour is text on the black background",
      "At night the pills on the dose card sit on a slightly darker band and its labels are solid white. By day the card looks as it always did",
      "The other readability fixes from 2.52.6 stay (Library tags, GI tags at night, ratio timeline labels, Edit Meal)",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.52.6",
    date: "2026-10-27",
    summary: "Everything is readable in every theme, day and night.",
    changes: [
      "The dose card was hard to read in several themes, worst at night (the yellow, green and cyan themes had white text at about 1.5:1). Its colours are now deeper versions of your theme, worked out so all its text passes the accessibility standard (WCAG AA), a bit deeper at night for less glare. The yellow theme becomes a warm amber: bright yellow can't carry white text",
      "The pills on the card (carbs, glucose, Correction, Treating a Low, Eating Out, ratio) sit on a slightly darker band instead of a white wash, and the labels on the card are solid white",
      "Buttons filled with the theme colour (Log Meal, Save, selected chips, dose badges) use black text at night, where the theme colours are bright",
      "Theme-coloured text (tabs, Browse, links, figures) is a touch deeper in the blue, purple, green and teal themes so it reads on white",
      "Also fixed: the GI tag and the red delete button at night, the green carbs figures, the food category tags and usage counts in the Library, the selected meal type in Edit Meal, and the names on the ratio timeline (now black or white, whichever suits the colour)",
      "A new automatic check measures every piece of text on 12 screens in all 6 themes, day and night (7,026 checks), so this stays readable. Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.52.5",
    date: "2026-10-27",
    summary: "Recipes in the food list show how many times you've used them.",
    changes: [
      "In the Calculator's food list a recipe used to show only \u201cRecipe\u201d where foods show how often they were used. It now shows its count too (for example 34\u00d7), next to a small bowl, in your theme's second colour so recipes still stand out from foods",
      "A recipe you haven't used yet shows just the bowl. The badge is no wider than a food's, so names have a little more room than before",
      "Logging a recipe adds one to its count, as it always did. Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.52.4",
    date: "2026-10-27",
    summary: "Second stress test: re-saving a meal in Edit Meal no longer changes its dose.",
    changes: [
      "Fixed: a meal logged in the Calculator could get a different dose when opened in Edit Meal and saved without changes. The Calculator works the dose out from the exact carbs (for example 22.49 g) while Edit Meal used the total rounded to 0.1 g (22.5 g); on a rounding boundary that is 2.0 u against 2.5 u. Edit Meal now uses the same exact carbs, so it shows and saves the dose you logged",
      "Checked with a second round of random tests and found correct: meal totals, kcal and GI from their foods, recipe totals, what is sent to Nightscout (in both formats; basal and activity never carry insulin), what goes to Apple Health, cloud sync between devices (nothing lost, deletions kept, same result in either order, restored backups stick), the Apple Health workout import and glucose readings from Nightscout",
      "The first round's checks were run again on new data, 100,000 dose cases, with no new problems",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.52.3",
    date: "2026-10-27",
    summary: "A full stress test of every calculation and statistic, with the problems it found fixed.",
    changes: [
      "Every dose calculation was run through tens of thousands of random cases (all rounding steps, maximum doses, units, corrections, reductions, active insulin, Eating Out). The dose is never negative, never over your maximum, its parts always add up, more carbs or higher glucose never gives less insulin, mg/dL and mmol/L agree, and editing a meal gives back the same dose",
      "Fixed: a glucose typed with a decimal comma (7,5 mmol/L) could be read as 7 by the dose maths. It is now read as 7.5 everywhere: the dose, the explanation, the reading saved with the meal and Edit Meal",
      "Fixed: a reading with a broken value counted as in range in the Glucose statistics, lifting time in range and blanking the average. Broken readings are now ignored, as everywhere else",
      "Fixed: readings with decimals (like 69.5 or 180.4 mg/dL) fell into no band of the Time in Range breakdown, so the bands didn't add up to 100%",
      "Fixed: an amount that rounds to 0 g (0,01) was accepted as 0 g. It is now refused like 0, and more than 5 kg or more than 100 pieces asks you to check the number",
      "Basal units, the correction dose in Edit Meal, item grams and the maximum dose setting now read a decimal comma the same way as the calculator",
      "Checked and unchanged: insulin and carbs on board, the insulin curve for every setting allowed, projections, expected vs observed, learned absorption, trends, ratios, the ideal ratio (against an independent re-calculation), activity statistics and the Day view (including the clock-change day). Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.52.2",
    date: "2026-10-27",
    summary: "Reopening the app brings you back to the same tab and place, not half way down Meals.",
    changes: [
      "The app remembered which screen you were on and how far down, but not the tab inside it. Leaving from Insights > Trends (or Glucose) reopened on Meals scrolled to where Trends had been, and Settings reopened on Dosing in the same way",
      "Now it reopens on the same tab (Meals, Trends or Glucose, with the same period and view; or Dosing, Library, Sync, Data or General) at the same place",
      "Each tab keeps its own position, so going back to Meals from Trends doesn't move you",
      "On Trends and Glucose it waits for the graphs to load before scrolling, and stops at once if you start scrolling yourself",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.52.1",
    date: "2026-10-27",
    summary: "The ideal ratio now counts corrections as well as lows.",
    changes: [
      "Insights > Trends \u201cIdeal ratio by time of day\u201d used to count only the carbs eaten to treat a low after a meal. It now also counts correction insulin given after a meal (on its own, or added to the next meal because you were high): the meal needed that much more insulin",
      "A low treated after a follow-up correction now still counts for the meal (before, it was left out)",
      "Worked out as the meal's carbs plus the low-treatment carbs, divided by the meal's insulin from the ratio plus the correction insulin, within the 2, 3 or 4 hours you choose. A meal's own mealtime correction is left out: that was for the glucose before eating",
      "Each bracket says how many of its meals were followed by a low or a correction, and the caption gives the totals. The doctor's report uses the same figure",
      "This describes what happened and never changes a ratio. Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.52.0",
    date: "2026-10-26",
    summary: "Swipe sideways in the Day view to move between days.",
    changes: [
      "In Insights > Glucose > Day, swipe right for the day before and left for the day after; the chart follows your finger and the new day slides in",
      "A quick flick or a drag past a quarter of the screen changes day; a small or mostly up-and-down move just scrolls. You can't swipe past today",
      "On a PC, the left and right arrow keys do the same. The arrows at the top still work",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.51.0",
    date: "2026-10-26",
    summary: "New Day view: one day's glucose with your meals, insulin, basal and activity on top.",
    changes: [
      "Insights > Glucose has a new \u201cDay\u201d view: the day's glucose line with an icon above it for every meal, correction, treated low, basal dose and activity, each with a faint line down to the glucose at that moment; an activity is also shaded for as long as it lasted",
      "Arrows move a day at a time (back up to 90 days), and \u201cToday\u201d jumps back",
      "Above the chart: time in range, average (with the day's lowest and highest), carbs and bolus insulin, activity minutes and basal",
      "Below it, \u201cLogged this day\u201d lists everything in order with its details and the glucose at the time; tapping an icon on the chart picks out its row",
      "The chart fits the screen width, so it stays readable on iPhone, iPad and PC. Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.50.0",
    date: "2026-10-26",
    summary: "Insights now take your activity into account.",
    changes: [
      "Exercise lowers glucose for hours, so a meal eaten from 2 h before to 4 h after a logged activity ends lower and makes its ratio look stronger than it is. Insights > Trends has a new \u201cMeals near activity\u201d switch: Without activity (the default), Near activity or All meals. It decides which meals the ideal ratio and the glucose insights use, and each says how many meals it left out",
      "New \u201cActivity summary\u201d card: minutes a week, active days, time per activity, and glucose on active days vs rest days (time in range, lows, average) including the night after",
      "New \u201cBreakfast: active vs quiet mornings\u201d card: your breakfasts with a ride or other activity nearby compared with those without (glucose 3 h after, the rise, the lowest, lows, and the ratio used), to see how different your quiet-morning ratio may need to be",
      "These describe what happened; they never change a ratio or a dose. Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.49.1",
    date: "2026-10-26",
    summary: "Workouts from Apple Health now get their intensity even when the calories arrive separately.",
    changes: [
      "Health Webhook sends new data in pieces, so the calories burned during a workout can arrive before or after the workout itself. Insulin Buddy now looks for them across the last 2 days of deliveries, instead of only the one the workout came in",
      "A workout added as \u201cintensity not known\u201d is filled in automatically when its calories turn up, unless you've already edited it",
      "Deliveries are kept for 2 days (they were deleted as soon as they were read) and then tidied away",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.49.0",
    date: "2026-10-26",
    summary: "Workouts from Apple Health now appear in your log as activities, automatically.",
    changes: [
      "Workouts your iPhone or Watch records (rides, walks, runs, gym\u2026) arrive through the Health Webhook app and are added to Insights > Meals as activities, with their type, start time and minutes",
      "How hard it was is estimated from the calories burned (it says \u201cintensity estimated\u201d in the note); you can change it like any activity",
      "Each workout is added once: one already in the log, or one you deleted, is never added again, on any of your devices",
      "A message with Undo appears when workouts are added; Settings > Sync > System Status shows when Apple Health was last checked, and Refresh checks now",
      "Imported workouts are not sent to Nightscout/Gluroo, which already reads them from Apple Health",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.48.0",
    date: "2026-10-25",
    summary: "You can now log physical activity: what you did, how long and how hard.",
    changes: [
      "Insights > Meals has a new \u201c+ Activity\u201d button next to \u201c+ Basal\u201d: pick the activity (walk, run, cycling, gym, HIIT, swimming, team sport, yoga or your own), the minutes, how hard it was and when it started, with an optional note (e.g. \u201cbefore breakfast, cut the lunch dose\u201d)",
      "Picking an activity starts from how long and how hard it was last time; the start time follows the duration (now minus the minutes) until you change it",
      "Activities appear in the log with the meals and can be edited, deleted (with Undo), swiped and searched; opening one shows your glucose at the start and end and the lowest reading up to 6 hours after",
      "Insights > Trends has a new \u201cActivity and glucose\u201d card: for each activity, how much glucose changed on average from start to end, the lowest reading afterwards and how many went low, split by intensity",
      "Activities sync to the cloud and go to Nightscout/Gluroo as a plain note. They are never counted as a meal and never change a dose, active insulin or any figure",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.47.1",
    date: "2026-10-25",
    summary: "The \u201cInsulin dose\u201d label on the calculator is bigger.",
    changes: [
      "The \u201cInsulin dose\u201d heading at the top left of the dose card is larger (about 15px on a phone instead of 11px), so it reads as the card's title rather than smaller than the pills beside it",
      "It still fits on one line with the glucose and carbs pills, down to the smallest iPhone; nothing else on the card moved",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.47.0",
    date: "2026-10-25",
    summary: "Glucose charts now have numbers up the side.",
    changes: [
      "The daily pattern, the glucose graph and Observed vs expected show a value scale up the left (50, 100, 150… mg/dL, or 6, 8, 12… mmol/L) with faint lines across, so you can read a point without guessing between 70 and 180",
      "The 70 and 180 lines and labels stay as they were; a number that would sit on top of them is left out",
      "The daily pattern's hours are labelled every 6 hours, so they no longer run into each other on a phone (\u201c12 AM3 AM\u201d)",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.46.1",
    date: "2026-10-25",
    summary: "The clear X works again on iPhone and iPad, in every field.",
    changes: [
      "Tapping the X in a field now clears it on iPhone and iPad. Before, the tap was swallowed and nothing happened (it only worked with a mouse)",
      "The Library search and the Nightscout address now get an X too. Showing the X made those two boxes a little wider, so a safety check switched it off for them",
      "The X now empties the insulin action and carb timing boxes properly, so you can type a new number. Leave one empty and your saved value comes back",
      "All 28 fields with an X were tested with real touch taps and mouse clicks, along with the food search's own X, the remove X on meal items and the close X on sheets",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.46.0",
    date: "2026-10-25",
    summary: "Foods logged by quantity get one-tap portions: 1, 1/2, 1/3, 1/4, 1/6, 1/8.",
    changes: [
      "Pick a food logged by quantity and the same portion buttons as recipes appear under the box: 1 whole unit, then 1/2, 1/3, 1/4, 1/6 and 1/8",
      "You can also type 1/2, ½, 1 1/2 or 1,5. The line under the box shows what it works out to (\u201c1/2 slice = 60 g · 15 g carbs\u201d) before you add it",
      "The log keeps the fraction: an opened meal and \u201cLast time you had this\u201d say 1/3 slice, not 0.3 slice",
      "The food list and Browse now show a quantity food's carbs per unit. They showed the per-100 g figure next to \u201c/slice\u201d, which could read as per slice",
      "Changing an amount by hand in Edit Meal now drops the old portion label",
      "Doses are calculated exactly as before: the quantity becomes grams (quantity \u00d7 weight per unit) and goes through the same calculation"
    ]
  },
  {
    version: "2.45.4",
    date: "2026-10-25",
    summary: "Every field checked: activity ratios and the insulin and carb timing boxes fixed.",
    changes: [
      "Activity ratios (Sport, Stress…) now edit in place like the time ranges: renaming no longer redraws the list under you, and a zero or negative ratio is never saved",
      "Clearing an insulin action or carb absorption box and leaving it now keeps your saved value. It used to put back the factory default (a 300-minute DIA became 360) and switch the preset to Custom",
      "Every editable field on every screen, panel and sheet is now tested the same way on phone, tablet and computer widths",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.45.3",
    date: "2026-10-25",
    summary: "Editing the times of a ratio range no longer breaks the time picker.",
    changes: [
      "Changing a range's start or end time keeps the time wheel open and working: the row no longer redraws under your finger",
      "A cleared or half-typed time is never saved; leaving the field puts the last good time back (an empty time used to stop the range from ever applying)",
      "A new range opens ready to edit, and ranges you have open stay open while you change days or times",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.45.2",
    date: "2026-10-25",
    summary: "Use again is now behind the swipe, next to Edit and Delete.",
    changes: [
      "Swipe a meal left to see Use again (green), Edit and Delete",
      "On iPhone and iPad an opened meal no longer repeats the Use Again / Edit / Delete buttons at the bottom. On a computer, where you can't swipe, they stay",
      "Basal doses still swipe to Edit and Delete only",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.45.1",
    date: "2026-10-25",
    summary: "Opened meals are readable again: food names no longer squash to one letter per line.",
    changes: [
      "In an opened meal, 2.45.0 could squeeze a food's name down to one letter per line. Each name now keeps a proper width; when the amount and carbs don't fit beside it they move to the line below, on the right, and always stay together",
      "A meal's carbs and kcal sit on two lines on every screen, so the time, ratio and buttons stay on one line even with a big carb total",
      "Amounts below 1 are no longer plural: 0.1 Intera, not 0.1 Interas",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.45.0",
    date: "2026-10-25",
    summary: "A Whole button for recipes, and every number now says what it is.",
    changes: [
      "Recipes: a Whole button joins 1/2, 1/3, 1/4, 1/6 and 1/8 under the Grams box (you can also type \"whole\"). It adds the whole dish",
      "Carb ratios read 1u:10g (1 unit per 10 g of carbs) everywhere, instead of a bare 1:10",
      "Carb amounts say \"carbs\": the current meal, your logged meals and their foods, the food lists and By meal",
      "Foods in the Library show their figures as per 100 g",
      "Charts label their units: g and u on the daily carbs and insulin charts, and mg/dL (or mmol/L) on the glucose charts",
      "Glucose figures in Insights, Statistics and the target-range labels show mg/dL (or mmol/L), as does the correction working on the Calculator",
      "On iPad and PC, a meal card's carbs and kcal sit on two lines, so the time and ratio stay on one",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.44.4",
    date: "2026-10-25",
    summary: "The ready-made recipes work again, and the Library shows each recipe's whole-dish carbs.",
    changes: [
      "On a new device or after a reset, the three ready-made recipes (cheeseburger, pad thai, Where Pancakes Are) were saved in a format the app couldn't read: no totals, and they couldn't be used in the Calculator. They're now repaired automatically, keeping the same amounts",
      "Recipes in the Library now show the carbs for the whole dish first, then per 100 g. Before, only the per-100 g figure showed, without saying so, which made a plate of pancakes look almost carb-free",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.44.3",
    date: "2026-10-25",
    summary: "The bin button on the dose card is gone; Clear All now shows whenever there's anything to clear.",
    changes: [
      "The dose card's top row is just your glucose reading and the carbs, without the bin button",
      "Clear All at the bottom does the same job, and now appears whenever the calculator has something in it: food with no insulin, Correction or Eating Out switched on, or a typed glucose count, not only when there's a dose to log",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.44.2",
    date: "2026-10-25",
    summary: "Your glucose reading on the dose card moves next to the carbs and shows its unit, so it can't be mistaken for the dose.",
    changes: [
      "The live glucose reading sat right after \"Insulin dose\", so 123 looked like the answer. It now sits on the right with the carbs, as 123 mg/dL → (or mmol/L)",
      "It's the same size as the carbs pill: same height, text size and weight. Low and high readings keep their white and yellow colours, and tapping it still opens the glucose details",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.44.1",
    date: "2026-10-25",
    summary: "The reset button on the dose card moves next to the carbs, so it's easier to tap without hitting Ratio.",
    changes: [
      "The bin button now sits just before the carbs figure instead of right above the Ratio pill. It was so close that a tap near its edge could open the ratio picker instead; now its whole touch area is clear",
      "It's round and the same height as the pills beside it, and the carbs figure lines up above the Ratio pill",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.44.0",
    date: "2026-10-25",
    summary: "Follows Apple's accessibility guidelines: your iPhone's text size, Increase Contrast and bigger touch areas, with the same look.",
    changes: [
      "Text now follows your iPhone's text size (Settings > Display & Brightness > Text Size). At the normal size the app looks exactly as before; bigger sizes grow the text up to 140% without moving the spacing",
      "Increase Contrast (Settings > Accessibility > Display & Text Size) makes grey text and lines darker in light mode and brighter in dark mode",
      "Small buttons keep their size but now react to a tap anywhere in Apple's 44-point area: the remove X on a meal row, the dashed Add buttons, the switches and the background circles join the pills and icons that already did",
      "Section headings are in normal case (Current meal, Add food item, dates in Insights) like Apple's own apps, and the smallest labels are now Apple's minimum 11 points",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.43.0",
    date: "2026-10-25",
    summary: "Six clearly different colour themes, and ratio colours that are easy to tell apart.",
    changes: [
      "New themes, each starting from a different Apple colour: Red & Orange, Orange & Yellow, Green & Mint, Teal & Cyan, Blue & Indigo (still the default) and Purple & Pink. Your current theme moves to the closest one",
      "Ratio colours are now orange, green, purple, blue, pink and brown, so the bar under Time-Based Ratios no longer has look-alike neighbours. Ratios using the old preset colours switch over by themselves; custom colours are left alone",
      "Doses are calculated exactly as before: only colours changed"
    ]
  },
  {
    version: "2.42.0",
    date: "2026-10-25",
    summary: "New look: Apple's iOS colours throughout, with five new themes and a true-black dark mode.",
    changes: [
      "Backgrounds, cards and text now use Apple's iOS greys: a light grey page with white cards, and in dark mode a pure black page with dark grey cards",
      "Five new themes made from Apple's system colours: Blue & Indigo (the default), Indigo & Purple, Purple & Pink, Blue & Teal and Indigo & Cyan. Each one switches to Apple's brighter dark-mode shades at night",
      "Your old theme moves to the closest new one automatically. There are no green or orange themes any more, because those colours mean in range and high",
      "Low, in range and high use Apple's red, green and orange; carbs and warnings use Apple's higher-contrast shades in light mode so small text stays easy to read",
      "Meal icons and the ratio colours use Apple's colours too; ratios you set up with the old preset colours switch over by themselves (custom colours are left alone)",
      "Doses are calculated exactly as before: only colours changed"
    ]
  },
  {
    version: "2.41.0",
    date: "2026-10-24",
    summary: "Add a recipe as a portion of the dish: tap 1/8 or type 1/3, or use slices, instead of weighing it.",
    changes: [
      "When you pick a recipe on the Calculator, quick buttons appear under the Grams box: 1/2, 1/3, 1/4, 1/6 and 1/8. Tap one, or type a fraction like 2/3 in the box, and a line shows what it works out to (for example 1/8 of the dish (614 g) = 76.8 g · 20 g carbs) before you add it",
      "Slices: give a recipe its number of slices (Settings > Library > edit the recipe > Slices) and 1 slice and 2 slices join the buttons; you can also type 1,5 slices",
      "A portion uses this batch's cooked weight if you enter one, otherwise the recipe's saved weight. A fraction of the dish is always that fraction of its carbs",
      "The meal row and Last time you had this show the portion (1/8 · 77 g). The log stores ordinary grams and carbs, so trends, Nightscout and Apple Health are unchanged",
      "Plain grams still work, now with a decimal comma too (87,5). Fractions and slices are only for recipes, and impossible ones (1/0, 9/8, more slices than the dish) are refused with a reason",
      "Doses are calculated exactly as before, from the grams the portion works out to"
    ]
  },
  {
    version: "2.40.10",
    date: "2026-10-24",
    summary: "The Undo bar is back to its proper look and animation, and every animation in the app is now tested.",
    changes: [
      "Fixed: since 2.35.1 a stray character in the stylesheet made the browser drop the Undo bar's whole style. It showed as plain text in the page instead of a floating pill above the tab bar, and never slid in. It now floats, slides up, and shows its countdown line again",
      "The Undo word on the bar is easier to read in light mode",
      "A new check walks the stylesheet so a stray bracket can never silently drop a style again",
      "A new test plays every animation and effect (opening screen, Log button pulse, row swipes, Undo bar and its countdown, switches, chart highlights, sheets, glass) and checks each one runs, stops, and stays still when Reduce motion is on",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.40.9",
    date: "2026-10-23",
    summary: "Gram boxes in the recipe editor stay put while you type, and show three-digit amounts in full.",
    changes: [
      "Tapping an ingredient's grams in the recipe editor made the box jump to the left, put a second X over the row's remove button, and cut off amounts like 300. The small amount boxes inside a row (recipe ingredients, Edit Meal items, ratios) no longer get the clear X: they already sit next to their own remove button",
      "The clear X can no longer move or resize any box: if it ever would, it simply isn't shown on that box",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.40.8",
    date: "2026-10-23",
    summary: "The recipe and food editors read amounts correctly, and adding an ingredient is simpler.",
    changes: [
      "Fixed: a comma in an amount was ignored, so 87,5 g became 875 g, a final weight of 614,5 became 6145, and 12,5 g carbs per 100 g became 125. Every amount in the recipe and food editors now reads 87,5 as 87.5, the same as the calculator. Anything that isn't a number is refused with a message instead of being saved as something else",
      "Type a food name and tap + (or press Enter): it is added without having to tap the suggestion, as long as only one food matches. If it can't be added, a line under the search says why",
      "The suggestion list closes when you move to another box, and after adding an ingredient the cursor goes back to the search, ready for the next one",
      "All amount boxes open the number keyboard",
      "Doses are unchanged; recipes and foods saved with a mis-read amount keep their saved value until you edit them"
    ]
  },
  {
    version: "2.40.7",
    date: "2026-10-23",
    summary: "Security fixes: a shared food or recipe file can no longer run code in the app, and the app now refuses any script that isn't its own.",
    changes: [
      "Fixed: a crafted recipe file could run code in the app when you opened the Recipes list (ingredient names were shown as page markup). Names from files are now always shown as plain text",
      "Imported foods and recipes always get the app's own ids, and a backup with odd characters in an id is refused, so nothing in a file can slip markup into the page",
      "The app now runs under a strict Content Security Policy: only its own script files can run. Even if something ever slipped through, the browser would refuse to run it",
      "Messages and questions (import results, Delete everything, new activity name) now use the app's own dialogs instead of the browser's pop-ups",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.40.6",
    date: "2026-10-23",
    summary: "A tidier top of the General settings: colour themes, background and the appearance switches.",
    changes: [
      "Color Theme explains what the two colours do: the first for buttons, switches and charts, the second where the dose card fades to",
      "Background: the first circle is now Theme default, ticked whenever you haven't picked a colour, instead of a separate Reset button. The circles are a little smaller, the chosen one has a ring in your theme colour, and they have a clearer edge in light mode",
      "Pattern has a proper heading, the size switch matches the other quiet switches, the cards are more compact, and the note under them is shorter",
      "Match System Appearance, Dark Mode and Recently Logged are evenly spaced, each note tucked under its own switch",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.40.5",
    date: "2026-10-23",
    summary: "Theme cards show the two colours each theme really uses, and the ratio list keeps every row on one line.",
    changes: [
      "Each colour theme card now shows two colours: colour 1 (buttons, switches, charts) and colour 2 (where the dose card fades to). The third colour was only used on the Undo button, which now uses colour 1 like everything else",
      "The card colours now come from the theme itself, so they always match. Before, they were slightly different shades",
      "In the ratio list (tap the Ratio pill), every row is on one line. A range limited to certain days shows its days first, then its time, and shortens with \u2026 if it runs out of room",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.40.4",
    date: "2026-10-22",
    summary: "Swiping a log row is more precise, and the date and time box fits the screen on iPhone.",
    changes: [
      "Swipe to Edit / Delete follows your thumb: a slightly diagonal swipe now counts (it was often taken for a scroll and did nothing), and the row no longer jumps when the swipe starts",
      "A quick short flick opens or closes a row; a slow drag opens once it is 40% of the way. Before, only a drag past halfway counted",
      "Dragging past the buttons slows down gently instead of stopping dead",
      "Edit and Delete respond straight after the swipe that reveals them (a tap in the first moment used to be ignored)",
      "The Logged time box on Edit Meal (and the basal time) no longer runs off the right edge on iPhone; it lines up with the boxes below it",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.40.3",
    date: "2026-10-22",
    summary: "You can now edit an Eating out entry: change its date and time, the insulin you took, or the meal type.",
    changes: [
      "Editing an Eating out entry used to stop with \"A meal needs at least one item\", so a new date or time could never be saved. It now opens as Eating out, with the time, the insulin you took and the meal type",
      "Your dose is kept exactly as entered. It is never recalculated from the 0 g of carbs on the entry (which would have set it to zero)",
      "Corrections can have their time changed too: the Logged time box now shows for every kind of entry",
      "Tidier Edit screen: the four entry types fit on one line, the time box is full width, and the meal-type buttons no longer show as white blocks in dark mode",
      "Doses are calculated exactly as before"
    ]
  },
  {
    version: "2.40.2",
    date: "2026-10-22",
    summary: "The Grams number stays centred while you type.",
    changes: [
      "On the Calculator, the number in the Grams box jumped to the left when the clear X appeared. It now stays in the middle of the box, with the X beside it",
      "The Grams box is a little wider so amounts up to four digits fit comfortably next to the X",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.40.1",
    date: "2026-10-22",
    summary: "The Log Meal button no longer sits on top of the tab bar on iPhone.",
    changes: [
      "On the iPhone home-screen app the Log Meal to History bar could overlap the Calculator / Insights / Settings tabs. The phone adds its home-indicator space after the app starts, which made the tab bar taller, but the Log bar kept its old position. It now moves whenever the tab bar changes size",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.40.0",
    date: "2026-10-22",
    summary: "Every text box gets a clear X, nothing opens pre-selected, and the rest of the app is tidied to match the Calculator.",
    changes: [
      "While you type in any text or number box, a small X sits at its right-hand end. Tap it to empty the box; the keyboard stays up. It disappears when you leave the box",
      "Nothing opens with its text already selected: the Log basal box shows last time's dose with the cursor after it, and editing a meal's grams does the same. Typing no longer wipes the number by surprise",
      "Every box looks the same when you're in it: an accent-coloured border with a soft glow (some had a double ring, others only changed colour)",
      "Date-range and sub-view switches (7 / 14 / 30 days, Daily Pattern, Foods / Recipes, the Browse tabs) are slimmer and quieter than the main tabs, so screens no longer stack two or three identical bars",
      "Trends: the line under each chart title is a quiet subtitle, and longer notes read left-aligned",
      "Glucose: not being signed in to Cloud Sync is shown as a calm empty message instead of red error text",
      "Settings: boxes with a unit (50 mg/dL) are one box instead of a box inside a box; the ratio pills and bins line up; the ratio timeline never cuts a label in half; the three insulin types sit on one row; Learn from my history now is no longer a glaring white block in dark mode; food category chips are softer in dark mode",
      "Recipe editor: ingredient search, grams and + now sit on one line, like the Calculator",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.39.2",
    date: "2026-10-22",
    summary: "A tidier Calculator and log: even spacing, one text size per job, nothing cut off.",
    changes: [
      "The dose card has the same gap between every row. The Meal + correction line no longer sits on top of the Correction, Treating a Low and Eating Out buttons",
      "Add and Subtract are now a slim two-way switch, styled like the Correction button when it is on, and the correction number box matches the rest of the card instead of being oversized",
      "Current meal rows read 69g instead of 69   g: the grams number hugs its unit and is the same size as the text beside it (it looked bigger on iPad and computer)",
      "In the log, the GI chip is always one piece on the same line as the food names. Long food lists end in … instead of being cut mid-word; tap the row to see every food",
      "The NS and GI chips in a log row are the same height",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.39.1",
    date: "2026-10-20",
    summary: "The Current meal tile and the log tiles now match in size and spacing.",
    changes: [
      "The Current meal tile on the Calculator had grown far too tall since 2.38.2 because a hidden text box inside it had been stretched. It is back to a compact tile, sized in step with the log rows",
      "Ingredient rows in the recipe editor are compact again for the same reason",
      "Log rows are all about the same height: the GI chip now sits next to the food names instead of stacking under the dose, and the Basal row is centred to match",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.39.0",
    date: "2026-10-19",
    summary: "Fresher colours, a clearer dose badge in the log, editable entry type, and swipe to edit.",
    changes: [
      "New, cleaner colours: a cooler, lighter background, crisper text, deeper accent colours in every palette, and a dark mode with more contrast",
      "The dose badge in the log now shows the units actually injected as one clear number, with the split in small type underneath (for example 3 u, 2 meal + 1 corr., or 2 u, 3 meal \u2212 1 cut). A correction on its own and a treated low each have their own look",
      "Edit now has a This entry is switch: Meal dose, Correction or Treated low. Turn a meal into a treated low (no insulin, carbs kept), a meal into a correction (food removed, you choose the dose), or put it back. The row, active insulin, trends and Nightscout follow the change, and Undo restores it",
      "Swipe a log row to the left to reveal Edit and Delete. Tap an opened row to close it. Basal rows swipe too",
      "Doses you log are calculated exactly as before"
    ]
  },
  {
    version: "2.38.2",
    date: "2026-10-19",
    summary: "Tidier, more thumb-friendly forms and buttons across the app.",
    changes: [
      "Every text box, number box, date box and dropdown is now the same height. Three Settings dropdowns (units, rounding, check-after) were only half as tall as the rest",
      "Small buttons (close, back, delete, favourite, the ratio and Correction pills, Restore and the info dots) keep their look but have a bigger touch area, so they are easier to hit with a thumb",
      "The tick boxes (Favourite and so on) can be tapped anywhere on their line",
      "In dark mode the carbs and calorie figures in food lists are brighter and easier to read, and the labels on the Settings timeline have a soft shadow so they read on pale colours",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.38.1",
    date: "2026-10-19",
    summary: "The ratio list on the calculator only shows ranges that apply today.",
    changes: [
      "A range limited to other days of the week (a Sunday-only range on a Monday) is left out of the ratio picker, so the list is shorter. Settings still shows them all",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.38.0",
    date: "2026-10-19",
    summary: "Time-of-day ranges and activity ratios can now be renamed.",
    changes: [
      "Open a range in Settings and use the new Name box; activity ratios have their name field right on the row",
      "Meals already logged under the old name move to the new one, so your insights stay together",
      "Names must be unique and can't be blank. Doses are unchanged"
    ]
  },
  {
    version: "2.37.0",
    date: "2026-10-19",
    summary: "Ratio ranges can now be limited to certain days of the week, and can overlap.",
    changes: [
      "Each time-of-day ratio in Settings has Mon to Sun chips. Untick days to make it a special range, for example a Sunday morning ratio for a day you don't cycle",
      "Ranges can cover the same hours. A range limited to particular days wins over an every-day one on those days; if two are limited, the one with fewer days wins",
      "The timeline in Settings shows the ranges in force today, and the ratio picker and insights name the days",
      "Existing ranges keep applying every day, and doses are unchanged"
    ]
  },
  {
    version: "2.36.0",
    date: "2026-10-18",
    summary: "The recipe editor now adds up your ingredients and checks the weights you type against them.",
    changes: [
      "A new Ingredients total line under the list shows the combined grams and updates as you change an amount",
      "If the Raw weight you typed doesn't match the ingredients, or the Final weight is more than the ingredients weigh, it says so, with a one-tap button to set Raw weight to the total",
      "The Category dropdown and the weight boxes now match the Recipe Name box in height and padding",
      "Doses and saved recipes are unchanged"
    ]
  },
  {
    version: "2.35.2",
    date: "2026-10-18",
    summary: "Fixes the totals when a dose had a reduction taken off the meal.",
    changes: [
      "In the trends and the doctor report, a dose where the correction was negative (a reduction taken off the meal) used to be counted as a negative correction. It is now counted as a smaller meal dose, matching Nightscout, Apple Health and the active-insulin figure",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.35.1",
    date: "2026-10-18",
    summary: "The opening screen is fully drawn from the first instant, even on a very quick start.",
    changes: [
      "On a fast start the opening screen used to show only a dark screen and a pale rectangle, because its parts faded in one after another and the app was ready before they appeared. Now the sun or moon, the trace, the greeting and the line of text are all there from the first frame",
      "The only motion left is a bright spark running along the trace and a ring pulsing at its end, a few times, then still. With Reduce Motion on, nothing moves",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.35.0",
    date: "2026-10-18",
    summary: "A new opening screen that matches the hour and your light or dark look, instead of a blue spinner on white.",
    changes: [
      "The opening screen is now a glucose trace that draws itself, with a greeting for the time of day (Good morning, afternoon or evening) and a sun or moon over a sky that shifts through dawn, morning, day, dusk and night",
      "It is dark from the very first moment if you use dark mode, or if you follow your phone and your phone is in dark mode, so there is no bright white flash at night. The browser bar colour matches too",
      "The look is remembered from the last time you used the app, and your phone's own setting decides on a first start",
      "Battery: the animation plays a few times and then stops; nothing repeats forever. With Reduce Motion on, nothing moves at all",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.34.1",
    date: "2026-10-18",
    summary: "A basal dose moved to a different time of day now changes between Morning and Evening by itself.",
    changes: [
      "Editing a basal dose and changing its time (say from 18:52 to 06:52) now switches it to Morning or Evening to match, unless you tapped Morning or Evening yourself. Before, an edited dose kept its old label, so a 06:52 dose could sit in the Evening bar of the daily basal chart",
      "If the label and the time disagree when you save (06:52 set to Evening), the app asks first, so it is a choice and not a slip",
      "To fix a dose already saved with the wrong label: tap it, choose Morning (or Evening) and Save. The charts update straight away",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.34.0",
    date: "2026-10-18",
    summary: "The doctor report can now be saved as a PDF.",
    changes: [
      "The report has a Save PDF button. It makes a real PDF inside the app (text you can search and zoom, with the charts as pictures) and opens the share sheet, so you can put it in Files, Mail or Messages, or AirDrop it. Before, it relied on printing, which does nothing in the home-screen app",
      "Print is still there for a computer. If sharing is not available the PDF downloads instead",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.33.0",
    date: "2026-10-18",
    summary: "A Statistics view with the figures FreeStyle Libre and Gluroo reports show.",
    changes: [
      "Insights > Glucose has a new Statistics view: average, GMI and the older eA1c Gluroo shows, median, standard deviation, variability (CV, with the 36% steady mark), lowest and highest, average daily range, time in tight range (70-180 and 70-140), and how much of the time the sensor was active",
      "Low and high events as the consensus counts them (15 minutes or more): low under 70, very low under 54, very high over 250, with how long they lasted",
      "Insulin and food, as in Gluroo: total daily insulin with the basal / bolus split, meals a day, average meal bolus and carbs, carbs per unit actually used, corrections up and down, largest dose, lows treated",
      "Daily graphs: a small line for each of the last 14 days with the 70-180 strip behind it",
      "The report for your doctor now lists eA1c, standard deviation, variability, tight range and the events too",
      "Battery: all of it is worked out once when you open the view from readings already loaded, with no timers and no extra fetching",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.32.0",
    date: "2026-10-18",
    summary: "Switching glucose units now converts your target and correction factor, and a quiet note appears when a dose looks unusual.",
    changes: [
      "Changing Settings > Glucose units between mg/dL and mmol/L converts your target glucose and correction factor in the boxes (for example 100 mg/dL becomes 5.5 mmol/L) and tells you, instead of leaving 100 to be read as 100 mmol/L. Switch back before saving and the original numbers return exactly. Check them, then Save",
      "The correction factor box now takes a decimal comma (2,8) as well as a point, and a blank one keeps the old value",
      "A gentle note under the dose when it is much bigger than anything you took in the last 90 days, or very different from meals of the same size. It never blocks logging and only appears once there are enough recent meals to compare with",
      "Battery: nothing runs in the background for either. The unit conversion happens only when you change the box, and the dose check runs only when the dose is recalculated, against a short list built once from your history",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.31.1",
    date: "2026-10-17",
    summary: "The Add / Subtract switch is readable, and there is now a one-command test runner.",
    changes: [
      "The selected side of the Add / Subtract switch is no longer white text on a white button: it now has a darker fill, a white outline and white text, so you can tell which one is on",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.31.0",
    date: "2026-10-17",
    summary: "Combine a meal with a correction, up or down: a high reading adds to the dose, a low one can take units off, and you can type your own change either way.",
    changes: [
      "A manual correction now has Add / Subtract. Subtract takes units off the meal dose (say, 12 u meal minus 1 u because you are a little low). The dose never goes below zero",
      "New setting, Dosing > Lower the dose when glucose is below target (off by default): with it on, a reading under target reduces the meal dose by (reading - target) / sensitivity. With it off nothing changes",
      "The dose card shows the split, for example Meal 12 u + correction 4 u, or Meal 12 u - 1 u taken off",
      "Target glucose (the baseline corrections work from) is yours to set in Settings > Dosing. It now accepts a decimal comma, and a blank box keeps your old target instead of silently saving 0",
      "Logged meals, edits, Trends and the Health export all handle a reduction, and Health receives the net units injected"
    ]
  },
  {
    version: "2.30.1",
    date: "2026-10-17",
    summary: "Easier on the battery: no endless animation, and no background polling while the app is hidden.",
    changes: [
      "The Log button's glow and the sync dot now pulse a few times and then stay still. Before, they animated forever, which kept the screen redrawing (and the glass blur recalculating) for as long as a meal was waiting",
      "While the app is hidden or the phone is locked, its 30-second check-in no longer runs. Nothing is lost: the moment you open the app again it updates the ratio, glucose and sync status straight away",
      "Live glucose is now fetched at most about once a minute instead of every half minute. Opening the app, and the Fetch button, still always get a fresh reading",
      "Doses are unchanged"
    ]
  },
  {
    version: "2.30.0",
    date: "2026-10-16",
    summary: "Three tabs: Calculator, Insights, Settings. Library moves into the Calculator and Settings.",
    changes: [
      "The bottom bar is now Calculator, Insights and Settings. History is renamed Insights and holds Meals, Trends and Glucose in one place",
      "New Browse button next to Add Food Item in the Calculator: pick from your Favourites, Most used, Recipes or everything, with search, without leaving the meal you're building",
      "Your food and recipe library is managed under Settings > Library (add, edit, star, delete, import and export are all there, exactly as before). Browse has a shortcut to it",
      "Under the hood: all colours, corner radii, spacing, text sizes and the glass look now come from one design file, so the look can be changed in one place. Text and corners snap to a tidier scale, so a few things shift by a pixel or two",
      "Doses are unchanged: the calculator, the search list and Browse all end up in the same dose calculation"
    ]
  },
  {
    version: "2.29.8",
    date: "2026-10-16",
    summary: "Fix: Edit and the remove cross showing through meal rows.",
    changes: ["In the Current Meal list, the Edit button hidden behind each item showed through the item after the glass update, overlapping the X. The item face is solid again, and Edit only appears when you swipe"]
  },
  {
    version: "2.29.7",
    date: "2026-10-16",
    summary: "Fix: sheets no longer bounce or let the background scroll.",
    changes: ["Log basal (and any short panel) no longer rubber-bands or lets the page behind drift when you drag on it: with nothing to scroll, the drag is now ignored. Longer panels still scroll normally, and pulling past their top or bottom no longer drags the page behind"]
  },
  {
    version: "2.29.6",
    date: "2026-10-16",
    summary: "Soft rounded scrollbars on computers.",
    changes: ["On a computer or iPad with a mouse, scrollbars in panels like What's changed, dialogs and long lists were square bars with arrows that poked out of the rounded corners. They are now slim rounded bars, inset from the corners, with no arrows. Phones are unchanged"]
  },
  {
    version: "2.29.5",
    date: "2026-10-16",
    summary: "Liquid Glass applied consistently across the whole app.",
    changes: ["Every surface now follows one glass system: cards, panels, filter and ratio panels, the version card, trend cards, chips, tabs and graph switches are frosted; long lists (foods, history, recipes, setting rows) use the same tint and light edge without live blur so scrolling stays smooth; sheets and dialogs use a denser glass so text stays easy to read", "Fixed dark-mode text that was nearly invisible on the colour-theme cards, and the faint favourite stars in the Library", "The Food Name box in the add-food sheet now fills its row"]
  },
  {
    version: "2.29.4",
    date: "2026-10-16",
    summary: "The low-glucose note now matches the other banner notes.",
    changes: ["The \"Low (69 mg/dL)...\" note in the dose banner uses the same text size, padding and tint as the other notes, so its text lines up with them, with a small red edge to mark it"]
  },
  {
    version: "2.29.3",
    date: "2026-10-15",
    summary: "Fix: blank blurred box in Settings on iPad.",
    changes: ["On wide screens (iPad, computer) Settings showed an empty blurred panel where a card should be, a Safari quirk with the glass blur inside two-column layouts. Those cards now use the glass tint and edge without the live blur", "Dark mode: the titles of the Import / Export and Backup rows in Data were nearly black on dark and are now readable"]
  },
  {
    version: "2.29.2",
    date: "2026-10-15",
    summary: "Liquid Glass on the Calculator's food list too.",
    changes: ["The food search box, the Grams box and the food list on the Calculator now use the same frosted glass style as the other tabs, in light and dark"]
  },
  {
    version: "2.29.1",
    date: "2026-10-15",
    summary: "Fix: the Liquid Glass look now shows on iPhone.",
    changes: ["The glass style was switched off by a setting Safari does not understand, so on iPhone you saw no change. It is now on by default and only turns off if you enable Reduce Transparency on a browser that supports that setting"]
  },
  {
    version: "2.29.0",
    date: "2026-10-15",
    summary: "Settings reorganised into four tabs, and a Liquid Glass look.",
    changes: ["Settings now has four tabs: Dosing (ratios, correction, timing and the after-meal glucose check), Sync (status, account, Nightscout), Data (import/export, backups, diagnostics) and General (theme, background, privacy). Nothing was removed, things are just where you would look for them, and the long Data page is now much shorter", "A softer, translucent Liquid Glass style on the cards, the tab bar and the switches: frosted panels with a light edge and gentle shadows, and a glossy sheen on the dose banner. Long lists keep a lighter version so scrolling stays smooth. If your phone has Reduce Transparency on, it falls back to the plain look", "The sign-in email box now matches the other fields"]
  },
  {
    version: "2.28.5",
    date: "2026-10-15",
    summary: "Roomier dose banner on phone and on wide screens.",
    changes: ["On a phone the buttons in the top banner (Correction, Treating a Low, Eating Out) are slightly taller with a little more space between them, so they are easier to read and tap", "On tablets and computers the banner grows to match: larger buttons, more padding and more space between rows"]
  },
  {
    version: "2.28.4",
    date: "2026-10-14",
    summary: "Library tiles back to their compact size.",
    changes: ["The usage count in the corner no longer adds empty space: tiles are as short as before, and the count sits in the bottom right of the tile"]
  },
  {
    version: "2.28.3",
    date: "2026-10-14",
    summary: "Library tiles are tidier: usage count moved to a quiet corner.",
    changes: ["In Foods and Recipes, how many times you have used an item now sits as a small light icon and number in the bottom right of its tile, on every screen size, instead of wrapping onto the details line", "Tiles in the same row are now the same height, so wide screens look neater"]
  },
  {
    version: "2.28.2",
    date: "2026-10-14",
    summary: "Under the hood: ready for a real iOS app with Health and notifications.",
    changes: ["Nothing should look different. Saving files, copying text and the after-meal reminder now go through one device layer, so a future iPhone app can plug in real notifications, Apple Health and Face ID by swapping that one piece. An Apple Health destination for the sending queue is built and tested but stays switched off on the web", "355 shared test cases now pin down every dose, glucose and sync calculation, so a Swift version can be proven to give identical answers"]
  },
  {
    version: "2.28.1",
    date: "2026-10-14",
    summary: "Under the hood: cloud sync's safety rules are now separate and tested.",
    changes: ["Nothing should look different. When to upload, when to pull other devices' changes, and the guard that refuses to upload an emptied history now live in one tested module, with Supabase plugged in as the first destination. One real fix: if you saved twice within half a second, the first save used to wait forever instead of finishing"]
  },
  {
    version: "2.28.0",
    date: "2026-10-14",
    summary: "A readable event log, and a red dot when sync is stuck.",
    changes: ["Settings > Diagnostics has a new View log button: recent events newest first, in plain names (Nightscout sending, Cloud sync...), repeats folded together, problems picked out in colour, with a Problems only switch", "The Settings tab shows a red dot when sending is genuinely stuck: a real sync problem, or entries waiting more than 30 minutes while you are online. Being offline does not trigger it, and Diagnostics then says what needs attention"]
  },
  {
    version: "2.27.11",
    date: "2026-10-14",
    summary: "Under the hood: the sending queue no longer belongs to Nightscout.",
    changes: ["Nothing should look different. The offline-safe queue that sends meals to Nightscout is now a general one that works with any destination, with Nightscout plugged in as the first. Adding Apple Health, or a native app's own sync, later means adding one more destination, not rebuilding the queue. Tests now run the queue against a made-up second destination to prove it"]
  },
  {
    version: "2.27.10",
    date: "2026-10-14",
    summary: "Under the hood: one dose calculation, fixed test table, and a last check before saving.",
    changes: ["Doses are now worked out in exactly one place. The calculator and the edit-meal sheet used to each have their own copy of the maths; they now share one, proven identical to the old behaviour on 40,000 random cases, so the dose you see and the dose that is saved cannot disagree", "A table of 38 hand-checked dose scenarios is now part of the tests, so any future change to how doses are calculated has to be deliberate", "Log now re-works the dose from what is on screen and refuses to save if the parts don't add up to the number shown, with a clear message instead"]
  },
  {
    version: "2.27.9",
    date: "2026-10-14",
    summary: "Under the hood: a written data contract, checked in code.",
    changes: ["Nothing should look different. The exact shape of your saved data (meals, basal doses, foods, recipes, settings) is now written down in docs/DATA-CONTRACT.md and enforced by a tested checker. Importing a backup skips, and tells you about, any record that would break the app, and Settings diagnostics shows a data check line"]
  },
  {
    version: "2.27.8",
    date: "2026-10-14",
    summary: "Under the hood: one storage layer for everything saved on your device.",
    changes: ["Nothing should look different. Every read and write of saved data now goes through one tested module, so a blocked or full device can't crash the app, failures are written to the diagnostics log, and saved data now has a version number so future changes can upgrade it safely"]
  },
  {
    version: "2.27.7",
    date: "2026-10-14",
    summary: "Under the hood: the app's logic now lives in separate, tested modules.",
    changes: ["Nothing should look or behave differently. Meal logging, library import and export, recipe totals and the time-of-day ratio logic moved out of the screen code into a new js/core folder with its own tests, a first step toward a native app"]
  },
  {
    version: "2.27.6",
    date: "2026-10-13",
    summary: "Tidier History log cards.",
    changes: ["Each record now has the same layout: meal name, a quiet time line, and on the right the insulin dose with carbs and calories on one line and the GI chip below. The NS badge no longer wraps, the redundant period name is hidden unless a ratio was applied, 'No insulin' is a calm outlined chip, and the Basal card matches the others"]
  },
  {
    version: "2.27.5",
    date: "2026-10-13",
    summary: "The Undo bar no longer sits on the Log button.",
    changes: ["On the calculator the Undo bar now floats above the Log bar instead of over the Log and Reset buttons, so a second tap can never land on the wrong thing. On other screens it sits just above the tab bar"]
  },
  {
    version: "2.27.4",
    date: "2026-10-13",
    summary: "Sturdier startup and tidier code.",
    changes: ["The app no longer stops starting if a button is missing from an older index.html: it skips that button and notes it in the diagnostics log","Under the hood: the release notes and the ready-made recipes moved out of app.js into js/changelog.js and js/seed-recipes.js","A GitHub check now runs the unit tests on every push"]
  },
  {
    version: "2.27.3",
    date: "2026-10-13",
    summary: "Removed the insulin delivery experiment.",
    changes: ["Settings > Nightscout: the Insulin delivery experiment (the 0.1 u test record and its Delete button) is gone. It did its job: the app already sends insulin in the shape Gluroo keeps. Test Connection is unchanged"]
  },
  {
    version: "2.27.2",
    date: "2026-10-13",
    summary: "No more jump in the carbs line at now.",
    changes: ["Active insulin & carbs: the carbs line jumped upwards at the now marker when your readings said more carbs were left than the fixed timers. The past half-hour is now eased into the adjusted value, so the line is smooth. Nothing about your logged meals or doses changed"]
  },
  {
    version: "2.27.1",
    date: "2026-10-13",
    summary: "The 12h and 24h glucose windows now show the full period.",
    changes: ["Glucose tab: 12h and 24h did nothing because only the latest 300 readings were kept, which at a reading every minute or two is only about 5 to 9 hours. The saved glucose now reaches back a full 26 hours, however often your sensor reports"]
  },
  {
    version: "2.27.0",
    date: "2026-10-13",
    summary: "Observed vs expected now accounts for basal insulin.",
    changes: ["Observed vs expected: your logged basal doses are used. A usual dose is assumed to cancel what your liver releases, so only a dose that differs from your usual moves the dashed line; a missed basal is flagged instead of silently blamed on food","The dashed line no longer runs off the bottom: it stops at a floor, and says so. Basal doses show as teal triangles on the chart"]
  },
  {
    version: "2.26.1",
    date: "2026-10-13",
    summary: "Starts even if index.html is older than the app.",
    changes: ["Fixed the app staying on Loading your data when index.html on the site was older than app.js (the new Fill missing food details button was missing and its handler stopped startup). A missing optional button is now skipped"]
  },
  {
    version: "2.26.0",
    date: "2026-10-13",
    summary: "Reopens where you left off; one home for food reference data.",
    changes: ["The app now reopens on the screen you were on, scrolled to the same place, if you left it within the last 6 hours. After a longer break it opens on the calculator as before. A meal in progress was already kept","Under the hood: the built-in glycaemic index values now live in the same file as the fill-missing-details reference, so a correction is made in one place. Nothing changes in what you see"]
  },
  {
    version: "2.25.0",
    date: "2026-10-13",
    summary: "Fill in missing food details with typical values.",
    changes: ["Settings > Data > Fill missing food details: fills blank glycaemic index, fat, protein, salt and calories with typical values for the foods you already have. It only fills empty fields, never changes anything you entered, and offers Undo. Filled GIs show as GI ~55 and the food's edit sheet says which values were estimated","Zero-carb foods (meat, fish, eggs, cheese, oil) are left without a GI on purpose, as are foods I could not estimate honestly"]
  },
  {
    version: "2.24.1",
    date: "2026-10-12",
    summary: "The sync indicator now lives in Settings, where it can be seen.",
    changes: ["The sync chip moved from the top edge of every screen (where it was hard to see, especially in dark mode) to the top right of Settings, larger and with a clear outline. Tap it for the same breakdown and Try again now button"]
  },
  {
    version: "2.24.0",
    date: "2026-10-12",
    summary: "A sync indicator: always know whether it is saved and sent.",
    changes: ["A small chip at the top right of every screen says Synced, Sending, Offline, Check sync or On this device. Tap it for a plain-English breakdown of this device, your cloud account and Nightscout/Gluroo (how many entries are waiting, how old, and the last problem), with a Try again now button","It updates the moment something is logged, sent, fails or you go offline or back online"]
  },
  {
    version: "2.23.0",
    date: "2026-10-12",
    summary: "Undo for logging, editing and replacing; calmer undo bar.",
    changes: ["Logging a meal now shows an Undo bar: tapping it removes the entry (and its Nightscout record) and puts what you had in the Calculator back exactly as it was","Editing a meal can be undone the same way","Picking a past meal while the Calculator has something in it no longer asks 'Continue?': it just does it and offers Undo","The Undo bar stays for 8 seconds instead of 5, shows how much time is left, and holds still while you are touching it"]
  },
  {
    version: "2.22.1",
    date: "2026-10-12",
    summary: "Glucose now loads instantly everywhere, from one shared store.",
    changes: [
      "Recent glucose is kept on your device in one shared store that every screen reads from, and topped up quietly in the background with only the newest readings. The Now and Glucose tabs open instantly with the numbers already in place, instead of showing a loading message and redrawing",
      "Screens only redraw when a refresh actually brings a new reading, and never while an explanation (i) is open",
      "If Nightscout can't be reached, the saved readings stay on show with a note saying so",
      "Far fewer requests to Nightscout: switching between tabs no longer downloads the same readings again"
    ]
  },
  {
    version: "2.22.0",
    date: "2026-10-12",
    summary: "An \"i\" beside each graph explains how it is worked out.",
    changes: ["Active Insulin & Carbs: every graph and prediction (Now, projected glucose, observed vs expected, Today, Glucose) has an i button that explains in plain words how it is calculated, using your own settings","Settings: the Learn from my readings block has the same explainer"]
  },
  {
    version: "2.21.1",
    date: "2026-10-12",
    summary: "Spacing fixed in the Active Insulin & Carbs sheet.",
    changes: ["Text no longer sits on top of the chart legends and headings in the Now and Glucose tabs"]
  },
  {
    version: "2.21.0",
    date: "2026-10-12",
    summary: "Glucose model: observed vs expected, learned carb timers, projected glucose.",
    changes: [
      "Glucose tab: a new Observed vs expected chart shows your readings beside where the insulin you logged would have taken you from your last meal or dose, with the gap explained in words",
      "Now tab: the carbs line now follows what your glucose readings show (a fast or slow meal is seen as fast or slow), instead of always a fixed timer",
      "Now tab: a Projected glucose chart from your last reading, clearly labelled as a projection assuming no further food or insulin (not a measurement and not dosing advice)",
      "Settings: Learn from my readings works out how long carbs really take for each GI group from past meals eaten alone, with a switch to use those times instead of the fixed ones. Estimates ignore basal insulin, exercise, illness and sensor error"
    ]
  },
  {
    version: "2.20.2",
    date: "2026-10-12",
    summary: "Abstract background laid out as an even staggered pattern.",
    changes: ["The Abstract background is now a designed, staggered pattern instead of a random scatter: shapes sit in even rows, nudged slightly so it still looks hand-placed. Neighbouring shapes never repeat a shape or a colour, every shape turns up equally often, and each is sized to fill its slot evenly. Still drawn to fit your screen, so it never tiles"]
  },
  {
    version: "2.20.1",
    date: "2026-10-12",
    summary: "Calmer, evenly spaced Abstract background.",
    changes: ["The Abstract background is calmer: only your big coloured shapes and longer linework, no confetti or tiny marks, each placed at the best of many spots so the gaps come out even. Nothing overlaps, and every shape turns up about equally often"]
  },
  {
    version: "2.20.0",
    date: "2026-10-12",
    summary: "Three meal recipes added; batch-weight bar fixed.",
    changes: ["Added three ready-made recipes: a pub-style cheeseburger and chips, a classic chicken pad thai, and the sweet pancakes at Where Pancakes Are in Battersea. They are typical estimates (each recipe says so in its notes): weigh your own portion and adjust the amounts. They are added once and stay gone if you delete them", "The \"This batch's cooked weight\" bar was squashed (the g was pushed against the edge); it now has proper room"]
  },
  {
    version: "2.19.4",
    date: "2026-10-12",
    summary: "Abstract background packed evenly, with no gaps.",
    changes: ["The Abstract background now fills the whole screen evenly: big shapes first, then medium ones and loose linework in the gaps, then small shapes and confetti, and still nothing overlaps"]
  },
  {
    version: "2.19.3",
    date: "2026-10-11",
    summary: "Abstract shapes no longer overlap.",
    changes: ["The scattered Abstract shapes are now placed so none of them touch or overlap, with loose linework filling the gaps"]
  },
  {
    version: "2.19.2",
    date: "2026-10-11",
    summary: "Abstract background no longer repeats; thinner doodle lines.",
    changes: [
      "The Abstract background is now drawn to fit your screen too: your artwork's shapes are scattered across the whole screen, so nothing tiles or repeats. New files js/abstract-field.js and js/abstract-motifs.js",
      "The doodle lines are thinner"
    ]
  },
  {
    version: "2.19.1",
    date: "2026-10-11",
    summary: "Doodle background no longer repeats.",
    changes: ["The Doodles background is now drawn to fit your screen instead of tiling one small picture, so it never repeats, on a phone, an iPad or a big monitor. It is laid out again if the window changes size. Abstract still uses its tile. New file js/doodle-field.js"]
  },
  {
    version: "2.19.0",
    date: "2026-10-11",
    summary: "Edit a recipe ingredient's grams in place.",
    changes: ["In the recipe editor, tap the grams next to any ingredient to change it directly. No more removing and re-adding it"]
  },
  {
    version: "2.18.0",
    date: "2026-10-11",
    summary: "Last-time lines, usual low treatment, glucose-check reminder, recipe batch weight, report patterns.",
    changes: [
      "Pick a food and the calculator shows the last 3 times you had it: the amount, the insulin you took, and your glucose 3 hours later when readings are available",
      "Treating a low now shows your own usual amount (the middle of your last low treatments), and a low reading on the dose card points you to it. It is only your own history, not advice",
      "New “After-meal glucose check” setting (Settings): after you log a meal with insulin, a card on the calculator says when to check, with an Add to calendar button so your phone alerts you even when the app is closed",
      "Recipes: when you add a recipe you can enter this batch's cooked weight, and the carbs per 100 g update for that meal",
      "The doctor report now has a Patterns section: ratios used vs ideal vs set now, glucose 3 hours after meals, overnight drift, correction results and the foods with the biggest rise"
    ]
  },
  {
    version: "2.17.0",
    date: "2026-10-11",
    summary: "Glucose insights in Trends.",
    changes: [
      "New “Glucose insights” section under Trends, built from your stored glucose readings and the meals you logged: the typical glucose curve for 4 hours after a meal (per ratio bracket), where glucose is 3 hours after meals (low / in range / high), foods to watch (biggest rises and lows afterwards), how well corrections work compared with your set correction factor, meals taken with insulin still active, overnight drift and basal, weekdays vs weekends, and activity ratios vs everyday",
      "New file js/insights.js (the calculations). They describe what happened after past meals and doses; they are patterns to talk through with your care team, not dosing instructions"
    ]
  },
  {
    version: "2.16.2",
    date: "2026-10-10",
    summary: "Cloud sync no longer depends on a CDN being reachable.",
    changes: [
      "Fixed: the app could open saying “Cloud sync isn't set up yet” when the sync library failed to download from the internet. The library is now bundled with the app (vendor/supabase.js, new file) and works offline. If it ever fails to load, the message now says so and offers “Reload and try again”"
    ]
  },
  {
    version: "2.16.1",
    date: "2026-10-10",
    summary: "Foods logged by quantity now survive an import.",
    changes: [
      "Fixed: Import Library only recognised the exact text “true” for “log by quantity”, so foods whose file said “True” or “1” lost it (they kept their unit name and weight but showed per 100 g). Import now accepts any spelling and also treats a food with a unit and weight as logged by quantity",
      "Foods already damaged this way are repaired automatically the next time the app starts"
    ]
  },
  {
    version: "2.16.0",
    date: "2026-10-10",
    summary: "Recipes can now be imported as well as exported.",
    changes: [
      "Import Library now understands recipe files (Recipe_export.csv, or a JSON with a recipes list). Recipes are matched by name, so existing ones are updated and new ones added, and each ingredient is linked back to the matching food in your library. You can pick the foods file and the recipes file together (several files at once)",
      "New “Export Recipes only” button: phones often block the second file of a full export, so the recipes now have a download of their own"
    ]
  },
  {
    version: "2.15.2",
    date: "2026-10-10",
    summary: "Split meals: insulin stamped 1 second after the carbs.",
    changes: [
      "In split mode the insulin record is now time-stamped one second after the carbs record. Gluroo kept only the carbs when both had the exact same time"
    ]
  },
  {
    version: "2.15.1",
    date: "2026-10-10",
    summary: "Insulin now reaches Gluroo/Nightscout in split mode.",
    changes: [
      "Split format now sends the insulin in the exact shape the experiment showed Gluroo keeps (Correction Bolus, carbs 0, note “Bolus: Xu”). Glucose, if any, is written in the note. Use Settings → Send each meal as → Two entries"
    ]
  },
  {
    version: "2.15.0",
    date: "2026-10-10",
    summary: "Nightscout insulin experiment (Settings).",
    changes: [
      "Settings → Nightscout: new “Insulin delivery experiment”. It sends one clearly labelled 0.1 u test record in a chosen shape and shows exactly what Nightscout answered, to find a format Gluroo keeps the insulin for. A button removes the test record again"
    ]
  },
  {
    version: "2.14.0",
    date: "2026-10-10",
    summary: "Daily carbs graph split into meals and low treatment.",
    changes: [
      "The Daily carbs chart is now stacked: carbs eaten as meals (blue) with carbs eaten to treat a low (amber) on top. Tap a day to see the two figures, and a line under the chart gives the share eaten for lows"
    ]
  },
  {
    version: "2.13.1",
    date: "2026-10-09",
    summary: "The correction now shows its working.",
    changes: [
      "Under the glucose box the correction card now shows the sum it used, for example \"(217 \u2212 100 target) \u00f7 50 mg/dL per unit = 2.3u, rounded to 2.5u\", so you can see which Settings numbers produced the dose"
    ]
  },
  {
    version: "2.13.0",
    date: "2026-10-09",
    summary: "Trends: ideal ratio by time of day, counting carbs eaten to treat lows after an injection.",
    changes: [
      "New Trends card, \"Ideal ratio by time of day\": for every injection it adds the carbs you ate to treat a low in the following 2, 3 or 4 hours (your choice, 3 by default) to that meal, and shows the ratio that would have matched, next to the ratio you actually used and what each bracket is set to now",
      "Only carbs taken without insulin (Treating a Low) are added, and each is credited to the nearest injection before it, so nothing is counted twice"
    ]
  },
  {
    version: "2.12.0",
    date: "2026-10-08",
    summary: "Trends: average insulin-to-carb ratio by time of day. History shows the ratio used.",
    changes: [
      "New Trends card: for each of your brackets (Morning, Lunch, Evening, Night and any activity ratios), the average ratio actually used in the period, how many meals it is based on, its range if you changed it, and a tick for what it is set to now",
      "Each meal in the History log now shows the ratio used (for example 1:10) beside the time of day, and the full detail under Details. Entries where no ratio decided the dose (a low treated without insulin, Eating Out, a correction on its own) show none"
    ]
  },
  {
    version: "2.11.7",
    date: "2026-10-08",
    summary: "Fixed: the 90-day glucose view only showed about 51 days.",
    changes: [
      "Fixed: History > Glucose could silently stop at 30,000 readings. If your sensor or app records a reading every 2-3 minutes, that is only about 51 days, so the 30 and 90 day views were missing data. The limit is now far higher",
      "Long windows are now loaded a few pages at a time instead of all at once"
    ]
  },
  {
    version: "2.11.6",
    date: "2026-10-08",
    summary: "No more empty-looking app for a split second when opening online.",
    changes: [
      "Opening the app with a connection used to flash an empty Calculator while it waited for your cloud data. It now shows the \"Loading your data\" cover from the very first moment, then your real screen"
    ]
  },
  {
    version: "2.11.5",
    date: "2026-10-08",
    summary: "Better use of large screens: bigger text and tidier alignment.",
    changes: [
      "On a laptop or desktop screen the whole app is now drawn a size larger (and larger again on very big screens), so text is no longer tiny",
      "On the History > Glucose tab the range buttons, charts and cards now line up with the heading and tabs instead of floating in the middle",
      "The dose number in the Calculator is bigger on large screens"
    ]
  },
  {
    version: "2.11.4",
    date: "2026-10-08",
    summary: "The Log button now says why it is off.",
    changes: [
      "When Log Meal to History is greyed out in the correction panel, a short line under it now says why (nothing typed yet, a 0 dose, or a glucose that needs no correction)"
    ]
  },
  {
    version: "2.11.3",
    date: "2026-10-08",
    summary: "Fixed: typing a manual correction or Eating Out dose, especially with a decimal comma.",
    changes: [
      "Fixed: a manual correction (or an Eating Out dose) typed with a decimal comma, like 1,5, could be misread as 15 or rejected, which left the Log button greyed out. Both a decimal point and a decimal comma now work",
      "If what you type can't be read as a number, a short message now says so, instead of the Log button silently staying off",
      "Fixed: a correction typed on its own (no foods in the meal) was thrown away if the app reloaded in the background, for example after switching to another app. It is now kept, along with a glucose reading typed for an automatic correction"
    ]
  },
  {
    version: "2.11.2",
    date: "2026-10-08",
    summary: "Fixed: Save could be out of reach in edit sheets, especially with the keyboard up.",
    changes: [
      "Fixed: in the Edit Meal sheet (and the basal, food and recipe sheets) the Save and Cancel buttons sat at the very end of a long form, so on a phone they were below the screen, and once you typed a number the keypad hid them completely. They are now pinned to the bottom of the sheet and always visible and pressable, with or without the keyboard, on iPhone, iPad and computer",
      "No change to how anything is saved"
    ]
  },
  {
    version: "2.11.1",
    date: "2026-10-07",
    summary: "Housekeeping: pictures and icons now live in an assets folder.",
    changes: [
      "All the app's pictures are now sorted into one assets folder: the icons in assets/icons and the Abstract background artwork in assets/patterns, instead of sitting loose beside the code",
      "The file check page (diagnose.html) now also checks the icons, checks that manifest.json points at them (and tells you the exact line to change if it doesn't), and notes any old copies left behind",
      "No change to how the app looks or works"
    ]
  },
  {
    version: "2.11.0",
    date: "2026-10-07",
    summary: "New Abstract background: soft, colorful shapes as a second pattern.",
    changes: [
      "Settings > General > Background > Pattern now has a third choice, Abstract: a soft wallpaper of colorful abstract shapes, squiggles and dots, drawn over whichever background color you pick. It works in dark mode too, with its own muted version",
      "It has the same Small / Medium / Large size choice as Doodles, with sizes suited to its bigger shapes",
      "It is kept faint on purpose, so the small grey labels stay easy to read even where a colored shape sits behind them. Its artwork files are only downloaded if you choose Abstract"
    ]
  },
  {
    version: "2.10.1",
    date: "2026-10-07",
    summary: "The doodle background is now twice as dense, with many more drawings.",
    changes: [
      "The doodle pattern now has twice as many doodles, spread evenly, and 28 different drawings instead of 14 (bananas, strawberries, cookies, pills, clouds, leaves, cherries and more join the original food and insulin icons)",
      "The pattern now repeats with no visible seam or gap where the tiles meet, at every size and on every screen"
    ]
  },
  {
    version: "2.10.0",
    date: "2026-10-07",
    summary: "The doodle background is now much smaller and finer, with a Small / Medium / Large choice.",
    changes: [
      "The doodle pattern is now small and fine by default (about a third of the size it was), so it reads as a texture rather than big scattered stickers, and it no longer grows large on iPad and computer screens",
      "New Size choice under Background > Pattern: Small (the new default), Medium, or Large (the previous look)",
      "The doodle lines are slightly bolder so the small size stays easy to see"
    ]
  },
  {
    version: "2.9.0",
    date: "2026-10-07",
    summary: "New Background pattern option: faint food and insulin doodles behind the app.",
    changes: [
      "Settings > General > Background now has a Pattern choice. Pick Doodles for a faint pattern of food and insulin doodles behind everything, drawn over whichever background color you choose. It works in dark mode too, and Plain turns it off",
      "The pattern is a drawing rather than a photo, so it stays sharp on iPhone, iPad and computer screens, and it scales gently with the size of the screen. It never changes the layout and is never printed",
      "Fixed: the file checker page (diagnose.html) quoted the wrong version number in its result message"
    ]
  },
  {
    version: "2.8.0",
    date: "2026-10-07",
    summary: "New Daily basal insulin chart in History > Trends.",
    changes: [
      "History > Trends has a new Daily basal insulin chart: one bar per day, with the morning dose (light blue) and the evening dose (dark blue) stacked, a dashed average line, and morning and evening averages underneath",
      "Tap a day to see that day's doses; the same day lights up in the other charts too, so basal can be compared with carbs and mealtime insulin",
      "It follows the 7 / 14 / 30 day choice, only appears once you have logged basal, and also shows if you have logged basal but no meals in that period"
    ]
  },
  {
    version: "2.7.0",
    date: "2026-10-06",
    summary: "Proper layouts for iPad and computer screens. The phone layout is unchanged.",
    changes: [
      "On iPad and computer screens the bottom tab bar becomes a navigation rail down the left edge, the content fills the space beside it, and pop-up sheets appear as centred cards instead of sticking to the bottom",
      "On iPad landscape and computers the Calculator is two columns: the dose and the Log button stay pinned on the left while you build the meal on the right",
      "On wide screens Settings and Trends use two columns (the two charts sit side by side) and History fits more entries across",
      "Phones are exactly as they were, and rotating an iPad or resizing a window switches layout live"
    ]
  },
  {
    version: "2.6.3",
    date: "2026-10-06",
    summary: "The page behind a pop-up sheet no longer scrolls while it is open, and the basal dose box reads properly.",
    changes: [
      "Fixed: the page behind a pop-up sheet (Log basal, editing a meal, Active Insulin, What's New, and the rest) no longer scrolls or shifts while the sheet is open, and it is back exactly where it was when you close it",
      "Fixed: in the basal dose box, the number and \"units\" now sit together in the middle instead of \"units\" being pushed against the right edge; tapping anywhere in the box starts typing"
    ]
  },
  {
    version: "2.6.2",
    date: "2026-10-06",
    summary: "The basal sheet (and other pop-up sheets) now sit above the iPhone keyboard instead of underneath it, and its buttons and spacing are tidied.",
    changes: [
      "Fixed: on iPhone the keyboard covered the bottom of the Log basal sheet, hiding the dose field you were typing into. Pop-up sheets now sit in the visible area above the keyboard, and scroll if there is very little room",
      "Morning and Evening now look right on iPhone: the selected one is clearly outlined in the app colour and the other is in normal text (they were showing in Safari's own grey and blue)",
      "The basal sheet is more compact, and drops its reminder line while the keyboard is up so everything fits"
    ]
  },
  {
    version: "2.6.1",
    date: "2026-10-06",
    summary: "Fixed a meal being logged with a bigger dose than the one the calculator showed when your maximum dose applied.",
    changes: [
      "Fixed: when a meal calculated to more than your maximum dose, the card showed the capped dose (say 15u) but the log saved the uncapped one (say 19.5u). The logged dose now always matches the dose shown, and so does what is sent to Nightscout and Apple Health",
      "The dose card now says when the cap applies (\"Capped at your 15 u maximum. The calculation came to 19.5 u.\"), and History notes it when you expand a capped meal",
      "A dose you type yourself (Eating Out, or a manual correction) is never changed: if it is above your maximum you get a warning instead of a silent change",
      "Editing a meal now uses the same calculation as its preview, so re-saving a capped meal can no longer push its dose back up. To repair a meal that was already logged too high, open it in History, tap Edit, then Save Changes"
    ]
  },
  {
    version: "2.6.0",
    date: "2026-10-06",
    summary: "You can now log basal (long-acting) insulin, with its own entries in History, kept out of your active insulin and correction maths.",
    changes: [
      "New \"+ Basal\" button next to the History search: pick Morning or Evening, enter the dose and the time, and save. It starts from your last dose in that slot, and asks you to confirm if a dose looks like a typo (for example 14 turning into 140)",
      "Basal shows in History as its own row; tap it to edit or delete, and Undo works. It is never counted as a meal, and it never changes active insulin, IOB or the correction suggestion",
      "Basal is sent to Nightscout as a Note (\"Basal insulin: 14u (morning)\") with no insulin amount, because Nightscout would otherwise count it as rapid-acting insulin on board",
      "The clinic report adds basal doses logged, average daily basal and average total daily insulin whenever basal was logged in the period; the meal figures are unchanged",
      "Apple Health export can include basal when you add &include=basal to the Shortcut's URL (off by default, so an existing Shortcut can't misfile it)"
    ]
  },
  {
    version: "2.5.0",
    date: "2026-10-05",
    summary: "Added a mg/dL and mmol/L conversion guide you can open from the Correction section.",
    changes: [
      "New glucose guide: tap \"mg/dL · mmol/L\" next to Current glucose (in Correction) to see both units side by side, 40 to 400 mg/dL in steps of 10",
      "The whole range fits on one screen without scrolling on a normal phone, split into two tables sitting next to each other",
      "Rows are colour-coded with the same bands as the Time in Range chart (very low, low, target, high, very high)",
      "Works the same whichever unit the app is set to; close it with the X, by tapping outside it, or with Escape"
    ]
  },
  {
    version: "2.4.6",
    date: "2026-10-05",
    summary: "The Ratio pill is now exactly centred between the carbs pill and Eating Out, and the gap under the Active Insulin banner is much tighter.",
    changes: [
      "Ratio pill vertically centred between the carbs pill above and the Eating Out pill below -- it was sitting about 3px too high, and the three pills were different heights",
      "Space between the Active Insulin banner and the next section (Recently Logged / Add Food Item) cut from 28px to 12px -- an empty, invisible container was adding 12px on its own"
    ]
  },
  {
    version: "2.4.5",
    date: "2026-10-05",
    summary: "Fixed both reports printing as a blank page, plus several accessibility and styling fixes found in a CSS review.",
    changes: [
      "Printing a report (Save as PDF) gave a blank page for both the Summary Report and the clinic report -- fixed, and reports now always print dark-on-white even when the app is in dark mode",
      "The clinic report keeps a light palette on screen too, instead of pale text on a white page in dark mode",
      "Keyboard focus is now visible on the glucose, manual correction and Eating Out inputs, and on settings switches",
      "Recently Logged chips and the clinic report toolbar had no background colour (they referenced theme variables that didn't exist) -- they now match the rest of the app",
      "With Reduce Motion turned on, the pulsing log button and loading spinner now actually stop instead of repeating rapidly"
    ]
  },
  {
    version: "2.4.4",
    date: "2026-10-04",
    summary: "Fixed real crowding in the dose card's top row when a live glucose reading, Eating Out, and Ratio all showed at once, and fixed the Meal insulin dose label rendering oversized.",
    changes: [
      "The top row (live glucose, carbs status, reset) was overflowing and wrapping badly when a live Nightscout reading was showing at the same time as Eating Out -- Ratio moved back next to the dose value, which has consistent free space for it regardless of what else is showing",
      "Fixed the \"Meal insulin dose\" label rendering at browser-default size instead of matching \"Current glucose\" next to it"
    ]
  },
  {
    version: "2.4.3",
    date: "2026-10-04",
    summary: "Rebuilt the dose card's layout: Correction, Treating a Low and Eating Out now fill the full bar edge to edge, and Ratio moved into the top row as a compact badge.",
    changes: [
      "Correction, Treating a Low and Eating Out now stretch to fill the whole width of the bar, instead of sitting at their natural size with empty space left over",
      "Ratio moved out of its own row entirely and into the top row next to the carbs badge, as a small dark badge rather than a full-size pill"
    ]
  },
  {
    version: "2.4.2",
    date: "2026-10-04",
    summary: "Correction, Treating a Low and Eating Out now sit together on one line, with Ratio moved above them to the right in a darker shade.",
    changes: ["Ratio pill moved to its own row above the three toggles, right-aligned, with darker shading to set it apart from the on/off pills below it"]
  },
  {
    version: "2.4.1",
    date: "2026-10-04",
    summary: "Small layout tweak: Ratio now sits before Eating Out, with a slightly different shade since it isn't a toggle like the others.",
    changes: ["Ratio pill reordered and given a distinct shade from the on/off toggles next to it"]
  },
  {
    version: "2.4.0",
    date: "2026-10-04",
    summary: "Added Eating Out mode for logging insulin without a precise carb count, and condensed the food list to show more at a glance.",
    changes: [
      "New \"Eating Out\" button next to Correction and Treating a Low — skips food search entirely and lets you log the insulin dose you're giving directly, for meals where counting carbs precisely isn't realistic",
      "An Eating Out entry is clearly marked in History (\"Eating out — carbs not logged\") rather than looking like a correction-only entry",
      "The clinic report now counts Eating Out meals in your meal total and insulin average, and lists how many meals had no carb count, instead of silently excluding them",
      "Food list items are now condensed onto a single line each — noticeably more fit on screen at once"
    ]
  },
  {
    version: "2.3.0",
    date: "2026-10-04",
    summary: "Correction can now be entered manually, skipping the glucose/ISF calculation when you'd rather set the dose yourself.",
    changes: [
      "Added \"Enter dose manually\" under Correction — type a units amount directly instead of a glucose reading, for days the automatic calculation isn't what you want",
      "A manual dose is used exactly as typed, not rounded to your usual dose step",
      "Starts fresh in automatic mode for every new meal, rather than carrying a manual override into an unrelated future dose",
      "Fixed: editing a manually-corrected meal afterward could show a misleading preview as if the correction had been dropped — the dose itself was always saved correctly, this was a display-only issue"
    ]
  },
  {
    version: "2.2.1",
    date: "2026-10-03",
    summary: "Boot speed improvements: fewer network round-trips at startup, and static files load instantly from cache instead of re-fetching every time.",
    changes: [
      "Merged two separate startup database checks (passphrase lookup + loading your data) into one",
      "A background local backup no longer makes the first screen wait on it",
      "App files now load instantly from cache and quietly check for updates in the background, instead of re-downloading everything fresh on every single open",
      "The food database file no longer blocks the rest of the app from starting to load alongside it",
      "Fixed two app files (Face ID, glucose charts) missing from the offline cache list"
    ]
  },
  {
    version: "2.2.0",
    date: "2026-10-03",
    summary: "Quick-carb chips for treating lows, a \"Recently Logged\" row for one-tap repeat meals, and a clinic report you can generate and save as a PDF.",
    changes: [
      "Treating a Low now has 15g/20g/30g quick-add buttons — one tap logs carbs only, no food search needed",
      "Added a \"Recently Logged\" row above food search showing your last few distinct meals, one tap to log the same thing again — can be turned off in Settings → General if you'd rather not see it",
      "Added \"Generate clinic report\" in History → Glucose: a printable summary (glucose stats, time in range, daily pattern, and what you've actually been logging) you can save as a PDF for a doctor visit — works even without much glucose history",
      "Fixed the Recently Logged row not showing up right after signing in"
    ]
  },
  {
    version: "2.1.0",
    date: "2026-10-02",
    summary: "Added a real glucose history (not just live readings), a Daily Pattern/Time in Range tab, Face ID unlock, and an Apple Health export.",
    changes: [
      "Glucose readings are now saved to your own database as they're fetched, not just shown live — this is what makes everything below possible",
      "New History → Glucose tab: a daily pattern chart (median + percentile bands, adjustable), a Time in Range breakdown, and real stats (average, estimated A1c, time in range) over 7/14/30/90 days",
      "Added a one-time \"Import history from Nightscout\" backfill (Settings → Nightscout Sync) to seed that history from what Nightscout already has",
      "Fixed glucose charts silently truncating to Supabase's row-return cap on large windows, and sped up loading by fetching in parallel instead of one page at a time",
      "Fixed the glucose charts' vertical scale wasting space on the 0–70 range, which made real variation look flatter than it was",
      "Passphrase-locked devices now stay unlocked until you lock them again or fully close the app, instead of re-prompting on every reload",
      "Added optional Face ID / Touch ID unlock as a faster alternative to retyping your passphrase (the passphrase itself still exists and still matters)",
      "Added a read-only Health export endpoint so an iOS Shortcut can pull recent insulin doses and carbs into Apple Health automatically",
      "Internal: another ~250 automated tests added across this work"
    ]
  },
  {
    version: "2.0.0",
    date: "2026-09-28",
    summary: "Multi-device sync no longer loses data; Nightscout sync now follows edits and deletes; big safety net added underneath everything.",
    changes: [
      "Fixed: using the app on two devices could silently overwrite meals logged on the other one — changes from both devices are now merged instead",
      "Fixed: deleting a meal could come back if another device synced afterwards — deletes now stick",
      "Editing or deleting a logged meal now updates or removes it in Nightscout too (previously only the first write ever reached Nightscout); this can be turned off in Settings",
      "Nightscout can now send each meal as one combined entry or as separate carb/insulin entries — your choice in Settings",
      "The Nightscout connection now goes through a rewritten, hardened proxy (no more open-URL risk) — old direct-URL fallback still works if you're briefly offline",
      "Fixed a security issue where a food's saved name/unit could run code on the History screen",
      "History now loads instantly regardless of how many meals you have (older meals load with a \"Show older\" button), and can be searched",
      "Added a Nightscout sync status badge on each meal in History — tap it to see details or retry a failed one",
      "Fixed: editing a \"treating a low\" entry could accidentally add back an insulin dose",
      "Fixed: correction-only entries (no food) couldn't be saved from the edit sheet",
      "Fixed: editing a meal's items didn't recompute how quickly its carbs are absorbed, leaving Active Insulin & Carbs slightly stale afterwards",
      "This device now automatically keeps its last 10 backups (Settings → Data), so a bad sync or accidental import/delete can be undone",
      "Added a Diagnostics report (Settings → Data) — a copyable, redacted summary to help track down sync or Nightscout problems",
      "Alerts and confirmations now use the app's own style instead of the browser's plain pop-ups",
      "Added offline caching (a service worker) that updates itself automatically on each new deploy, so you are never stuck on stale code",
      "Internal: rebuilt on a tested module architecture (over 140 automated tests covering the sync/merge logic, Nightscout delivery, and the security proxy)"
    ]
  },
  {
    version: "1.12.1",
    date: "2026-09-28",
    summary: "The food list now uses the full window height on tablets and computers.",
    changes: [
      "On wider screens the Add Food list grows to fill the window instead of stopping at a fixed height, so you see many more foods at once",
      "Phones are unchanged, and the list never gets shorter than before on small windows"
    ]
  },
  {
    version: "1.12.0",
    date: "2026-09-28",
    summary: "Trends overhaul: real axes and averages, tap any day for exact numbers, meal vs correction insulin, and a per-meal breakdown.",
    changes: [
      "Charts now have proper axes, a dashed average line, weekend shading and weekday labels, with today highlighted",
      "Tap any day to see its exact carbs and insulin -- the same day lights up in both charts so you can compare them",
      "Insulin bars now split meal insulin from correction insulin, with the correction share shown underneath",
      "New insight cards: carbs per unit, corrections, and lows treated",
      "New 'By meal' card comparing average carbs, dose and g-per-unit for breakfast, lunch, dinner and snacks",
      "Averages now use complete days only (today is left out until it's over) so a half-finished day no longer drags them down",
      "Fixed day buckets breaking across clock changes, which would have blanked days in the charts after 25 October"
    ]
  },
  {
    version: "1.11.1",
    date: "2026-09-27",
    summary: "Actually fixed the Active Insulin & Carbs panel's spacing this time -- the chevron was leaving ~100px of dead space after it.",
    changes: [
      "The stat content and the chevron are now properly balanced across the full row, instead of clustering left with a large empty gap afterward",
      "The chevron sits at the true trailing edge of the panel, matching standard disclosure-indicator placement"
    ]
  },
  {
    version: "1.11.0",
    date: "2026-09-27",
    summary: "The Active Insulin & Carbs graph now has three tabs: the forward projection, today's real history, and (with Nightscout) an actual glucose trend.",
    changes: [
      "Added tabs to the graph: \"Now\" (the existing forward projection), \"Today\" (what actually happened from midnight to now), and \"Glucose\" (a real CGM trend from Nightscout, when configured)",
      "The Glucose tab shows the last ~6 hours with the standard 70\u2013180 range shaded, using the same Supabase proxy as the rest of Nightscout sync",
      "Fixed a label overlap on the Today tab, where \"now\" and the end-of-graph time always coincide"
    ]
  },
  {
    version: "1.10.5",
    date: "2026-09-27",
    summary: "Test Connection now shows Nightscout's actual response (including the created-document id), to diagnose writes that report success but don't persist.",
    changes: [
      "The write proxy now forwards Nightscout's real response body instead of a plain yes/no",
      "Test Connection and every real sync now report the id Nightscout assigned the new record, or a clear note when one wasn't returned",
      "This surfaces cases where a write reports success but nothing actually lands in the treatments collection"
    ]
  },
  {
    version: "1.10.4",
    date: "2026-09-27",
    summary: "System Status now shows Nightscout read and write separately, and Test Connection reports the real, complete picture.",
    changes: [
      "Split \"Nightscout Sync\" into separate, auditable Read and Write rows, showing which path (Supabase proxy or direct) actually succeeded and when",
      "Both rows reflect real usage automatically -- every actual fetch or sync updates them, not just a manual test",
      "Test Connection now actually exercises the Supabase proxy for both read and write, instead of only ever testing the direct path -- so it no longer says \"could not reach\" when sync is genuinely working via the proxy"
    ]
  },
  {
    version: "1.10.3",
    date: "2026-09-27",
    summary: "Nightscout sync (carbs and insulin) now also routes through the Supabase proxy, fixing the CORS block that stopped writes before.",
    changes: [
      "New Supabase Edge Function (write-nightscout-treatment) posts meal/correction data to Nightscout server-side",
      "Meal sync and the queued-retry sync both now try this proxy first when signed in, falling back to a direct request otherwise",
      "Test Connection now clarifies that a direct CORS failure doesn't mean sync itself is broken, since the proxy covers it"
    ]
  },
  {
    version: "1.10.2",
    date: "2026-09-27",
    summary: "Nightscout glucose fetch now routes through a Supabase proxy first, sidestepping the CORS block entirely when you're signed in.",
    changes: [
      "New Supabase Edge Function (fetch-nightscout-glucose) makes the Nightscout request server-side, where browser CORS restrictions don't apply",
      "Fetch from Nightscout now tries this proxy first when signed in to Cloud Sync, falling back to a direct request otherwise",
      "Clear messaging when the proxy isn't available because you're not signed in"
    ]
  },
  {
    version: "1.10.1",
    date: "2026-09-27",
    summary: "Fixed an oversized logged-time field and a wasted line taken up by the reset icon.",
    changes: [
      "The logged-time field in Edit Meal now sizes to its content instead of stretching full width",
      "Moved the reset (trash) icon up next to the carbs pill, so it no longer forces the dose card's pills onto an extra line by itself"
    ]
  },
  {
    version: "1.10.0",
    date: "2026-09-27",
    summary: "Edit a meal's logged time (with Active Insulin & Carbs updating to match), and a more compact dose card.",
    changes: [
      "Edit Meal now includes the logged time — changing it correctly re-sorts History and recalculates Active Insulin & Carbs",
      "Reduced the size of the dose card at the top of the Calculator — smaller text, tighter spacing, pills now fit on one line"
    ]
  },
  {
    version: "1.9.0",
    date: "2026-09-27",
    summary: "Log carbs with no insulin when treating a low, and optionally pull your glucose straight from Nightscout.",
    changes: [
      "New \"Treating a Low\" toggle — logs your food and carbs as usual but always records zero insulin, regardless of your ratio",
      "Carbs logged this way still count toward Carbs on Board; insulin correctly stays at zero on the Active Insulin & Carbs panel",
      "New \"Fetch from Nightscout\" option in the Correction row, pulling your latest CGM reading (shows its age, and flags it if it's more than 15 minutes stale)"
    ]
  },
  {
    version: "1.8.0",
    date: "2026-09-26",
    summary: "The Active Insulin & Carbs graph now shows real axis values, and corrections can optionally account for IOB.",
    changes: [
      "The graph now shows actual insulin (units) and carb (grams) values on its axes, color-matched to each line, plus hourly time ticks",
      "New optional setting (off by default): subtract active insulin from a correction dose, the same way pump bolus calculators do — your meal dose is never affected",
      "When active, the Calculator shows the exact breakdown (e.g. \"Correction: 4u − 3.6u IOB = 0.4u\") rather than hiding the adjustment"
    ]
  },
  {
    version: "1.7.0",
    date: "2026-09-26",
    summary: "The Active Insulin & Carbs panel is now tappable for a graph, and more compact.",
    changes: [
      "Tap the Active Insulin & Carbs panel to see a graph of insulin and carbs projected forward until both clear",
      "Made the panel itself noticeably smaller",
      "Moved its Insulin & Carb Timing settings into the Insulin Ratios tab, alongside your other dosing settings"
    ]
  },
  {
    version: "1.6.0",
    date: "2026-09-26",
    summary: "You can now log a correction on its own, with no food required.",
    changes: [
      "The Log button now works for a correction-only entry (no food added)",
      "Correction-only entries get their own label and icon in History, instead of being mislabeled by time of day",
      "Active Insulin & Carbs correctly counts a correction-only dose as IOB"
    ]
  },
  {
    version: "1.5.0",
    date: "2026-09-26",
    summary: "New: an Active Insulin & Carbs panel on the Calculator, estimating what's still on board.",
    changes: [
      "Added an Active Insulin & Carbs panel showing estimated IOB and COB, with time until each clears",
      "Uses the same exponential insulin model as Loop/AndroidAPS/OpenAPS, with editable peak time and duration (presets for NovoRapid/Humalog and Fiasp/Lyumjev)",
      "Carb absorption time now editable per GI band in Settings",
      "Display only — these estimates never feed into your suggested dose"
    ]
  },
  {
    version: "1.4.0",
    date: "2026-09-25",
    summary: "Ratio editing on logged meals, clearer meal icons, and a quicker way to clear search.",
    changes: [
      "Edit a previously logged meal's insulin ratio, not just its items",
      "Breakfast, Lunch, and Dinner now each have a distinct, clearer icon",
      "Added a quick clear (×) button to the food search field"
    ]
  },
  {
    version: "1.3.1",
    date: "2026-09-25",
    summary: "A cloud sync bug that could lose history has been fixed, with a permanent safeguard added.",
    changes: [
      "Fixed a bug where a failed cloud sync could overwrite real data with an empty state",
      "Added a general safeguard that blocks any future sync from silently erasing existing history",
      "Added a System Status panel showing cloud sync, Nightscout, and offline status at a glance"
    ]
  },
  {
    version: "1.3.0",
    date: "2026-09-25",
    summary: "Personalize your background, and let the app follow your device's appearance automatically.",
    changes: [
      "Added custom background colors, independent of your color theme",
      'Added "Match System Appearance" to follow your device\'s light/dark setting automatically'
    ]
  },
  {
    version: "1.2.2",
    date: "2026-09-25",
    summary: "A visual refresh across Settings for better consistency and readability.",
    changes: [
      "Insulin ratio rows are now color-coded to match the 24h timeline",
      "Distinct icons and colors for Account, Nightscout, and Privacy sections",
      "Reduced clutter and tightened spacing throughout Settings and the Food Library"
    ]
  },
  {
    version: "1.2.1",
    date: "2026-09-25",
    summary: "Faster logging with a sticky Log button, and a more compact calculator.",
    changes: [
      "The Log Meal button now stays fixed at the bottom of the screen",
      "Reduced font sizes and spacing across the calculator for more content per screen"
    ]
  },
  {
    version: "1.2.0",
    date: "2026-09-25",
    summary: "Glycemic index tracking, so you can see how a meal might affect your blood sugar.",
    changes: [
      "Added glycemic index (GI) to many common foods",
      "Meals now show a carb-weighted compound GI, not just total carbs"
    ]
  },
  {
    version: "1.1.0",
    date: "2026-09-25",
    summary: "Unit-based foods, trends, and Nightscout integration.",
    changes: [
      'Foods can now be logged by quantity (e.g. "1 slice") instead of just grams',
      "Added a Trends view with daily carb and dose charts",
      "Added automatic Nightscout sync for logged meals"
    ]
  },
  {
    version: "1.0.0",
    date: "2026-09-25",
    summary: "The original rebuild — a dependency-free, static version of the Base44 app.",
    changes: [
      "Full rebuild of the original insulin dose calculator as a static web app",
      "Runs entirely in your browser — nothing is sent anywhere unless you set up sync"
    ]
  }
];
