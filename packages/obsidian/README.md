# Aion for Obsidian

Give your notes the same colours as your code. Headings step from gold to teal, copper and violet,
each top-level folder gets its own colour, and your fonts and density settings stay as they are.
One community theme covers **Dark** and **Light**.

![Aion Dark in Obsidian](../../screenshots/obsidian-dark.png)
![Aion Light in Obsidian](../../screenshots/obsidian-light.png)

### Phone layout preview

These captures use Obsidian's [built-in mobile emulation](https://docs.obsidian.md/Plugins/Getting%20started/Mobile%20development)
at a 390px viewport. They are not screenshots from an Android or iOS device.

![Aion Dark in Obsidian's phone emulator](../../screenshots/obsidian-phone-emulated-dark.png)
![Aion Light in Obsidian's phone emulator](../../screenshots/obsidian-phone-emulated-light.png)

## Install from Obsidian

Open **Settings → Appearance → Themes → Manage**, search for **Aion**, and select
**Install and use**. Switch **Base color scheme** between **Dark** and **Light** to use
both variants.

## Install manually

1. Download `aion-obsidian-X.Y.Z.zip` from the [latest release](https://github.com/sltsh/aion/releases/latest).
2. Extract it into your vault's `.obsidian/themes/`, which gives `.obsidian/themes/Aion/`.
3. In Obsidian, open **Settings → Appearance → Themes** and select **Aion**.
4. Switch **Base color scheme** between **Dark** and **Light** to see both variants.

The theme maps Obsidian's documented variables for surfaces, controls, text, Markdown,
code, navigation, tabs and dialogs. It does not ship fonts, images, scripts or remote
imports, so your existing font and density settings still apply.

Headings run gold, teal, copper and violet from H1 to H4; H5 and H6 stay secondary text.
Bold is coral and italic green, except inside a highlight, which keeps primary text in
every mode. Tags are blue pills. In the file explorer each top-level folder takes the next
of coral, copper, gold, green, teal and blue; the folders nested inside it, their
chevrons and the indentation guide inherit it, and files stay neutral. The cycle follows
Obsidian's sort, so renaming or reordering a folder can change its colour. Reading view
grades the space above H3 and H4–H6 and balances callout padding.

Heading and emphasis colours are checked on the page and under the selection. In Dark,
they also clear 4.5:1 inside one callout of each colour. In Light, heading and emphasis
colours inside a callout may fall below 4.5:1. Nested callouts stack tints and are outside
the contrast gate in both modes.

Obsidian's accent picker changes control accents such as buttons, checkboxes and accent
text. Aion's headings, tags, folder colours, the gold tab and ribbon marks, the active
file background, caret, focus ring and highlights keep their palette roles when a custom
accent is selected.
Custom accent colours are supplied by Obsidian and are outside Aion's contrast gate. Text on
them is dark on a light accent and light on a dark one.

In Light, buttons and selected filters use a brighter gold with dark text than headings and
links do; checkboxes, switches and the marks on tabs use a gold between the two.

## Build and release

Obsidian loads [`theme.css`](../../theme.css) and [`manifest.json`](../../manifest.json) from the
repository root. This package generates the CSS from Aion's emitted palette, so do not edit colours
in the generated sheet. Change `packages/tokens/src` and rebuild.

From the repository root, run `pnpm --filter @sltsh/aion-obsidian run build` after building the
token and CSS packages. The normal `pnpm run build` handles dependency order. The root
test suite checks that the committed CSS matches its generator, both variants contain
the same keys, and selected reading and focus pairs clear their contrast floors.

The repository-root manifest and stylesheet are included in the 1.1.1 Obsidian release.
The screenshots above were captured from the built sheet in an isolated Obsidian 1.16.2
vault. Desktop reading, Live Preview and Source mode were checked in both variants in 1.13.7,
and the settings window, with and without a custom accent, in 1.16.2;
the built-in phone emulator was checked at 390px. Android and iOS hardware remain unchecked.
The [Obsidian submission guide](https://docs.obsidian.md/themes/app-themes/submit-theme)
also requires a community listing submission after the GitHub release.
