# @sltsh/aion-css

Use the [Aion](https://aion.slt.sh) colours in your own site or app. You get the dark and light
schemes as CSS custom properties, a Tailwind v4 `@theme` block and [Shiki themes](#shiki) for code.

```sh
npm install @sltsh/aion-css
```

| File | What it holds |
|---|---|
| `aion.css` | Both schemes, the page colours and rules for plain HTML: links, buttons, fields, tables, code |
| `aion.vars.css` | Both schemes and the page colours only, for a site with its own components |
| `aion.theme.css` | The Tailwind v4 names. Add it after `aion.vars.css` |

```css
@import "@sltsh/aion-css/aion.css";
```

With `aion.css`, a page that sets no colours of its own already renders correctly. `aion.css` contains
`aion.vars.css`, so import one of the two. `aion.vars.css` is in versions after 1.8.0. Every element rule lives in the `base` cascade layer, so any
utility or component layer overrides it.

## Schemes

| Selector | Effect |
|---|---|
| `:root` | dark, the default |
| `@media (prefers-color-scheme: light)` on `:root:not([data-theme])` | follows the system |
| `[data-theme="light"]` | forces light |
| `[data-theme="dark"]` | forces dark |

An explicit `data-theme` always wins over the system preference. It also works on a section inside a
page: the section gets its own background and text colour.

The light values are written and contrast-checked separately, not derived from the dark ones. For
the palette and its release status, see the [Light variant guide](../../docs/LIGHT.md).

## Variables

| Prefix | Example |
|---|---|
| `--aion-bg-` | `--aion-bg-page`, `--aion-bg-surface`, `--aion-bg-raised` |
| `--aion-fg-` | `--aion-fg-primary`, `--aion-fg-secondary`, `--aion-fg-dim` |
| `--aion-border-` | `--aion-border-hairline`, `--aion-border-ui`, `--aion-border-focus` |
| `--aion-<accent>-` | `--aion-gold-text`, `--aion-gold-border`, `--aion-gold-subtle` |
| | `--aion-gold-line`, `--aion-gold-fill`, `--aion-gold-on-fill` |
| | `--aion-gold-fill-hover` and `--aion-blue-fill-hover`, for those two only |
| `--aion-chart-` | `--aion-chart-1` to `--aion-chart-6` |
| `--aion-shadow` | The colour of a shadow. A menu without an outline needs one on all four sides: `box-shadow: 0 0 1px var(--aion-shadow), 0 1px 3px var(--aion-shadow), 0 10px 28px -6px var(--aion-shadow)` |
| `--aion-status-` | `--aion-status-error-text`, `--aion-status-error-subtle` |
| | `--aion-status-error-fill`, `--aion-status-error-on-fill`, `--aion-status-error-fill-hover` |
| `--aion-syntax-` | `--aion-syntax-keyword`, `--aion-syntax-comment` |
| `--aion-ansi-` | `--aion-ansi-red`, `--aion-ansi-bright-red` |
| `--aion-overlay-` | `--aion-overlay-selection`, `--aion-overlay-find-match` |
| `--aion-diff-` | `--aion-diff-added`, `--aion-diff-removed-gutter` |

Gold is the primary accent and blue the secondary one. Blue is also the link colour, so use
it on fills, icons and borders and keep blue running text for links.

Use `text` for accent text, `line` for strokes, icons and focus rings, and `fill` with the `on-fill` of
the same name for a button or badge. In Dark the first three are one colour. In Light, gold, copper and
teal have a brighter `line` and `fill`, and blue a brighter `fill`; do not set text in any of them.

Three older names still work, but avoid them in new code. `--aion-<accent>-solid` is `text`,
`--aion-status-<status>-solid` and `-on-solid` are `fill` and `on-fill`, and `--aion-fg-on-accent` is
unreadable on the Light gold, copper and teal fills. `--aion-fg-muted` is the same colour as `--aion-fg-dim`.

For a selected row, tab or menu item, use `--aion-bg-selected` with primary, secondary, link or gold
text. `--aion-<accent>-subtle` is for badges and alerts.

`--aion-border-hairline` and `--aion-border-divider` are see-through, so a line looks equally strong on
every surface. They only separate. For the edge of a field or a filter chip, use `--aion-border-ui`.

| Surface | Use it for | Against the page, Dark | Light |
|---|---|---|---|
| `page` | The page | | |
| `surface` | A sidebar, top bar or band | a little lighter | a little darker |
| `raised` | A card | lighter | lighter |
| `input` | A field | lighter still | lighter still |
| `popover` | A menu or dialog, with `--aion-shadow` | the same as a field | the lightest |
| `code` | A code block | darker | lighter |
| `sunken` | An area below the page, such as a desk behind windows | darker | the darkest |
| `scrim` | The veil behind a dialog, see-through | | |

Three fills are see-through, so they show equally on every surface above: `hover` for a hovered row,
`button` for a plain button and `button-hover` for a hovered one. Give a row that has to cover what
scrolls beneath it, such as a sticky table header, a surface of its own under the hover.

## Edges and corners

Mark each edge once, with a change of surface or with a line, not with both.

- **A top bar, sidebar or card** has its own surface, so it needs no border.
- **A menu or dialog** has its surface and a shadow. `aion.css` gives `<dialog>` and `popover` both.
- **Table and list rows** share a surface, so a hairline parts them. End it where the text ends, not at
  the side of the card.
- **An alert** has its `-subtle` fill, so it needs no bar at the side.
- **A field** keeps `--aion-border-ui`, which shows where to type.

A filled control is one to press, an outlined one is for choosing or typing. Draw a filter chip with
`--aion-border-ui` and no fill, and fill it with `--aion-fg-primary` and `--aion-bg-page` text when it is on.

`aion.css` rounds controls, code and dialogs by `--aion-radius`, 3px. Set it on `:root` or on any part of
a page to change it, or to `0` for square corners. It is not in `aion.vars.css`.

## Charts

`--aion-chart-1` to `--aion-chart-6` are for the series of a chart. Use them in that order and do not skip
one: neighbours are picked to stay apart, also with red-green colour blindness. The order is the same in
both schemes, so a legend does not change with the theme.

- In a scatter plot, a map or anything else where any two colours can touch, use the first four only.
- With more than six series, group the rest as "Other". Do not start again at 1.
- Every colour is at least 3:1 on `page`, `surface`, `raised` and `popover`. That is enough for a bar or a
  line, not for text, so write labels in `--aion-fg-primary` or `--aion-fg-secondary`.
- Coral and green are series here, not error and success. Use the `--aion-status-` colours for those.

They have no Tailwind class, because shadcn/ui has its own `chart-1`. With shadcn/ui, set `--chart-1` to
`var(--aion-chart-1)` and so on.

## Buttons and fields

These rules are in `aion.css` only.

- A plain `<button>` is a neutral fill without a line. For the one main action, add
  `data-variant="primary"` and it is gold.
- A `disabled` control uses `--aion-fg-disabled`. A field also gets `--aion-bg-disabled`, and a button
  loses its fill and gets a hairline. Disabled text is below 4.5:1 on purpose, so do not use it for
  anything a reader needs.
- `<dialog>` and `popover` elements get the popover colours and a shadow, and a dialog gets the scrim.
- A field with `aria-invalid="true"`, or one the browser marks `:user-invalid`, gets the error colour on
  its edge. Say what is wrong in text as well.

## Tailwind

Import Tailwind first, then the variables and the Tailwind names:

```css
@import "tailwindcss";
@import "@sltsh/aion-css/aion.vars.css";
@import "@sltsh/aion-css/aion.theme.css";
```

Use `aion.vars.css` here and not `aion.css`. Tailwind components expect a button with no background, and
`aion.css` gives every button one.

Surfaces and borders have short names: `bg-page`, `bg-raised`, `bg-selected`, `border-hairline`,
`border-ui`. Everything else, and text, uses the full name: `text-fg-primary`, `bg-gold-fill`,
`text-status-error-text`. `bg-bg-input` and `bg-bg-popover` also stay long, because shadcn/ui has its own
`bg-input` and `bg-popover`.

`aion.theme.css` maps every variable except the overlays and charts with `@theme inline`, so `bg-raised` and
`text-fg-primary` resolve at the element that carries the class. A plain `@theme` alias
resolves at the root instead, and a utility inside a nested `[data-theme="light"]` region
then keeps the root's dark value.

## Shiki

Versions after 1.7.0 also carry both schemes as [Shiki](https://shiki.style) themes, with the syntax
rules of the VS Code theme:

```js
import { codeToHtml } from 'shiki';
import aion from '@sltsh/aion-css/shiki/aion.json' with { type: 'json' };
import aionLight from '@sltsh/aion-css/shiki/aion-light.json' with { type: 'json' };

const html = await codeToHtml(code, { lang: 'ts', themes: { light: aionLight, dark: aion } });
```

Astro takes the same pair as `markdown.shikiConfig.themes`, and VitePress as `markdown.theme`.

## The selection

`::selection` sets a foreground as well as a background, so selected text is primary text
on the selection fill in both schemes. Selected code loses its syntax colour, which is
what a browser's own selection does. The alternative is a selection pale enough for every
foreground this package ships, and in the light scheme that is one step off the page.

## Known limits

Accent text is guaranteed legible on `page`, `surface`, `raised` and on its own subtle
fill. It is not guaranteed on a hovered row, which uses primary or secondary text. `--aion-fg-dim` is
guaranteed on `page`, `surface`, `raised` and `popover`, not on `sunken` or a hovered row.

`--aion-border-ui` clears the 3:1 non-text floor on `input`, `popover`, `raised`, `surface` and
`page`. In Light it is lower on `sunken`. A plain button has no edge that clears it: its label and its fill
are what mark it.

The Light code block has the colour of a card. On a card or in a dialog, only its hairline shows.

In Windows high contrast mode the browser replaces these colours. Controls, dialogs and menus keep an
edge there (checked in Chromium's emulation, not on Windows), but a selected row loses its background,
so mark it in another way too, such as a check mark or `aria-current` with a border.

Every ratio here is a calculation over the emitted hex. Chromium 151 was used to check
the cascade, the nested-theme case and the selection foreground. No other browser and no
assistive technology was checked.

## Reading the variables from code

The package also exports its emitter, so a tool can read the variable map directly rather
than parse the stylesheet:

```js
import { dark, light, editorDark, editorLight } from '@sltsh/aion-css';
```

`dark` and `light` return a map of custom property name to emitted hex, with the same keys. `editorDark`
and `editorLight` return the colours of the editor themes, for a port to another app. They leave out the
names only a page needs, such as `--aion-bg-popover`.
Thirteen dark values and ten light ones carry an alpha byte.

## Licence

MIT.
