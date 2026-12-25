# Aion for Windows Terminal, Herdr, Ovis and T3 Code

Take Aion beyond the editor. Jump to [Herdr](#herdr), [Ovis](#ovis) or [T3 Code](#t3-code), or start
here for Windows Terminal.

The Windows Terminal scheme comes as a fragment extension or a settings snippet. Both carry the
same sixteen ANSI slots as Aion in the VS Code integrated terminal, so a shell looks the same in
either place.

The background is `#11151c`, the editor value. The VS Code panel sits one step lighter at
`#14181f`, because a panel inside a window needs to separate from the editor and a
standalone window does not.

## Fragment extension, no settings edit

Copy `fragments/aion.json` into the Windows Terminal fragments folder:

```powershell
$target = "$env:LOCALAPPDATA\Microsoft\Windows Terminal\Fragments\sltsh"
New-Item -ItemType Directory -Force -Path $target
Copy-Item fragments\aion.json -Destination $target
```

Restart Windows Terminal. Aion appears in **Settings → Profiles → Appearance → Colour
scheme**. Windows Terminal owns the file, so no settings edit is needed and an update
replaces one file.

The path is the same for every build, the Store one included. The loader enumerates
`\Microsoft\Windows Terminal\Fragments` under `FOLDERID_LocalAppData` and under
`FOLDERID_ProgramData`, and nothing else; read at `093e49e2` of `microsoft/terminal`, in
`CascadiaSettingsSerialization.cpp`. Use the ProgramData directory to install the scheme
for every user on the machine:

```powershell
$target = "$env:PROGRAMDATA\Microsoft\Windows Terminal\Fragments\sltsh"
```

## Settings snippet

`snippets/settings.json` is a whole settings fragment: an object with one `schemes` array
in it. Merge that object into the root of your `settings.json`, or, if you already have a
`schemes` array, copy the single object inside `schemes` into it. Pasting the file itself
into the array nests a second wrapper and Windows Terminal shows no new scheme.

Then set `"colorScheme": "Aion"` on a profile.

## Herdr

`herdr/aion.toml` holds a `[theme]` and a `[theme.custom]` table for Herdr 0.9.0. Merge both
into the matching sections of `~/.config/herdr/config.toml`. The build writes the file from
the tokens, and a test fails when the committed copy differs.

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

## Slots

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

The bright eight are byte-identical to the editor syntax accents.

## What the contrast floor covers here

Every slot except slot 0 clears 4.5:1 on both supported backgrounds: the standalone
`#11151c` and the VS Code panel `#14181f`. Slot 8 is raised so it clears the floor on the
lighter of the two and under a selection or a find-match wash as well, because a prompt
puts the time and the git status in it and a terminal has no foreground override key.

**Slot 0 is the one exemption.** It reads 1.17:1 as a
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
