# Make biome-config public and publish it to npm
<!-- cspell:words Remel gitleaks npmjs yakshaver -->

**Status:** draft.

**Work item:** `2026-12-05-go-public-npm`. No issue.

## Intent

`@dabay6/biome-config` gives a project an easy way to get set up with Biome: four JSON presets
(`./base`, `./node`, `./react`, `./vue`) built into `dist/` by `scripts/build.mjs`. Today the
repository is private, the license field says `UNLICENSED`, and the package is published only to
GitHub Packages (`publishConfig.registry` and the committed `.npmrc` both point `@dabay6` at
`https://npm.pkg.github.com`). Installing it needs a GitHub token.

The sister repository `dabay6/eslint-config` is going public on npm (its work item
`2026-11-10-go-public-npm`), and it installs `@dabay6/biome-config` as a devDependency pinned to an
exact version. Its CI can't pass with a lockfile that resolves from npmjs until biome-config is on
npmjs. So biome-config has to go public on npm first (the owner's reason for this work).

The documentation site is already merged (work item `2026-12-05-docs-site`):
`.github/workflows/pages.yml` deploys it to `https://dabay6.github.io/biome-config/`, and skips the
deploy while the repository is private. The README and the site already give the install command as
a plain `npm i -D @dabay6/biome-config @biomejs/biome`.

This work follows the decisions eslint-config's go-public work made, since the owner wants the two
done the same way. The owner owns the `dabay6` org on npmjs, which already holds a package that
publishes through npm trusted publishing.

Throughout, **the owner's decision** marks a choice the owner made, and **the session's call** marks
a choice the agent that wrote this spec made, which the owner can overturn when approving it. **The
builder** is whoever plans and builds this work from the spec. **Trusted publishing** is npm's way
for a GitHub Actions workflow to publish with a short-lived identity token GitHub issues to the run
(OIDC, OpenID Connect) instead of a stored npm token; the package's settings on npmjs name the
repository and workflow allowed to publish it. **Provenance** is a signed statement npm shows on the
package page, linking a version to the commit and workflow run that built it. **release-please**
is the tool `.github/workflows/release.yml` runs on every push to `main`: it reads Conventional
Commit types since the last release (`release-please-config.json`, `.release-please-manifest.json`),
opens a release pull request, and when that merges, tags it `biome-config-v<version>` and sets
`release_created`.

## Goals, non-goals and anti-goals

**Goals:**

- A stranger installs the package from npmjs with `npm i -D @dabay6/biome-config @biomejs/biome`,
  with no `.npmrc` and no token.
- The package is MIT licensed, and both the repository and the npm page say so.
- Every release after the trusted publisher is set up (LAUNCH-6) publishes from CI through trusted
  publishing, with provenance and no stored npm token.
- `1.2.0` is on npmjs before eslint-config's go-public pull request needs it, and eslint-config can
  pin exactly that version.
- Every secret found in the repository, its history, or its pull request, issue and release text is
  revoked or rotated before the repository is public, so nothing that goes public still works. No
  tracked file names one of the owner's projects other than biome-config and eslint-config.

**Non-goals:**

- How the owner's other projects install `@dabay6` packages, and the `@dabay6` packages that stay on
  GitHub Packages. The owner will sort those out later (the owner's decision).
- Publishing to GitHub Packages as well as npm (the owner's decision: npm only).
- Removing private names from git history, commit messages or old pull requests. The history is
  left as it is (the owner's decision; see Alternatives).
- eslint-config's own changes, including bumping its pin to `1.2.0`. They belong to its work item.
- The documentation site's content, and changing what the presets do.

**Anti-goals,** failures even if it technically works:

- The first npm version reuses a number already on GitHub Packages (`1.1.1` or earlier), so one
  version names two different tarballs.
- The package lands on npm as restricted, so `npm i` fails for everyone but the owner.
- The release workflow keeps npm token auth "just for the first publish".
- The hand publish goes to GitHub Packages, or ships a stale `dist`.

## Requirements

### Package metadata

- **PKG-1** `package.json` `license` is `MIT`, and a `LICENSE` file with the MIT text, copyright
  "Remel Pugh", is at the repository root. `package-lock.json`'s root entry says `MIT` too.
- **PKG-1a** The README gets a short License section: the code is MIT (`LICENSE`), and the images in
  `docs/brand/` are not, as `docs/brand/NOTICE.md` says. (The session's call, so the root license
  doesn't read as covering the brand images.)
- **PKG-2** `package.json` `publishConfig` is
  `{ "access": "public", "registry": "https://registry.npmjs.org/" }`. Without `access`, the first
  publish of a scoped package is restricted. (The session's call, as in eslint-config.)
- **PKG-3** `package.json` has `homepage` set to `https://dabay6.github.io/biome-config/` and `bugs`
  set to `https://github.com/dabay6/biome-config/issues`.
- **PKG-4** The committed `.npmrc` no longer maps `@dabay6` to `https://npm.pkg.github.com`. It is
  that file's only line, so the file is removed. Nothing else in the repository installs a `@dabay6`
  package, so `package-lock.json` needs no other change.

### Release

- **REL-1** The `publish` job in `.github/workflows/release.yml` publishes to npmjs through trusted
  publishing. Its own `permissions` are `contents: read` and `id-token: write`. Neither the job nor
  the workflow has `packages: write`. `setup-node`'s `registry-url` and `scope` inputs are removed
  (npm's default registry is npmjs, and PKG-2 names it in the package). The job has no
  `NODE_AUTH_TOKEN` and no stored npm token.
- **REL-2** The job runs `npm publish` with npm CLI 11.5.1 or later, which trusted publishing needs.
  Node 22 bundles npm 10, so the job upgrades npm or uses a Node version whose npm is new enough.
- **REL-3** The job's separate `npm run build` step is removed, because the existing `prepack`
  script already builds `dist/` on every publish.
- **REL-4** The job runs only when both are true: release-please created a release on this run (the
  job's existing `release_created` condition), and the repository Actions variable `NPM_PUBLISH` is
  exactly the string `true` (`vars.NPM_PUBLISH`, set in the repository's Settings, Secrets and
  variables, Actions, Variables). While the variable is unset or anything else, the job is skipped, not
  failed. A comment in the job says what the variable is for and points at the launch checklist.
  (The session's call: npm can't set up a trusted publisher for a package that doesn't exist yet, so
  the first release is published by hand, and this keeps CI from failing that release. It stays as
  an off switch for publishing.)

### Release version

- **VER-1** The branch carries at least one `feat:` commit, for example the release workflow change
  as `feat: publish to npm`, so release-please cuts `1.2.0` after this branch merges. (A `Release-As: 1.2.0` commit footer would set the version directly, and the
  builder may use one as well.) The pull request is merged with a merge commit, as this repository's pull
  requests are. `1.2.0` is the first version on npm, and no version already on GitHub Packages is
  published there. (A fresh release is the owner's decision in eslint-config, carried over here.
  Minor rather than patch is the session's call: a `fix:` would cut `1.1.2`, and nothing about the
  presets is fixed.)

### Private names

- **NAME-1** No tracked file names one of the owner's projects other than biome-config and
  eslint-config. That rule is the owner's decision in eslint-config, applied here (the session's
  call). This spec doesn't repeat the names. The known cases are one project name, in
  `.cspell/dabay6.txt` lines 3-4 and in `docs/specs/2026-12-05-docs-site-design.md` line 151. The
  word-list entries are removed. The docs-site spec is a dated spec approved through yakshaver (the
  tool that tracks this repository's work items), and its work-items rule
  (`.claude/rules/yak/work-items.md`) says a dated spec is never rewritten after approval. This requirement sets that
  rule aside for the one sentence: it is reworded to keep its meaning without the name, and nothing
  else in it changes. (The owner's decision. If yakshaver refuses
  the edit, the builder says so and the sentence stays as it is; that fallback is the session's
  call.) Public third-party
  projects (Biome, ESLint, Vue and so on) aren't private.

### Pre-merge scan

The scan runs before this branch merges, because merging leads straight to an npm publish.

The builder runs the scans while building this work. The owner gives the list of private names when
the builder asks for it, and judges every finding.

- **SCAN-1** A fresh `git clone --mirror` of the GitHub repository is scanned for secrets with
  gitleaks. A mirror holds every ref GitHub exposes once the repository is public, including
  `refs/pull/*`. The titles, bodies and comments of the repository's pull requests and issues (inline review
  comments included), commit comments and release notes, exported with `gh`, are scanned the same
  way, and so are the wiki and Discussions if either is turned on. Each finding is shown to be a false positive or treated as real. A real secret is
  revoked or rotated at its source before the merge. Whether anything more is done about it is the
  owner's decision when it comes up.
- **SCAN-2** Every tracked file at the branch's tip, just before merge, is searched for the owner's other
  project names, from a list the owner gives. Hits are fixed under NAME-1. Hits in history, commit
  messages, author emails, old pull requests and the remote's other branches (whose content is all
  history already merged or abandoned) are known and accepted (the owner's decision), and are not
  listed.
- **SCAN-3** The scan's results are written up for the owner under
  `yak-reports/2026-12-05-go-public-npm/` in the git common directory (what
  `git rev-parse --git-common-dir` prints), never committed. The pull request does not merge until
  the owner has read it and every real secret is revoked. The scans run after the branch's last push
  before merge, so nothing pushed later escapes the scan except the merge and release commits, which
  carry no new content. Pull request, issue and release text written between the scan and LAUNCH-4
  is the owner's and release-please's own, and is accepted without a scan (the session's call).

### Launch

The launch is a checklist the owner runs once, committed at `docs/go-public-checklist.md` (the
session's call, matching eslint-config). It has these steps, in this order. The order is the
session's call: nothing points at a package that isn't there, and no release reaches CI's publish
step before CI can publish.

- **LAUNCH-1** Once SCAN-3 is done and CI is green, this branch's pull request is merged.
  release-please opens a release pull request for `1.2.0`.
- **LAUNCH-2** The release pull request is merged with `NPM_PUBLISH` unset. CI creates the tag
  `biome-config-v1.2.0` and the GitHub release, and skips the publish.
- **LAUNCH-3** The owner, a member of the `dabay6` org on npmjs with publish rights and two-factor
  authentication on, checks out `biome-config-v1.2.0`, runs `npm ci` and `npm test`, logs in to
  npmjs (`npm login --registry=https://registry.npmjs.org/`) and runs `npm publish --dry-run`. The dry run must name `https://registry.npmjs.org/`,
  `@dabay6/biome-config@1.2.0` and public access, and its file list must hold only `dist/` and the
  files npm always includes (`package.json`, `README.md`, `LICENSE`). If it names another registry,
  the owner removes the `@dabay6` line from their user `.npmrc` (putting it back afterwards if other
  projects need it) and runs the dry run again. Then the owner runs `npm publish`. A check such as
  `npm view @dabay6/biome-config@1.2.0 version --@dabay6:registry=https://registry.npmjs.org/`
  confirms it.
- **LAUNCH-4** The repository is made public straight after. Until then the npm page's homepage,
  bugs and repository links don't open for strangers, and that short window is accepted.
- **LAUNCH-5** The owner turns on GitHub Pages (source: GitHub Actions) and runs the `pages` workflow
  by hand for the first deploy.
- **LAUNCH-6** eslint-config's launch can go on from here: its pin moves to `1.2.0`. Separately, when
  biome-config's next release pull request is ready to merge (release-please opens one only after
  the next `feat:` or `fix:` commit reaches `main`, so this may be weeks away; a release merged
  before then is published by hand as in LAUNCH-3), the owner adds a trusted publisher for
  `@dabay6/biome-config` on npmjs (GitHub Actions, repository `dabay6/biome-config`, workflow
  `release.yml`), sets `NPM_PUBLISH` to `true`, and merges that release pull request. If npm expires
  a new trusted-publisher configuration that hasn't published within two days (see Risks), the merge
  happens within that time, and an expired configuration is added again.
- **LAUNCH-7** That release publishes through CI with provenance. The owner then sets the package's
  publishing access on npmjs to require two-factor authentication and disallow tokens.
- **LAUNCH-8** The builder finds out whether GitHub Packages supports `npm deprecate`, and writes the
  answer into the checklist. If it does, the owner deprecates the GitHub Packages versions with a
  message pointing to npmjs. If not, the step says so and is skipped. Nothing on GitHub Packages is
  deleted (the owner's decision in eslint-config, carried over).

## Alternatives considered

- **Publish to both npm and GitHub Packages.** It would keep the owner's projects that map `@dabay6`
  to GitHub Packages getting updates. Rejected by the owner: npm only, and those projects are sorted
  out later.
- **Rewrite history to remove the pre-port commits' work email, org name and old mentions.** It would
  force-push `main`, change every SHA the CHANGELOG links to, and GitHub keeps old pull request refs
  anyway. Rejected by the owner.
- **Start the public repository from one squashed commit.** It loses the history and the
  release-please tags it reads. Rejected by the owner, who leaves history as it is.
- **First publish from CI with a temporary npm token.** Rejected in eslint-config by the owner, as a
  secret set up only to be removed; carried over.
- **Hand-publish `1.1.1`.** Rejected: that number already names a different tarball on GitHub
  Packages (licensed `UNLICENSED`).
- **Let CI's publish fail on the first release instead of adding `NPM_PUBLISH`.** Rejected: a red
  run would be the expected outcome of the launch, easy to mistake for a real problem.
- **Leave the docs-site spec unchanged under NAME-1.** It keeps the dated-spec rule whole, but
  leaves a private project name in a tracked file of a public repository. Rejected by the owner,
  unless yakshaver refuses the edit.
- **Launch at the same moment as eslint-config.** Not possible: eslint-config's CI needs
  biome-config on npm first, so biome-config goes first.

## Risks

- **The hand publish goes to the wrong registry or ships a stale build.** A user `.npmrc` mapping
  `@dabay6` could send it to GitHub Packages. Handled by LAUNCH-3's dry run from a checkout of the
  tag, and by `prepack` building before packing. The first version has no provenance; that is
  accepted.
- **A release pull request merges before the trusted publisher exists.** With `NPM_PUBLISH` unset
  the job is skipped (REL-4). That version isn't on npm until it's published by hand the same way.
- **The first CI publish fails after the tag exists** (a mismatched or expired trusted publisher).
  The checklist says to fix the setting on npmjs and re-run the failed `publish` job, or publish the
  tag by hand as in LAUNCH-3.
- **eslint-config waits on this.** Its pull request can't go green until LAUNCH-3. Handled by the
  order, and by stating the version (`1.2.0`) here.
- **Projects still mapped to GitHub Packages silently stop getting updates.** Out of scope (the
  owner's decision). LAUNCH-8 helps where GitHub Packages allows it.
- **Another ref or run publishes through the trusted publisher.** The trusted publisher trusts any
  run of `release.yml` in this repository, whatever branch or trigger, with no GitHub environment to
  narrow it. A branch whose copy of `release.yml` added a trigger could publish. Accepted (the
  session's call): only the owner can push branches to the repository, and a fork's pull request
  runs this repository's workflows only on `pull_request`, which `release.yml` doesn't listen to. A GitHub environment limited to `main` is
  the hardening if collaborators are ever added.
- **Commits GitHub serves by SHA but no ref reaches** (left behind by a force-push or a deleted
  branch) aren't in the mirror, so SCAN-1 can't see them. Checked on 2026-12-05: GitHub's activity
  log for the repository shows no deleted branches and one force-push, release-please's own on its
  release branch, which replaced only a version-bump commit (manifest, CHANGELOG, `package.json`,
  `package-lock.json`). Nothing more is needed.
- **Actions artifacts aren't scanned.** The only uploaded artifact is the built docs site from
  `pages.yml`, which is public anyway. Accepted.
- **Something private goes public with the history.** The owner accepts the known names in history.
  Secrets are covered by SCAN-1. Actions logs aren't scanned; accepted (the session's call), since
  GitHub masks secrets in them.
- **npm's behavior isn't what this spec assumes.** The order rests on these points from npm's
  documentation, taken over from eslint-config's spec and not tested here: a trusted publisher can
  only be added to a package that exists; trusted publishing needs npm 11.5.1 or later; provenance
  is generated automatically, only for public repositories; a new trusted-publisher configuration
  expires after two days without a publish; "require two-factor authentication and disallow tokens"
  leaves trusted publishing working; and `npm publish` reaches npmjs and gets its OIDC token without
  `setup-node`'s `registry-url`, because npmjs is npm's default registry (REL-1). Sources: <https://docs.npmjs.com/trusted-publishers>,
  <https://docs.npmjs.com/generating-provenance-statements>. The builder checks each against npm's
  current documentation while planning, and the checklist follows what it finds. LAUNCH-6's order works whether or not the expiry exists. If the builder finds there is no expiry,
  the checklist may add the trusted publisher straight after LAUNCH-3 instead.

## Left to the builder

- How REL-2 gets npm 11.5.1 or later.
- The checklist's wording, as long as it has LAUNCH-1 to LAUNCH-8 in order.
- How gitleaks runs, and how the SCAN-2 search is done.
- The exact rewording of the dated spec's sentence under NAME-1.
