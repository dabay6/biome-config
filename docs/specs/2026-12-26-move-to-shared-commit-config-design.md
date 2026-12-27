# Move onto the shared commit and spelling check

**Status:** draft.

**Work item:** `2026-12-18-move-to-shared-commit-config`; no issue.

**Amends:**

- `docs/specs/2026-12-09-test-latest-biome-and-automate-bumps-design.md`, its Risks: "A red bump can
  still be merged" stops being true once GATE-1 is done. Its BUMP-3 names the old word list; Renovate's
  messages quoted there were tried against the package's rules and pass.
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
  2026-12-26. There the check passed with 0 problems on every file it reads (70, and this spec), as did
  `biome check` and `npm test`. The steps of CI-1 were run there by hand, as for a push and as for a
  pull request; the edited workflow itself has not run on GitHub.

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
- A pull request that fails CI cannot be merged by accident: only an administrator of the organization
  can, by choosing to bypass the rule.

**Non-goals:**

- Keeping commit messages judged exactly as they are today. The package's rules are stricter in
  places (see Risks), and every repository gets the same ones.
- Having a bot propose new versions of the package. Its README suggests that Dependabot does; here the
  version is raised by hand, and `renovate.json`, which has Renovate propose Biome updates and nothing
  else, stays as it is. (Session's call, after the owner said that sitting on an older version is not
  the drift that matters.)
- Rewriting git history.
- Any change to the presets or to `dist/`.

**Anti-goals,** failures even if it technically works:

- Words on the list only because the check refused them.
- Ignore comments scattered through files.
- A wrapper script or an extra config file: a way of using the package that is this repository's own.
- A `skip` setting, which the package offers but which would hide files from the check.

## Requirements

### The package

- **PKG-1** `@dabay6/commit-config` is a development dependency pinned to exactly `2.0.0`, which
  `package-lock.json` resolves from `https://registry.npmjs.org/`, whatever a machine's own npm
  settings say. The files its `setup` command writes are committed unchanged: `cspell.config.mjs`,
  `.githooks/commit-msg`, `.githooks/pre-commit` and `.githooks/.gitattributes`. `setup` also writes a
  first `commit-config.jsonc`, which WORD-1 to WORD-4 fill in, and changes the `prepare` script in
  `package.json` from `husky` to `dabay6-commit-config hooks`.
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
  - For `docs/brand/illustrations/social-preview.svg`, the two font names it refuses on line 22:
    the first word of the first quoted font family and the second word of the second.
  - For `docs/plans/**`, five words: the shell command that makes a temporary folder (line 650 of
    `docs/plans/2026-12-05-docs-site.md`); the word for using one's own product (line 361 of
    `docs/plans/2026-12-05-go-public-npm.md`); the Web Awesome component library's name as one word
    (line 380 of the same file); and the same two font names, because this work's plan has to give
    `commit-config.jsonc` in full. (The font names in this entry are the session's call.)

### Text fixed at its source

Specs and plans here are dated records, and by the rules of the owner's work tracker an approved spec is
never rewritten. The owner sets that aside for spelling, and for the rewording of TEXT-4. These are the
only edits to them; if the tracker refuses one, the builder stops and asks the owner. Every line number
is the line's at `ac74aeb`, before any of these edits. When they are done, the check refuses nothing
with exactly the settings of WORD-3 and WORD-4, as in the trial. If it refuses a word this spec does
not list, the word is fixed in the text, or, when it meets the owner's rule, added and put before the
owner as a change to the approved plan.

- **TEXT-1** The two British spellings become American: `modeled` on line 7 of
  `docs/specs/2026-12-05-docs-site-design.md`, and `labeled` on line 165 of
  `docs/specs/2026-12-09-check-every-preset-loads-design.md`.
- **TEXT-2** One refused adjective, made from "matrix", is neither a real word nor a name, so by the
  owner's rule it is allowed nowhere, and the owner confirmed that it goes from the finished plans too.
  The comment above the `ci` job in `.github/workflows/ci.yml` (line 122) says "every check
  above succeeded", without the adjective before "check". In the finished plans:
  - `docs/plans/2026-12-05-docs-site.md`: lines 790 and 812, which quote that comment, change as it
    does; line 389, a word-list entry, is removed; the sentence on lines 380 and 381 ends after
    "by-hand checks", so its last clause goes.
  - `docs/plans/2026-12-05-go-public-npm.md`: line 365, a word-list entry, is removed.
- **TEXT-3** The six comments in finished specs and plans that allow words for cspell (`<!-- cspell:`
  at the start of a line) are removed, so that no line under `docs/` starts that way. They are in
  `docs/specs/`: `2026-12-05-go-public-npm-design.md`, `2026-12-09-check-every-preset-loads-design.md`,
  `2026-12-09-test-latest-biome-and-automate-bumps-design.md` and
  `2026-12-10-biome-only-add-on-design.md`; and in `docs/plans/`: `2026-12-10-biome-only-add-on.md` and
  `2026-12-10-test-latest-biome-and-automate-bumps.md`.
- **TEXT-4** In `docs/specs/2026-12-05-go-public-npm-design.md`, the sentences on lines 129, 133 and
  222 that give the full name of the owner's private tool say "the owner's work tracker" instead, with
  their meaning unchanged. On line 129 the explanation in brackets after the name goes, since the new
  words already say it. No tracked file then holds the full name. It goes on no word list, because a
  public repository does not name a private one. The tool's short name, which is also part of folder
  and command names in the finished documents, stays. (The rewording is the owner's decision; dropping
  the brackets and leaving the short name are the session's calls.)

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
  every other job. Organization administrators can already bypass this ruleset on a pull request, and
  that stays, as the way out if CI itself breaks (session's call). To confirm it, a pull request's page
  shows `ci` marked "Required".

### No release

- **REL-1** The work's commits, and the title of its pull request, use only the types `build`, `ci`,
  `docs` and `chore`, so release-please, which reads commit types to decide on a release, opens no
  release for them. The title counts because GitHub puts it in the merge commit's message, which
  release-please reads too: `CHANGELOG.md` lists `a4397b8`, a merge commit, as a feature of 1.4.0.

## Alternatives considered

- **Keep the current setup and copy fixes over by hand.** Rejected: this is how the copies drifted, and
  files would still not be spell-checked.
- **Skip `docs/plans` and `docs/specs`.** It needs no edits to finished documents. Rejected: the owner
  allows the spelling to be fixed there, so nothing has to be hidden from the check, and confirmed that
  every tracked file is checked. The price is under Risks.
- **Put every refused word in `words`.** Rejected by the owner: a list filled to silence the check is
  what they least want to see in the pull request.
- **Cut the old word lists out of the finished plans.** Two words of WORD-4 are refused only in those
  lists. Rejected: both are real, so they earn their exception, and the edit would drop much more of
  what the plans record than TEXT-2 does.
- **Allow TEXT-2's adjective in `docs/plans/**` instead of editing the plans.** Rejected: it does not
  meet the owner's rule for a word.
- **Add the package to Renovate.** One more rule in `renovate.json` would do it. Rejected (session's
  call): an older version is not the problem the owner wants solved.
- **Give release-please a token of its own,** so that CI starts by itself on its pull requests.
  Rejected (session's call): it is one more secret to keep, to save the owner a click
  each time a release pull request is opened or updated.

## Risks

- **Commit messages are judged more strictly.** Body lines may be 80 characters, not 100; a subject and
  a body line need at least 4; British spellings are refused; and a word allowed only by an exception is
  not allowed in a message. Accepted, as the package's rules are the same everywhere. In the
  trial, all 90 commits on `main` after the first one passed.
- **Every commit takes longer and can be refused for a file.** The new `pre-commit` hook spell-checks
  the staged files. The package's README gives about 3.4 seconds a commit for both hooks.
- **Later specs and plans are held to the same check.** A plan that quotes code or settings can meet a
  refused word, as this work's does, and then the word is written another way or earns an entry in
  `exceptions`. Accepted, since the owner chose to have every file checked.
- **Hooks do nothing in a clone that has not run `npm ci` since the move.** Git finds its hooks through
  one setting, `core.hooksPath`, which every worktree of a clone shares and `npm ci` sets. The pull
  request says to run `npm ci` once in each clone after pulling. A new worktree needs it too, and
  refuses commits until then. CI checks each pull request either way.
- **Building this work turns the hooks off in checkouts still on `main`.** Running `setup` in this
  work's worktree changes the shared setting to `.githooks`, a folder `main` does not have until the
  merge. Accepted: until then a commit made in such a checkout is unchecked on the machine, and CI
  still checks its pull request.
- **The old `feat/docs-site` worktree can turn the hooks off.** Running `npm ci` there points the shared
  setting back at the old hooks. The worktree is left alone: its branch is merged. Running `npm ci` in
  a moved checkout puts the setting right.
- **A required `ci` holds release pull requests until the owner approves their CI run.** release-please
  opens them with the workflow's own token, and GitHub holds CI on such a pull request until someone
  with write access approves the run, on the pull request's page. A later update to it may need
  approving again. It did so on all three looked at (8, 11
  and 13), and `ci` passed once the owner approved it. Until now that step could be skipped; it becomes
  a condition for merging.
- **The branch's own commits are checked.** CI checks every commit in the pull request, including those
  made before the package was installed, such as this spec's. Each has to follow the package's rules
  from the start.
- **The plan is spell-checked too,** and must not name the private tool. It makes the edits of TEXT-1,
  TEXT-2 and TEXT-4 by pattern or line number, without writing the old words.

## Left to the builder

- How the work is split into commits, in one pull request. The package's README gives the order for the
  setup itself: install, `setup`, settings, delete the old setup, then the check. From `setup` on, the
  hooks refuse a commit that stages a file with a refused word in it, so the settings and the fixes of
  TEXT-1 to TEXT-4 come no later than the commits that need them.
- The exact words of the comment in WORD-2 and of the sentences in TEXT-4.
