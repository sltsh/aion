# CI win: checks and tests side by side

For each Node version, one job built the packages, checked them and ran every test suite in turn. Now each version has three jobs: `checks` (types, contrast, generated files, extension package), `tokens` (the tests of the tokens package, about half of all test time) and `tests` (all other tests).

## 1. Immediate improvement

**1m57s -> 1m06s (43% less waiting)**, the median CI run (1.8x faster).

"Before" is measured on GitHub. "After" is an estimate, because nothing has been pushed: each of the last 30 days' runs was recalculated with its own step times. The tokens package's share of the test time (47%) comes from a GitHub log.

## 2. Estimated savings over 30 days

Waiting: **1.6 hours -> 0.9 hours**. Standard runners are free in a public repository, so there is no cost to save.

Based on 50 CI runs from 27 November to 26 December 2026.

## 3. Risk of merging: low

The same 752 tests run on both Node versions. The site and the release still wait for every job, because all of them belong to `gate`. Each job also checks that nothing changed a tracked file. A new package's tests join the `tests` job by themselves. The checks are now named "Node 24, checks" and so on; no branch rule requires the old names.
