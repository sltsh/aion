# Aion — implementation plan

Read `DESIGN.md` first. It is the specification. This document is the order of work and
the record of what is done.

The 2026-09-05 adversarial review found fourteen defects and all fourteen are
implemented. `CHANGELOG.md` records each one, alongside the theme review of the same
date, defects 10 to 15 below. Every ratio here is a calculation over configured colours.
"Native acceptance" below records what was then checked in the applications themselves.
The CSS package was checked separately, in Chromium 151: its cascade, its nested-theme
case and its selection foreground.

## State

| Task | State | Where |
|---|---|---|
| 1. `packages/tokens` — the colour core | **done** | `packages/tokens/test` |
| 2. The contrast report | **done** | `pnpm run verify` |
| 3. `packages/vscode` | **done** | `packages/vscode/test/theme.test.ts` |
| 4. `packages/terminal` | **done** | `packages/terminal/test` |
| 5. `packages/css` | **done** | `packages/css/test` |
| 6. `apps/lab` | **done** | five surfaces, `apps/lab/test` |
| 7. Release pipeline | **done** | two workflows, four scripts, `test/` at the root |
| 8. Marketplace listing | **done** | `packages/vscode/README.md`, the listing icon |
| 9. `apps/site` — the public site | **done** | one page, `apps/site/test` |
| 10. Site light/dark theme switch | **done** | `apps/site/src/theme.ts`, `apps/site/test` |
| 11. Obsidian community theme, Dark and Light | **done** | `manifest.json`, `theme.css`, `packages/obsidian` |

A count of tests or of gate rows is not written here. Both move with the palette, and a
stale one in a document is a defect this repository has already shipped twice. Run the
commands:

```
pnpm run build        every package emits its artefact
pnpm test             every workspace, plus the release and bootstrap tests at the root
pnpm run typecheck    strict, noUncheckedIndexedAccess, noUnusedLocals
pnpm run verify       the contrast gate; the last line prints the counts
pnpm run sync:design  regenerates every generated table from the emitter
```

Green here means the calculation passes. It is not evidence that a native editor renders
what the calculation assumes. "Native acceptance" below records that separately.

## Defects that running the code found

Fifteen, none of which was visible by inspection. This is why the plan is executed, not
read.

**Before Task 1 started**, running the design-phase modules found three:

1. The light page at lightness 0.995 with a base tint left the sRGB gamut. Fixed by a
   tint that tapers toward white.
2. `lightAccent` rounded lightness after solving for the floor, landing at 4.4996:1.
   Fixed by rounding in the direction that increases contrast.
3. A 1.35× chroma boost on light accents left the gamut for copper, gold, green and teal.
   Fixed by walking chroma down until both the floor and the gamut hold.

**Task 1** found two more:

4. `contrast` read the ideal OKLCH, but a user sees the rounded 8-bit hex. The two
   readings differ near the floor; `roundingShift` measures the gap on its grid.
   `contrastEmitted` now measures the shipped hex and every
   gate asserts against it; `solveLightness` keeps the continuous form, because bisection
   needs one. No shipped colour breached a floor, so no dark value moved.
5. Light muted at lightness 0.600 reached 3.84:1, below the floor and undocumented.
   Lowered to 0.560, which clears 4.5:1. The light ramp now needs no exemption.

**Task 3** found two:

6. Step 10 is a solid-hover step in the Radix model, not a text step. Dimmed UI text used
   it and dropped to 4.01:1 on the sidebar and 3.70:1 on a widget. Added `dimText` at
   lightness 0.630, `#848993`, which clears 4.5:1 on all four dark surfaces. Step 10 keeps
   the line number under its documented exemption.
7. `editorInlayHint.foreground` sat on an accent subtle fill at 4.44:1, and
   `input.placeholderForeground` on the input surface at 4.10:1. The inlay hint chip is
   now neutral; the placeholder uses secondary text.

**Task 5** found two:

8. Light `border` at lightness 0.700 read 2.60:1 against the page, below the 3:1 non-text
   floor. Lowered to 0.650, which reads 3.15:1.
9. Light accents were solved against `page`, the lightest surface, so they failed on a
   card or on their own subtle fill at about 3.95:1. They now solve against `raised` and
   read about 4.5:1 there and 5.15:1 on the page.

**The 2026-09-05 review and the gate it asked for** found six more. Each was invisible by
inspection and each came from measuring a pair the old gate did not measure.

10. The old gate measured a syntax colour only against a plain background. Once
    decorations were composited, the comment read 3.32:1 on an inserted diff line, 3.95:1
    in a hover widget and 2.12:1 on a find match. The comment moved to lightness 0.656 and
    every overlay alpha came down to meet it.
11. Fourteen further alpha keys put the comment below the floor once composited: the
    stack-frame and symbol highlights, the bracket match, all three merge headers, the
    coverage fills, the strong word highlight, the hover highlight and the comments range.
12. `selection.background`, the workbench selection outside the editor, put secondary text
    at 3.02:1 on the field it selects in. `list.filterMatchBackground` put it at 3.72:1.
13. VS Code requires `terminal.findMatchBackground` to stay translucent, so the editor's
    solid find match could not be reused there. Under the wash that remained, ANSI bright
    black fell below the floor, which is what forced slot 8 up to lightness 0.652.
14. The first parameter set that cleared every decorated state broke an older invariant:
    added fill 0.225 and removed fill 0.245 separate by 0.020, under the 0.06
    meaning-pair gap. The fills now sit on opposite sides of the editor, 0.075 apart.
15. The rival table was stale. One Dark Pro's comment had moved from `#5c6370` to
    `#7f848e` and Catppuccin's from `overlay0` to `overlay2`, so Catppuccin Mocha now
    clears the floor on all eight roles and the claim that no rival does was false. Each
    rival now records the revision its values were read at.

Defects 6, 8 and 9 were found by tests that pair a foreground with its own background
automatically. Defects 10 to 13 were found by extending that pattern to composite a
decoration first. Keep both patterns when adding a surface or an overlay.

## Repository

`main` is the working and default GitHub branch. After its gates pass on `main`,
`ci.yml` deploys the public site and, for a version without a tag, tags it and starts the
package release.

```
aion/
  package.json            # workspace root; pins the pnpm version
  pnpm-workspace.yaml     # the workspaces, and which install scripts may run
  DESIGN.md  PLAN.md  README.md  LICENSE  CHANGELOG.md
  manifest.json  theme.css  screenshot.png   # Obsidian reads these from the root
  docs/
    APP-THEMING.md        # portable colour mapping; tables written by sync:design
    LIGHT.md              # the Light variant
    RELEASING.md          # secrets, the tag procedure, the dry run
  AGENTS.md               # working rules for coding agents
  assets/                 # Aion artwork and the derivation note; SLT brand guidance lives in its own private repo
  test/                   # bootstrap, release, release notes and workflow tests
  scripts/
    sync-design.mjs       # regenerates the DESIGN.md tables
    fetch-fonts.mjs       # Archivo and Monaspace Neon, both OFL
    unzip.mjs             # single-entry zip reader; this machine has no unzip
    check-version.mjs     # the tag and every package agree
    release-notes.mjs     # changelog section plus the commits since the previous tag
    release.mjs           # bump, gate, commit and push a release
    herdr-pane.mjs        # runs a release in a Herdr pane and reads its outcomes
    release-assets.mjs    # the files each package attaches to the GitHub release
    pack-dev.mjs          # a numbered development .vsix, from .dev-version
    vscode-screenshots.sh # renders the listing screenshots
  packages/
    tokens/               # @sltsh/aion-tokens — the product
    vscode/               # the .vsix
    terminal/             # one list of ports: theme files for terminals and other apps
    obsidian/             # writes the root theme.css
    css/                  # custom properties, Tailwind v4 @theme and Shiki themes
  .github/workflows/      # ci.yml on every branch (on main also the site and new version tags), release.yml on an X.Y.Z tag
  apps/
    lab/                  # Vite plus TypeScript, no framework, local only
    site/                 # the public site at https://aion.slt.sh
```

TypeScript, `culori` (test only), `vitest`, `vite`. pnpm workspaces since 2026-12-23; the dated
records below name the npm commands that were run at the time.

---

## Task 1 — `packages/tokens` — done

`packages/tokens/src/` is the source of truth.

| File | Holds |
|---|---|
| `oklch.ts` | conversion, gamut, `contrast`, `contrastEmitted`, `solveLightness` |
| `palette.ts` | dark ramp, accents, syntax map, ANSI 16, `dimText`, the rules |
| `light.ts` | independent light ramp, native editor roles, overlays, diff, ANSI and `lightAccentScale` |
| `semantic.ts` | 92 dark aliases, 58 light aliases |
| `status.ts` | 4 statuses × 5 values, both schemes |
| `preview.ts` | `buildPalette(overrides)` and `buildLightPalette(overrides)` — parameterised scheme palettes |
| `report.ts` | the build gate and the `DESIGN.md` tables |
| `rivals.ts` | the four rival themes, so the README table is reproducible |
| `flatten.ts` | dotted name → hex |

`buildPalette()` with no overrides is asserted to equal the shipped palette exactly. That
assertion is what stops the lab advertising a theme the extension does not ship.

## Task 2 — the contrast report — done

`pnpm run verify` prints every check, its hex, its surface and its ratio, and exits
non-zero on any failure. `pnpm run sync:design` writes every generated table in
`DESIGN.md` and the rival tables in both READMEs from the same data, so no hex and no
ratio in any of those documents is typed by hand. The command prints how many it wrote.

Since the review the gate composites decorations. A translucent overlay is blended as
8-bit bytes by `compositeEmitted` and the ratio is read afterwards, and `states.ts` names
the set of backgrounds that a syntax colour is guaranteed on. That is what took the gate
from a plain-background check to one over every state, and `readingStates()` takes the
palette it measures, so the lab reports the same set rather than a list of its own.

## Task 3 — `packages/vscode` — done

Language overrides for Markdown, JSON, YAML, HTML, CSS and JSX/TSX. No italics. The key,
rule and token counts are in the generated table in §3 of `DESIGN.md`.

A rule may only use a colour `readingForegrounds()` names, and a test derives that list
from the emitted theme. Four rules used `dimText`, which is chrome, so no decoration was
solved against them and no test measured them.

Every key whose value carries an alpha byte names the opaque key it is painted over, in
the `OVER` table in the theme test. A new alpha key with no entry fails a test rather
than being skipped.

`themes/aion.json` is committed and is the snapshot: a test asserts it equals the
generated theme, so a one-line palette change appears as a reviewable JSON diff.

`themes/aion-light.json` is generated from the complete light palette through the same
colour, TextMate and semantic-token factories. It contributes as `Aion Light` with
`uiTheme: vs`; its colour keys, selectors and semantic-token names stay identical to the
dark theme. The light palette is covered by the same emitted-colour and composite-state
calculations. Native light-editor rendering was checked and approved in VS Code on
2026-09-12 after the final palette, diff, minimap and inline Git blame adjustments.

`pnpm exec vsce package --no-dependencies` succeeds and carries the listing icon.

## Task 4 — `packages/terminal` — done

`fragments/aion.json` installs both schemes without a settings edit.
`snippets/settings.json` is a whole settings fragment, so a reader merges it at the root
or copies the objects inside its `schemes` array; a test holds the README to that shape and
to the two directories the loader reads. A test asserts the bright eight are
byte-identical to the syntax accents.

Since 2026-12-25 every theme file comes from the list in `src/ports.ts`, and each ships both schemes.
That day the files were loaded in Ghostty 1.4.0, kitty 0.51.1, Alacritty 0.13.2 and 0.15.1, WezTerm
20240203, Herdr 0.9.5, bat 0.27.0, delta 0.25.0, Tinty 0.35.0 and Shiki 4.8.2. A broken file was
given to Ghostty, Alacritty, WezTerm and Herdr as a control, and each reported it. This shows that
the apps accept the files, not that anyone reviewed how they look. iTerm2, Sublime Text and the
Light scheme in Windows Terminal have not been opened.

## Task 5 — `packages/css` — done

`css/aion.css` carries both schemes under `prefers-color-scheme` and `[data-theme]`, plus
a base layer, so a page that sets no colours of its own renders correctly.
`css/aion.vars.css` is the same without the element rules, for Tailwind and component libraries.
`packages/tokens/src/web.ts` holds the values only a web page needs: softer lines, neutral-based
Dark gold and copper tints, a lighter Dark `surface`, Light cards above the page, a red
Light error, floating layers, the selected row and the disabled
state. `chart.ts` holds the six chart colours. Obsidian and the site's swatches read `editorDark()` and `editorLight()` instead.
`css/aion.theme.css` maps every variable into a Tailwind v4 `@theme inline` block, so a
utility resolves at the element that carries it and a nested `[data-theme]` region works.
The element rules live in the `base` cascade layer, so a utility overrides them. Tailwind imports
`aion.vars.css`, because its components expect a button with no background.
`shiki/` carries both schemes as Shiki themes since 2026-12-25. They are entries in the list of ports,
and a test highlights code with them.

---

## Task 6 — `apps/lab` — done

Vite plus TypeScript, no framework. Five surfaces: VS Code, Windows Terminal, a landing
page, an admin dashboard and a documentation page. Six OKLCH sliders drive all five.

The surfaces are written once. A control change sets custom properties on the document
root and nothing else, so a re-render is a variable update rather than a DOM rebuild.
Read `apps/lab/README.md` for the module map and the rules the tests hold in place.

GitHub Pages ships the public site, not the lab. The lab stays local. See Task 9.

## Task 7 — release — done

`.github/workflows/ci.yml` runs the gate on every branch and pull request under Node 22
and Node 24, then packages the extension and uploads it.
`.github/workflows/release.yml` runs on an `X.Y.Z` tag, which `ci.yml` creates on `main`: it checks the version, runs every
gate, packages, publishes to the Visual Studio Marketplace and to Open VSX, and creates
the GitHub release.

Both workflows assert that a build and a `sync:design` change nothing in the tree. A
generated file that drifts from its source fails the build.

`scripts/check-version.mjs` compares the tag against every package under `packages/` and
the root Obsidian manifest.
`scripts/release-notes.mjs` takes the `CHANGELOG.md` section for the version and appends
the commits since the previous tag, grouped by the verb that opens each subject line. It
exits non-zero when the changelog has no section for the version.

A `0.x` tag publishes with `--pre-release`; versions `1.0.0` and later publish to the
stable channel. The flag is baked into the `.vsix` at package time.

Read `docs/RELEASING.md` for the release prerequisites, tag procedure and dry run.

## Task 8 — listing — done

`packages/vscode/README.md` is written and carries the rival contrast table, because that
table is the reason to install Aion over One Dark Pro.

---

## Task 9 — `apps/site` — done

The public site at https://aion.slt.sh. One page: the split editor, which takes the visitor's
own code, the palette, the apps Aion is available for, and a short how and why. `/palette.html`
leads to the palette on that page. Vite, no framework, HTML pre-rendered at build time, so the
page reads with JavaScript disabled.

The site exposes both independently tuned schemes. A first visit follows the system preference
until the visitor chooses a scheme; that choice then persists. The VS Code package also
contributes `Aion Light` from the same light palette.

Read `apps/site/README.md` for the presentation scope and validation contract.

## Task 10 — site light/dark theme switch — done

A switch in the header and the footer. A first visit follows `prefers-color-scheme` until the
visitor chooses; the choice persists locally. Page chrome, swatches and brand artwork
switch together, each reading only its own scheme's emitted variables. The `lightVisible`
build flag is gone. The Windows Terminal download stayed dark only until 2026-12-25.

Browser acceptance covered both pages of that time and both themes at 1280px, 760px and 375px:
persistence, system following, no-JavaScript rendering, copied values, focus and the
responsive header. The task changed no palette value, so native editor acceptance was not
reopened.

## Task 11 — Obsidian community theme — done

`packages/obsidian` generates the repository-root `theme.css` from the existing CSS and
token emitters. The root `manifest.json` names one theme with Dark and Light variants.
The stylesheet maps Obsidian's surface, text, control, Markdown, code, navigation, tab and
dialog variables, and ships without scripts, fonts, images or remote imports. The release
workflow attaches both root files, and `scripts/check-version.mjs` gates their version.

Current local evidence: full build and contrast gate passed, the full
root and workspace suites, typecheck and `sync:design` passed. Focused Obsidian tests
check generated parity and reading, selection, search and focus contrast for both modes.
An independent source review found two missing code roles; both were mapped and the
generated sheet and focused checks passed again. In Obsidian 1.13.7 on Linux, an isolated
vault displayed both modes in reading view, live preview and source mode. Dark in-note
search highlighted both matches visibly. File menus and the command dialog rendered in
both modes; keyboard selection moved visibly in the Light command dialog.
The native accent picker exposed a hard-coded gold mapping; the theme now supplies HSL
defaults derived from the emitted gold and lets Obsidian apply a chosen accent. Native
checks confirmed both default gold values and a custom blue. Direct 512×288 native
captures for both modes are in `screenshots/`, with the Dark store image also at the
repository root as `screenshot.png`.

Obsidian's documented `app.emulateMobile(true)` at a 390px phone viewport showed Dark and
Light reading and Source mode, Dark Live Preview and note menu, Light navigation drawer,
and Appearance settings in both variants. Captures are in `screenshots/` and clearly
marked as emulated. Android and iOS hardware were not checked; the emulator is evidence
for mobile layout, not platform-specific rendering or touch behavior.
The owner approved the coupled `v1.0.2` release after reviewing the desktop and emulated
phone captures. The feature branch merged into `main` as `059d8f4`; the tag workflow
passed and published both npm packages, the VS Code extension to both marketplaces, and
the GitHub release with `manifest.json` and `theme.css`. The downloaded Obsidian assets
match the tagged source byte for byte. The `1.0.2` VSIX also installed in an isolated
portable VS Code profile; the native workbench applied `Aion Light` and rendered its
emitted editor background.

The owner submitted the community listing. Its first review reported that `v1.0.2`
did not match the manifest's exact version `1.0.2`. A second GitHub release at tag
`1.0.2` now contains the same manifest and stylesheet, from the same commit. The release
workflow now creates both tags' releases on future versions. The directory review passed,
and [Aion is live in the community directory](https://community.obsidian.md/themes/aion)
at version `1.0.2`. Physical Android and iOS checks remain optional follow-up evidence
for platform-specific behavior.

### 2026-09-23 review follow-up

`feature/obsidian-review-fixes` addresses the Obsidian 1.13.7 review findings except
the explicitly excluded finding 9. The accent picker retains its control scope;
the README names the authored roles that remain fixed. Dark inline and fenced code
use the raised surface. Light selection and highlights have Obsidian-specific
token definitions with visible separation and emitted contrast checks.
`npm run sync:design`, `npm run verify` (1,024 pass), `npm test` (330 pass), and
`npm run typecheck` passed. A scratch native Obsidian 1.13.7 vault rendered the
updated Dark and Light reading notes; captures are local at
`/tmp/aion-obsidian-check/`. Native mobile and cross-platform acceptance remain
open. This native acceptance carries forward while the checked theme contents remain
unchanged; the latest feature updates are recorded below.

Astra's read-only review found three follow-ups, now repaired on the same branch:
Canvas light/dark label polarity is explicit, ordinary field edges use the UI
border without changing decorative dividers, and hovered buttons use a neutral
edge solved against their hover fill. Focused tests measure the emitted pairs;
Obsidian 1.13.7 computed styles confirmed both modes in a scratch vault.

### 2026-09-23 colour and spacing

The Obsidian colour proposal is generated from `packages/obsidian/src/theme.ts` at the
proposal's defaults. Focused tests measure every content accent on the page, the selection and all eight single
callout tints. Until 2026-12-25 Light heading and emphasis colours inside a single callout
were an accepted exception to the 4.5:1 floor, with a minimum of 4.78:1. That exception is
gone: the test holds single callouts to the floor in both modes, and the Light minimum is
now 5.62:1 (green italic in a red callout). Nested callouts stack tints and remain outside the gate. Tests also cover folder
accents on the sidebar and their chevrons on the hover row, tags and tag hover, gold
chrome marks and primary text on the highlight. `npm run build`, `npm run sync:design`,
`npm run verify` (1,024 pass), `npm test` (343 pass), and `npm run typecheck` passed.

Obsidian 1.13.7 on Linux rendered the built sheet in an isolated vault with the proposal
snippets disabled. Computed styles confirmed content colours, tags, highlights in reading
view, Live Preview and Source mode, folder states, the gold tab edge and status border in
Dark and Light. A real pointer drag gave Obsidian's own dragged-row text and chevron under
the default accent and custom blue set through Obsidian's accent API; the picker control
itself was not clicked. Eight top-level folders with root files wrapped the seventh and
eighth to coral and copper. Wrapped, collapsible, list-ending, title-only and nested
callouts kept their icons on the first line, 12px bottom padding and an 8px first-block
margin in reading view and Live Preview, including a nested-first callout. The phone
emulator at 390px showed blue tag and property-pill fills in both schemes. The four
screenshots in `screenshots/` are captures of this built sheet. A real phone, other
platforms, and the picker interaction remain unchecked; these native checks do not
expand the calculated contrast gate.

`feature/obsidian-highlight-code-folder-fit` removes the backing highlight when a tag
is its only child, raises inline and fenced code together, and fits the active file row
to its title. The generated sheet passed sync, verify, root tests and typecheck. For the
1.1.1 release, Obsidian 1.13.7 on Linux showed the tag pill without the protruding
highlight, separate plain-text highlights, matching inline and fenced code surfaces,
and an active file fill shorter than its row in Dark and Light reading view. Live Preview
and Source kept highlighted text and raised inline code in both schemes. Native context
menus and Settings dialogs rendered in both schemes; Obsidian's built-in phone emulator
showed the updated tag and code at 390px. The four `screenshots/` captures and the root
community image use this built sheet. Physical phones and other platforms remain unchecked.

### 2026-09-24 consumer polish

`fix/obsidian-consumer-polish` gives community theme badges a readable foreground on
the accent fill, places the active file fill around its label, and renders reading-view
highlights as gold text without a backing fill. This also removes the theme's `:has`
selector. Callout titles center their icon and text using Obsidian's flex layout instead
of cap-height trimming. In Obsidian 1.13.7 on Linux, an isolated Dark-mode vault
rendered the exact reported highlight line as a blue tag followed by gold text with
no backing fill. The title-only callout measured 12px of top and bottom inset.
The active file row stayed transparent while its label carried the gold fill with
equal inline padding. Obsidian's computed badge style resolved to dark text on the
gold fill. Light mode, physical phones and other platforms remain unchecked for
this revision.

### 2026-12-28 active file on Dark

The Dark active file fill is now blue. This is a calculation: the change was not opened in Obsidian, and
`screenshots/obsidian-dark.png` and `apps/site/public/aion-obsidian.webp` still show the older brown fill.

### 1.1.2 release acceptance

The Dark-mode Obsidian 1.13.7 checks above remain valid for the unchanged stylesheet.
The 1.1.2 version fields did not change the stylesheet. In the same isolated native app, Light
mode computed styles confirmed gold text on a transparent reading highlight, a dark
gold badge with light text, and a transparent active file row with the fill on its label.
The community image and Dark/Light desktop screenshots were refreshed from the 1.1.2
theme. The existing Live Preview, Source, menu, dialog and mobile results for 1.1.1
were not repeated; those states have not been checked for the new highlight and callout
rules.

### 2026-09-25 Light overlays and terminal badges

A native VS Code screenshot for the README showed what the gate could not: Aion Light's
current line and word highlight were invisible. All four Light reading-state overlays sat
at lightness 0.990 over a 0.980 editor and moved it by 0.013 in OKLab or less; the blue
selection had clipped to near-white. Every text row on them passed, because the gate
measured text and never the overlay. They are now solved for visibility inside the same
floor, with the Light comment at 0.500 and the diff washes at 0.06/0.03 to make the room,
and a test holds every overlay in both schemes to 0.03 in OKLab.

The same screenshots showed a vitest badge, bold black on cyan, at 1.35:1 in Dark and
2.39:1 in Light. Dark ANSI black moved to 0.270 so plain black badge text clears every
chromatic slot, which it missed on red at 4.13:1. The bold badge (slot 8 under VS Code's
default bold-in-bright) and every Light badge cannot be carried by any palette; tests
prove both, and the gate reports them as information.

This is a calculation. Neither change has been checked in VS Code yet.

Astra's final pass on 1.1.6 found the Light scroll bars still faint (0.006 in OKLab on
the sidebar) behind a changelog line that called them visible, and a "most visible"
claim the bounded search did not prove. 1.1.7 maps both scroll bars to the functional
border ladder the minimap slider uses, tests them on the editor and the sidebar, and
narrows the claim. Folded and range highlights moved from 0.006 to 0.014 and 0.018; they
are still under the 0.03 bar and are left in the todo below.

### 2026-09-25 native check of 1.1.7, and the Light selection

Checked in VS Code: Dark ANSI black reads as plain badge text on every chromatic slot and
as an `SGR 40` background, with `terminal.integrated.minimumContrastRatio` at 1. Light
badges read poorly there, as the tests prove they must; at the default of 4.5, VS Code
redrew every Light badge, slot 15 and the `SGR 40` labels in a readable colour and left
Dark unchanged. The palette cannot carry Light badge text and does not need to. The Obsidian code comment reads
in both schemes. The Light selection was too faint to find.

It could not be made clearer inside the old budget: every Light accent sat at 4.50:1 on
`input`, and no blue fill moved the editor further than 0.033 in OKLab. Light syntax is
now solved to 4.8:1 and the comment sits at 0.490, which takes the selection to 0.058.
The five Light decorations that shared Dark's translucent neutral (selection highlight,
inactive selection, find range, range highlight, fold) became visible reading states.
The later renderer-stack calculation re-solved the selection highlight, find range,
range highlight, fold and word highlight against their overlapping states while keeping
the selection cue visible beneath them. `solveOverlay` commits the search, and
`test/overlay-search.test.ts` holds the selection to within 5% of its optimum. All of
this is a calculation.

## Todo

Open work, in the order it unblocks the rest:

- [ ] **Light other find matches** (`editor.findMatchHighlightBackground`, the pale yellow
      on every match but the current one) read faint in the 1.2.0 check. Not pressing: it
      sits at three quarters of the selection, so a louder one needs the selection raised
      with it or an exception to that rule.
- [ ] **Request a port on the site itself.** The install section links to a GitHub issue with the name
      filled in, which needs a GitHub account. A form without one needs a service to receive it, because
      the site is static.

## Order and parallelism

Tasks 1 to 11 are done.

## Native acceptance

The keys added on 2026-12-30 for chat, inline edits, the agent views, multi-file diffs, merges and
the debugger were looked at in VS Code 1.151.1 on 2026-12-31, in both schemes, with a demo agent on
Linux under Xvfb. Linked tags were looked at on Dark only. Not seen: an agent session that needs input,
the CI banner, the activity error and warning badges, and the commit graph hover. The same check found
the Light marks on the scroll bar and the minimap at 1.03 to 1.06:1. They now draw the accent's line
colour, and a test holds the accent marks to 3:1, or 2.4:1 for repeated words.

The renderer-stack re-solve below was checked in VS Code and approved by the owner on
2026-09-29, as released in 1.3.0. It changed these keys:

The native CSS compositor uses Skia's premultiplied byte source-over formula, verified
against 1,112 Chromium editor/peek pixels before the palette repair. Exact interpolation
had overstated the Light binding ratio (4.502 calculated versus 4.419 in Chromium).
The corrected compositor required re-solving Light's selection and added-line wash,
as well as the affected fills, with the comment fixed. Raw-key hierarchy and visibility,
painted visibility and selection cues, and all covered contrast floors now pass.
The inactive selection was re-solved with the tiers on 2026-09-29 and no longer keeps its
earlier emitted colour. Five independent
byte fixtures retain representative binding editor/peek composites. The palette of that
date also passed all 1,112 Chromium stack pixels with no helper mismatch
and 12,232 foreground checks with no floor failure (worst 4.5046:1). These calculations
and browser fixtures are not native VS Code acceptance. The restored notebook and peek
per-key gates retain their earlier emitted-alpha calculation and are outside this pixel matrix.

- **Dark:** `editor.findMatchHighlightBackground`, `editor.findRangeHighlightBackground`,
  `editor.focusedStackFrameHighlightBackground`, `editor.foldBackground`,
  `editor.hoverHighlightBackground`, `editor.rangeHighlightBackground`,
  `editor.selectionHighlightBackground`, `editor.stackFrameHighlightBackground`,
  `editor.symbolHighlightBackground`, `editor.wordHighlightBackground`,
  `editor.wordHighlightStrongBackground`, `editorBracketMatch.background`,
  `editorCommentsWidget.rangeActiveBackground`, `editorCommentsWidget.rangeBackground`,
  `merge.commonHeaderBackground`, `merge.currentHeaderBackground`,
  `merge.incomingHeaderBackground`, `mergeEditor.change.background`,
  `mergeEditor.change.word.background`, `searchEditor.findMatchBackground`,
  `testing.coveredBackground`, `testing.uncoveredBackground`.
- **Light:** `editor.selectionBackground`, `diffEditor.insertedLineBackground`,
  `editor.findRangeHighlightBackground`, `editor.foldBackground`,
  `editor.rangeHighlightBackground`, `editor.selectionHighlightBackground`,
  `editor.wordHighlightBackground`, `diffEditor.removedLineBackground`.

The 2026-09-29 Light theme review was checked in VS Code with Aion Light and approved by
the owner on 2026-09-29, as released in 1.3.0 with the lighter diff gutter strips. It
darkened the Light comment, re-tiered every Light syntax accent above it, gave the diff
its own green and coral, solved every Light decoration into three tiers by painted shift,
and added Light-only coverage gutter keys. The approval was recorded as a whole, not item
by item.

Blue replaced teal as the secondary interface accent on 2026-12-19. No palette value moved,
but five keys changed in both themes. VS Code 1.151.0 (Linux, Xvfb) painted the emitted
blue that day for `textBlockQuote.border` in a Markdown preview,
`extensionIcon.verifiedForeground` on unselected extension rows, and
`statusBarItem.remoteBackground` with its hover key. The remote indicator was checked in Dark
in a simulated remote window and in Light by applying VS Code's own `remote-kind` class. That
is evidence of rendering, not an owner review. `extensionBadge.remoteBackground` needs a real
remote extension host and stays a calculation.

Unused code fades to 70% since 2026-12-28, which the owner chose from a mockup. VS Code 1.151.1
(Linux, Xvfb) painted an unused import, an unused constant and an unreachable statement that day in
both themes, and the solid glyph pixels of the import and the constant were within one 8-bit step of
the calculation. That is evidence of rendering, not an owner review. Cursor and the other editors
that install the extension were not opened.

Checked in the applications themselves on 2026-09-05, not in a calculation:

- **VS Code, dense TypeScript and TSX**, semantic highlighting on and off, the six
  language overrides, and an installed font rather than the lab font.
- **Every state the gate covers**: comment search, selection, the current line, hover and
  peek code, line and word diffs, and overlapping decorations.
- **Keyboard navigation** through lists and controls, so the raised `border` and the
  solid gold `list.focusOutline` mark the focused item.
- **Git conflicts and the debugging state**, now that violet has left both.
- **Unused code**, which kept its colour and took the dashed underline from
  `editorUnnecessaryCode.border`. The 2026-12-28 fade below replaced this.
- **The terminal scenarios**: SGR 30, bright black prompt text, coloured backgrounds and
  reverse video, in the VS Code panel and in Windows Terminal.
- **A sustained working session** at the user's own brightness and scaling.

The Aion Light theme was checked and approved in VS Code on 2026-09-12 after the final
palette, diff, minimap and inline Git blame adjustments. Dark ANSI black was checked in
VS Code on 2026-09-25 and the Obsidian comment in both schemes. The 2026-09-25 Light
syntax, comment and overlay change makes the Light states a calculation again until
rechecked. Aion Light 1.2.0 was checked and approved in VS Code on 2026-09-25: the
selection, the decorations including the find range, the word highlight, other find
matches and the darker syntax. The Obsidian theme and the site were approved under 1.2.0
the same day.
The 2026-12-22 split of Light gold, copper and teal into text, line and fill was checked in VS Code
with Aion Light and approved by the owner on 2026-12-23, for 1.6.0. The approval was recorded as a
whole, not item by item. In Obsidian, T3 Code and Ovis the Light keys that use them are a calculation
again: the captures of 2026-12-22 show each app painting them, but the owner has not reviewed them
there. The owner still finds Light weak in contrast overall.
In Obsidian 1.16.2 the settings window was measured that day in both schemes, with the default
accent, a chosen gold and a chosen dark blue: text on accent, error and success fills was at least
6.8:1. Before, a chosen gold left Dark buttons at 1.4:1. In T3 Code 0.1.17 the Light send button and a
dialog's main button painted dark text on the bright gold.
The listing screenshots, `screenshots/vscode-{dark,light}.png`, are VS Code
1.151.1 renders of both themes from the 2026-12-22 tokens (Linux, Xvfb, 2x, via
`scripts/vscode-screenshots.sh`): evidence that the theme renders, not a legibility review.
The T3 Code theme was imported into T3 Code 0.1.17 in Chromium on 2026-12-22, in both
schemes. The lowest contrast painted in a one-file diff was 4.68:1 on Dark and 4.85:1 on
Light. Settings, the composer, the terminal and one destructive button were looked at; chat
messages, search matches and the desktop app were not.
Any later palette change makes
the affected native acceptance a calculation again. The gate covers the named set of
reading states in §3.1 of `DESIGN.md`, not every state a renderer can produce.

On 2026-12-25 the owner chose a greyer Light editor background (`#eceef4`) with more distinct syntax
colours, to cut glare and stop the colours blending. Text, accents, every decoration and the Obsidian
Light surfaces were solved again on it, so all Light native acceptance above is a calculation again
until the owner rechecks it. The owner found gold and copper too similar in the first version, so copper
was turned to rust and coral to crimson the same day: copper and gold went from 0.082 to 0.110 apart
in OKLab. Coral and copper are now the closest pair, at 0.097. The Light pictures in `screenshots` and
`apps/site/public` were retaken that day from the new themes: VS Code 1.151.1, Obsidian 1.16.2, T3 Code
0.1.17 and the public Ovis demo. They show that each app paints the theme, not that anyone reviewed it.

## Definition of done for the whole plan

- `pnpm run verify` exits 0. **Met.**
- Every test passes, including the snapshots. **Met.**
- The `.vsix` installs and both themes render correctly in VS Code. **Met.** Aion was
  checked on 2026-09-05; both themes and the final inline-blame adjustment were checked
  on 2026-09-12.
- The Windows Terminal fragment installs and renders correctly. **Met.**
- The lab renders all five surfaces from the same token module. **Met.**
- `DESIGN.md` and the emitted values agree. **Met, and asserted by a test.**
- Every shared claim agrees with the emitter. **Met: every table and every count in
  `DESIGN.md`, the porting guide and the READMEs is generated, and a test rejects any hex in the
  documents it lists that the token package does not emit.**

## Site rebuild verification — 2026-09-28

The six-chapter homepage, shared editor pictures, scheme chip, splash, native-state probes,
installation tiles and separate palette reference are implemented. Task 12 started from
`62a4f618f4c579801b3e20f36e4af4bc9af8922a` in `/tmp/aion-site-rebuild-task0`, branch
`work/site-rebuild-task12`; its completion revision is recorded in the worker report for
attempt `9d1d3898b5974d3282b3f7a5b0b2c69f`.

**Browser verification:** Playwright 1.63.0, Chromium 153.0.8010.12, Firefox 155.0 and
WebKit 26.6 each pass 53 cases. The production matrix covers both pages and schemes at
1440, 1280, 1100, 768, 600, 599, 390 and 320px, with keyboard, storage, splash, reduced
motion, resize, native-range, clipboard and rail checks. Each case retains screenshots
and measurements. Chromium checks a native CDP touch swipe; Firefox and WebKit check
unprevented touch admission plus native scrolling because Playwright exposes only tap.

A cold mobile browser case found the hero measuring its height before assigning the scaled
editor height. Measurement now sets the scale first and re-reads the box; a size observer
tracks later intrinsic changes while preserving the seam share. Two focused regressions
and affected cases in all three engines pass. Harness corrections separate fractional
geometry from rounded DOM sizes, freeze the glide clock for resize measurement, guard
blank-document storage, allow native focus scrolling to settle, and bound each case to 30s.
The original Firefox run ended with a closed-target/browser error in its no-JavaScript case; the bounded retry completed it. A separate WebKit keyboard case recorded offscreen focus and a ResizeObserver notification warning; its final retry passed after waiting for native focus scrolling. These engine events are retained separately from the reproduced stale-height defect; their causes are not established.
Original failures remain in `/tmp/aion-task12-evidence`; focused retries are in
`/tmp/aion-task12-retry` and `/tmp/aion-task12-source-retry`. The combined 159-case result
and review gallery are in `/tmp/aion-task12-review/summary.json` and `index.html`.

**Calculations:** `npm run verify` passes 12,564 checks with zero failures, 5 exemptions
and 64 informational rows; the root suite passes 505 tests (147 site tests), strict
typecheck passes, and the production build passes. These results do not establish native
VS Code or Obsidian acceptance. The renderer-stack native recheck listed above remains open.

Primary source and rendered acceptance passed, including eight final Firefox/WebKit
viewport captures and three further passing WebKit keyboard checks. The branch is ready
for owner visual review; the earlier isolated engine warnings are retained without an
unproven root-cause claim. Merge, deployment and owner visual approval are not recorded as
complete.

## Site round 2 — 2026-09-29

Round 2 covers resize settling (B1), the intro on reload and its handoff (B2, B3), the chip
seam and chip wipe (B4, D2), the Depth size, Solved strip, Rounded spacing and colour, States
placement and coloured copy (C1–C5), install badges, Light frame edges and the header nav
(D1, D3, D4), the Dimension label and the Palette margin. No palette or token changed.

**Calculations:** `npm run verify` passes 12,564 checks with zero failures, 5 exemptions
and 64 informational rows; the root suite, strict typecheck and the production build pass
(611 tests, 253 of them in the site). New coloured copy is paired in `pairs.ts` and held at 4.5:1 by
`contrastEmitted` in both schemes; the Rounded exact, byte and gap figures read blue, teal
and gold solid on the raised surface.

**Browser:** the whole production harness ran in Chromium 153, Firefox 155 and WebKit 26.6
on the final source (`/tmp/aion-round2-final-harness/run-7`): 121, 117 and 117 cases, all
passing except Chromium `chip-motion-cancel-throw`, a probe timestamp artefact whose
corrected check passes for every chip clock case in all three engines (`run-8-retry`).
Earlier full runs are retained: run-1 found the resize-started nav transitions and a 15–19px
palette-page overflow at 600px, both fixed; run-2 found a chip/hero start offset in Firefox.
Browser evidence is rendering and timing in those engines, not native editor acceptance.

**Decisions and exceptions:** the page theme wipe may settle at once on resize (owner,
2026-09-28). With the hero off screen the chip wipe runs on the page scene's clock, holding
until the root animation starts, because WebKit held that first frame 360–415 ms after the
click (owner, 2026-09-28). D8's resting hero seam misses the header below 1100px, an accepted
exception. The ~30 s drift investigation was dropped by the owner.

Owner visual approval and native VS Code and Obsidian acceptance remain separate and open.

## Site round 3 — 2026-09-29

Round 3 answers the owner's round 2 feedback:
- hover states on the nav and hero actions, and a centred nav from 768px
- the hero seam keeps its share through a theme change
- the intro replays on a reload with a hash, and exits on an ease-in curve
- a coloured call to action per install target
- the Rounded probe drawn as comment text on the editor
- the states chapter draws VS Code's bracket-match border, and shows each word swatch over its line

No palette or token changed.

**Calculations:** `npm run verify` passes 12,564 checks with zero failures. The root suite, strict typecheck and production build pass, with 274 site tests. Every install call-to-action label and its fill is paired in `pairs.ts` and held at 4.5:1 by `contrastEmitted` in both schemes (at least 6.72:1). The bracket border reads at 3:1 against the editor in both schemes. Every states toolbar swatch sits at least 0.03 OKLab from what it lands on.

**Browser:** the whole production harness ran on the final site source (`/tmp/aion-r3-final`) in Chromium 153, Firefox 155 and WebKit 26.6: 140, 136 and 136 cases.
- 15 failures were harness expectations of the replaced behaviour: a storage theme change resetting the seam to 0, and word swatches drawn over the editor. They were corrected, and all 15 pass on retry (`/tmp/aion-r3-final-retry1`), as do the three baseline flakes that recurred.
- An earlier partial run found a 36px page overflow at 320px from the Rounded sample; it is fixed.
- Headless Chromium drops about 7–9 more frames on the intro's ease-in exit than on its entrance. That is software compositing; the owner judges the exit on the page.

Browser evidence is rendering and timing in those engines, not native editor acceptance.

**Decisions:**
- A theme change keeps the seam's share, and the page wipe still covers the hero.
- The intro exit's ease-in mirror of `--slt-ease-out` is a local brand extension.

Owner visual approval, including the install copy, and native VS Code and Obsidian acceptance remain separate and open.

## Site rebuild around the live editor — 2026-12-22

The owner found the six-chapter homepage too busy and chose one of five prototypes, on the local
branch `feat/aion-website-prototypes`. The site is now one page: the split editor with the
visitor's own code, the palette, the apps, and a short how and why. The splash intro and the seam
are kept. The chapters, the scheme chip, the chapter rail and the separate palette page are
removed. No palette or token changed.

**Calculations:** `npm run verify` passes 12,564 checks with zero failures. The root suite, strict
typecheck and production build pass, with 178 site tests.

**Browser:** the production harness ran in Chromium 153, Firefox 155 and WebKit 26.6: 55, 53 and
53 cases. Two WebKit cases failed on the harness: focus was read before the browser had scrolled
to it, and a keystroke in 3000 lines took 123 ms against a 100 ms limit with three engines
running. The first check now waits and the limit is 200 ms; both pass on retry. Typing in a
100-line file takes under 10 ms.

Defects found and fixed in this round: Safari dropped the press on "Use your own code" while the
field had focus, a resize animated the app tiles, and the wordmark was squashed at 320px.

**Decisions:**
- The Windows Terminal tile showed the dark scheme only while the download was dark only. It has
  followed the page since 2026-12-25.
- The site gives the documented reason for Aion until the owner writes their own.

**Owner review, same day:** a thin bar stays while scrolling and "Why" left the links; the logo
stands for the name in "Get Aion" and in the apps heading; links on the page glide; the scheme
switch is a small copy of the hero; "Copied" has a green tick; the footer links have icons. The app
pictures read as one product seven times, so each app now takes one of the seven accents and shows
what Aion does only there. One defect found and fixed: the VS Code picture animated when a resize
crossed a breakpoint.

**Second owner review, same day:** the coloured fields behind the apps read as part of the apps, so
every app now stands in a window on one plain ground and keeps its accent for the button. The drawn
Obsidian, T3 Code and Ovis are replaced by captures of the real apps; the CSS picture is a rounded,
current interface. The scheme switch takes the colours of the hero layer it is in, because the seam
used to cross it without changing it. On a phone the thin bar shows the logo once, in "Get Aion".
The line about the name is a footnote.

**Third owner review, same day:** the app names were small, under the pictures and on another ground,
so it was hard to tell which picture belonged to which app. Each app is now one panel with its name
large at the top. The footer carries the SLT wordmark in place of the slt.sh link and lost its scheme
switch, because the bar always shows one. The owner approved this version.

**Independent review, same day:** Claude Fable reviewed the whole branch and found no blocker. Fixed
from it: ordinary JavaScript, Java, Rust and C were taken for CSS or TypeScript when pasted; a second
press of the switch in the moment between the seam's arrival and the page's, or hiding the page
mid-crossing, left the hero in the other scheme; selected code in the other scheme's half fell to
2.1–3.8:1, and now each half paints its own selection; a failed download of the colours gave no
visible reason; undoing a paste kept the pasted language; a swipe on the sample held the page on a
phone; the app captures were blank after a switch until they loaded. Left as it is: opening a sample
file clears the field's undo history. On about 2,000 real source files the guess now names 97 in 100.

## App themes on the site — 2026-12-25

The section had seven tall panels and a list below them, so nothing near the heading said that Ghostty
or kitty was covered. Of three designs, the owner chose one panel with the app's name in the heading as
the control, and asked for a better list than the browser's own. The list takes the panel's place, all
23 entries grouped by kind, with a search field. A search that finds nothing offers to request a port
in a GitHub issue. The first version pointed to Base16, Base24 and `.tmTheme` there, and the owner
dropped that because visitors do not look for those formats.

The page looked empty with one panel in it, so a row of three whole windows leads into the section:
Obsidian, T3 Code and Ovis. Pressing one picks it in the heading. VS Code is left out because the panel
right below opens on it.

App icons were looked at and left out. Simple Icons has a usable one for twelve of the 23. It has none
for VS Code or Windows Terminal, its "Delta" is the airline, and its kitty icon is GPL-3.0. Microsoft's
brand page rules out the VS Code icon for promoting another product.

**Browser:** every case passed, 78 in Chromium 153 and 76 each in Firefox 155 and WebKit 26.6. All 23
entries were also opened at six widths from 1920 to 320px in Chromium, with nothing cut off. No real
phone was used. Owner visual approval is not recorded.

The Tinty steps in `packages/terminal/README.md` were run with Tinty 0.35.0 for Base16 and Base24 in
both schemes, and it refused a scheme that does not exist.

**Independent review, same day:** Claude Fable reviewed the whole branch and found no blocker. Fixed
from it: choosing an app from the lower part of the list left the heading and the steps above the
screen on a phone; with a script that failed to load, only the steps for VS Code could be read; the site
tests rejected a port without steps, which the contributing guide allows; and the Shiki steps spoke of
a release after 1.7.0 as if it were out. Those steps work once that release is on npm.

**Owner check on a phone, same day:** two changes. The heading "Aion for [app]" wrapped for most names on
a phone; it is now one line for every app at every width. The theme switch flickered in the hero: the
seam crossed the screen and came back, and further down the hero most of the code ended in the theme
that was not chosen. A phone now shows one theme with the other in the top right corner, around the
switch, and the page wipes once. Recorded in emulated Chromium and WebKit only; the owner's phone has
not confirmed it yet.

## Softer web layer — 2026-12-31

The owner found every site built on Aion hard-edged. Two causes: `aion.css` gives buttons and fields a
background, which switches off the browser's own rounding, and the pages drew a line on edges that a change
of surface already marked. The owner chose, from mocks: 3px on uncut controls and square corners beside a
45 degree cut, plain buttons as fills without a line, code blocks raised in Light and sunken in Dark, and one
cue per edge. Gemini 4 Neon reviewed the direction and the web palette. Its brown Dark warning tint was
rejected, because the grey one is deliberate.

Checked: the contrast gate and the test suites, which are calculations. `aion.css` on plain HTML was looked at in
Chromium in both schemes and in forced colours, and its computed radii and fills were read in Chromium and
Firefox. The production browser harness passed all 90 cases in Firefox 155 and WebKit 26.6 and 91 of 92 in
Chromium 153; the last one, `windows-390`, timed out finding a link and passed when run again. No site other than Aion's own has been looked at with these values.
