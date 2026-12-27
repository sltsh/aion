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
| | `--aion-gold-fill-hover`, for gold only |
| `--aion-status-` | `--aion-status-error-text`, `--aion-status-error-subtle` |
| | `--aion-status-error-fill`, `--aion-status-error-on-fill` |
| `--aion-syntax-` | `--aion-syntax-keyword`, `--aion-syntax-comment` |
| `--aion-ansi-` | `--aion-ansi-red`, `--aion-ansi-bright-red` |
| `--aion-overlay-` | `--aion-overlay-selection`, `--aion-overlay-find-match` |
| `--aion-diff-` | `--aion-diff-added`, `--aion-diff-removed-gutter` |

Gold is the primary accent and blue the secondary one. Blue is also the link colour, so use
it on fills, icons and borders and keep blue running text for links.

Use `text` for accent text, `line` for strokes, icons and focus rings, and `fill` with the `on-fill` of
the same name for a button or badge. In Dark the first three are one colour. In Light, gold, copper and
teal have a brighter `line` and `fill`; do not set text in either.

Three older names still work, but avoid them in new code. `--aion-<accent>-solid` is `text`,
`--aion-status-<status>-solid` and `-on-solid` are `fill` and `on-fill`, and `--aion-fg-on-accent` is
unreadable on the Light gold, copper and teal fills.

For a selected row, tab or menu item, use `--aion-bg-selected` with primary, secondary, link or gold
text. `--aion-<accent>-subtle` is for badges and alerts.

`--aion-border-hairline` and `--aion-border-divider` are see-through, so a line looks equally strong on
every surface. They only separate. For the edge of a field or button, use `--aion-border-ui`.

| Surface | Use it for | Against the page, Dark | Light |
|---|---|---|---|
| `page` | The page | | |
| `surface` | A sidebar, band or code block | a little lighter | a little darker |
| `raised` | A card, menu or dialog | lighter | lighter |
| `input` | A field or plain button | lighter still | lighter still |
| `hover` | A hovered row or button | the lightest | darker |

## Buttons and fields

These rules are in `aion.css` only.

- A plain `<button>` is neutral. For the one main action, add `data-variant="primary"` and it is gold.
- A `disabled` control uses `--aion-bg-disabled` and `--aion-fg-disabled`. Disabled text is below 4.5:1
  on purpose, so do not use it for anything a reader needs.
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

`aion.theme.css` maps every variable except the overlays with `@theme inline`, so `bg-bg-raised` and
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
fill. It is not guaranteed on `hover`; hover rows use neutral text. `--aion-fg-dim` is guaranteed on
`page`, `surface` and `raised` only, and `--aion-fg-muted` is below 4.5:1 on every Dark surface.

`--aion-border-ui` clears the 3:1 non-text floor on `input`, `raised`, `surface` and
`page`. It is lower on `hover`, so a hovered button takes `--aion-fg-dim` for its edge.

Every ratio here is a calculation over the emitted hex. Chromium 151 was used to check
the cascade, the nested-theme case and the selection foreground. No other browser and no
assistive technology was checked.

## Reading the variables from code

The package also exports its emitter, so a tool can read the variable map directly rather
than parse the stylesheet:

```js
import { dark, light } from '@sltsh/aion-css';
```

Both return a map of custom property name to emitted hex, and both return the same keys.
Eight dark values and five light ones carry an alpha byte.

## Licence

MIT.
