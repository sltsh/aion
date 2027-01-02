# Aion — working rules

Read `DESIGN.md` for the specification and `PLAN.md` for the state of the work.

## The one rule

Never type a hex value. Change the OKLCH definition in `packages/tokens/src` and rebuild.
Every other package reads that one, and `pnpm run verify` is what decides whether a colour
is allowed to ship.

The build stores the colours that `search.ts` solves in `packages/tokens/src/finished.ts` and both
palettes in `packages/tokens/palette.json`. Commit both with a palette change.

## Before you claim something works

- `pnpm run verify` — the contrast gate, non-zero on any failure.
- `pnpm test` — the root suite, the four packages and the lab. It prints its own count.
- `pnpm run typecheck` — strict, `noUncheckedIndexedAccess`, `noUnusedLocals`.
- `pnpm run sync:design` after any palette change. It regenerates `DESIGN.md` and the rival
  tables in both READMEs; skip it and the parity test fails.
- All of that is a calculation. It is not evidence that a native editor renders it. Say
  which of the two you have. "Native acceptance" in `PLAN.md` records what was checked in
  the applications themselves, and a palette change makes it a calculation again.

## Contrast

A calculation that models a renderer needs a pixel-calibration fixture before it gates or solves anything; a model that passes its own tests predicted 4.50:1 where Chromium painted 4.42:1.

Use `contrastEmitted`, never `contrast`, for any gate, report or test. `contrast` reads
the ideal OKLCH; a user sees the rounded hex. `roundingShift` measures their largest
observed gap near the floor on its documented grid. The continuous form belongs in
solvers and rounding helpers.

Use `stackBackground` with `orderStack` for native reading stacks because the shared helper models painted alpha and the verified byte compositor.
Use `compositeEmitted` for other emitted-key composites because blending in OKLCH misses byte rounding.

## Adding a colour to a surface

Pair the foreground with its own background in a test. Seven of the fifteen defects in
this repository were found that way and none was visible by inspection. Solve an accent
against the **worst** surface it can land on: the lightest on dark, the darkest on light.

## Adding a decoration

`packages/tokens/src/states.ts` is the set of backgrounds a syntax colour is guaranteed
on. A decoration that can sit under running code belongs in it, or the guarantee is a
claim about a state nobody measured. A state the renderer cannot produce does not belong
in it either, and costs real quality: gating the current line under a selection, which
VS Code never draws, held the current line at 1.05:1 against the editor. Check the
renderer before adding a stack. The comment sets the budget: it is the dimmest thing
a reader reads, so every overlay alpha is solved against it, not chosen.

In `packages/vscode`, every key whose value carries an alpha byte must appear in the
`OVER` table in the theme test, naming the opaque key it is painted over and whether text
lands on it. A new alpha key with no entry fails a test rather than being skipped.

A reading-state overlay must also be seen: the gate proves text reads on it, not that it
shows, and the Light set shipped at 0.013 in OKLab. A test holds every overlay in both
schemes to 0.03 from its editor.

Solve a decoration with `solveMarker` rather than trying values. Contrast is read from the
emitted 8-bit hex, after the gamut clip and the rounding, so it cannot be inverted and a
value cannot be hand-computed. The solver returns the most visible colour a floor allows
and names the foreground and the overlay stack that stop it going further. Read that
second field: a marker the comment holds back can be bought with a lighter comment, and
one an accent holds back has nothing left to buy. `test/solve.test.ts` pins each diff
marker to within 5% of its own optimum, so a palette change reports the new one.

Check which layer a decoration lands in before you decide whether it may be opaque. VS
Code renders every content overlay into one line element in registration order, set in
`view.ts`: current line, selection, indent guides, decorations. A decoration paints over
the selection, so an opaque one hides it, which is why the diff fills have to carry an
alpha byte. `states.ts` stacks a diff on top of a base for that reason, and does not treat
it as a base of its own.

A translucent overlay moves a surface by `alpha x (overlay - surface)`. An overlay solved
against one surface can vanish on another, and the pale selection that lifted the editor
by 0.093 in OKLab moved a removed diff word by 0.049. Measure an overlay on every surface
it can land on, not only on the editor.

Gate a decoration against the text that actually lands on it, not against the comment by
reflex. The diff gutter column carries the line number alone, so it answers to 3:1 against
that and is the loudest of the three diff markers; the word fill and the line fill sit
under running code and answer to the comment. Reaching for the comment's budget where no
comment can land is how the diff shipped at 1.06:1, which no reader could see.

Green costs more luminance per unit of chroma than red does. A green marker and a red
marker solved to the same contrast ratio do not carry the same amount of colour, and the
gap is the sRGB gamut rather than a mistake to correct.

Nothing may replace the colour under it. `editor.findMatchForeground` and
`editor.findMatchHighlightForeground` look like the exception and are not: `findWidget.ts`
applies each of them to the other one's decoration, the opposite of what both names and
both descriptions say. Setting them shipped 1.42:1 and 1.39:1. Read the code that consumes
a key, not only the code that registers it.

Check the VS Code default before setting a key. Forty-seven colours are registered with
`light: null, dark: null` and a value only for the high contrast themes, and setting one
in a dark theme draws what VS Code deliberately does not: `editor.selectionForeground`
claims a legibility it never delivers, and `editor.wordHighlightBorder` boxes every
occurrence of the word under the caret. `test/high-contrast-only.json` holds the list and
a structural allowlist; a border between two regions is fine, an outline round every match
is not.

VS Code gives some keys a fixed default instead of deriving it from the theme, and leaving one
unset shows a stock colour. `test/fixed-defaults.json` records them, and a test fails when a
recorded key is neither set nor accepted with a reason. `node scripts/vscode-colours.mjs` compares
the newest VS Code release with the record and lists what it added; it never fails a build. Add
`--update` to write the record, then map the new keys.

## Adding a syntax rule

Write the selector at the shortest scope that means what you mean. A selector ending in a
language suffix stops matching that scope's own variants: `constant.character.entity.html`
never matched `constant.character.entity.numeric.decimal.html`. `test/scopes.json` holds
every scope the six declared grammars emit, at a recorded revision, and a test fails on
one no rule matches. Regenerate it when the grammars move.

## Boundaries

`hairline` and `divider` are decorative and exempt from the 3:1 floor. The edge of a
control a keyboard user has to find uses `border`, and it is measured on **both** surfaces
it touches. A ratio against the editor alone is how `input.border` shipped at 1.41:1
against the field it was supposed to delimit.

In `packages/css` the edge rule holds for fields and chips only. A plain button has no line: its label
names it, and its see-through fill is tested at 0.05 in OKLab on every surface, a dialog included. Mark
each edge on a page once, by a change of surface or by a line. Measure a new web fill on `page`,
`surface`, `raised` and `popover`, because a fill that shows on one of them has vanished on another.

## Structure that is deliberate

- The editor is the darkest surface and the sidebar is raised above it. Every VS Code
  default fallback assumes the reverse, so check both when adding keys.
- Violet is a syntax hue. Five interface keys carry it and a test fails on a sixth: the
  two bracket-cycle steps, `symbolIcon.keywordForeground`, `charts.purple` and ANSI
  slot 13.
- No italics anywhere.
- Step 10 of the neutral ramp is a solid-hover step, not a text step. Dimmed text uses
  `dimText`. Only the line number borrows step 10, under a documented exemption.

## The lab

`apps/lab` writes its surfaces once and never rebuilds them; a control change only sets
custom properties on the document root. Keep it that way, or the lab stops proving that
every surface reads the tokens rather than a copy. Its tests fail on a hex literal in any
source file, on a `var(--…)` that no token emits, and on a token class no surface applies.

The site imports the lab’s exported `editorSurface`, `variables` and editor CSS; scope site overrides to preserve the lab’s rendering.

## Terminal

Gate a slot on **both** backgrounds: the standalone `#11151c` and the lighter VS Code
panel. The panel binds. ANSI slot 0 is exempt as a foreground and that is a real
limitation, because SGR 30 selects it; do not write that no application uses it for text.
What slot 0 guarantees is the other direction, which `ANSI_BLACK_TEXT` measures, and badge
text on every chromatic slot (`ANSI_BADGE`); bold and Light badges are proven unfixable.

## Claims

A number in a README must come from the emitter, not from a person. `pnpm run sync:design`
writes the generated tables, and a parity test rejects any hex quoted in `DESIGN.md`,
either README or the terminal README that the token package does not emit.

Scope a claim to what was checked. The gate covers a named set of reading states, not
every state a renderer can produce. A rival comparison is eight colours on one background,
not accessibility and not usability, and each rival records the revision it was read at,
because a published theme changes under you.

## Releasing

"Release it" is authorization to publish: run `pnpm run release <patch|minor|major>` from
the feature branch, merge its pull request, and finish without another approval round. The
script commits the version bump and pushes the branch; merging that into `main` is what
publishes (`docs/RELEASING.md` says how). Write the `## Unreleased` changelog entry first and do
nothing else by hand. Carry evidence forward: feature-branch gates and native checks stand
unless the release commit changes what they covered, and a version bump does not.
When the script stops, report its message and stop. After `PUSHED`, open the pull request if
there is none, wait for its checks, and merge it with a merge commit. Then run
`pnpm run release watch X.Y.Z` and report publishing as a separate outcome. In Herdr
both commands run in a pane of their own; leave that to the script. Merging any other pull
request that carries an untagged version publishes it too.

## Git

- `main` is the GitHub default branch and pull-request target; create or switch to a
  dedicated feature branch before development, including from detached HEAD.
- `design/palette-exploration` merged into `main` and is kept only for history.
- Imperative mood in commit messages.
- Commit completed repository changes to the feature branch before handoff; stage only
  intended changes and preserve unrelated work and intentionally ignored local files.
- Never commit on `main` or `master`.

## The site

`apps/site` is public and `apps/lab` is not. The site reads `@sltsh/aion-css`, so a
swatch's name and its value come from one object; never render a colour from anywhere else.
Its tests fail on a hex literal in any source file, on a `var(--…)` that no token emits, and
on a variable `dark()` emits that no swatch shows.
Swatches read `editorDark()` and `editorLight()`, not `dark()` and `light()`: visitors copy them into ports, and the web layer differs.
Figures read the lab's `variables(palette)`; Obsidian previews read `obsidianColors(scheme)`; guards accept both sources.

The CSS layer is not the whole parity source. It names surfaces by depth and emits five of
the twelve ramp steps, so `neutral.sidebar` has no variable; the parity test reads
`flatten(semantic)` as well, or the ramp table fails on a hex the emitter does produce.

A swatch shows no OKLCH. `hexToOklch` recovers the emitted value, not the authored one, so
it would contradict `DESIGN.md` on every row: the editor is authored at hue 264 and reads
back at 261.57. Authored OKLCH belongs only in the ramp and accent tables.

The `released` flag lives in `src/flags.ts` and every render function takes it as a
parameter, so the tests exercise the install copy at both settings.

Keep homepage sentences in `src/content.ts` so build-time and interactive copy stay consistent.
Consume the JSON measure island in chapter clients because `measures()` is build-time gate work.
For site interaction or responsive changes, run the [production browser harness](apps/site/README.md#validation) and retain failed-case evidence because numerical gates do not prove rendering.
Keep intentional opposite-scheme hero and chip previews separate from current-scheme visibility assertions.
Round uncut controls with `--site-radius`; an element with a 45 degree cut and the page structure stay square.
`aion.css` rounds every control, so `base.css` resets it and each control opts in.
`src/brand` is copied in by the brand tool and checked against it, so never edit it; override it in `src/styles`.
Redraw `public/share.png` and `assets/readme-hero.png` with `share/draw.mjs` when the hero heading, the palette or the VS Code screenshots change.
Read the timing from the `--slt-motion-*` and `--slt-ease-*` variables of `src/brand`; write no copy or fallback, and add no transition to a part that the kit moves.
Use a brand kit part where one exists. The app steps keep their own code block, because the kit's leaves a phone too little of a long command, and the thumb of the scheme switch keeps the gold of a line, because the gold of a button misses 3:1 on Aion Light.
No rival comparison on the site. That table belongs to the READMEs.

## Do not

- Approve the `keytar` or `@vscode/vsce-sign` install script to work around a local `vsce`
  failure. Publishing in CI uses `VSCE_PAT` and needs neither.
- Add a dependency to `packages/tokens` runtime. `culori` is a test-only check that the
  emitter agrees with a third party.
