# Aion site

The public site at https://aion.slt.sh. One page with three jobs: make a visitor want to try
Aion, show where it is available, and say briefly how and why it was made. `PRODUCT.md` holds
the audience, the confirmed facts and the voice.

The page renders at build time. Text, links, the first code sample, the palette and the install
command remain available without JavaScript.

```bash
pnpm --filter ./apps/site run dev
pnpm --filter ./apps/site run build
pnpm --filter ./apps/site run test
```

## Look

`src/brand` holds the SLT stylesheet and its fonts, copied in by the brand tool. Do not edit it; the
site's own sheets in `src/styles` load after it. Buttons, headings and the blue section use its
`slt-*` classes.

- The heading of the hero is the one oversized line, in Big Shoulders Display. The blue section has
  the one large claim. Other section headings are smaller.
- Colour says what something does. Gold is a button that installs from a store, and the thumb of the
  scheme switch. Blue is a link, a download or the button that takes your own code. Everything else that can
  be pressed is neutral. A gold line under a button means it is chosen or open.
- Each kind of app has one colour, shown as a small tag in the list and beside the steps.
- A link inside a sentence is underlined. Alone it has an icon or an arrow, and in the footer it is a tile.
- Every control changes visibly under the pointer. In the hero `src/hero/mirror.ts` shows
  hover and focus in the other layer too, because it lies on top.
- The seam is the one large 45 degree cut on the page.
- Buttons, details and their timing come from the kit, movement included, so `src/styles` adds no
  transition of its own to them. What the site moves itself: the seam, the scheme switch, the list of apps and
  its pictures, the line under a link of the header, the thin header and the bars of the palette.
- On opening, the stripes cross the headline once: with the seam on a wide page, by themselves on a phone.
  Another file in the editor turns the percentages over. Nothing of this plays again on the way back.
- No shadows on the page itself, apart from the message that a copy failed. A surface or a line marks an edge.

## Structure

`src/render` owns the HTML and `src/content.ts` owns the copy. The page opens with the hero, then
shows the palette, a blue section that says why Aion exists, a row of other apps and the install
steps. The install section is the end of the page; only the footer follows.

The hero draws an editor twice,
once per scheme, with an inert opposite-scheme picture behind a draggable diagonal seam. The seam
comes to rest in the last word of the heading, `[data-hero-edge]`, and the stripes in those letters
follow it through `--site-edge`. A
first-visit splash plays in the dark scheme, can be skipped, and releases the page
when the client fails to load. Reduced
motion settles every animation at once.

`src/editor` makes that editor live. One transparent text field lies over both pictures, so the
caret and the selection cross the seam with the text, and `controller.ts` draws each edit into
both layers. `highlight.ts` wraps Shiki with the token rules of the published VS Code theme and
turns each colour into a role class, so one result serves both schemes. Shiki and each grammar
load on first use. A browser paints a field's selection in one scheme only, so the selection is
marked in both drawn layers with the CSS Custom Highlight API; browsers without it keep the field's
own. Nothing the visitor types leaves the page. `samples.ts` holds the files and
the language guess for pasted code.

`src/measures.ts` works out the contrast of each colour for the intro, at build time. `roleShares` in
`src/editor/lines.ts` counts how much of the code each colour paints.
The thin strip under the hero, the bars in the palette and their percentages follow the code in the editor.

`src/theme.ts` orders theme requests and synchronizes saved choices, the system preference and
other tabs. `src/toggle.ts` picks the motion of the switch: the seam crosses the hero when it is
on screen, otherwise the page wipes. Once across, the seam comes back from the opposite edge while the
page below the hero wipes. The switch takes its colours from the hero layer it is in, so
the seam recolours it on the way across. Both layers always show the same position of its thumb.
Up to 600px wide there is no seam: the other scheme keeps the top right corner, around the switch, and
the page always wipes. The wipe has the slope of the corner and ends there.

`src/bar.ts` shows a thin fixed copy of the header once the header has scrolled away. Only one of
the two takes focus at a time. `src/scroll.ts` turns on smooth scrolling for one jump, when a link
on the page is pressed, so the Tab key and the back button still move at once.

`src/apps.ts` lists the apps with their steps, and `src/render/install.ts` writes every one into the
page. The heading of the install section names one app; `src/picker.ts` turns it into a button that
swaps the panel for a list of all of them, with a search field. The list comes and goes behind the
same diagonal edge, which turns round when the button is pressed on the way. Choosing an app shows its steps and
puts it in the address, so `/#ghostty` opens on Ghostty. Without JavaScript, or
when the script has not arrived after four seconds, there is no list and every app's steps stand one
under another. A missing app is requested in a GitHub issue; `portRequest` in `src/content.ts` writes
the link.

`src/render/windows.ts` puts three whole windows in a row above the install section, and pressing one chooses
its app. They run off both edges of a wide page and are swiped on a narrow one.

`src/render/scenes.ts` holds the pictures beside the steps: captures of VS Code, Obsidian, T3 Code
and Ovis running Aion, and drawings that apps of one kind share. Each shows the scheme the page is in.
`src/pictures.ts` loads a capture's other scheme once the capture is in view, so the switch has it
ready. `src/styles/pictures.css` is the only sheet that may pick its own radius, because
it shows other software as it looks. On the page itself, uncut controls take `--site-radius`, and
elements with a 45 degree cut and the structure stay square.

The site reads emitted CSS tokens, lab palette variables and Obsidian exports, and no source file
holds a hex value. `src/pairs.ts` lists the readable foreground and surface pairs, and the tests
check them. `src/groups.ts` defines the full colour list. Swatches show emitted hex values;
authored OKLCH tables belong in the design documentation.

`public/palette.html` sends old links to `/#palette`.

## Assets and installation

Big Shoulders Display and Archivo come with `src/brand`; Monaspace Neon, for code, is in `src/fonts`.
All three are bundled WOFF2 files under the SIL Open Font License.
Wordmarks live in `public`, with original artwork in `assets`. `public/aion-vscode*.webp` are the root `screenshots/vscode-*.png`, made
smaller for the VS Code picture. `aion-obsidian*`, `aion-t3code*`, `aion-ovis*` and
`aion-ovis-phone*` are captures of the running apps at twice their size, dark and light: Obsidian
1.16.2 and T3 Code 0.1.17 with made-up projects and no accounts, and the public Ovis demo, each with
the theme file from this repository. Take them again when a theme changes. The terminal, the Open VSX
editors and the CSS page are drawn in HTML from the tokens.
`public/aion-word*.webp` are the wordmarks cut to their letters, to stand in a line of text, such as
“Get Aion” in the navigation. `public/aion-lockup*.webp` are the approved lockups without their margins.
`public/share.png` is the picture a link to the site shows, and `assets/readme-hero.png` opens the
repository README. Their sources are in `share`, and `share/draw.mjs` redraws both; do that when the
heading, the palette or the VS Code screenshots change.
`public/slt-wordmark*.webp` are smaller copies of the official SLT wordmark from slt.sh. SLT's name
and wordmark are reserved brand assets and not covered by this repository's MIT licence; do not
redraw or recolour them.

The Vite plugin serves the files listed in `packages/terminal/ports.json` during development and
emits identical bytes under `/downloads/`. An app in `src/apps.ts` names its entry there and gets its
downloads and its guide from it. A port without an app still shows up in the list with both, so a new
one needs no change here until its steps are written. Every command the site offers to copy has to
stand in a README too, and a test looks for it.
`released` selects published installation copy or local-build instructions; tests cover both.
The public theme follows the system until a visitor chooses a scheme, then shares that choice
between pages and tabs. Clipboard controls enhance selectable installation commands.

## Validation

Run `pnpm run verify`, `pnpm test` and `pnpm run typecheck` from the repository root. Build the
site and run a production preview before the browser harness:

```bash
pnpm --filter ./apps/site run preview --host 0.0.0.0 --port 4192
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs \
SITE_URL=http://127.0.0.1:4192 EVIDENCE_DIR=/tmp/aion-site-evidence \
node apps/site/test/browser/site.mjs
```

The harness runs Chromium, Firefox and WebKit concurrently with separate engine directories.
`BROWSER=chromium` selects one engine; `CASE_FILTER` is a regular expression for a focused
retry. Every case writes pass/fail evidence and a screenshot; a failure does not suppress later cases.
Retain the original run and put retries in a fresh evidence directory.

The matrix covers both schemes at 1920, 1440, 1100, 900, 768, 600, 390 and 320px (`page-*`):
nothing scrolls sideways or is cut off, the two hero layers line up, the text field lies on the
drawn code, and the seam's handle covers no control and is gone at phone widths. Focused cases cover the rest:

- `editor-*`: the files, pasted code and its language, typing in 3000 lines, selecting beside the
  seam, a blocked highlighter, and that pasted code causes no request and never runs as markup.
- `corner-*`: on a phone the other scheme holds the corner with the switch, stays clear of the content,
  and keeps its place through a change of scheme.
- `switch-*`, `throw-*`: the scheme switch, its reversal, storage across tabs, the keyboard
  and the drag.
- `opening-*`, `percentages-turn`: the stripes run once, after the intro and not on the way back, and the
  percentages turn for another file but not while someone types.
- `splash-*`, `intro-*`: skipping, replay on reload and not on back or forward, a blocked client,
  and dropped frames. Only Firefox asserts the frames; its headless compositor drops 4 to 6.
- `resize-*`: a resize or a late font starts no motion and moves nothing afterwards.
- `picker-*`: the list of apps, its search, the keyboard, a link to one app and a search that finds
  nothing.
- `windows-*`: the row of windows, pressed, tapped and reached by keyboard, and the way back.
- `keyboard-*`, `no-js-*`, `forced-colours`, `copy`, `links-and-downloads`, `pointer-feedback`,
  `old-palette-address`, `touch-scroll`.

Chromium verifies a native touch swipe through CDP. Firefox and WebKit verify an unprevented
emulated touch press plus native scrolling because Playwright exposes only touch tap there.
Chromium pastes through the clipboard; the other engines receive the same field events. WebKit
cannot emulate forced colours.
Browser results and the calculation gates are recorded separately in `PLAN.md`; neither
establishes native VS Code or Obsidian acceptance. Owner visual approval remains separate.
