# Move onto the shared commit and spelling check

**Status:** draft.

**Work item:** `2026-12-18-move-to-shared-commit-config`; no issue.

**Amends:**

- `docs/specs/2026-12-09-test-latest-biome-and-automate-bumps-design.md`, its Risks: "A red bump can
  still be merged" stops being true once GATE-1 is done.
- `docs/specs/2026-12-05-docs-site-design.md`, REPO-3: cspell no longer runs only on commit messages.

Terms used below:

- *The owner* is the repository's maintainer. *Session's call* marks a choice made by the session
  that wrote this spec rather than by the owner.
- *The package* is `@dabay6/commit-config` 2.0.0, public on npm and at
  <https://github.com/dabay6/commit-config>. Its README describes everything it does. It brings its
  own copies of commitlint, which checks the form of a commit message, and cspell, a spell checker.
- *The check* is the package's command `npx --no-install dabay6-commit-config check`. It checks the
  package's setup, the spelling of every file git tracks, and the messages of a pull request's commits.
- *Refused* means that the check fails on a word because cspell does not know it, or because it is a
  British spelling.
- *The trial* is a throwaway clone of `main` (commit `ac74aeb`) in which this whole change was made on
  2026-12-26.

This spec is itself spell-checked. Where it needs a word that is refused, it gives the file and line
at `ac74aeb` instead of the word.

## Intent

Every dabay6 repository checked its commit messages with its own copy of a commitlint and cspell
setup, and each copy went its own way. The owner decided on 2026-12-18 that all active dabay6
projects move onto one package. In the owner's words, "every repo that consumes commit-config and the
same version should only use commit-config 1 way".

Here that copy is `commitlint.config.mjs`, `cspell.json`, the word list `.cspell/dabay6.txt`,
`.husky/commit-msg`, six development dependencies and the `commitlint` job in
`.github/workflows/ci.yml`. It checks the spelling of commit messages only, never of files.

## Goals, non-goals and anti-goals

**Goals:**

- This repository uses the package as its README sets out, with nothing of its own beside
  `commit-config.jsonc`.
- Every build, lint and test that passes today still passes, and so does the check, on every tracked
  file.
- A pull request that fails CI cannot be merged.

**Non-goals:**

- Keeping commit messages judged exactly as they are today. The package's rules are stricter in
  places (see Risks), and every repository gets the same ones.
- Having Renovate, the bot that proposes Biome updates here, propose new versions of the package.
  `renovate.json` stays as it is, and the version is raised by hand. (Session's call, after the owner
  said that sitting on an older version is not the drift that matters.)
- Rewriting git history.
- Any change to the presets or to `dist/`.

**Anti-goals,** failures even if it technically works:

- Words on the list only because the check refused them.
- Ignore comments scattered through files.
- A wrapper script, an extra config file or a `skip` setting: a way of using the package that is this
  repository's own.

## Requirements

### The package

- **PKG-1** `@dabay6/commit-config` is a development dependency pinned to exactly `2.0.0`, and the
  files its `setup` command writes are committed unchanged: `cspell.config.mjs`,
  `.githooks/commit-msg`, `.githooks/pre-commit` and `.githooks/.gitattributes`. `setup` also changes
  the `prepare` script in `package.json` from `husky` to `dabay6-commit-config hooks`.
- **PKG-2** The old setup is deleted: `commitlint.config.mjs`, `cspell.json`, `.cspell/`, `.husky/`,
  and the development dependencies `@commitlint/cli`, `@commitlint/config-conventional`,
  `@commitlint/types`, `commitlint-plugin-cspell`, `cspell` and `husky`.

### Allowed words

- **WORD-1** `commit-config.jsonc` is the only file that holds settings of this repository's own. It
  has the `$schema` line that `setup` writes, `words` and `exceptions`, and no other setting.
- **WORD-2** A comment in `commit-config.jsonc`, above `words`, gives the owner's rule: add a word
  only when it is a real word the check does not know, or a name from the code that makes sense where
  it is used; fix anything else in the text.
- **WORD-3** `words`, allowed everywhere, holds exactly these nine: `biomejs`, `currentcolor`,
  `ERESOLVE`, `Filenaming`, `linecap`, `linejoin`, `npmjs`, `Remel` and `vitepress`.
- **WORD-4** `exceptions` holds exactly two entries:
  - The two font names on line 22 of `docs/brand/illustrations/social-preview.svg`, allowed in that
    file and in this work's own plan, which has to give `commit-config.jsonc` in full. (Allowing them
    in the plan is the session's call.)
  - Three words allowed in `docs/plans/**`: the shell command at the start of the substitution on
    line 650 of `docs/plans/2026-12-05-docs-site.md`, and the words that are the whole of lines 361
    and 380 of `docs/plans/2026-12-05-go-public-npm.md`.

### Text fixed at its source

The owner allows finished specs and plans to be edited for spelling, which sets aside for this work
the rule that an approved spec is never rewritten. These are the only edits to them.

- **TEXT-1** The two British spellings become American: `modeled` on line 7 of
  `docs/specs/2026-12-05-docs-site-design.md`, and `labeled` on line 165 of
  `docs/specs/2026-12-09-check-every-preset-loads-design.md`.
- **TEXT-2** The comment above the `ci` job in `.github/workflows/ci.yml` (line 122) says "every check
  above succeeded", without the refused adjective before "check". The same word goes from the finished
  plans:
  - `docs/plans/2026-12-05-docs-site.md`: lines 790 and 812, which quote that comment, change as it
    does; line 389, a word-list entry, is removed; the sentence on lines 380 and 381 ends after
    "by-hand checks", so its last clause goes.
  - `docs/plans/2026-12-05-go-public-npm.md`: line 365, a word-list entry, is removed.
- **TEXT-3** The six `cspell:words` comments in finished specs and plans are removed. They are in
  `docs/specs/`: `2026-12-05-go-public-npm-design.md`, `2026-12-09-check-every-preset-loads-design.md`,
  `2026-12-09-test-latest-biome-and-automate-bumps-design.md` and
  `2026-12-10-biome-only-add-on-design.md`; and in `docs/plans/`: `2026-12-10-biome-only-add-on.md` and
  `2026-12-10-test-latest-biome-and-automate-bumps.md`.
- **TEXT-4** In `docs/specs/2026-12-05-go-public-npm-design.md`, the sentences on lines 129, 133 and
  222 that name the owner's private tool say "the owner's work tracker" instead, with their meaning
  unchanged. On line 129 the explanation in brackets after the name goes, since the new words already
  say it. The name goes on no word list, because a public repository does not name a private one. (The
  rewording is the owner's decision; dropping the brackets is the session's call.)

### CI

- **CI-1** In `.github/workflows/ci.yml`, a job named `commit-config` replaces the `commitlint` job.
  Its steps are the ones the package's README gives, unchanged:

  ```yaml
  - uses: actions/checkout@v7
    with:
      fetch-depth: 0
      persist-credentials: false
  - uses: actions/setup-node@v7
    with:
      node-version: 22
  - run: npm ci --ignore-scripts
  - run: npx --no-install dabay6-commit-config check
  ```

  It runs on pushes to `main` as well as on pull requests. On a push it checks the setup and the files,
  and there are no messages to check. (The new name is the session's call: the job now fails for a
  misspelled file too.)
- **CI-2** The `ci` job, which passes only when every other job has, waits on `commit-config` in place
  of `commitlint`. No other job changes.

### The merge gate

- **GATE-1** `ci` is a required status check on `main`. This is a setting on GitHub that the owner
  changes after the pull request is merged: Settings, Rules, Rulesets, "protect default branch", then
  "Require status checks to pass", and add `ci` from GitHub Actions. "Require branches to be up to
  date before merging" stays off (session's call). Only `ci` is added, because it already stands for
  every other job.

### No release

- **REL-1** The work's commits use only the types `build`, `ci`, `docs` and `chore`, so release-please,
  which reads commit types to decide on a release, opens no release for them.

## Alternatives considered

- **Keep the current setup and copy fixes over by hand.** Rejected: this is how the copies drifted, and
  files would still not be spell-checked.
- **Skip `docs/plans` and `docs/specs`,** as the package's own repository does. It needs no edits to
  finished documents. Rejected: the owner allows the spelling to be fixed there, so nothing has to be
  hidden from the check.
- **Put every refused word in `words`.** Rejected by the owner: a list filled to silence the check is
  what they least want to see in the pull request.
- **Cut the old word lists out of the finished plans,** so that the two whole-line words of WORD-4 need
  no exception. Rejected: that changes what the plans record, which goes past fixing spelling.
- **Add the package to Renovate.** Rejected (session's call): as `renovate.json` stands, a minor update
  would be committed as a `fix` and release biome-config with nothing changed in it, and a major one
  would never be proposed.
- **Give release-please a token of its own,** so that CI starts by itself on its pull requests.
  Rejected (session's call): it is one more secret to keep, to save the owner one click per release.

## Risks

- **Commit messages are judged more strictly.** Body lines may be 80 characters, not 100; a subject and
  a body line need at least 4; British spellings are refused; and a word allowed only by an exception is
  not allowed in a message. Accepted, as the package's rules are the same everywhere. In the trial, all
  70 commits since `cc3630a` passed.
- **Every commit takes longer and can be refused for a file.** The new `pre-commit` hook spell-checks
  the staged files. The package's README gives about 3.4 seconds a commit for both hooks.
- **Hooks do nothing in a clone that has not run `npm ci` since the move.** Git finds its hooks through
  one setting, `core.hooksPath`, which every worktree of a clone shares and `npm ci` sets. The pull
  request says to run `npm ci` once in each clone after pulling. A new worktree needs it too, and
  refuses commits until then. CI checks each pull request either way.
- **The old `feat/docs-site` worktree can turn the hooks off.** Running `npm ci` there points the shared
  setting back at the old hooks. The worktree is left alone: its branch is merged. Running `npm ci` in
  a moved checkout puts the setting right.
- **A required `ci` holds release pull requests until the owner approves their CI run.** GitHub held the
  first run of all three looked at (8, 11 and 13) until the owner approved it, after which `ci` passed.
  That step was a habit, and becomes a condition for merging.
- **The branch's own commits are checked.** CI checks every commit in the pull request, including those
  made before the package was installed, such as this spec's. Each has to follow the package's rules
  from the start.
- **The plan is spell-checked too,** and must not name the private tool. It makes the edits of TEXT-1,
  TEXT-2 and TEXT-4 by pattern or line number, without writing the old words.

## Left to the builder

- The order of the work and how it is split into commits, in one pull request.
- The exact words of the comment in WORD-2 and of the sentences in TEXT-4.
