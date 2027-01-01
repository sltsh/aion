<p align="center">
  <a href="https://aion.slt.sh"><img src="assets/readme-hero.png" alt="Aion. Pick a side. One VS Code window, half in Aion and half in Aion Light" width="100%"></a>
</p>

<p align="center">
  <strong>Or take both.</strong> Aion is a free dark and light theme for your editor, terminal and notes,<br>
  with CSS and Tailwind for the sites you build.
</p>

<p align="center">
  <a href="#install"><strong>Install</strong></a> ·
  <a href="https://aion.slt.sh"><strong>Try it on your code</strong></a> ·
  <a href="https://aion.slt.sh/#palette">Palette</a> ·
  <a href="docs/LIGHT.md">Aion Light</a>
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=sltsh.aion-theme"><img src="https://img.shields.io/badge/VS%20Marketplace-install-blue?style=flat-square" alt="Visual Studio Marketplace"></a>
  <a href="https://open-vsx.org/extension/sltsh/aion-theme"><img src="https://img.shields.io/open-vsx/v/sltsh/aion-theme?label=Open%20VSX&style=flat-square" alt="Open VSX"></a>
  <a href="https://www.npmjs.com/package/@sltsh/aion-css"><img src="https://img.shields.io/npm/v/@sltsh/aion-css?label=npm&style=flat-square" alt="npm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-blue?style=flat-square" alt="MIT licence"></a>
</p>

For VS Code, run this and pick **Aion** or **Aion Light** from **Preferences: Color Theme**:

```bash
code --install-extension sltsh.aion-theme
```

Not sure yet? [Paste your own code into the live editor](https://aion.slt.sh) and see it in both
themes. The code stays in your browser. Using something else? [Find your app](#install).

## Faint text does not ship

Select a line, search for a word, open a diff. Your code has to stay readable in all of them before a
new version of Aion goes out. CI checks every colour against the surface it sits on, blended the way
the renderer blends it, and it does so on every branch. A colour below its floor stops the release.

Comments are where themes usually give in. Here is the lowest of eight syntax roles on a plain editor
line, against each theme's own editor background:

| Theme | Lowest ratio | Below 4.5:1 | Source |
|---|---|---|---|
| Aion | 6.95 | none | — |
| One Dark Pro | 3.73 | comment, variable | [One Dark Pro](https://github.com/Binaryify/OneDark-Pro/blob/master/themes/OneDark-Pro.json) @ `54c3280` |
| Ayu Mirage | 3.42 | comment | [Ayu Mirage](https://github.com/ayu-theme/vscode-ayu/blob/master/ayu-mirage.json) @ `444ef92` |
| Nord | 2.43 | comment, number | [Nord](https://github.com/nordtheme/visual-studio-code/blob/develop/themes/nord-color-theme.json) @ `8ead098` |
| Catppuccin Mocha | 5.81 | none | [Catppuccin Mocha](https://github.com/catppuccin/vscode/blob/main/packages/catppuccin-vsc/src/theme/tokens/index.ts) @ `befc9e6` |

That compares eight colours on one background, read on 2026-09-05 at the revision named;
it is not a measure of accessibility or usability.

<details>
<summary>What the gate checks</summary>

| What the gate checks | Count |
|---|---:|
| Rows measured | 12818 |
| Below their floor | 0 |
| Exempt rows, all documented | 5 |
| Reading states per syntax colour | 559 |
| Lowest ratio in a reading state | 4.50:1 |
| Interface keys the theme sets | 691 |
| TextMate rules | 64 |
| Semantic tokens | 32 |

The gate covers bases and diff states with every subset of the three reading highlights,
plus one other decoration at a time, intersected with producible renderer contexts.
It omits word highlight with hover highlight and a find range over a selected diff word,
as well as alternate find and diff-word registrations; it does not cover every
combination VS Code can draw. Every exemption is documented. [§3.1 of the design specification](DESIGN.md#31-the-states-the-floor-covers)
lists each state and the foreground that reads worst on it. Every table in this README is
generated from the token package, so the copy cannot drift from what ships.

</details>

## Colours you already know

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="assets/palette-light.svg">
    <img src="assets/palette-dark.svg" alt="The Aion accents and comment colour, each with its hex value" width="864">
  </picture>
</p>

Syntax follows the One Dark Pro role map: functions are blue, strings green, keywords violet and types
gold. Each hue is solved again in OKLCH so that it clears its contrast floor in every reading state the
gate covers. In the interface, gold marks where you are: the cursor, the focus ring, the search hit and
the active tab. Syntax has no italics.

## Your code is the deepest thing on the screen

The editor is the darkest surface in Aion. The sidebar, activity bar and status bar sit one step above
it, and the panel sits between the two.

<details>
<summary>How four other themes layer theirs</summary>

| Theme | Editor | Sidebar | Order |
|---|---|---|---|
| One Dark Pro | `#282c34` | `#21252b` | sidebar below editor |
| Ayu Mirage | `#242936` | `#1f2430` | sidebar below editor |
| Nord | `#2e3440` | `#2e3440` | one surface |
| Catppuccin Mocha | `#1e1e2e` | `#1e1e2e` | one surface |

</details>

## Also outside your editor

<p align="center">
  <a href="https://aion.slt.sh/#obsidian"><picture><source media="(prefers-color-scheme: light)" srcset="apps/site/public/aion-obsidian-light.webp"><img src="apps/site/public/aion-obsidian.webp" alt="A note in Obsidian with Aion" width="27%"></picture></a>
  <a href="https://aion.slt.sh/#t3code"><picture><source media="(prefers-color-scheme: light)" srcset="apps/site/public/aion-t3code-light.webp"><img src="apps/site/public/aion-t3code.webp" alt="A thread in T3 Code with Aion" width="34%"></picture></a>
  <a href="https://aion.slt.sh/#ovis"><picture><source media="(prefers-color-scheme: light)" srcset="apps/site/public/aion-ovis-light.webp"><img src="apps/site/public/aion-ovis.webp" alt="A workspace in Ovis with Aion" width="36%"></picture></a>
</p>

Obsidian, T3 Code and Ovis, in the theme your GitHub is set to. Colours are defined once and generated
for each app, so your terminal matches your editor.

## Install

| Use Aion in | Get started |
|---|---|
| **VS Code** | `code --install-extension sltsh.aion-theme`, or install from the [Marketplace](https://marketplace.visualstudio.com/items?itemName=sltsh.aion-theme). |
| **Cursor, Windsurf, VSCodium** | Search for **Aion** in the extensions view; it is published to [Open VSX](https://open-vsx.org/extension/sltsh/aion-theme). |
| **Obsidian** | [Install from the community directory](https://community.obsidian.md/themes/aion), or follow the [manual steps](packages/obsidian/README.md). |
| **CSS / Tailwind** | `npm install @sltsh/aion-css`; see the [CSS package](packages/css/README.md). |
| **An app not listed here** | The [colour-mapping guide](docs/APP-THEMING.md) says where each colour of the dark theme goes in an editor, desktop tool or dashboard. |

These apps take a theme file. Download it, then follow the steps behind the app's name:

| App | Theme file | Loaded in |
|---|---|---|
| [Windows Terminal](packages/terminal/README.md#windows-terminal) | [Aion and Aion Light](https://aion.slt.sh/downloads/aion-windows-terminal.json) | Windows Terminal, dark only |
| [Ghostty](packages/terminal/README.md#ghostty) | [Aion](https://aion.slt.sh/downloads/aion-ghostty) · [Aion Light](https://aion.slt.sh/downloads/aion-light-ghostty) | Ghostty 1.4.0 |
| [kitty](packages/terminal/README.md#kitty) | [Aion](https://aion.slt.sh/downloads/aion-kitty.conf) · [Aion Light](https://aion.slt.sh/downloads/aion-light-kitty.conf) | kitty 0.51.1 |
| [Alacritty](packages/terminal/README.md#alacritty) | [Aion](https://aion.slt.sh/downloads/aion-alacritty.toml) · [Aion Light](https://aion.slt.sh/downloads/aion-light-alacritty.toml) | Alacritty 0.13.2 and 0.15.1 |
| [WezTerm](packages/terminal/README.md#wezterm) | [Aion](https://aion.slt.sh/downloads/aion-wezterm.toml) · [Aion Light](https://aion.slt.sh/downloads/aion-light-wezterm.toml) | WezTerm 20240203 |
| [iTerm2](packages/terminal/README.md#iterm2) | [Aion](https://aion.slt.sh/downloads/aion.itermcolors) · [Aion Light](https://aion.slt.sh/downloads/aion-light.itermcolors) | Not opened in iTerm2 yet |
| [Herdr](packages/terminal/README.md#herdr) | [Aion and Aion Light](https://aion.slt.sh/downloads/aion-herdr.toml) | Herdr 0.9.5 |
| [Ovis](packages/terminal/README.md#ovis) | [Aion and Aion Light](https://aion.slt.sh/downloads/aion-ovis.json) | The Ovis demo |
| [T3 Code](packages/terminal/README.md#t3-code) | [Aion and Aion Light](https://aion.slt.sh/downloads/aion-t3code.json) | T3 Code 0.1.17 |
| [bat, delta and Sublime Text](packages/terminal/README.md#bat-delta-and-sublime-text) | [Aion](https://aion.slt.sh/downloads/aion.tmTheme) · [Aion Light](https://aion.slt.sh/downloads/aion-light.tmTheme) | bat 0.27.0, delta 0.25.0 |
| [Base16](packages/terminal/README.md#base16-and-base24) | [Aion](https://aion.slt.sh/downloads/aion-base16.yaml) · [Aion Light](https://aion.slt.sh/downloads/aion-light-base16.yaml) | Tinty 0.35.0 |
| [Base24](packages/terminal/README.md#base16-and-base24) | [Aion](https://aion.slt.sh/downloads/aion-base24.yaml) · [Aion Light](https://aion.slt.sh/downloads/aion-light-base24.yaml) | Tinty 0.35.0 |
| [Shiki](packages/terminal/README.md#shiki) | [Aion, on npm](https://www.npmjs.com/package/@sltsh/aion-css) · [Aion Light, on npm](https://www.npmjs.com/package/@sltsh/aion-css) | Shiki 4.8.2 |

"Loaded in" names the app and version that read the file without an error. It is not a review of how
Aion looks there. The Shiki themes are in versions of `@sltsh/aion-css` after 1.7.0.

Every app in both tables gets **Aion** and **Aion Light**. In the terminal files and in VS Code's own
terminal, the bright eight ANSI colours are byte-identical to the syntax accents.

## Aion Light

Aion Light is a daytime theme in its own right. The editor is the lightest surface, a pale grey
instead of white, so a full screen of code does not glare. The surfaces around it deepen in small
steps. Every syntax hue is solved again for that background, and a test keeps each pair of colours
far enough apart to tell by eye. Colours keep the roles they have in the dark theme: gold is still
the interaction accent, and comments stay quiet. The [Light guide](docs/LIGHT.md) covers its design and
availability.

## The name

Aion is the Ancient Greek αἰών: an age, an epoch, a span of existence.

## Contributing

Bug reports and ports are welcome. For a rendering issue, include the app version, a
screenshot and the steps to reproduce it. Colours are defined once in OKLCH and generated
everywhere else, so a palette change starts in `packages/tokens`. See
[CONTRIBUTING.md](CONTRIBUTING.md) for the repository layout, commands and release process.

## Licence

MIT, except SLT's name and wordmark, which are reserved. Archivo, Big Shoulders Display and Monaspace Neon
are SIL OFL 1.1; see `apps/site/public/fonts/LICENSE.txt`.
