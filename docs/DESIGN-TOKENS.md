# Design tokens

One file decides how Insulin Buddy looks: `design/tokens.json`.

```
design/tokens.json  ──►  node tools/make-tokens.mjs  ──►  tokens.css               (the web app)
                                                     └──►  design/DesignTokens.swift (the native iOS app)
```

Never edit the two generated files by hand. A unit test (`tests/unit/tokens.test.js`) fails if they drift from the JSON.

## What is in it

| Group | Tokens | Used as |
|---|---|---|
| Colour | `ink`, `ink-soft`, `paper`, `surface`, `line`, `amber`, `brick`, `brick-soft`, `green` (light and dark sets) | `var(--ink)` … |
| Palettes | six accent sets, each `acc-1`, `acc-2`, `acc-3` | `var(--acc-1)`; `data-palette` picks the set |
| Radius | `xs` 8, `s` 10, `m` 16, `l` 22, `pill` | `var(--radius-m)` |
| Spacing | `3xs` 4, `2xs` 6, `xs` 8, `s` 10, `m` 12, `l` 16, `xl` 24 | `var(--space-m)` |
| Type | `2xs` 0.68rem … `body` 1rem, `h3`, `h2`, `h1` | `var(--fs-s)` |
| Motion | `fast`, `base`, `ease` | `var(--motion-base)` |
| Glass | light and dark sets plus the blur recipe | `var(--glass-bg)` … (web only) |

Hero numerals (the dose figure, insight totals: 1.5 to 2rem) are deliberately outside the type scale.

## Changing the look

1. Edit the value in `design/tokens.json`.
2. `node tools/make-tokens.mjs`
3. `node tools/make-diagnose.mjs`, then `npm test`.

A "redesign" is mostly this: new colours, a rounder or tighter radius scale, a different type scale. Structure changes (which screens exist) are separate and live in `index.html` and `app.js`.

## Touch and mouse layouts (2.82.2)

`js/boot-head.js` sets `html[data-input="touch"|"mouse"]` before the first paint: mouse for a precise, hovering pointer on a
computer (a PC or Mac, including a touchscreen laptop since 2.103.1), touch for iPhone, iPad (even with a trackpad), Android and
anything without a precise pointer. Settings > General >
Layout can force either on one device. Everything the mouse layout changes lives in the MOUSE LAYOUT block at the end of
`style.css`, scoped to `html[data-input="mouse"]`: it remaps `--rem` (14px), the spacing scale, `--field-h` (38px) and
`--tap` (34px), floors `--fs-xs`/`--fs-2xs`, and adds hover states. Touch never reads any of it, so a change there can't
move the iPhone or iPad. Field text uses `--fs-input` (at least 16px on touch so iOS never zooms; `--rem` with a mouse).

## Guard rails

`tests/unit/tokens.test.js` also checks that every `var(--x)` used by the app is defined, and that `style.css` has no raw radius above a hairline or raw text size below 1.2rem. New CSS should use the tokens.

Rendered sizes (2.155.1): `tests/e2e/type-audit.js` measures the text as it's drawn (charts at their scaled size) and
`tests/e2e/type-audit.e2e.js` fails on text under 11 px (10 px with a mouse), sizes off the scale, lines that touch, and wrapped
text tighter than 1.2. `tests/e2e/layout-sweep.mjs` runs it over every screen and sheet. Charts are drawn at the width they are
shown at, with 11 px labels: never scale a phone-width drawing up. Small supporting text has line height 1.4, names 1.3.

## For the iOS app

`design/DesignTokens.swift` has the same colours, palettes, radii, spacing and point sizes (1rem = 16pt). Liquid Glass is **not** exported: SwiftUI gets the real system material, so the CSS glass recipe is a web-only stand-in.

## Screens (since 2.30.0)

Three tabs: **Calculator**, **Insights** (Meals, Trends, Glucose), **Settings** (Dosing, Library, Data; General opens from the cog at the top right). The Calculator's **Browse** sheet picks from the library. Internally the Insights view is still `view-history` / `data-target="history"` so saved places, tests and links keep working.
