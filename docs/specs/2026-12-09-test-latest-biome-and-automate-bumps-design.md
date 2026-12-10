# Test the presets against the latest Biome 2.x, and automate version bumps

<!-- cspell:words ERESOLVE -->

**Status:** draft.

**Work item:** `2026-12-09-test-latest-biome-and-automate-bumps`; no issue.

**Amends:**

- `docs/specs/2026-12-09-check-every-preset-loads-design.md`: LOAD-2 and LOAD-4 (a load can now fail
  on a notice, not only on Biome's exit code), and its non-goals about other Biome versions and the
  `recommended` deprecation.
- `docs/specs/2026-12-05-docs-site-design.md`: CHECK-2 (the schema URL check), the `$schema` in the
  minimal `biome.json` that SITE-4 gives and README-1 reuses, and what it says the
  Presets page states about `$schema` and the peer range.

Terms used below:

- *The owner* is the repository's maintainer. *Session's call* marks a choice made by the session that
  wrote this spec rather than by the owner. *Probed* means tried by hand while it was written.
- *The pin* is the exact Biome version in `package.json`'s `devDependencies`, the one `npm test` runs.
- *The range* is the Biome versions a consuming project may use: `peerDependencies` in
  `package.json`. Its lower bound is *the floor* and its upper bound *the cap*. It is always written
  `>=X.Y <X.Y`, two numbers on each side and one space between, in `package.json` and in the docs.
- *A bump* is a change that moves the pin to a newer Biome, and the cap with it when the new version
  is outside the range. A *minor* bump goes from, say, 2.6 to 2.7; a *patch* bump from 2.6.10 to 2.6.11.
- *The preset check* is `scripts/check-presets.mjs`, which has Biome load each built preset.
- *The covered pages* are the Markdown pages `scripts/check-docs.mjs` reads: `README.md`,
  `site/index.md` and `site/guide/*.md`.
- *The deltas* are `src/node.delta.json`, `src/react.delta.json` and `src/vue.delta.json`, each merged
  onto `src/base.json` to build a preset.
- *`recommended`* is the setting in `src/base.json` that turns on every rule Biome recommends. Biome
  2.6 deprecates it for one named `preset`.
- *release-please* is the bot that opens this repository's release pull requests. A `feat` commit
  makes the next release a minor one, a `fix` a patch one; a `chore` makes none.

## Intent

The package ships Biome presets, and tells npm they work with any Biome from 2.5 up to 3 (the range
`>=2.5 <3`). Only Biome 2.5.4, the pin, has ever been tested. The latest Biome today is 2.6.10, and
moving to it is done by hand, with nothing to say it is due.

The owner wants a Biome upgrade to keep working, or at the least to say clearly what broke. Biome's
minor releases do not guarantee that. Probed: all four presets load under 2.6.10, but it turns on
three more rules, prints two notices on every run that a consuming project cannot act on (the preset's
`$schema` names another Biome version; `recommended` is deprecated), and starts formatting Markdown,
which fails this repository's own `biome check .`. Some configuration problems are only notices, with
exit code 0, so the preset check does not see them.

This work narrows the range to what is tested, has CI test both ends of it, makes a notice fail the
preset check, and has Renovate (a service that opens pull requests for new dependency versions) propose
each bump.

## Goals, non-goals and anti-goals

**Goals:**

- A new Biome minor reaches a project on this package's latest version only after it has been tested
  here and released. Biome patch releases reach them untested; the owner accepts that.
- A bump is proposed by a pull request nobody had to remember to open.
- A bump that breaks, renames or deprecates something a preset uses turns that pull request red, with
  Biome's own message naming it.
- A preset that stops working on the oldest Biome in the range turns CI red.

**Non-goals:**

- Moving the presets from `recommended` to its replacement, `preset`. The owner put it off until
  Biome 3, which removes `recommended`.
- Merging bump pull requests automatically. The owner decides that once a few have gone through.
- Fixing a renamed rule automatically, or listing the rules a new Biome turns on. The fix is by hand;
  Renovate's pull request links to Biome's release notes.
- Testing every Biome version between the floor and the pin.
- Bumping anything but Biome.

**Anti-goals,** failures even if it technically works:

- A project that installs fine today is refused by npm after this ships.
- A routine bump needs a file edited by hand.
- A build that is red for a notice the owner has already accepted.

## Requirements

### The range and the pin

- **RANGE-1** The range becomes `>=2.5 <2.7`. Every Biome released today from 2.5.0 up stays in it, so
  nothing that installs today is refused, and the change ships as a minor release (a `feat` commit). If a newer
  minor is out by the day it is built, the cap starts above that one instead, for the same reason.
- **RANGE-2** The pin becomes 2.6.10, so the top of the range is tested from the start.
  *Session's call:* or the latest Biome in the range on the day it is built.
- **RANGE-3** `biome.json` leaves `CHANGELOG.md` out of `files.includes`. Biome 2.6 formats Markdown,
  and release-please generates that file in another style (probed: it is the only file that fails), so
  every release would otherwise break `npm test`. *Session's call.*
- **RANGE-4** A minor bump raises the cap to just above the minor it moves the pin to, ships as a patch release, and
  leaves the floor alone. If Biome released two minors since the last bump, the one in between comes
  into the range untested; *session's call:* accepted, as patches are. Raising the floor is a breaking change, so it ships as a major release. The README's
  Development section says both.

### Testing both ends

- **FLOOR-1** CI gains a job that installs the floor's `.0` release (2.5.0 today) without saving it,
  confirms that is the Biome installed, builds the presets and runs the preset check. The top end is
  tested by the existing `test` job, which runs the pin.
- **FLOOR-2** The job reads the floor from `package.json`'s `peerDependencies`, so it cannot drift.
- **FLOOR-3** The job is in the `needs` list of the workflow's final `ci` job, so its failure fails CI.

### Notices fail the preset check

- **NOTICE-1** A load also fails when Biome exits 0 but prints a diagnostic that is not an accepted
  notice. It is reported like any failed load, with Biome's output. A diagnostic starts at a heading
  line that ends in a run of `━` (probed on 2.6.10:
  `…/dist/react.json:38:13 deserialize  DEPRECATED  ━━━━`; a path of 130 characters still draws ten of
  them) and runs to the next heading. The check
  tells Biome to print no color. *Session's call:* any diagnostic, not only the `deserialize` ones
  about the configuration, because the file being checked is meant to draw none.
- **NOTICE-2** Accepted notices are a list in `scripts/check-presets.mjs`, each entry a piece of the
  notice's text and why it is accepted. It starts with one: the deprecation of `recommended`
  ("The use of the recommended field has been deprecated"), put off until Biome 3. An entry that
  matches nothing is fine, since Biome 2.5 does not print that notice (probed:
  2.5.0 and 2.5.4 print no diagnostic for any of the four presets, whatever the spec this one amends
  says).
- **NOTICE-3** A test shows that an unaccepted notice fails the check, using one the pin really prints:
  a preset whose `$schema` names another Biome version (probed on 2.6.10: a `deserialize` notice, exit
  0). The test adds that `$schema` to the built preset, since the build leaves it out (SCHEMA-2).
  Because it runs on every bump, it also fails if Biome's headings change and the check can no
  longer see notices. It does not run on the floor, whose Biome prints no such
  notice (probed on 2.5.0) and whose headings cannot change until the floor is raised.

### Schema references

- **SCHEMA-1** No file names a Biome version in `$schema`. `biome.json`, and the examples in the
  covered pages, use `./node_modules/@biomejs/biome/configuration_schema.json`, the schema inside the
  installed Biome. `src/base.json` uses the same file from its own folder,
  `../node_modules/@biomejs/biome/configuration_schema.json`. (Probed: Biome 2.6.10 loads both
  without a schema notice.)
- **SCHEMA-2** `scripts/build.mjs` leaves `$schema` out of the built presets. In a project's
  `node_modules` it would point nowhere, or draw a notice the project cannot fix.
- **SCHEMA-3** `scripts/check-docs.mjs` fails when a covered page, `src/base.json` or `biome.json`
  holds a versioned Biome schema URL (`https://biomejs.dev/schemas/…`). This replaces its check that
  those URLs match `src/base.json`. Dated specs and plans in `docs/` are never checked.

### What the docs say

- **DOCS-1** The install command stays `npm i -D @dabay6/biome-config @biomejs/biome`. Under it, in
  `README.md`, `site/index.md` and `site/guide/index.md`, one line states the range, and says that if
  npm refuses with a peer dependency conflict (`ERESOLVE`), the project should install a Biome in that
  range: `npm i -D @dabay6/biome-config "@biomejs/biome@>=2.5 <2.7"`. The conflict meets a project
  already on a Biome past the cap. A project with no Biome yet does not see it: the install command then takes the newest Biome in the range (both
  probed with npm 10.9.3 and a package capped below the latest Biome).
- **DOCS-2** `site/guide/presets.md` states the range and what it means: a Biome minor is added once
  the presets have been tested with it. Its two sentences about the
  presets' `$schema` (what it names, and to match Biome to it) go.
- **DOCS-3** `scripts/check-docs.mjs` fails when one of the four pages in DOCS-1 and DOCS-2 does not
  state the range, or any covered page holds text of the form `>=X.Y <X.Y` that is not the range in
  `package.json`. Only Biome's range is ever written that way in those pages.

### Bump pull requests

- **BUMP-1** A Renovate configuration file at the repository's root covers `@biomejs/biome` and nothing
  else, never proposes a new major, and never merges.
- **BUMP-2** One pull request carries everything a bump changes: the pin, the lock file, and for a
  minor bump the cap in `package.json` and the range in the covered pages. Renovate's npm support
  moves the first three; a pattern in its configuration (a custom regex manager, matching DOCS-3's
  form) finds the range in the pages. They all name `@biomejs/biome`, or are put in one group, so they share
  one pull request. The ranges use Renovate's `widen` strategy, which raises only the cap; its default for a
  custom pattern would drop the floor. Dated specs and plans are never edited.
  *Session's call:* the owner decided that the docs state the range and `check-docs` enforces it;
  having Renovate edit it keeps that from turning every minor bump red until someone edits four pages.
- **BUMP-3** A minor bump's commit is a `fix`, so release-please publishes it; a patch bump's is a
  `chore`, which publishes nothing. Both pass commitlint, which checks the form and
  spelling of every commit in a pull request (probed: `fix(deps): update dependency @biomejs/biome to
  v2.7.0`, a `chore` one, and the shorter subjects of a
  grouped update, such as `fix(deps): update biome to v2.7.0`), so no word needs adding to `.cspell/dabay6.txt`.

**Owner's step, once, after merging:** install the Renovate GitHub app on this repository. The
configuration does nothing until then. Check too that the `NPM_PUBLISH` variable is `true` for this
repository: `.github/workflows/release.yml` publishes to npm only then, and a bump nobody can install
helps no one.

## Alternatives considered

- **Keep the range open, and only add tests.** A project can install a new Biome the day it ships, so
  a test here finds out after the project does.
- **Pin both dependencies to one exact version.** Every project would have to match it exactly, and
  every Biome patch would need a release here. It would save only the floor job.
- **Cap at `<2.6`, the only minor tested so far.** It would refuse the current Biome, and narrowing
  what installs today is a breaking change.
- **A scheduled job that tests the newest Biome, with no pull request.** It finds breakage but leaves
  the bump to be done by hand.
- **Dependabot.** Nothing lets it edit the range in the docs, so each minor bump would need a hand edit.
- **Keep versioned schema URLs and have Renovate move them.** More places to keep in step, and the
  most fragile part of an earlier draft of this design.
- **State the range on one page and link to it,** instead of having Renovate edit four. Simpler, but
  the owner wants the line under the install command, where the error is met.
- **Run `biome migrate` on the bump pull request.** Untested on the delta files, and the part most
  likely to grow.
- **Detect notices from Biome's JSON reporter.** Probed: it lists no configuration notices.

## Risks

- **The cap can be stepped over for a moment.** When a project that has this package upgrades Biome
  past the cap by name, npm only warns, but its next `npm ci`, or install without a lock file, is
  refused, and `npm update` stays inside the range (all probed with npm 10.9.3). So a project whose
  CI runs `npm ci` cannot stay past the cap. A project still on 1.2.0 keeps that version's open range,
  and a package manager other than npm may only warn. *Session's call:* accepted.
- **The owner becomes the gate.** Projects cannot move to a new minor until a bump is merged and
  released. Accepted by the owner.
- **A rule that only a newer Biome knows cannot enter the presets** without raising the floor, so
  without a major release. Accepted by the owner. The same holds for a rule Biome renames, when the
  floor does not know the new name: while the old name only draws a notice, it goes on the accepted
  list (NOTICE-2) until the next major release; once Biome refuses the old name, the rule is dropped
  from the presets or the floor is raised.
- **The docs run ahead of the package for a while.** The site deploys when a bump is merged, but the
  package publishes when the release pull request is. In between, the docs state a cap one minor too
  high. *Session's call:* accepted, since it ends when the owner merges the release.
- **Biome renames or deprecates a rule without saying so.** The check sees only what Biome prints. A
  rule Biome no longer knows is an error (probed: "Found an unknown key"), and it did print a notice
  for `recommended`; that it does so for every deprecated or renamed rule is assumed.
- **Biome changes how it prints diagnostics,** and notices go unseen. NOTICE-3 fails when that
  happens.
- **Renovate does not behave as expected.** How it raises `>=2.5 <2.7` to `>=2.5 <2.8`, and leaves it
  alone for a patch, was read in its source (version 42.99), not run. The first bump pull requests
  show it, and `npm test` fails if the docs and `package.json` end up disagreeing.
- **A red bump can still be merged.** The repository's rules require no status check, so the red
  build informs the owner but does not stop them. Left as it is: nothing merges by itself.
- **Renovate gets write access to the repository.** It can open branches and pull requests; `main`
  accepts changes only through a pull request, and BUMP-1 turns merging off.
- **The editor finds no schema** until `npm install` has run, or in a package of a monorepo whose
  Biome is installed at the root. Only editor hints are lost. Accepted by the owner.

## Left to the builder

- The names of the CI job and the Renovate file, and how the job reads the floor.
- The wording of the docs lines and of the check's messages.
- How the accepted notices are matched to a diagnostic's text, within NOTICE-1 and NOTICE-2.
