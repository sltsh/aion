# Brand assets

The PNG files keep the supplied geometry and alpha. On 2026-12-19 the lower block of the glyph
was recoloured from teal to the emitted Dark blue, the secondary accent, in both schemes. Use the
horizontal lockup for the extension listing, the site's header and pictures such as the share image, the
wordmark for compact navigation, and the standalone logo for app icons. The vertical lockup is available for
square placements.

Derived assets are committed: the site carries lossless WebP exports of the horizontal
lockup and wordmark; the lab and the site carry 128px PNG icons derived from
`aion-logo.png`. Resize proportionally with Lanczos resampling when replacing originals.
Rebuild the packages after refreshing these files. Theme colours remain token-generated;
brand artwork is independent of the palette.

`aion-logo-light.png` and `aion-wordmark-light.png` preserve the supplied geometry and
alpha while replacing the pale structure with the emitted dark editor base. The lab's
`icon-light.png` is the corresponding 128px glyph and is selected with the light scheme.

The VS Code listing icon, `packages/vscode/assets/icon.png`, is `aion-logo.png` at 184px high,
centred on a 256px square of the Dark editor colour `#11151c`, the ground of
`aion-lockup-horizontal-on-dark.png`. An extension has one icon for every theme, and the pale
structure disappears on a light page without that ground.

`readme-hero.png` opens the repository README. `apps/site/share/draw.mjs` draws it from
`apps/site/share/readme.html` and the VS Code screenshots, so redraw it when those change.

`palette-dark.svg` and `palette-light.svg` are not artwork: `pnpm run sync:design` writes
them from the token package, and a test fails if either drifts from the emitter.
