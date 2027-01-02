# Changelog

All notable changes to Aion are recorded here. The format follows Keep a Changelog and
the versions follow Semantic Versioning.

## Unreleased

### Changed

- Site: a new look. One large heading with the edge between Aion and Aion Light running through it, a
  blue section on why Aion exists, and the install steps at the end of the page.
- Site: every download is a blue button, each kind of app has its own colour, and buttons and links show
  more clearly when the pointer is on them.
- Site: the labels in the opening animation fit on a phone. They were cut off by their stripe or the edge.
- Site: a copied value or command answers in green on its own button, the percentages turn over when you
  open another file, and the scheme switch tells a screen reader which theme is on.
- Site: a link to the site shows a picture of both themes instead of the logo alone.

## 3.0.0

A site that uses `aion.css` looks softer after this update. The editor, terminal and Obsidian themes are
unchanged.

### Added

- CSS: `--aion-radius` rounds buttons, fields, code and dialogs by 3px in `aion.css`. Set it to `0` for the
  square corners from before.
- CSS: `--aion-bg-button` and `--aion-bg-button-hover` for a plain button, and `--aion-bg-code` for a code block.
- CSS: `--aion-blue-fill-hover` and `--aion-status-error-fill-hover`, for a blue or red button under the pointer.

### Changed

- CSS: **breaking.** `--aion-bg-hover` is see-through, so a hovered row shows equally on a page, a sidebar, a
  card and a menu. A row that covers what scrolls beneath it needs a surface under the hover.
- CSS: **breaking.** A plain `<button>` is a soft see-through fill without an outline, and a disabled one a
  faint outline without a fill. A button that floats over scrolling content or a picture needs a surface under it.
- CSS: `<dialog>` and `popover` have no outline. A tighter shadow marks the edge, and in Dark they are lighter.
- CSS: code blocks are darker than the page in Dark and lighter in Light. They blended into a sidebar before.
- CSS: errors are red in Dark. They were a soft pink, close to the orange of a warning.
- CSS: **breaking.** In Light, `--aion-blue-fill`, `--aion-status-info-fill` and the older
  `--aion-status-info-solid` are brighter, so a blue button no longer outweighs the gold one. They are too
  light for text on a sidebar or a tint: use `--aion-blue-text` or `--aion-status-info-text`.
- CSS: in Light, the warning background is yellower, `surface` and `sunken` are a little darker, and so is the green for charts.
- CSS: `--aion-fg-dim` is lighter in Dark and readable in a dialog. `--aion-fg-muted` is now the same colour,
  because it was too faint for text.
- Tokens: **breaking.** `webLightSurface` has `surface` and no longer `hover`. Use `webHover`.

## 2.1.0

### Added

- Tokens: `@sltsh/aion-tokens/palette.json` has both editor palettes as finished hex values.

### Changed

- VS Code, Cursor and other editors that use the extension: chat, inline chat, inline edits, the agent
  views, multi-file diffs, the base pane of a three-way merge, values in the debugger and linked tags
  use Aion colours in both themes. They showed the stock VS Code colours before.
- VS Code, Cursor and other editors that use the extension: the marks on the scroll bar and the minimap
  can be seen in Aion Light. They show changed lines, search results, repeated words, the selection and
  merge conflicts, and were almost the colour of the background.
- The npm packages and the VS Code extension are published only when their files changed, so an update
  always brings something. Their version numbers can skip a release.
- Tokens: the package loads about ten times faster, also in a visitor's browser. It ships its finished
  colours instead of searching for them on every import. No colour changed.

## 2.0.1

### Changed

- VS Code, Cursor and other editors that use the extension: unused imports, variables and unreachable
  code fade to 70% and keep the dashed underline. Before, only the underline set them apart. Faded code
  is below the 4.5:1 contrast floor, and the
  [README](https://github.com/sltsh/aion/blob/main/packages/vscode/README.md#what-the-contrast-floor-covers)
  gives the figures.

## 2.0.0

### Added

- CSS: `--aion-chart-1` to `--aion-chart-6`, six chart colours that stay apart side by side, also with
  red-green colour blindness.
- CSS: `aion.vars.css` has the colours without the rules for plain HTML. Use it with Tailwind or a
  component library.
- CSS: `--aion-bg-popover`, `--aion-bg-scrim` and `--aion-shadow` for menus and dialogs, and
  `--aion-bg-sunken` for an area below the page. With `aion.css`, `<dialog>` and `popover` use them.
- CSS: Tailwind classes `bg-page`, `bg-raised`, `border-hairline` and so on. `bg-bg-raised` still works.
- CSS: `editorDark()` and `editorLight()` return the colours of the editor themes, for a port.
- CSS: `--aion-bg-selected` for a selected row or menu item, `--aion-bg-disabled` and
  `--aion-fg-disabled` for a disabled control, and `--aion-gold-fill-hover`.
- CSS: `--aion-<accent>-text`, `--aion-status-<status>-fill` and `-on-fill` say what each colour is for.
  The `solid` names still work.

### Changed

The first four change how an existing site looks. Aion Light in editors, Obsidian and terminals is
unchanged.

- CSS: **breaking.** A plain `<button>` is neutral. Add `data-variant="primary"` to keep a gold one.
- CSS: **breaking.** A section with its own `data-theme` gets that scheme's background and text colour.
  Give it `background: none` if it should stay see-through.
- CSS: **breaking.** Hairlines and dividers are softer and equally strong on every surface. They are now
  see-through, so do not use one as a background.
- CSS: **breaking.** Aion Light cards and fields are lighter than the page, where they used to be darker.
  Hover is lighter than before and still darker than the page. For an area below the page, use
  `--aion-bg-sunken` instead of `--aion-bg-raised` or `--aion-bg-input`.
- CSS: the Aion Light error colour is red. It used to be a dark wine, weaker than the warning.
- CSS: in Aion Light the gold button deepens on hover, field edges are softer, and labels on dark fills
  are nearly white.
- CSS: the Dark tints for gold and copper are grey with a little of the colour. They used to look brown.
- CSS: the Dark `surface` is a step lighter, so a sidebar or code block shows against the page.
- CSS: `<mark>` is dark text on gold.

### Fixed

- Obsidian Dark: the active file has a blue background under its gold name. It used to look brown.
- CSS: disabled buttons and fields, their placeholders, and invalid fields look different from normal ones.
- CSS: a button no longer brightens its text on hover, or the background you gave it.

## 1.8.0

### Added

- Theme files for Ghostty, kitty, Alacritty, WezTerm, iTerm2, bat, delta, Sublime Text, Base16 and
  Base24, each in Aion and Aion Light. The
  [guide](https://github.com/sltsh/aion/blob/main/packages/terminal/README.md) has the steps for each
  app, and the site lists every download.
- CSS: `@sltsh/aion-css` carries both schemes as Shiki themes, `shiki/aion.json` and
  `shiki/aion-light.json`.
- Windows Terminal: Aion Light, in the same file as Aion.
- Herdr: Aion Light, used when `auto_switch` is on. The file is now written for Herdr 0.9.5.
- Releases: every theme file is attached to the GitHub release.

### Changed

- Site: the install section shows one app at a time. Press its name in the heading to search every app
  Aion supports, then copy the steps or download the files. Each app has its own link, such as
  `https://aion.slt.sh/#ghostty`.
- Site: a row of whole windows, Obsidian, T3 Code and Ovis, stands above the install section. Press one
  to get its steps.
- Site: phones show one theme in the hero, with the other in the corner around the theme switch. The
  switch changes the page in one movement. It used to cross the screen twice and could leave most of
  the code in the other theme.
- Site: a visitor whose app is missing can request a port. The link opens a GitHub issue, with the name
  filled in after a search.
- Porting guide: the terminal section gives the text, caret and selection colours Aion's own terminal
  files use. It used to ask for a brighter default text.
- Site: the Windows Terminal download is named `aion-windows-terminal.json`. The old address,
  `/downloads/aion.json`, serves the same file.
- Contributing: every app that takes a theme file is one entry in `packages/terminal/src/ports.ts`.
  The build, tests, release, site and README tables read that list.

### Fixed

- READMEs: the source link for One Dark Pro in the contrast table opens again.

## 1.7.0

### Changed

- Aion Light: the editor background is a pale grey (`#eceef4`) instead of near-white, and every
  other surface moves down with it. Highlights, selections and diff colours are solved again on it.
- Aion Light: syntax colours are easier to tell apart. Coral, blue and violet are more saturated,
  coral is closer to crimson, and plain text is darker. Orange text is closer to rust, so numbers
  stand apart from gold types. Errors and removed lines move with coral, and warnings with orange.
  Gold and teal text is darker and slightly less saturated, because the darker background asks for it.
- Aion Light: the new colours apply in VS Code, Obsidian, T3 Code, Ovis, CSS and the site, and the
  Light screenshots are retaken.
- Obsidian: a test now holds headings and emphasis inside a callout to 4.5:1 in Light as well as Dark.
- Site: phones no longer show the handle on the hero's seam. The scheme switch still moves it.
- Site: on touch screens the intro says "Tap to skip".

### Added

- Tokens: `LIGHT_CHROMA_CEILING` and `LIGHT_ACCENT_DEPTH`.

### Fixed

- Site: a tap that skips the intro no longer lands in the editor and opens the phone's keyboard.

## 1.6.1

### Changed

- Contributing: the repository uses pnpm instead of npm. Run `pnpm install`, then the same scripts
  as `pnpm run <script>`.
- Listing: the extension's description and README present Aion as a theme for any editor that can
  install it, with steps for VS Code, Cursor, Windsurf, VSCodium and T3 Code, and the README shows
  both themes in screenshots.
- READMEs and site: the introductions are rewritten to say sooner what Aion looks like and how to
  try it.

## 1.6.0

### Added

- Tokens and CSS: every accent has a `line`, a `fill` and an `on-fill` colour, as in
  `--aion-gold-line`. In Aion, `line` and `fill` equal the solid. In Aion Light, gold, copper
  and teal have brighter ones.
- Site: the editor in the hero is live. Paste your own code or open one of six files to see it
  in both schemes. The code stays in the browser.

### Changed

- Aion Light: gold text is less olive (`#735200`), orange text less brown (`#993900`) and teal
  text bluer (`#006267`). Buttons, badges and the warning item in the status bar are a real gold
  and orange with dark text, and focus rings, icons and the cursor are brighter. Buttons are the
  same gold in VS Code, Obsidian, T3 Code and CSS; Ovis takes the new text colours.
- CSS: in Aion Light `--aion-status-warning-solid` is now the light orange fill. Use
  `--aion-status-warning-text` for text. `--aion-status-warning-on-solid` is dark to match, and
  `--aion-border-focus` and `--aion-caret` clear 3:1, so do not set text in them.
- Site: the intro plays in the dark colours in both schemes.
- Site: the homepage is rebuilt around that editor, the palette and the apps Aion is available
  for. The six measured chapters are gone.
- Site: the full palette is on the homepage, at `/#palette`. `/palette.html` leads there.
- Site: a thin bar with the links and the scheme switch stays on screen while you scroll.
- Site: each app has its own picture and a proper install or download button in its own colour.
  Obsidian, T3 Code and Ovis are shown as they really look with Aion, in dark and in light. Its
  name stands large above its window.

### Fixed

- Obsidian: text on gold buttons, selected filters and badges is dark again when you have picked
  a light accent colour in the settings, even the same gold. It was light on gold in Aion Dark.
  Error and success messages also keep readable text with a picked accent.
- VS Code: the extension's icon has a dark ground, so the logo shows on a light page too.

## 1.5.0

### Added

- A theme file for T3 Code with a dark and a light side, generated from the tokens. It was
  checked in T3 Code 0.1.17 in Chromium.
- Site and GitHub releases: the T3 Code and Ovis themes can be downloaded, as
  `aion-t3code.json` and `aion-ovis.json`.

### Fixed

- Site: the Windows Terminal download saves the file instead of opening it in the browser.

## 1.4.1

### Changed

- The lower block of the Aion glyph is blue instead of teal in the logo, the lockups, the
  favicons and the VS Code listing icon, to match the secondary accent.

## 1.4.0

### Added

- A theme file for Ovis with a dark and a light side, generated from the tokens.

### Changed

- Blue replaces teal as the secondary accent beside gold. No palette value moved, and teal
  keeps its syntax, terminal, git and Obsidian roles.
  - VS Code: the quote bar, the remote indicator and the extension remote and verified
    badges are blue. All but the extension remote badge were checked in VS Code.
  - CSS package: the quote bar is blue and a hovered link turns gold.
  - Site: the footer line names blue, and the editor preview shows its branch in blue.

## 1.3.1

### Changed

- Site hero: the caret after the headline blinks, the subheading holds one line above the
  600px breakpoint, and the scheme handle sits centred between the install buttons and the
  editor instead of over the install button.

## 1.3.0

### Changed

- Gate a named set of VS Code decoration stacks in renderer paint order in both themes,
  and re-solve the overlays that fell below the text contrast floor. The new values are
  calculation only until checked in VS Code.
- Aion Light: the comment is darker and every syntax accent reads above it. Decorations
  fall into three tiers by how far they move the editor, the diff has its own green and
  coral, the current line is a faint warm grey, and the coverage gutters are set apart
  from the diff. These are calculation only until checked in VS Code.
- Contrast gates and tests read the emitted 8-bit hex with byte-accurate compositing, and
  every Dark emitted value is guarded by a snapshot.
- The site is rebuilt around chapters on the palette, depth, reading states, solved
  decorations, rounding and the terminal, with a new intro, theme wipe and install badges.
- The listing screenshots are native VS Code renders of a demo project.
- Aion Light: the diff gutter strips are lighter and gated against the current line
  number they sit beside. Calculation only until checked in VS Code.
- GitLens inline blame uses the same secondary text colour as VS Code's built-in blame.

## 1.2.0

### Changed

- Aion Light: syntax colours clear 4.8:1 on the input surface rather than 4.5:1, and the
  comment is slightly darker. At 4.5:1 no blue selection could be seen; the selection now
  moves the editor almost twice as far.
- Aion Light: the word highlight and other find matches are quieter than the selection,
  which they used to outshine.
- The README shows the palette as an SVG strip written from the tokens, and its screenshot
  follows the reader's GitHub theme.

### Fixed

- Aion Light: the selection highlight, the inactive selection, the find range, range
  highlights and folded ranges are visible. They moved the editor by 0.018 in OKLab or
  less and are now gated as reading states.

## 1.1.7

### Fixed

- Aion Light: the editor and notebook scroll bars use the functional border, as the
  minimap slider does, so they are visible on the editor and the sidebar. 1.1.6 claimed
  this for scroll bars, folded ranges and range highlights; the scroll bars were still
  faint, and folded and range highlights remain faint.

## 1.1.6

### Changed

- The README leads with a VS Code screenshot, a one-line install and the reasons to
  switch, and lists every port; repository and release details moved to `CONTRIBUTING.md`.

### Fixed

- Aion Light: the selection, the current line, the word highlight and other find matches
  are visible. They were near-white washes on a near-white editor. The comment is slightly
  darker and the diff washes slightly lighter to make room for them within the contrast
  floor, and scroll bars, folded ranges and range highlights that share the current-line
  colour are now visible too.
- Terminal: black badge text, such as a test runner's status, clears 4.5:1 on every colour
  in the dark theme and Windows Terminal. Bold badges and Aion Light badges depend on VS
  Code's default minimum contrast ratio; the terminal README explains why no palette can
  carry them.

## 1.1.5

### Fixed

- Obsidian Light: the active file uses dark text on its gold highlight, and internal and
  external links remain readable on the page and hover surfaces.

## 1.1.4

### Changed

- Each port lists the files it attaches to the GitHub release in `aion.releaseAssets` in its
  `package.json`, and the release workflow collects them, so a new port needs no workflow
  change. The Obsidian zip is built by the port's own `assets` script.
- `APP-THEMING.md`, `LIGHT.md` and `RELEASING.md` moved to `docs/`.
- The root build skips the site's pre-build hook, which rebuilt tokens, CSS and the lab a
  second time.

### Removed

- SLT brand guidance, the asset approval manifest and the site's brand adoption records.
  They live in the private brand repository.

### Fixed

- `@sltsh/aion-terminal` is marked private, so it cannot be published to npm by accident.
- Obsidian: reading-view highlights keep their rounded background, and the active note
  remains aligned with other notes while retaining its filename highlight.

## 1.1.3

### Added

- `npm run release -- <patch|minor|major>` bumps every version, runs the gates, commits,
  tags and pushes `main` with the tag atomically, stopping on a moved `main`, an existing
  tag, an empty changelog entry, a failed gate or drifted generated files.
  `npm run release -- watch X.Y.Z` follows publishing. Inside Herdr both run in a
  sibling pane that can be watched and interrupted.

### Changed

- Each version is one GitHub release tagged `X.Y.Z`, the tag Obsidian reads the theme from,
  instead of a `vX.Y.Z` release and a separate Obsidian one. It carries the VSIX, the bare
  `manifest.json` and `theme.css` Obsidian downloads, and `aion-obsidian-X.Y.Z.zip` for a
  manual install.
- CI deploys the public site after its own gates on `main`, replacing `pages.yml`, which ran
  every gate a second time on the same commit.

### Fixed

- `npm run pack:dev` now removes its earlier development archives; it matched `aion-*`
  while `vsce` names them `aion-theme-*`.

## 1.1.2

### Fixed

- Obsidian: community theme badges use readable text on their gold fill, and the active
  file highlight follows the filename with equal padding on both sides.
- Obsidian: reading-view highlights show gold text beside blue tags, and callout titles
  center vertically. The stylesheet no longer uses `:has`.

## 1.1.1

### Fixed

- Obsidian: a tag inside a highlight keeps its blue pill without a rectangular highlight
  extending beyond it.
- Obsidian: inline and fenced code use a more distinct surface while code comments remain
  readable, and the active file highlight fits the filename instead of filling the row.

## 1.1.0

### Changed

- Obsidian: H3 is copper and H4 violet; bold is coral and italic green, and highlighted
  text stays primary in reading view, Live Preview and Source mode. Tags are blue pills,
  on mobile as well, and the question callout is gold so it no longer matches warning.
- Obsidian: each top-level folder in the file explorer takes one of six accents, carried
  by its subtree and its indentation guide. The active tab, the active side-panel icon
  and a hovered ribbon icon carry a gold mark, property icons are teal and the status bar
  has a hairline.
- Obsidian: reading view grades the space above H3 and H4–H6, callouts lose the extra
  space after their last block, and callout icons centre on the title's capitals where
  the browser supports `text-box`.

## 1.0.2

### Added

- An Obsidian community theme stylesheet with Dark and Light modes generated from the
  Aion palette, plus a root manifest and GitHub release attachments.
- Native Obsidian screenshots for both modes and a store image at the repository root.

### Fixed

- The Obsidian theme now follows the application's accent picker while retaining Aion gold
  as its default accent in both modes.

## 1.0.1

### Added

- Lockup variants with background

## 1.0.0

### Added

- An independently tuned light palette with a complete preview builder and emitted-colour
  contrast checks for editor reading states and integrated-terminal ANSI slots.
- A generated `Aion Light` VS Code theme using the same selectors and semantic-token names
  as Aion, with native VS Code rendering approved after the final palette and decoration
  adjustments.
- Light variants of the Aion glyph and wordmark, with the lab selecting the light glyph
  automatically when its scheme changes.
- A `1.0.0` public site with persistent, system-aware Dark and Light themes, explicit
  radio-style theme selection, and matching brand artwork, favicons and palette values.

### Changed

- Refined the light palette from the lab: cooler neutral surfaces, stronger in-gamut
  accents and a lighter comment role. Accent lightness remains solver-bound by the input
  surface instead of accepting an adjustment that would fall below the text floor.
- Replaced imperceptible pale diff fills with low-alpha accent washes that retain code
  contrast and the selection cue.
- Documented Aion Light's design philosophy, package coverage, current publication status
  and tag-driven deployment process, and corrected stale pre-release repository copy.

### Fixed

- The lab contrast readout now includes light accent and status pairs on the input surface,
  which the first version omitted while reporting that some invalid adjustments were clear.
- The Light minimap viewport now uses the darker functional border colour instead of the
  near-white reading-state wash, with stronger hover and active states.
- Inline Git blame annotations now have an explicit theme role, using the darker
  secondary-text role in Aion Light.

## 0.3.1

### Added

- npm release flow for aion-tokens and aion-css

### Fixed

- Readme and documentation
- Presentation website

## 0.3.0

### Added

- Palette reference site & Aion landing page

## 0.2.0

The 2026-09-05 theme review found that the contrast gate measured a colour only against a
plain background, and that several claims ran ahead of what it checked. An adversarial
review on the same date found fourteen more. Every entry below is one of those findings.

### Added

- `solveMarker`, `binding` and `distanceEmitted` in `packages/tokens/src/solve.ts`. A
  decoration's value cannot be inverted: contrast is read from the emitted 8-bit hex,
  after the gamut clip and the rounding. The solver searches instead, and reports which
  foreground and which overlay stack stop the marker going further, because that is what
  decides whether a brighter decoration is affordable at all. `test/solve.test.ts` asserts
  every diff marker is within 5% of the most visible colour its own floor allows, and
  names the foreground that holds it there.
- `compositeEmitted`, which blends a translucent decoration as 8-bit bytes before the
  ratio is read, and `readingStates`, the named set of backgrounds the guarantee covers.
  The gate grew from 154 checks to 463 and now measures every syntax colour on a current
  line, a selection, a word highlight, a diff fill and every stack of those.
- `editor.findMatchForeground` and `editor.findMatchHighlightForeground`. A find match is
  the one decoration allowed to replace the colour under it.
- A gate over functional boundaries that measures a control edge on both surfaces it
  touches, not only against the editor.
- A test that fails on violet in any interface key outside a five-key allowlist.
- Terminal gates over both supported backgrounds, over ANSI slot 0 as a background, and
  over reverse video.
- `npm run sync:design` now regenerates the rival tables in `README.md` and
  `packages/vscode/README.md` as well as `DESIGN.md`.
- `packages/vscode/test/high-contrast-only.json`, the 47 colour keys VS Code registers
  with `light: null, dark: null` and a value only for the high contrast themes. A test
  fails on any of them set outside a structural allowlist, because an outline round every
  match is a high contrast affordance, not a dark-theme decoration.
- `packages/vscode/test/scopes.json`, every scope the six declared grammars emit, read
  from the VS Code repository at a recorded revision. A test fails on a scope no rule
  matches and on a scope the uncoloured list names that no grammar emits any more.

### Changed

- Accents dropped 0.030 in lightness and rose to 1.1× chroma. Every one stays in gamut
  and inside its chroma band; the dimmest is coral at 6.96:1 on the editor.
- The comment moved to lightness 0.656, `#8a91a0`, solved against the lightest supported
  stack rather than the plain editor. It reads 5.78:1 on the editor and 4.55:1 in the
  worst state the gate covers.
- The selection is tinted blue and reads 1.28:1 against the editor, up from 1.13:1. A
  neutral selection inside the comment's budget landed within 0.05 of the current line,
  so the two read as one decoration. The three passive marks now form a ladder: word
  highlight 1.08, current line 1.19, selection 1.28. The last step was bought from the
  added-diff wash, which fell to 1.06:1, rather than from the comment.
- The comment moved again, to lightness 0.672 and 6.15:1, which is what buys that ladder.
  The dimmest code colour is coral at 6.96:1.
- The current line reads 1.19:1 against the editor, up from 1.04:1. VS Code renders the
  current-line background only while every selection is empty, so the gate no longer
  measures it stacked under a selection. That phantom state was what capped the fill.
- The selection and word-highlight overlays dropped to 12% and 28%, and fourteen further
  alpha keys came down to the same budget. The current line blends toward `widget` at 42%
  rather than `sidebar` at 60%: `sidebar` is one step off the editor, so no alpha of it
  separates the current line from the page.
- A diff now marks three things at three strengths: the gutter column at 1.40:1 and
  1.41:1 against the editor, the characters that changed at 1.21:1 and 1.43:1, and the
  line that holds them at 1.08:1 and 1.25:1. The gutter column carries the line number and
  no body text, so it answers to 3:1 against that rather than to the comment, which is why
  it can be the loudest. The added side is dimmer than the removed side at every step,
  because green costs more luminance per unit of chroma than red does.
- The search match dropped its two foreground keys and quietened its fill. VS Code applies
  `editor.findMatchForeground` to the other matches and `editor.findMatchHighlightForeground`
  to the current one, which is the reverse of both names and both descriptions, so Aion was
  shipping near-white text on solid gold at 1.42:1 and near-black text on a wash at 1.39:1.
  The current match is now an opaque dark gold, `#463500` at 1.54:1 against the editor, and
  the other matches a dark amber wash at 40%. Both carry every syntax colour above the
  floor without replacing any of it.
- The diff washes became translucent, and the reading states were re-derived around the
  renderer's layer order. VS Code registers `DecorationsOverlay` after `SelectionsOverlay`
  and renders both into one line element in registration order, so a diff fill paints over
  the selection. Aion shipped those fills opaque, which hid the selection on every changed
  line. The alphas now leave the selection reading at 60% of its plain-line shift through
  the strongest wash. `states.ts` stacks a diff on top of a base rather than treating it as
  a base of its own.
- The colour-vision lightness gap moved from the line fills to the gutter strips. A green
  wash dark enough to open a 0.06 gap under a red one is invisible; the strips are opaque,
  always drawn and never covered, so they can hold it. The strips are `#1d3721` and
  `#490006`, and each gives up about a third of the distance it could reach alone.
- The selection became a dark saturated blue at 39%, `#0153c9`, from a pale blue at 26%.
  A translucent overlay moves a surface by `alpha x (overlay - surface)`, so the pale wash
  that lifted the editor barely touched a diff fill and read as nothing on one. The worst
  surface it lands on now shifts 0.117 in OKLab against 0.049, and a removed word shifts
  0.146 against 0.049. It reads 1.35:1 on the editor, up from 1.28:1.
- The removed word fill rose to `#750014`, 1.54:1 against the editor. The new selection
  replaces more of what sits under it, so the removed fill is no longer capped by the
  comment under a selection and could take the room back.
- The comment moved a third time, to lightness 0.704 and 6.95:1, one notch under
  `variable` at 6.96:1. That is where a brighter comment stops buying anything, since
  `variable` binds beyond it. The diff is what the step bought: the added word fill could
  reach 1.07:1 at the old comment and reaches 1.21:1 at this one.
- `neutral.border` rose to lightness 0.560, so a control edge clears 3:1 on the field
  inside it and on the chrome behind it. `input.border` read 1.41:1 before this.
- `list.focusOutline` uses solid gold. It read 2.61:1 against the row it outlines.
- ANSI slot 8 rose to lightness 0.652. It read 4.49:1 on the VS Code panel.
- Native acceptance is recorded. Every state the gate covers was checked in VS Code and
  in Windows Terminal rather than in a calculation, so `PLAN.md` carries a "Native
  acceptance" section in place of the list of what nobody had seen. A palette change makes
  it a calculation again, which is what the section says.
- Rival comparison values were re-read from each theme at a recorded revision. One Dark
  Pro's comment and Catppuccin's comment had both moved; Catppuccin Mocha now clears the
  floor on all eight roles, so the claim that no rival does was removed rather than kept.

- `terminalSelection`, its own token. Windows Terminal and the VS Code panel both paint
  the selection opaque behind the glyphs, and an ANSI slot sits on it rather than a syntax
  colour. The neutral both used read 1.40:1 under ANSI red. Every slot now clears 4.80:1,
  and the gate covers it.

### Removed

- `editor.selectionForeground`. VS Code applies it only in the high contrast themes, so
  a dark theme that sets it claims a legibility it does not get.
- Nine per-match outlines, for the same reason: `diffEditor.insertedTextBorder` and
  `removedTextBorder`, `editor.findMatchBorder`, `findMatchHighlightBorder`,
  `selectionHighlightBorder`, `wordHighlightBorder`, `wordHighlightStrongBorder`,
  `peekViewEditor.matchHighlightBorder` and `terminal.findMatchHighlightBorder`. Each
  boxed every matching range: the word-highlight border outlined every occurrence of the
  word under the caret, and the diff borders outlined every line of a diff, because a
  whole inserted line is one changed range.
- `diffWordBorder`. A diff marks a changed word with a fill rather than an edge.
- `ADVERSARIAL_REVIEW.md`. Its fourteen findings are implemented and `CHANGELOG.md`
  records each one, so the report was a second copy of that record.
- `aion.txt`, a first-person note on the name. The root README carries the etymology.
- `HANDOVER.md`. It said "remediation pending" for five findings that shipped;
  `CHANGELOG.md` and `PLAN.md` are the record.
- `explorations/`, the design-phase HTML pages and the legacy invariant suite. No
  workspace built or tested them, and their duplicated calculations were not evidence for
  a release.

### Fixed

- Ten TextMate rules were written with a language suffix that stopped them matching their
  own variants: `constant.character.entity.html` never matched
  `constant.character.entity.numeric.decimal.html`, and the same held for the regular
  expression character classes and the JSX attribute names.
- Markdown had no rule for tables, strikethrough, indented code or reference links. The
  table rules now carry a colour and the cells keep body text.

- Violet left `editorLightBulbAi.foreground`, `gitDecoration.conflictingResourceForeground`,
  `scmGraph.historyItemBaseRefColor` and `scmGraph.foreground5`.
- The lab drew a 1px outline round a changed word in a diff. It looked right here because
  the sample marks a single word; the extension marked a whole inserted line as one range
  and boxed every line. A test now fails on a token rule that paints an edge with no
  extension key behind it.
- The lab rendered an untracked file in green where the extension ships teal. Its Git
  parity test now derives every state the tree renders instead of listing one, and the
  tree shows a deleted file so the coral it shares with a conflict is visible.
- The icon ships as the transparent disc, cleaned of stray pixels outside its edge,
  centred and downscaled to 128 px at 88% coverage. `assets/README.md` records the
  derivation; the earlier opaque tile stays as `assets/icon-square.png`.
- The lab rendered a Git conflict and an active activity icon in colours the extension
  does not ship, and recoloured selected text. A test now pins each demonstrated state to
  the key the extension emits.
- The READMEs quoted 4.61 as the lowest syntax ratio when the emitter said 4.53, claimed
  that every other dark theme puts the sidebar below the editor when two of the four
  compared use one colour for both, and read a count of interface keys as proof that no
  key falls back to a VS Code default.
- A clean checkout could not reach the gate. `npm run typecheck` and `npm run build` walk
  the workspaces in declaration order, which starts with the CSS package, so every
  consumer failed to resolve `@sltio/aion-tokens` before the token package had emitted
  `dist`. Both root scripts now build the token package by name first, `prepare` builds it
  after an install, and both workflows build before they check.
- The release workflow piped the notes script through `tee`, so a tag with no changelog
  section produced an empty notes file and a step that passed. The step now redirects
  under `shell: bash` with `pipefail`, and a root test runs the step's own script body
  against a failing tag.
- `scripts/pack-dev.mjs` deleted every `.vsix` in the extension directory whose name
  lacked `-dev.`, including a release candidate it did not create. It now removes only its
  own earlier development archives, and reads its counter from `.dev-version` rather than
  from the archive names, so cleaning the directory cannot hand VS Code a version it still
  has cached.
- Four TextMate rules shipped `dimText`, a chrome colour the reading budget does not
  name: `Deprecated`, `Markdown separator`, `Markdown strikethrough` and `HTML doctype`.
  No decoration was ever solved against them, and they read 3.37:1 on a selected word
  inside an added diff line. They take the comment, which is the dimmest colour a rule is
  allowed to use. A test now derives every foreground from the emitted theme, rejects one
  the budget does not name, and measures each on every state the gate covers.
- `editorUnnecessaryCode.opacity` faded unused code to 50%, which put a variable at
  2.63:1 on the plain editor. `codeEditorWidget.ts` writes that alpha byte as a CSS
  `opacity` on the glyph, so the key scales the text rather than tinting the surface, and
  the alpha table in the theme test had classified it as a background wash that carries no
  text. The comment already sits on the floor in the worst state the gate covers, so no
  fade is affordable: VS Code's own dark default of `#000a` reads 2.69:1. Unused code now
  keeps its colour and takes the dashed underline from `editorUnnecessaryCode.border`,
  which is what that key's description recommends.
- The CSS selection changed the background and left the foreground alone, so ordinary text
  the package styles itself failed the floor under a selection: dim text read 3.47:1 in
  the light scheme and 2.98:1 in the dark one, and a link 3.95:1. `::selection` now sets
  the foreground as well, and the pair is measured on every surface the selection can land
  on. A browser supplies no corrective selection foreground here, which a Chromium probe
  of `getComputedStyle(element, '::selection')` confirmed.
- The CSS form controls drew their edge with the decorative hairline token, which read
  1.41:1 against the dark field and 1.21:1 against the light one. They use the UI border,
  and the test reads the generated rule rather than a token the rule does not mention.
- The light `border` moved to lightness 0.605, `#7f8287`. It was solved against `page`,
  the lightest surface, so it read 2.56:1 against the input it delimits. A light border is
  darker than every surface it touches, so the darkest one binds. `BOUNDARY_PAIRS_LIGHT`
  puts the light scheme under the same both-surfaces gate as the dark one.
- The CSS element rules moved into the `base` cascade layer. An unlayered rule beats every
  layered one whatever its specificity, so the base `button` background won over a
  Tailwind `bg-bg-raised` utility. Verified with Tailwind 4.3.3 in Chromium 151. Tailwind
  has to be imported before `aion.css`, because its preflight is in the same layer, and
  `packages/css/README.md` now documents that order and the reason.
- The Tailwind aliases use `@theme inline`. A plain alias resolves where it is defined, at
  the root, so `bg-bg-raised` inside a nested `[data-theme="light"]` region kept the dark
  root value even though the region's own Aion variables were light.
- The lab's live readout measured each syntax colour against the plain editor and three
  plain UI pairs, which is the blind spot the gate was rewritten to close. It reported ALL
  CLEAR for a comment at lightness 0.600 that reads 4.62:1 on the editor and 2.99:1 on a
  selected word inside an added diff line. `readingStates` and `readingForegrounds` now
  take the palette they measure, so the lab passes its preview palette to the same
  evaluator the build gate uses instead of keeping a second list of states.
- The lab dashboard presented invented numbers as measurements: a token count of 154, four
  deltas, twelve chart bars, a claim that the gate had stayed above the floor since 0.0.9,
  and a Pairs table with a failing boundary row no run produced. The KPIs, the chart and
  the table are generated from `checks()`; the chart shows the lowest ratio each section of
  the gate produced and the table the passing row with the least room left in each.
  These measurements are labelled as fixed shipped-palette results, with slider changes
  measured separately in the live Contrast readout.
- Every count a document quotes is generated. The prose said 630 interface keys, 54
  TextMate rules, 25 covered states, 122 tests and 397 gate rows, and not one of the five
  matched what the code produced. `npm run sync:design` writes a counts table into `DESIGN.md`,
  `README.md` and the extension README, and §3.1 of `DESIGN.md` lists every state the
  floor covers with the foreground that reads worst on it. `PLAN.md` quotes no count at
  all: it names the command that prints one.
- The colour-vision paragraph in the extension README described a palette that was
  replaced. The 0.06 lightness gap moved to the opaque diff gutter strips when the line
  washes became translucent, and both washes are lighter than the editor and about 0.02
  apart. The README says what the test asserts, and a second test records what the washes
  do separate by.
- The claim that a colour below the floor fails "the build" named the wrong command.
  `npm run build` runs the emitters; `npm run verify` is the gate, and CI runs it on every
  branch.
- Both alternative Windows Terminal install instructions were wrong. The Store path named
  a `LocalState/Fragments` directory the loader does not read — it enumerates
  `\Microsoft\Windows Terminal\Fragments` under LocalAppData and ProgramData, and
  nothing else — and the snippet instruction told a reader to paste a wrapper object into
  the `schemes` array, which nests a second wrapper. A test holds the README to the shape
  the package emits.
- The violet allowlist has five keys, not four. ANSI slot 13 is the violet accent by
  design and was already in the test; the documents had not counted it.
- `packages/tokens/README.md` quoted a superseded gold inside a code sample. The parity
  test now reads every hex in six documents rather than only the ones inside backticks.
- The lab's "Solving a token" example dropped `solveLightness`'s required direction and
  passed its numeric return where a colour was expected. It builds the triple from the
  solved lightness and measures that.
- `galleryBanner.color` in `packages/vscode/package.json` was a hand-typed hex. VS Code
  reads the Marketplace banner from the manifest rather than from the theme file, so no
  emitter wrote it and no document quoted it: a palette change reached every surface
  except that one, and nothing failed. The manifest joins the parity test's document list,
  and a theme test pins the banner to `editor.background`.
- Six stale claims in `PLAN.md` and the two READMEs. `PLAN.md` said nine defects over a
  list of fifteen, `36` light semantic aliases where the module exports 37, `nine` tables
  where `sync:design` writes eleven, and that nothing was committed. Its tree omitted
  `pack-dev.mjs` and the root `test/`. Both READMEs called three kinds of exemption three
  exemptions, next to a generated row that counts five exempt rows.
- `.gitignore` now covers `release-notes.md`. `release.yml` writes it at the repository
  root, so a local rehearsal of `scripts/release-notes.mjs` left it untracked.
- `scripts/fetch-fonts.mjs` wrote the two `.woff2` files into `apps/lab/public/fonts`
  while `styles.css` loads them from `apps/lab/src/fonts`, so a font refresh never reached
  the built app. It writes the fonts where they are loaded from and the licence where it
  is served from.

## 0.1.0

### Added

- `packages/tokens` — the OKLCH colour core, the semantic layer, the status scales, the
  parameterised preview palette and the contrast report.
- `packages/vscode` — the theme, 628 interface keys, 54 TextMate rules, 32 semantic
  tokens and six language overrides.
- `packages/terminal` — the Windows Terminal fragment extension and the settings snippet.
- `packages/css` — custom properties for both schemes and a Tailwind v4 `@theme` block.
- `apps/lab` — five surfaces driven by six OKLCH sliders, every one reading the token
  module through CSS custom properties.
- A release pipeline: the gate on every branch under Node 22 and Node 24, and a tag that
  packages, publishes to both marketplaces and creates the GitHub release.
- `npm run verify`, the contrast gate that fails the build on any token below its floor.
- `npm run sync:design`, which regenerates every table in `DESIGN.md` from the tokens.
- `dimText` at `#848993`, a text colour for dimmed chrome that clears 4.5:1 on all four
  dark surfaces.

### Changed

- Contrast is measured on the emitted 8-bit hex, not the ideal OKLCH. The two readings
  differ near the floor; `roundingShift` now measures the gap on its documented grid.
- Light accents solve against the `raised` surface rather than `page`, so they stay
  legible on a card and on their own subtle fill.
- Light muted moved to lightness 0.560 and light border to 0.650, so the light ramp needs
  no contrast exemption.
- Every accent lifted 0.010 in lightness and dropped to 0.9 of its chroma, and comments
  moved to lightness 0.594. The values come from a session in the lab.

### Known

- The lab is local only. GitHub Pages needs a `base` and a workflow.
