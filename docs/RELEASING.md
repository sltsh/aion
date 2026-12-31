# Releasing Aion

Merging a version bump into `main` is the trigger. Once the gates pass there, `ci.yml` tags the
merged commit `X.Y.Z`, if that version has no tag yet, and starts `release.yml` on it.
That workflow runs every gate again, packages the extension, publishes tokens and CSS to npm and
the extension to both marketplaces where their files changed, and creates one GitHub release for the
tag. The tag has no `v` because Obsidian reads `manifest.json` and `theme.css` from the release whose
tag exactly matches the manifest version; releases up to 1.1.2 were tagged both `vX.Y.Z` and
`X.Y.Z`.

## What deploys where

| Artefact | Destination | Light support |
| --- | --- | --- |
| `@sltsh/aion-tokens` | npm | Dark and Light exports |
| `@sltsh/aion-css` | npm | Dark and Light custom properties and Shiki themes |
| VS Code extension | Visual Studio Marketplace, Open VSX and the GitHub release | Aion and Aion Light in one VSIX |
| Obsidian theme | The GitHub release, bare and as `aion-obsidian-X.Y.Z.zip`; the community directory reads that release | Dark and Light in one stylesheet |
| Theme files for terminals and other apps | Public-site download on pushes to `main`; the GitHub release | Both schemes |
| Public site | GitHub Pages on pushes to `main` | Persistent Dark and Light switch using both emitted palettes |
| Lab | None | Local development tool only |

Every push to `main` deploys the public site from `ci.yml`, after that run's gates pass.
Packages are published only when the push brings a version that has no tag. The private site
workspace is independently versioned at `1.0.0`.

## Prerequisites

Publishing credentials and npm trusted publishing are configured outside this repository.
The workflow expects the `marketplace` GitHub environment to provide `VSCE_PAT` and
`OVSX_PAT`; npm publishing uses GitHub Actions OIDC rather than a repository token. Never
put credentials or account-specific setup details in this document.

Do not approve the `keytar` or `@vscode/vsce-sign` install scripts, which
`pnpm-workspace.yaml` denies, to work around a local failure. CI publishing needs neither.

The GitHub release carries whatever each package lists in `aion.releaseAssets` in its
`package.json`, relative to the package. `pnpm -r run assets` builds them first, and
`scripts/release-assets.mjs` fails the run before anything is published if a listed file is
missing.

The workflow publishes only these two npm packages, in dependency order. The theme files
remain downloads and VS Code remains a marketplace extension. Published versions are immutable:
corrections need a new version.

## What a release publishes

The project has one version, and every package carries it. A registry gets a package only when the
files it ships differ from the last version published there, with the version itself left out of the
comparison. `scripts/publish.mjs plan` downloads that last version and decides for each registry
separately, so a registry can skip versions. A few rules keep the result installable:

- `@sltsh/aion-css` pins an exact version of `@sltsh/aion-tokens`. When tokens are skipped, CSS is
  published against the tokens version that npm has. When tokens are published, CSS is too, because
  its pinned version is one of the files that changed.
- A version that is already there is skipped, and so is a version older than the newest one there.
- A registry that answers with an error stops the release before anything is published.

The plan is in the log and the summary of the release run, with the reason for each package. The
GitHub release lists what keeps its version under "Not published again"; `CHANGELOG.md` needs nothing
extra, because its entries already name the package they concern. The GitHub release itself, with the
VSIX and the Obsidian theme, is created for every version: Obsidian needs a release for each manifest
version.

To see the decision for the next release from a feature branch, without publishing anything:

```sh
pnpm run build && pnpm --filter ./packages/vscode run package
node scripts/publish.mjs plan --as X.Y.Z
```

## Every release

Release from the feature branch once its work is committed and its `## Unreleased` entry in
`CHANGELOG.md` describes it:

```sh
pnpm run release patch        # or minor, major, or an exact X.Y.Z
```

`scripts/release.mjs` is the whole procedure. It stops, changing nothing, if the branch is
`main` or detached, the tree is dirty, `origin/main` is not an ancestor of the branch,
`vX.Y.Z` or `X.Y.Z` already exists, or `## Unreleased` is empty. It then moves the
changelog heading, sets the version in every `packages/*/package.json` and `manifest.json`,
and runs `check-version`, build, typecheck, verify, test and `sync:design`. A failing gate, or
a gate that changes a file the release does not own, restores the tree and stops. Otherwise it
commits `Release Aion X.Y.Z` and pushes the feature branch, or undoes the commit if the push
is rejected. `--no-push` stops after the local commit.

Packages depend on each other as `workspace:*`, so a version bump touches neither those
dependencies nor `pnpm-lock.yaml`. pnpm writes the exact version into what it publishes.

`PUSHED` means the branch is on GitHub; nothing is published. **Merging its pull request
publishes the version**, with any of GitHub's three merge methods. A squash leaves one line
under "Commits" in the release notes, so prefer a merge commit. A fix that lands on the branch
after the release commit belongs in the `## X.Y.Z` section.

Follow the merge with `pnpm run release watch X.Y.Z`, which waits for the tag and ends on
`PUBLISHED` or names the failing run. When something fails:

- CI on `main`: nothing is tagged. Fix `main`, and the next push releases the version.
- `release.yml`: rerun it; it makes a new plan and does only what is missing. If the tagged commit
  itself is at fault, release a new version.
- The version is tagged but `release.yml` never started: run
  `gh workflow run release.yml --ref X.Y.Z -f tag=X.Y.Z -f dry_run=false`.
- CI cannot create the tag: push it by hand, which starts `release.yml` as well.

Inside Herdr, both commands run in a new sibling pane, so the release can be watched or
stopped with Ctrl-C there. Ctrl-C or closing the pane before the commit restores the version
files. The calling command prints each outcome, raises a Herdr notification, and closes the
pane on success; a stopped pane stays open to be read. `--here` runs in the current terminal.

Native acceptance in `PLAN.md` carries forward while `theme.css` and
`packages/vscode/themes` are unchanged; a version change alone does not invalidate it. The
script prints a notice when they changed since the previous tag. Rechecking them in the
applications, and a new community screenshot for a visual change, belongs to the feature
branch, before the release.

`scripts/check-version.mjs` compares the tag against every package and the Obsidian manifest,
and stops on an Aion dependency that is not `workspace:*`. `scripts/release-notes.mjs` takes
the changelog section and appends the commits since the previous tag, grouped by the verb that
opens each subject line.

## The channel

A `0.x` version publishes with `--pre-release` and the GitHub release is marked pre-release.
Versions `1.0.0` and later publish to the stable marketplace channel. npm packages use
`latest`, including `0.x`, so ordinary `npm install @sltsh/aion-css` works. The npm channel
is independent of the marketplace pre-release flag.

The flag is baked into the `.vsix` at package time, so the publish steps take the package as
it was built. Do not add `--pre-release` to a publish command.

## A rehearsal

Rehearse after `pnpm run release` has pushed the branch and before its pull request is merged:

```sh
gh workflow run release.yml --ref <branch> -f tag=X.Y.Z -f dry_run=true
```

The Actions tab does the same with `dry_run` left on. The rehearsal uses the workflow and the source of
that branch, and tags the commit only inside its own run. It runs every gate, packages the extension,
prints the publishing plan, checks the npm packages it names with `pnpm publish --dry-run`, and writes
the notes. It skips all publishing and GitHub release creation, then uploads every release asset and the
notes as an artifact. It does not test the publishing credentials.

Aion is already listed in [Obsidian's community directory](https://community.obsidian.md/themes/aion),
which reads each GitHub release. If it does not show a new one yet, use **Check for new releases** on
the theme's management page.
