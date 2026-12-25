# Aion for terminals and other apps

Theme files for terminals, command-line tools and other apps that read one. Pick your app, download
its file and follow its steps. Every file is generated from the same tokens as the VS Code theme, so a
colour that changes there changes here in the same commit.

| App | Theme file | Loaded in |
|---|---|---|
| [Windows Terminal](#windows-terminal) | [Aion and Aion Light](https://aion.slt.sh/downloads/aion-windows-terminal.json) | Windows Terminal, dark only |
| [Ghostty](#ghostty) | [Aion](https://aion.slt.sh/downloads/aion-ghostty) · [Aion Light](https://aion.slt.sh/downloads/aion-light-ghostty) | Ghostty 1.4.0 |
| [kitty](#kitty) | [Aion](https://aion.slt.sh/downloads/aion-kitty.conf) · [Aion Light](https://aion.slt.sh/downloads/aion-light-kitty.conf) | kitty 0.51.1 |
| [Alacritty](#alacritty) | [Aion](https://aion.slt.sh/downloads/aion-alacritty.toml) · [Aion Light](https://aion.slt.sh/downloads/aion-light-alacritty.toml) | Alacritty 0.13.2 and 0.15.1 |
| [WezTerm](#wezterm) | [Aion](https://aion.slt.sh/downloads/aion-wezterm.toml) · [Aion Light](https://aion.slt.sh/downloads/aion-light-wezterm.toml) | WezTerm 20240203 |
| [iTerm2](#iterm2) | [Aion](https://aion.slt.sh/downloads/aion.itermcolors) · [Aion Light](https://aion.slt.sh/downloads/aion-light.itermcolors) | Not opened in iTerm2 yet |
| [Herdr](#herdr) | [Aion and Aion Light](https://aion.slt.sh/downloads/aion-herdr.toml) | Herdr 0.9.5 |
| [Ovis](#ovis) | [Aion and Aion Light](https://aion.slt.sh/downloads/aion-ovis.json) | The Ovis demo |
| [T3 Code](#t3-code) | [Aion and Aion Light](https://aion.slt.sh/downloads/aion-t3code.json) | T3 Code 0.1.17 |
| [bat, delta and Sublime Text](#bat-delta-and-sublime-text) | [Aion](https://aion.slt.sh/downloads/aion.tmTheme) · [Aion Light](https://aion.slt.sh/downloads/aion-light.tmTheme) | bat 0.27.0, delta 0.25.0 |
| [Base16](#base16-and-base24) | [Aion](https://aion.slt.sh/downloads/aion-base16.yaml) · [Aion Light](https://aion.slt.sh/downloads/aion-light-base16.yaml) | Tinty 0.35.0 |
| [Base24](#base16-and-base24) | [Aion](https://aion.slt.sh/downloads/aion-base24.yaml) · [Aion Light](https://aion.slt.sh/downloads/aion-light-base24.yaml) | Tinty 0.35.0 |
| [Shiki](#shiki) | [Aion, on npm](https://www.npmjs.com/package/@sltsh/aion-css) · [Aion Light, on npm](https://www.npmjs.com/package/@sltsh/aion-css) | Shiki 4.8.2 |

"Loaded in" names the app and version that read the file without an error. It does not say that
anyone reviewed how it looks there. The downloads follow the latest commit on `main`. Each
[GitHub release](https://github.com/sltsh/aion/releases) after 1.7.0 carries the files as they were
in that version.

## Windows Terminal

The Windows Terminal schemes come as a fragment extension or a settings snippet. Both carry the
same sixteen ANSI slots as the VS Code integrated terminal, so a shell looks the same in
either place.

The dark background is `#11151c`, the editor value. The VS Code panel sits one step lighter at
`#14181f`, because a panel inside a window needs to separate from the editor and a
standalone window does not. Aion Light does the same with its own editor value.

### Fragment extension, no settings edit

Save the file in the Windows Terminal fragments folder:

```powershell
$target = "$env:LOCALAPPDATA\Microsoft\Windows Terminal\Fragments\sltsh"
New-Item -ItemType Directory -Force -Path $target
Invoke-WebRequest https://aion.slt.sh/downloads/aion-windows-terminal.json -OutFile "$target\aion.json"
```

Restart Windows Terminal. Aion and Aion Light appear in **Settings → Profiles → Appearance →
Colour scheme**. Windows Terminal owns the file, so no settings edit is needed and an update
replaces one file.

The path is the same for every build, the Store one included. The loader enumerates
`\Microsoft\Windows Terminal\Fragments` under `FOLDERID_LocalAppData` and under
`FOLDERID_ProgramData`, and nothing else; read at `093e49e2` of `microsoft/terminal`, in
`CascadiaSettingsSerialization.cpp`. Use the ProgramData directory to install the scheme
for every user on the machine:

```powershell
$target = "$env:PROGRAMDATA\Microsoft\Windows Terminal\Fragments\sltsh"
```

### Settings snippet

`snippets/settings.json` is a whole settings fragment: an object with one `schemes` array
in it. Merge that object into the root of your `settings.json`, or, if you already have a
`schemes` array, copy the two objects inside `schemes` into it. Pasting the file itself
into the array nests a second wrapper and Windows Terminal shows no new scheme.

Then set `"colorScheme": "Aion"` on a profile, or follow the system:

```json
"colorScheme": { "dark": "Aion", "light": "Aion Light" }
```

## Ghostty

```sh
mkdir -p ~/.config/ghostty/themes
curl -fL https://aion.slt.sh/downloads/aion-ghostty -o ~/.config/ghostty/themes/aion
curl -fL https://aion.slt.sh/downloads/aion-light-ghostty -o ~/.config/ghostty/themes/aion-light
```

Then add this to your Ghostty config, or name one theme alone:

```
theme = dark:aion,light:aion-light
```

Selected text turns to the primary text colour, because older versions of Ghostty cannot keep its own.

## kitty

```sh
mkdir -p ~/.config/kitty/themes
curl -fL https://aion.slt.sh/downloads/aion-kitty.conf -o ~/.config/kitty/themes/aion.conf
curl -fL https://aion.slt.sh/downloads/aion-light-kitty.conf -o ~/.config/kitty/themes/aion-light.conf
kitten themes Aion
```

To follow the system, run `kitten themes`, pick each theme in turn and save it as the dark or the
light one. The files colour the tabs and window borders as well.

## Alacritty

```sh
mkdir -p ~/.config/alacritty
curl -fL https://aion.slt.sh/downloads/aion-alacritty.toml -o ~/.config/alacritty/aion.toml
```

Import it at the top of `alacritty.toml`. Alacritty has no light and dark switch, so import
[Aion Light](https://aion.slt.sh/downloads/aion-light-alacritty.toml) in its place if you want that.

```toml
[general]
import = ["~/.config/alacritty/aion.toml"]
```

Alacritty 0.13 ignores that table and shows no change. There, leave out the `[general]` line.

## WezTerm

```sh
mkdir -p ~/.config/wezterm/colors
curl -fL https://aion.slt.sh/downloads/aion-wezterm.toml -o ~/.config/wezterm/colors/aion.toml
curl -fL https://aion.slt.sh/downloads/aion-light-wezterm.toml -o ~/.config/wezterm/colors/aion-light.toml
```

Then pick one in your config, or follow the system:

```lua
local dark = wezterm.gui.get_appearance():find 'Dark'
config.color_scheme = dark and 'Aion' or 'Aion Light'
```

## iTerm2

Download [Aion](https://aion.slt.sh/downloads/aion.itermcolors) and
[Aion Light](https://aion.slt.sh/downloads/aion-light.itermcolors). In **Settings → Profiles →
Colors**, open **Color Presets**, choose **Import** and pick both files, then choose `aion` or
`aion-light` from the same menu.

## Herdr

[Download `aion-herdr.toml`](https://aion.slt.sh/downloads/aion-herdr.toml). It holds a `[theme]`
table and two tables of colours for Herdr 0.9.5. Merge them into the matching sections of
`~/.config/herdr/config.toml`.

Set `auto_switch = true` to get Aion Light when your terminal is light. Herdr ignores the light
table until then.

## Ovis

`ovis/aion.json` is a theme file for [Ovis](https://github.com/ovis-sh/ovis) with a dark and
a light side. [Download it](https://aion.slt.sh/downloads/aion-ovis.json) and import it under
**Settings > Appearance > Theme file > Import**. The build
writes it from the tokens the VS Code themes use, and a test fails when the committed copy
differs.

A theme file holds sixteen colours a side, so some VS Code roles have no place in it:

- The accent is blue, not gold, because Ovis draws functions and its accent from one colour.
- Variables are drawn in the text colour, not coral.
- On the dark side the terminal keeps xterm's ANSI colours.

Ovis lightens the dark side's dim text and darkens the light side's by a small step, to keep
it readable on a selected row.

## T3 Code

`t3code/aion.json` is a theme file for [T3 Code](https://github.com/pingdotgg/t3code) 0.1.17
with a dark and a light side, on the web and desktop apps.
[Download it](https://aion.slt.sh/downloads/aion-t3code.json) and import it under **Settings >
Appearance > Add theme > Choose files**. To take a newer copy, import it again and pick
**Update existing**. The build writes the file from the tokens, and a test fails when the
committed copy differs.

Searching for **Aion** in the same dialog installs the VS Code extension's themes from Open VSX
instead. T3 Code converts those itself: they arrive as two themes, one dark and one light, and
keep T3 Code's own green and blue for success, information and added lines.

You can also publish the file from the server, by copying it to `~/.t3/userdata/themes/aion.json`
and running `t3 theme set aion`. T3 Code drops the syntax colours from a published theme, so
import it if you want code in Aion's colours too.

T3 Code leaves a few things out of a theme's reach:

- The terminal keeps T3 Code's own ANSI colours. Its background, text, caret and selection
  are Aion's.
- The mobile app does not read theme files.
- Changed lines in a diff are fainter than the theme asks for, because T3 Code mixes their
  colour into the background twice.

## bat, delta and Sublime Text

All three read the same `.tmTheme` file, with the syntax rules of the VS Code theme.

For **bat**, save the files in its themes folder and rebuild its cache:

```sh
mkdir -p "$(bat --config-dir)/themes"
cd "$(bat --config-dir)/themes"
curl -fLO https://aion.slt.sh/downloads/aion.tmTheme
curl -fLO https://aion.slt.sh/downloads/aion-light.tmTheme
bat cache --build
```

Then add this to the file `bat --config-file` names:

```
--theme-dark="aion"
--theme-light="aion-light"
```

**delta** reads bat's cache, so do the steps above first and set the theme in your Git config.
Its added and removed line colours stay its own.

```gitconfig
[delta]
    syntax-theme = aion
```

For **Sublime Text**, save the files in `Packages/User` and choose one with **UI: Select Color
Scheme**. bat rejects a theme that asks for strikethrough, so struck-out text is only coloured.

## Base16 and Base24

Two scheme files for apps with a [tinted-theming](https://github.com/tinted-theming/home) template.
**Base16** carries the syntax colours, for editors. **Base24** carries the ANSI colours, for
terminals. With [Tinty](https://github.com/tinted-theming/tinty), save a file as a custom scheme
and apply it:

```sh
dir=~/.local/share/tinted-theming/tinty/custom-schemes/base16
mkdir -p "$dir"
curl -fL https://aion.slt.sh/downloads/aion-base16.yaml -o "$dir/aion.yaml"
tinty apply base16-aion
```

For Aion Light, save `aion-light-base16.yaml` as `aion-light.yaml` and apply `base16-aion-light`. For
Base24, write `base24` wherever these steps say `base16`.

Base16 has no slot for an accent. Many templates use its blue for one, so a focused item may be
blue there and not gold. A template also picks its own pairs of colours, which nothing here measures.

## Shiki

Shiki colours code blocks in Astro, VitePress and other site tools. Both themes are in the
[`@sltsh/aion-css`](../css/README.md#shiki) package after version 1.7.0, so an update reaches your
site with it.

## Slots

The terminal files and the VS Code integrated terminal carry these sixteen colours. Aion:

| # | Slot | Hex | # | Slot | Hex |
|---|---|---|---|---|---|
| 0 | black | `#22262e` | 8 | bright black | `#8b909a` |
| 1 | red | `#d86e6c` | 9 | bright red | `#ed807e` |
| 2 | green | `#67ba75` | 10 | bright green | `#7bce88` |
| 3 | yellow | `#d1ad43` | 11 | bright yellow | `#e4c058` |
| 4 | blue | `#6b9fe2` | 12 | bright blue | `#7db2f7` |
| 5 | purple | `#aa84d5` | 13 | bright purple | `#bd96e9` |
| 6 | cyan | `#43b9b5` | 14 | bright cyan | `#59cdc8` |
| 7 | white | `#a7acb7` | 15 | bright white | `#e2e8f3` |

Aion Light:

| # | Light slot | Hex | # | Light slot | Hex |
|---|---|---|---|---|---|
| 0 | black | `#0a0d14` | 8 | bright black | `#5d6064` |
| 1 | red | `#89003a` | 9 | bright red | `#a40048` |
| 2 | green | `#004e05` | 10 | bright green | `#00600e` |
| 3 | yellow | `#553e00` | 11 | bright yellow | `#694d00` |
| 4 | blue | `#003484` | 12 | bright blue | `#0043a2` |
| 5 | magenta | `#66178c` | 13 | bright magenta | `#772da0` |
| 6 | cyan | `#004447` | 14 | bright cyan | `#005559` |
| 7 | white | `#2c2e32` | 15 | bright white | `#16181c` |

The bright eight are byte-identical to the editor syntax accents.

## What the contrast floor covers here

In Aion, every slot except slot 0 clears 4.5:1 on both supported backgrounds: the standalone
`#11151c` and the VS Code panel `#14181f`. In Aion Light all sixteen do. Slot 8 is raised so it
clears the floor on the lighter of the two and under a selection or a find-match wash as well,
because a prompt puts the time and the git status in it and a terminal has no foreground override
key.

**Slot 0 is the one exemption, in the dark theme.** It reads 1.17:1 as a
foreground on the panel and 1.21:1 on the standalone background. `SGR 30` does select it,
so an application that writes black text on the default background is not legible. No dark
scheme can fix that and keep slot 0 dark enough to serve as a background, which is what
`SGR 40` and reverse video need. Aion keeps it dark and guarantees the other direction:
ANSI white reads 6.66:1 on slot 0 and bright white 12.33:1. Reverse video, which paints
the default foreground as the background, clears the floor in both directions.

**Badges.** Test runners and linters print status as black text on a colour, `SGR 30` on
`SGR 41` to `46`. Slot 0 clears 4.5:1 on all twelve chromatic slots, and the gate holds it
there. Two forms of the badge cannot be held by any palette, and `pnpm run verify` lists
them as information:

- **Bold badges.** VS Code draws bold text in the bright slot by default
  (`terminal.integrated.drawBoldTextInBrightColors`), so a bold badge puts slot 8 on the
  colour. Slot 8 is the grey that has to read on the panel, and no grey does both; a test
  proves it.
- **Aion Light.** Its chromatic slots are dark enough to read on the pale panel, and even
  pure black falls short of 4.5:1 on them.

VS Code's default `terminal.integrated.minimumContrastRatio` of 4.5 repairs both per cell
when it draws them. If you have lowered it, turn `drawBoldTextInBrightColors` off to get
the slot 0 badge back in the dark theme.

A terminal that applies its own minimum-contrast correction will change these requested
colours before drawing them. The numbers above describe what Aion asks for.
