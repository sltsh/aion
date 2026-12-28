<p align="center"><img src="https://raw.githubusercontent.com/sltsh/aion/main/assets/aion-lockup-horizontal-on-dark.png" alt="Aion" width="720"></p>

# Aion

**Your code is the deepest thing on the screen.**

Aion is a free dark and light theme with syntax colours you already know and comments you can
read. Gold marks where you are: the cursor, the focus ring, the search hit and the active tab.
There are no italics.

**[Try it on your own code](https://aion.slt.sh)** before you install it. Paste a file into the
live editor to see it in both themes. The code stays in your browser.

![Aion in VS Code: a TypeScript file in the editor, the Explorer on the left and a passing test run in the terminal panel](https://raw.githubusercontent.com/sltsh/aion/main/screenshots/vscode-dark.png)

## Works in your editor

| App | How to get Aion |
|---|---|
| VS Code | Search for **Aion** in the extensions view, then pick it under **Preferences: Color Theme**. |
| Cursor, Windsurf, VSCodium | Search for **Aion** in the extensions view. |
| T3 Code | Search for **Aion** under **Settings > Appearance > Add theme**. T3 Code converts the theme and keeps its own green and blue for success, information and added lines. The [T3 Code theme file](https://aion.slt.sh/downloads/aion-t3code.json) is made for it. |

Other apps that can import VS Code colour themes can use this package too, though they may
convert some colours. Obsidian, terminals, Sublime Text, bat, Shiki, CSS and more have
[their own versions](https://aion.slt.sh/#install).

## Why try Aion?

**There's nothing to relearn.** Syntax follows the One Dark Pro role map: functions are blue,
strings green, keywords violet and types gold.

**Your eye lands on the code.** In the dark theme the editor is the darkest surface. The sidebar,
the activity bar and the status bar sit one step above it, and the panel sits between the two. Of
the four themes compared below, two put the sidebar under the editor and two use one colour for
both. In Aion Light the editor is the lightest surface instead, a pale grey rather than white.

**You can read the comments.** Every colour is defined in OKLCH and checked against the surface it
sits on. The check fails on a syntax colour below 4.5:1, whether on a plain line or under a
current line, a selection, a word highlight or a diff fill. CI runs it on every branch, so no
release can carry a colour under its floor. The [few exemptions](#what-the-contrast-floor-covers)
are listed below.

## How the contrast compares

Measured across the same eight syntax roles, against each theme's own editor background,
on a plain editor line:

| Theme | Lowest ratio | Below 4.5:1 | Source |
|---|---|---|---|
| Aion | 6.95 | none | — |
| One Dark Pro | 3.73 | comment, variable | [One Dark Pro](https://github.com/Binaryify/OneDark-Pro/blob/master/themes/OneDark-Pro.json) @ `54c3280` |
| Ayu Mirage | 3.42 | comment | [Ayu Mirage](https://github.com/ayu-theme/vscode-ayu/blob/master/ayu-mirage.json) @ `444ef92` |
| Nord | 2.43 | comment, number | [Nord](https://github.com/nordtheme/visual-studio-code/blob/develop/themes/nord-color-theme.json) @ `8ead098` |
| Catppuccin Mocha | 5.81 | none | [Catppuccin Mocha](https://github.com/catppuccin/vscode/blob/main/packages/catppuccin-vsc/src/theme/tokens/index.ts) @ `befc9e6` |

This compares eight syntax roles on one background, without the highlights and diff fills Aion is
also checked under. It is not a measure of a theme's accessibility or usability. The values were
read from each definition on 2026-09-05, at the revision named, because themes change: One Dark
Pro's comment and Catppuccin's comment both moved between this table and the one before it.

## The palettes

You get two themes, **Aion** (`vs-dark`) and **Aion Light** (`vs`). They share the same syntax
selectors and semantic-token names. Each has its own measured surfaces, accents, overlays, diff
washes and integrated-terminal colours. The light palette is solved separately against its light
editor and panel, and a test keeps every pair of its accent colours far enough apart to tell by
eye. The [Aion Light guide](https://github.com/sltsh/aion/blob/main/docs/LIGHT.md)
covers its design and availability.

![Aion Light in VS Code: a TypeScript file in the editor, the Explorer on the left and a passing test run in the terminal panel](https://raw.githubusercontent.com/sltsh/aion/main/screenshots/vscode-light.png)

The table shows the main colours of the dark theme. The site lists
[every colour in both](https://aion.slt.sh/#palette).

| | Hex | | | Hex |
|---|---|---|---|---|
| editor | `#11151c` | | coral, variables | `#ed807e` |
| panel, terminal | `#14181f` | | copper, numbers | `#ea955f` |
| sidebar, status bar | `#171b22` | | gold, types | `#e4c058` |
| widget, menu | `#1e222a` | | green, strings | `#7bce88` |
| primary text | `#e2e8f3` | | teal, operators | `#59cdc8` |
| secondary text | `#a7acb7` | | blue, functions | `#7db2f7` |
| comment | `#98a0af` | | violet, keywords | `#bd96e9` |

Gold is the main accent. Blue is the secondary one, on quote bars, the remote indicator and
extension badges. Violet is a syntax hue and reaches only five interface keys: the two
bracket-cycle steps, the keyword symbol icon that mirrors the syntax colour, `charts.purple`
where an extension asks for the hue by name, and ANSI slot 13.

## What is inside

- The interface keys counted in the table below. The editor uses its own default for any key a
  theme does not set.
- TextMate rules and semantic tokens, kept in step with each other.
- Language overrides for Markdown, JSON, YAML, HTML, CSS and JSX/TSX.
- Bracket pairs that nest gold → teal → violet.
- A terminal whose bright eight are byte-identical to the syntax accents.
- **No italics.** Not on comments, not on keywords.

## Matching terminal

Ghostty, kitty, Alacritty, WezTerm, iTerm2 and Windows Terminal can use the same sixteen ANSI
colours, in Aion and in Aion Light. [Download the file for your
terminal](https://github.com/sltsh/aion/blob/main/packages/terminal/README.md).

## What the contrast floor covers

Every syntax colour in each generated theme, except in unused code, clears 4.5:1 on the editor,
the peek editor, a hover or suggest widget, and under a current-line highlight, a selection, a
word highlight, or a stack of the two the renderer can draw together. It clears it again with a
diff line wash, or a line wash and a word wash, painted on top of a plain line, a current line or
a selection. A find match keeps the colour under it: VS Code applies each of its two foreground
override keys to the other one's decoration, so the fills carry every syntax colour on their own.

| What the gate checks | Count |
|---|---:|
| Rows measured | 12754 |
| Below their floor | 0 |
| Exempt rows, all documented | 5 |
| Reading states per syntax colour | 559 |
| Lowest ratio in a reading state | 4.50:1 |
| Interface keys the theme sets | 624 |
| TextMate rules | 64 |
| Semantic tokens | 32 |

[§3.1 of the design specification](https://github.com/sltsh/aion/blob/main/DESIGN.md#31-the-states-the-floor-covers)
names every state, for both schemes, and the foreground that reads worst on it. A state outside
that table is outside the claim: the
current line and a selection are not stacked, because VS Code draws the current-line
background only while every selection is empty, and a diff wash is measured on a plain
line, a current line and a selection rather than on every decoration in the editor.

There are four kinds of exemption:

- The inactive line number sits at 4.25:1 in the dark theme. It is decorative. The light
  theme's corresponding line-number value clears the text floor.
- Hairline and divider borders sit below 3:1. They separate regions that already read as
  separate; the edges of controls do not use them.
- ANSI slot 0 reads 1.17:1 as a foreground on the panel. Applications can select it with SGR 30,
  so this is a real limitation. No dark scheme can fix it and
  keep slot 0 usable as a background, which is what SGR 40 and reverse video need. What
  slot 0 does guarantee is the other direction: ANSI white reads 6.66:1 on it and bright
  white 12.33:1, and black badge text clears the floor on every colour slot.
- Unused code, such as an import nothing uses, fades to 70% and keeps a dashed underline. The lowest
  ratio on a plain line is 3.99:1 in Aion and 3.27:1 in Aion Light, and under the worst stack of
  highlights 2.79:1 and 2.68:1. To turn both the fade and the underline off, set
  `"editor.showUnused": false`.

## Colour vision

Success and error separate by 0.06 in OKLCH lightness as well as by hue, and so do the
two diff gutter strips. A test asserts that gap on the pair that can hold it: the strips
are opaque, always drawn and never covered. The line washes cannot hold it: both are
lighter than the editor and about 0.02 apart, because a green wash
dark enough to open a 0.06 gap under a red one is invisible.

That is a palette invariant, not a claim of deuteranopia usability: it has not been
checked with a simulator or with users. Diff lines and problem markers carry a gutter
glyph and an icon as well as a colour, so the meaning does not rest on hue alone.

## Licence

MIT.
