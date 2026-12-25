<p align="center">
  <img src="assets/aion-lockup-horizontal.png" alt="Aion" width="560">
</p>

<p align="center">
  <strong>Your code is the deepest thing on the screen.</strong><br>
  Aion is a free dark and light theme for your editor, terminal and notes.<br>
  Syntax colours you already know, comments you can read, gold for focus and no italics.
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=sltsh.aion-theme"><img src="https://img.shields.io/badge/VS%20Marketplace-install-blue" alt="Visual Studio Marketplace"></a>
  <a href="https://open-vsx.org/extension/sltsh/aion-theme"><img src="https://img.shields.io/open-vsx/v/sltsh/aion-theme?label=Open%20VSX" alt="Open VSX"></a>
  <a href="https://www.npmjs.com/package/@sltsh/aion-css"><img src="https://img.shields.io/npm/v/@sltsh/aion-css?label=npm" alt="npm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-blue" alt="MIT licence"></a>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="https://aion.slt.sh">Try it on your code</a> ·
  <a href="https://aion.slt.sh/#palette">Palette</a> ·
  <a href="docs/LIGHT.md">Aion Light</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="screenshots/vscode-light.png">
    <img src="screenshots/vscode-dark.png" alt="Aion in VS Code: a TypeScript file in the editor, the Explorer on the left and a passing test run in the terminal panel" width="880">
  </picture>
</p>

**[Paste your own code into the live editor](https://aion.slt.sh)** to see it in Aion before you
install anything. The code stays in your browser.

If you like it in VS Code, run this and pick **Aion** or **Aion Light** from
**Preferences: Color Theme**:

```bash
code --install-extension sltsh.aion-theme
```

Aion is also available for Cursor, Windsurf, VSCodium, Obsidian, Ghostty, kitty, Windows Terminal
and more. [Find your app](#install).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="assets/palette-light.svg">
    <img src="assets/palette-dark.svg" alt="The Aion accents and comment colour, each with its hex value" width="864">
  </picture>
</p>

## Why Aion

**Your eye lands on the code.** The editor is the darkest surface in Aion. The sidebar,
activity bar and status bar sit one step above it, and the panel sits between the two. Of the
four themes compared here, two do the opposite and two use one colour for both:

| Theme | Editor | Sidebar | Order |
|---|---|---|---|
| One Dark Pro | `#282c34` | `#21252b` | sidebar below editor |
| Ayu Mirage | `#242936` | `#1f2430` | sidebar below editor |
| Nord | `#2e3440` | `#2e3440` | one surface |
| Catppuccin Mocha | `#1e1e2e` | `#1e1e2e` | one surface |

**There's nothing to relearn.** Syntax follows the One Dark Pro role map: functions are blue,
strings green, keywords violet and types gold. Each hue is solved again in OKLCH so that it
clears its contrast floor in every reading state the gate covers. In the interface, gold marks
where you are: the cursor, the focus ring, the search hit and the active tab.

**You can read the comments.** They stay quiet without going faint. CI checks every colour against
the surface it sits on, including under a current-line highlight, a selection, a word highlight
and a diff fill, composited the way the renderer composites them. The check runs on every branch,
so a colour below its floor cannot ship.

Here is the lowest of eight syntax roles on a plain editor line, against each theme's own
editor background:

| Theme | Lowest ratio | Below 4.5:1 | Source |
|---|---|---|---|
| Aion | 6.95 | none | — |
| One Dark Pro | 3.73 | comment, variable | [One Dark Pro](https://github.com/Binaryify/OneDark-Pro/blob/master/themes/OneDark-Pro.json) @ `54c3280` |
| Ayu Mirage | 3.42 | comment | [Ayu Mirage](https://github.com/ayu-theme/vscode-ayu/blob/master/ayu-mirage.json) @ `444ef92` |
| Nord | 2.43 | comment, number | [Nord](https://github.com/nordtheme/visual-studio-code/blob/develop/themes/nord-color-theme.json) @ `8ead098` |
| Catppuccin Mocha | 5.81 | none | [Catppuccin Mocha](https://github.com/catppuccin/vscode/blob/main/packages/catppuccin-vsc/src/theme/tokens/index.ts) @ `befc9e6` |

That compares eight colours on one background, read on 2026-09-05 at the revision named;
it is not a measure of accessibility or usability. Comments are the usual casualty.

<details>
<summary>What the gate checks</summary>

| What the gate checks | Count |
|---|---:|
| Rows measured | 12647 |
| Below their floor | 0 |
| Exempt rows, all documented | 5 |
| Reading states per syntax colour | 559 |
| Lowest ratio in a reading state | 4.50:1 |
| Interface keys the theme sets | 624 |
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

## Beyond the editor

The same palette carries into Obsidian, in both modes:

<table>
  <tr>
    <td><img src="screenshots/obsidian-dark.png" alt="Aion Dark in Obsidian"></td>
    <td><img src="screenshots/obsidian-light.png" alt="Aion Light in Obsidian"></td>
  </tr>
</table>

The [Aion site](https://aion.slt.sh) is built on `@sltsh/aion-css` and switches between both
palettes. Its [palette section](https://aion.slt.sh/#palette) lists every colour by name.

The name comes from the Ancient Greek αἰών: an age, an epoch, a span of existence.

## Contributing

Bug reports and ports are welcome. For a rendering issue, include the app version, a
screenshot and the steps to reproduce it. Colours are defined once in OKLCH and generated
everywhere else, so a palette change starts in `packages/tokens`. See
[CONTRIBUTING.md](CONTRIBUTING.md) for the repository layout, commands and release process.

## Licence

MIT, except SLT's name and wordmark, which are reserved. Archivo and Monaspace Neon are SIL OFL 1.1; see `apps/lab/public/fonts/LICENSE.txt`.
