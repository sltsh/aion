# Aion Light

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/aion-wordmark.png">
    <img src="../assets/aion-wordmark-light.png" alt="Aion" width="540">
  </picture>
</p>

Aion Light is Aion for a bright room. Each colour keeps the role it has in the dark theme and is
solved again for light surfaces, so nothing is simply inverted.

## Design intent

The dark theme makes the editor the deepest surface and raises everything around it. Copying that
order into a light theme would make the workspace feel muddy. In Aion Light the editor is the
lightest surface, and the sidebar, panels, widgets and inputs deepen in small steps. Code is still
the visual focus, and adjacent regions stay distinct. The editor is a pale grey rather than white,
to keep a full screen of it from glaring.

The syntax hues retain the One Dark Pro role map, but their lightness and chroma are
solved independently for the light editor. Coral, blue and violet carry more chroma than
the dark theme allows them, and every pair of accents keeps a tested distance, so neighbouring
syntax colours do not blend. Gold still marks focus and navigation, violet
remains primarily a syntax hue, comments are the quietest reading role, and nothing is
italicised.

Gold, copper and teal lose their colour when they are dark enough to read as text on a light
page: gold turns bronze and orange turns to rust. Those three therefore have three values each. The
`solid` is for text, the brighter `line` is for strokes, icons, focus rings and the cursor, and the
`fill` goes under dark text on buttons and badges. The other accents keep their hue at text
darkness, so their three values are the same, as they are for every accent in Dark.

Decorations follow the same rules as the dark theme. Accent text is solved
against the darkest light surface on which it can appear. Translucent overlays are
measured after emitted-byte compositing, and each is searched for visibility inside the
floor, with a test holding it to a minimum: the editor is too light for an overlay to
lighten, so hue carries the selection, word and find highlights rather than luminance.
Diff line and word fills carry the change in the code area; the opaque gutter strips use
restrained chroma and a lightness difference, with glyphs providing a second cue beyond
hue.

## How it is built

`packages/tokens/src/light.ts` is the authored source. It defines the light neutral ramp,
reading roles, accents, editor overlays, diff treatment and integrated-terminal slots.
The scheme is then consumed by:

- `@sltsh/aion-tokens`, through the `*Light` semantic exports, `lightPalette` and
  `buildLightPalette()`;
- `@sltsh/aion-css`, through automatic system preference and explicit
  `[data-theme="light"]` selectors;
- the VS Code extension, as the generated **Aion Light** theme;
- the Obsidian theme, as its Light mode;
- the [theme files](../packages/terminal/README.md) for terminals and other apps, and the Shiki themes;
- the local lab, where Dark and Light keep separate tuning state.

The dark and light VS Code themes share their TextMate selectors and semantic-token
names. Only the scheme palette changes, so a language role does not change meaning when
the user switches themes.

## Availability

| Target | Repository state | Published state |
| --- | --- | --- |
| Token package | Complete refined Light exports | Available from npm |
| CSS package | Dark and Light variables | Available from npm |
| Shiki themes | Both schemes, in the CSS package | npm, in versions after 1.7.0 |
| VS Code | **Aion** and **Aion Light** | Available from the Marketplace and Open VSX |
| VS Code terminal | Light ANSI palette included in Aion Light | Included with Aion Light |
| Obsidian | Dark and Light in one theme | Available from the community directory |
| Windows Terminal, Ghostty, kitty and the other [theme files](../packages/terminal/README.md) | Both schemes | Downloads on the site follow `main` |
| Lab | Dark and Light preview and tuning | Local development tool; not deployed |
| Public site | Persistent Dark and Light switch | Live at https://aion.slt.sh |

A release publishes the Light palette to npm, both VS Code marketplaces and GitHub, where Obsidian
reads it. Published versions remain immutable, so corrections require a new release.

## Try the repository version

Build and install the current extension locally:

```bash
pnpm install
pnpm run pack:dev
```

In VS Code, choose **Extensions: Install from VSIX**, select the package generated under
`packages/vscode`, then choose **Aion Light** with **Preferences: Color Theme**.

To inspect or tune the scheme in the lab:

```bash
pnpm --filter ./apps/lab run dev
```

## Validation and acceptance

The emitted colours, contrast floors, composited reading states, generated theme parity
and package exports are covered by the repository gates:

```bash
pnpm run build
pnpm run verify
pnpm test
pnpm run typecheck
pnpm run sync:design
```

Those checks validate the calculated and browser-previewed palette. The packaged Light
theme was checked and approved in VS Code on 2026-09-12 after the final palette, diff,
minimap and inline Git blame adjustments. Any later palette change requires fresh native
acceptance. The 2026-09-29 Light changes (darker comment, re-tiered accents, decoration tiers,
diff hues, coverage gutters) were checked and approved in VS Code on 2026-09-29, in 1.3.0.
The gold, copper and teal values with their `line` and `fill` were checked and approved in VS Code
on 2026-12-23, for 1.6.0. The darker page and the re-solved text, accents and decorations of
2026-12-25 are in 1.7.0. VS Code, Obsidian, T3 Code and Ovis have painted them for the screenshots,
but they have not been reviewed in any application.

See [RELEASING.md](RELEASING.md) for the publication process and
[DESIGN.md](../DESIGN.md) for the complete colour and contrast specification.
