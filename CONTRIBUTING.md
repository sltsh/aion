# Contributing to Aion

Bug reports and port contributions are welcome. For a rendering issue, include the app
version, a screenshot, and the steps needed to reproduce it.

## The one rule

Do not edit a hex value by hand anywhere in this repository. Change the OKLCH definition
in `packages/tokens` and rebuild. If a document and the emitted values disagree, the
emitted values are right and the document is stale; run `pnpm run sync:design`.

## Packages

| Package             | What it ships                                                                      |
| ------------------- | ---------------------------------------------------------------------------------- |
| `packages/tokens`   | `@sltsh/aion-tokens` — both scheme palettes, OKLCH definitions and the build gate  |
| `packages/vscode`   | the VS Code extension: Aion, Aion Light, their gates and scope fixtures            |
| `packages/terminal` | theme files for terminals and other apps, all generated from one list of ports     |
| `packages/css`      | both schemes as custom properties, a Tailwind v4 `@theme` block and Shiki themes   |
| `packages/obsidian` | generates the Dark and Light Obsidian community theme stylesheet                   |
| `apps/lab`          | the surface gallery: five surfaces, one palette, six live sliders                  |
| `apps/site`         | the public site at https://aion.slt.sh: the live editor, the palette and the install links |

## Commands

Install [pnpm](https://pnpm.io/installation) and Node 22.12 or later. pnpm switches to the version
pinned in the root `package.json` by itself.

```bash
pnpm install
pnpm run build        # every package emits its artefact
pnpm test             # every workspace, plus the release and bootstrap tests at the root
pnpm run typecheck
pnpm run verify       # the contrast gate; exits non-zero on any failure
pnpm run sync:design  # regenerates the generated tables in DESIGN.md and the READMEs
pnpm --filter ./apps/lab run dev   # the surface gallery on http://localhost:8421
pnpm --filter ./apps/site run dev  # the public site on http://localhost:8422
```

Packages depend on each other as `workspace:*`, which links the local package. A version range
there would install a published release instead.

CI runs the same gate on every branch and pull request under Node 22 and Node 24, and
fails when a build or a `sync:design` changes a tracked file.

The gate is a calculation. A palette change also needs checking in the applications
themselves; `PLAN.md` records what was checked natively and when.

## Adding a port

An app that takes a theme file is one entry in `packages/terminal/src/ports.ts`:

1. Write a generator that takes a scheme and returns the file. Read colours from
   `buildSchemePalette`, or from `terminalColours` for a terminal.
2. List the pairs of colours the app paints on each other. The tests hold every pair to its
   contrast floor in both schemes.
3. Add the entry with the app and version that loaded the file. Load it in the real app first, and
   give that app a broken file too, to see that it complains.
4. Add a heading with the port's name and its steps to `packages/terminal/README.md`. For a
   terminal, add a reader to `test/terminals.test.ts`.
5. Add the app and those steps to `apps/site/src/apps.ts`. Without that the site still lists the port,
   with its downloads and a link to the guide.
6. Run `pnpm run build` and `pnpm run sync:design`, and commit what they write.

The download on the site, the file on the GitHub release and the tables in the READMEs follow from
the entry. A palette change needs no step here: the build rewrites every port, and CI fails when a
committed file differs from a fresh build. CI cannot see an app change its own format.

## Releasing

`pnpm run release <patch|minor|major>` is the whole procedure: write the `## Unreleased`
changelog entry first, then run it from the feature branch and merge its pull request. Pushes
to `main` deploy `apps/site` to GitHub Pages; one that brings a new version also tags it and
publishes the npm packages, the VSIX to both marketplaces and the GitHub release. See [RELEASING.md](docs/RELEASING.md).

## Documents

- `DESIGN.md` — the specification. Every table in it is generated.
- `docs/LIGHT.md` — the Light variant's philosophy, implementation and availability.
- `docs/APP-THEMING.md` — the portable colour mapping for apps without a theme file.
- `packages/terminal/README.md` — every app that takes a theme file, with its download and steps.
- `PLAN.md` — the order of work, what is done, and every defect the code found.
- `docs/RELEASING.md` — the release prerequisites, tag procedure and dry run.
