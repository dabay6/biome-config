# Make biome-config public and publish it to npm: implementation plan

**Goal:** Get `@dabay6/biome-config` ready to publish publicly on npmjs: MIT license, npm metadata, a
release workflow that publishes through trusted publishing behind `NPM_PUBLISH`, private names gone
from tracked files, a launch checklist, and a pre-merge scan.

**Architecture:** Nothing about the presets or their build changes. The work is package metadata
(`package.json`, `package-lock.json`, `LICENSE`, `.npmrc`, README), the `publish` job of
`.github/workflows/release.yml`, two text fixes, and a new `docs/go-public-checklist.md` the owner
runs once. The scan runs last, just before merge, and its write-up stays outside the tracked tree.

**Spec:** docs/specs/2026-12-05-go-public-npm-design.md

**Implements:** PKG-1 to PKG-4, PKG-1a, REL-1 to REL-4, VER-1, NAME-1, SCAN-1 to SCAN-3, LAUNCH-1 to LAUNCH-8

## Global constraints

- Registry: `https://registry.npmjs.org/`. Access: `public`.
- First npm version: `1.2.0`, tag `biome-config-v1.2.0`, cut by release-please from a `feat:` commit.
- Homepage `https://dabay6.github.io/biome-config/`, bugs `https://github.com/dabay6/biome-config/issues`.
- Trusted publishing needs npm CLI 11.5.1 or later and Node 22.14.0 or later (npm's trusted-publishers
  page, read 2026-12-05).
- The publish job runs only when `release_created == 'true'` and `vars.NPM_PUBLISH == 'true'`.
- No tracked file names one of the owner's projects other than biome-config and eslint-config.

## Decisions

- **npm 11 in the job** (left to the builder): `npm install -g npm@11` after `setup-node` with
  `node-version: 22`, as eslint-config does. Node 22's current release is past 22.14.0. My call.
- **`registry-url` removed** (REL-1): npm's trusted-publishers page doesn't say `registry-url` is
  required. Its example sets it, and the one requirement it calls critical is `id-token: write`. The
  npm CLI asks GitHub for the OIDC token through the runner's own environment, and npmjs is its default
  registry, with PKG-2 naming it in the package. If the first CI publish fails on this, the checklist's
  recovery step covers it, and putting `registry-url: https://registry.npmjs.org` back is the fix. My
  call, following the spec.
- **npm facts checked** (Risks of the spec), on npm's trusted-publishers and provenance pages,
  2026-12-05: npm 11.5.1+ is confirmed, automatic provenance only from a public repository is
  confirmed, the two-day expiry is confirmed ("can no longer be used or edited"; delete and add again),
  and "disallow tokens" leaves trusted publishing working is confirmed. Whether a trusted publisher
  needs the package to exist first isn't stated. Setup starts from the package's settings page, so
  the hand publish stays. The page also says npm doesn't verify the configuration when it's saved,
  and that `repository.url` must match the GitHub repository. Both go into the checklist.
- **GitHub Packages and `npm deprecate`** (LAUNCH-8): GitHub's npm-registry page doesn't mention it.
  The checklist says to try it once and skip on failure. My call.
- **The README's License section** goes at the end, after Development. Wording is mine.
- **The docs-site spec's sentence** (NAME-1) is reworded with the meaning kept. Wording is mine.
- **Commit types:** Task 2's commit is `feat:` (VER-1). The others are `build:`, `docs:` and `chore:`,
  so they cut no release of their own.
- **Tests:** this repository has no test runner beyond `npm test` (build, docs check, Biome). Each
  task's Test line is a one-line `node -e` check of exactly what that task changes. It fails before
  the task and passes after. It isn't kept as a test file, because each check guards a one-time
  change.

## Review focus

- The dry run in the checklist (LAUNCH-3) is the only guard against a hand publish to the wrong
  registry. Check its command passes the scope's registry explicitly and lists what to read in the
  output.
- `release.yml` keeps `contents: write` and `pull-requests: write` at the workflow level for
  release-please, and loses only `packages: write`. Check the `publish` job's own `permissions` are
  exactly `contents: read` and `id-token: write`.
- Removing the private name from the word list must leave no tracked file that cspell then flags.
  Task 3's step runs `yak stack check --all` to show it.
- This plan is a tracked file too, so it never spells the private name: Task 3 rewrites the word
  list whole, and matches the spec's sentence with a pattern.

### Task 1: Package metadata for npm

**Implements:** PKG-1, PKG-1a, PKG-2, PKG-3, PKG-4

**Test:** `node -e "const p=require('./package.json');const l=require('./package-lock.json');process.exit(p.license==='MIT'&&l.packages[''].license==='MIT'&&p.publishConfig.access==='public'&&p.publishConfig.registry==='https://registry.npmjs.org/'&&p.homepage==='https://dabay6.github.io/biome-config/'&&p.bugs==='https://github.com/dabay6/biome-config/issues'&&require('fs').existsSync('.npmrc')===false&&require('fs').existsSync('LICENSE')&&require('fs').readFileSync('README.md','utf8').includes('## License')?0:1)"`

**Files:**
- Create: `LICENSE`
- Modify: `package.json`, `package-lock.json`, `README.md`, `.cspell/dabay6.txt`
- Delete: `.npmrc`

**Interfaces:**
- Consumes: nothing.
- Produces: `publishConfig` with public access on npmjs, which Task 4's dry run checks. `homepage`
  and `bugs` for the npm page.

- [ ] **Step 1: Run the test and see it fail**

```sh
node -e "...as on the Test line..."
```

Expected: exit code 1.

- [ ] **Step 2: Write the license**

```text path=LICENSE
MIT License

Copyright (c) 2026 Remel Pugh

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

- [ ] **Step 3: Change the package metadata**

```json edit path=package.json
<<<<<<< find
  "license": "UNLICENSED",
=======
  "license": "MIT",
>>>>>>> replace
<<<<<<< find
  "publishConfig": {
    "registry": "https://npm.pkg.github.com"
  },
  "repository": {
    "type": "git",
    "url": "git+https://github.com/dabay6/biome-config.git"
  },
=======
  "publishConfig": {
    "access": "public",
    "registry": "https://registry.npmjs.org/"
  },
  "repository": {
    "type": "git",
    "url": "git+https://github.com/dabay6/biome-config.git"
  },
  "homepage": "https://dabay6.github.io/biome-config/",
  "bugs": "https://github.com/dabay6/biome-config/issues",
>>>>>>> replace
```

```json edit path=package-lock.json
<<<<<<< find
      "version": "1.1.1",
      "license": "UNLICENSED",
=======
      "version": "1.1.1",
      "license": "MIT",
>>>>>>> replace
```

- [ ] **Step 4: Teach the spell checker the new words**

`npmjs` (in the workflow comment and the checklist) and the license's copyright name.

```text edit path=.cspell/dabay6.txt
<<<<<<< find
monorepo
=======
monorepo
npmjs
>>>>>>> replace
<<<<<<< find
presets
=======
presets
Remel
>>>>>>> replace
```

- [ ] **Step 5: Add the README's License section**

```markdown edit path=README.md
<<<<<<< find
  once, then `npm run docs:dev` there for a live preview, or `npm run docs:build`
  and `npm run docs:preview` for the built site.
=======
  once, then `npm run docs:dev` there for a live preview, or `npm run docs:build`
  and `npm run docs:preview` for the built site.

## License

The code is [MIT](LICENSE). The images in `docs/brand/` are not covered by it:
see [`docs/brand/NOTICE.md`](docs/brand/NOTICE.md).
>>>>>>> replace
```

- [ ] **Step 6: Remove the GitHub Packages scope mapping**

`.npmrc` holds only `@dabay6:registry=https://npm.pkg.github.com`, so the spec (PKG-4) removes the file.

```sh
git rm .npmrc
npm install --package-lock-only
git diff --stat package-lock.json
```

Expected: `.npmrc` is staged for deletion. The lockfile shows only the one `license` line changed,
and no entry resolves from `npm.pkg.github.com`.

- [ ] **Step 7: Run the test and the project's checks**

```sh
node -e "...as on the Test line..."
npm test
```

Expected: exit code 0, then `npm test` passes.

- [ ] **Step 8: Commit**

```sh
yak stack format
yak stack check
git add LICENSE package.json package-lock.json README.md .cspell/dabay6.txt
git commit -m "build: license the package MIT and publish it publicly to npm"
```

Expected: the commit hooks pass.

### Task 2: Publish through npm trusted publishing

**Implements:** REL-1, REL-2, REL-3, REL-4, VER-1

**Test:** `node -e "const w=require('fs').readFileSync('.github/workflows/release.yml','utf8');process.exit(w.includes('id-token: write')&&w.includes(\"vars.NPM_PUBLISH == 'true'\")&&w.includes('npm install -g npm@11')&&w.includes('packages: write')===false&&w.includes('npm.pkg.github.com')===false&&w.includes('NODE_AUTH_TOKEN')===false&&w.includes('npm run build')===false?0:1)"`

**Files:**
- Modify: `.github/workflows/release.yml`

**Interfaces:**
- Consumes: Task 1's `publishConfig` (registry and access) and the existing `prepack` script.
- Produces: a `publish` job that runs only with `NPM_PUBLISH` set to `true`, which Task 4's checklist
  turns on.

- [ ] **Step 1: Run the test and see it fail**

```sh
node -e "...as on the Test line..."
```

Expected: exit code 1.

- [ ] **Step 2: Rewrite the publish job**

```yaml edit path=.github/workflows/release.yml
<<<<<<< find
permissions:
  contents: write
  pull-requests: write
  packages: write
=======
permissions:
  contents: write
  pull-requests: write
>>>>>>> replace
<<<<<<< find
  publish:
    needs: release-please
    if: ${{ needs.release-please.outputs.release_created == 'true' }}
    runs-on: ubuntu-latest
    permissions:
      packages: write
      contents: read
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          registry-url: https://npm.pkg.github.com
          scope: '@dabay6'
      - run: npm ci
      - run: npm run build
      - run: npm publish
        env:
          NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
=======
  publish:
    needs: release-please
    # Publishes to npmjs through trusted publishing, so no npm token is stored. It also waits for the
    # NPM_PUBLISH repository variable (Settings, Secrets and variables, Actions, Variables), which
    # stays off until npm has a trusted publisher for the package. See docs/go-public-checklist.md.
    if: ${{ needs.release-please.outputs.release_created == 'true' && vars.NPM_PUBLISH == 'true' }}
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
      # Trusted publishing needs npm 11.5.1 or later; Node 22 bundles npm 10.
      - run: npm install -g npm@11
      - run: npm ci
      # `prepack` builds dist. Provenance comes with trusted publishing from a public repository.
      - run: npm publish
>>>>>>> replace
```

- [ ] **Step 3: Run the test**

```sh
node -e "...as on the Test line..."
```

Expected: exit code 0.

- [ ] **Step 4: Commit**

The `feat:` type is what makes release-please cut `1.2.0` (VER-1).

```sh
yak stack format
yak stack check
git add .github/workflows/release.yml
git commit -m "feat: publish to npm through trusted publishing"
```

Expected: the commit hooks pass.

### Task 3: Remove the private project name

**Implements:** NAME-1

**Test:** `node -e "const f=require('fs');const d=f.readFileSync('.cspell/dabay6.txt','utf8');const s=f.readFileSync('docs/specs/2026-12-05-docs-site-design.md','utf8');process.exit(d.includes('biomejs\ncommitlint')&&s.includes('the vue section\'s count of 24 came from one of the owner\'s projects')?0:1)"`

**Files:**
- Modify: `.cspell/dabay6.txt`, `docs/specs/2026-12-05-docs-site-design.md`

**Interfaces:**
- Consumes: Task 1's word-list entries (`npmjs`, `Remel`).
- Produces: tracked files with no private project name, which Task 5's name search confirms.

- [ ] **Step 1: Run the test and see it fail**

```sh
node -e "...as on the Test line..."
```

Expected: exit code 1.

- [ ] **Step 2: Rewrite the word list without the private name**

The whole file is given, so this plan never spells the name.

```text path=.cspell/dabay6.txt
biome
biomejs
commitlint
config
currentcolor
dabay
dabay6
dedup
dogfood
formatter
kebab
linter
matrixed
mktemp
monorepo
npmjs
oxlintrc
Pinia
pinia
Preact
presets
Remel
tseslint
tsx
vite
vitepress
vitest
webawesome
```

- [ ] **Step 3: Reword the docs-site spec's sentence**

The owner allowed this one edit to an approved dated spec (NAME-1). Only the name goes, and nothing
else in the file changes. The sentence is matched with a pattern (`\w+` stands for the name), so the
name isn't written here:

```sh
node -e "const f=require('fs');const p='docs/specs/2026-12-05-docs-site-design.md';const s=f.readFileSync(p,'utf8');const t=s.replace(/the vue section's \"\w+ had 24 of these\" names one of\n  the owner's projects, which a public reader does not know;/,\"the vue section's count of 24 came from one of the owner's projects, which a\n  public reader does not know;\");if(t===s)process.exit(1);f.writeFileSync(p,t)"
git diff --stat docs/specs/2026-12-05-docs-site-design.md
```

Expected: exit code 0, and the diff shows one file with a two-line change. If yak refuses the edit,
stop, tell the owner, and leave the sentence as it is.

- [ ] **Step 4: Run the test, and check nothing else relied on the word**

```sh
node -e "...as on the Test line..."
yak stack check --all
```

Expected: exit code 0; the check reports no unknown words.

- [ ] **Step 5: Commit**

```sh
yak stack format
yak stack check
git add .cspell/dabay6.txt docs/specs/2026-12-05-docs-site-design.md
git commit -m "docs: remove a private project name before going public"
```

Expected: the commit hooks pass.

### Task 4: The launch checklist

**Implements:** LAUNCH-1, LAUNCH-2, LAUNCH-3, LAUNCH-4, LAUNCH-5, LAUNCH-6, LAUNCH-7, LAUNCH-8

**Test:** `node -e "const f=require('fs');process.exit(f.existsSync('docs/go-public-checklist.md')&&f.readFileSync('docs/go-public-checklist.md','utf8').includes('biome-config-v1.2.0')?0:1)"`

**Files:**
- Create: `docs/go-public-checklist.md`

**Interfaces:**
- Consumes: Task 1's `publishConfig`, Task 2's `NPM_PUBLISH` gate, and Task 5's scan write-up.
- Produces: the steps the owner runs once to launch.

- [ ] **Step 1: Run the test and see it fail**

```sh
node -e "...as on the Test line..."
```

Expected: exit code 1.

- [ ] **Step 2: Write the checklist**

````markdown path=docs/go-public-checklist.md
# Launch checklist: going public on npm

Run these in order, once. The first npm version, `1.2.0`, is published by hand: npm sets up a
trusted publisher from a package's settings page, so the package has to exist there first. Every
release after the trusted publisher is set up publishes from CI, with no npm token.

eslint-config's own launch waits for step 3: its CI installs `@dabay6/biome-config@1.2.0` from npm.

## 1. Merge the go-public pull request

Merge it only once the pre-merge scan is done: you have read the write-up in the git common
directory's `yak-reports/2026-12-05-go-public-npm/`, and every real secret it found is revoked or
rotated. Merge with a merge commit, as this repository does, so its `feat:` commit reaches `main`
as written. release-please then opens a release pull request for `1.2.0`.

## 2. Merge the release pull request

Leave the `NPM_PUBLISH` repository variable unset. Merging the release pull request creates the tag
`biome-config-v1.2.0` and the GitHub release, and CI skips the publish.

## 3. Publish 1.2.0 by hand

You need to be a member of the `dabay6` organization on npmjs, with publish rights and two-factor
authentication on.

```sh
git fetch --tags
git checkout biome-config-v1.2.0
npm ci
npm test
npm login --registry=https://registry.npmjs.org/
npm publish --dry-run
```

Check the dry run before anything else:

- it says it is publishing to `https://registry.npmjs.org/`;
- the name is `@dabay6/biome-config`, the version is `1.2.0`, and the access is public;
- the file list holds only `dist/` and the files npm always adds (`package.json`, `README.md`,
  `LICENSE`).

If it names another registry, your user `.npmrc` maps `@dabay6` somewhere else: remove that line,
run the dry run again, and put the line back afterwards if other projects need it. Then:

```sh
npm publish
npm view @dabay6/biome-config@1.2.0 version --@dabay6:registry=https://registry.npmjs.org/
```

The last command must print `1.2.0`. Pass the scope's registry as shown, not `--registry`: a user
`.npmrc` that maps `@dabay6` overrides `--registry` for scoped packages. `prepack` builds `dist`
before packing. This one version has no provenance, because it isn't published from CI.

## 4. Make the repository public

Do this straight after step 3. Until then, the npm page's homepage, bugs and repository links don't
open for anyone else.

Settings, General, Danger Zone: change the visibility to public.

## 5. Turn on the documentation site

1. Settings, Pages: set the source to GitHub Actions.
2. Actions, `pages`: run the workflow by hand for the first deploy, and check
   <https://dabay6.github.io/biome-config/> loads.

eslint-config's launch can go on now: its pin moves to `1.2.0`.

## 6. Add the trusted publisher when the next release is ready

Wait until the next release pull request is open and ready to merge. release-please opens one only
after the next `feat` or `fix` commit reaches `main`, so this may be weeks away. A release merged
before then is published by hand, as in step 3. Then, in one sitting:

1. On npmjs, open `@dabay6/biome-config`, Settings, and add a trusted publisher for GitHub Actions:
   organization `dabay6`, repository `biome-config`, workflow filename `release.yml`, no
   environment. Every field is case-sensitive, and npm doesn't check them when you save.
2. In the repository, Settings, Secrets and variables, Actions, Variables: add `NPM_PUBLISH` with
   the value `true`.
3. Merge the release pull request.

Do all three within two days. npm expires a new trusted-publisher configuration that hasn't
published within two days, and an expired one can't be used or edited: delete it and add it again.

## 7. Check the first CI publish, then lock out tokens

The release's `publish` job should pass, and the npm page should show the new version with a
provenance badge. Then, on npmjs, set the package's publishing access to require two-factor
authentication and disallow tokens. That setting blocks token publishing only. Trusted publishing
keeps working.

If the publish job fails:

- check the trusted publisher's fields against step 6, and that `repository.url` in `package.json`
  still points at `github.com/dabay6/biome-config`, which npm requires to match;
- if the log shows npm asking for authentication, add `registry-url: https://registry.npmjs.org` to
  the job's `setup-node` step in a pull request;
- fix it, and re-run the failed `publish` job from the Actions tab;
- if that can't be done in time, publish that tag by hand as in step 3.

## 8. Deprecate the GitHub Packages versions

GitHub's npm-registry documentation doesn't say whether `npm deprecate` works there, so try it once:

```sh
npm deprecate "@dabay6/biome-config@<=1.1.1" "Moved to npmjs: npm i -D @dabay6/biome-config" --@dabay6:registry=https://npm.pkg.github.com
```

If it fails, skip this step. Don't delete anything on GitHub Packages, because existing lock files
still resolve those versions.
````

- [ ] **Step 3: Run the test**

```sh
node -e "...as on the Test line..."
```

Expected: exit code 0.

- [ ] **Step 4: Commit**

```sh
yak stack format
yak stack check
git add docs/go-public-checklist.md
git commit -m "docs: add the launch checklist for going public"
```

Expected: the commit hooks pass.

### Task 5: Pre-merge scan

**Implements:** SCAN-1, SCAN-2, SCAN-3

**Check:** the owner has read the scan write-up in the git common directory's
`yak-reports/2026-12-05-go-public-npm/scan.md`. Every real secret it lists is revoked or rotated, and
it lists no private name in a tracked file at the branch tip.

**Files:**
- Create, untracked: `<git common dir>/yak-reports/2026-12-05-go-public-npm/scan.md`

**Interfaces:**
- Consumes: the branch with Tasks 1 to 4 pushed, the owner's list of private names, and the `gh`
  login for the account that owns the `dabay6` organization.
- Produces: the write-up that LAUNCH-1 waits on.

Run this after the branch's last push before merge (SCAN-3). Nothing in it is committed.

- [ ] **Step 1: Ask the owner for the list of private names**

Ask once for every project and organization name of theirs besides biome-config and eslint-config.

Expected: a list of names.

- [ ] **Step 2: Mirror the repository and scan its history for secrets**

```sh
R="$(git rev-parse --path-format=absolute --git-common-dir)/yak-reports/2026-12-05-go-public-npm"
rm -rf "$R/mirror.git"
git clone --mirror https://github.com/dabay6/biome-config.git "$R/mirror.git"
gitleaks git "$R/mirror.git" --report-format json --report-path "$R/gitleaks-history.json"
```

Expected: gitleaks exits 0 with no leaks, or 1 with each finding in the report. Use the gitleaks
container image if the tool isn't installed.

- [ ] **Step 3: Export the repository's text and scan it**

```sh
mkdir -p "$R/text"
gh api --paginate "repos/dabay6/biome-config/issues?state=all&per_page=100" > "$R/text/issues-and-pulls.json"
gh api --paginate "repos/dabay6/biome-config/issues/comments?per_page=100" > "$R/text/issue-comments.json"
gh api --paginate "repos/dabay6/biome-config/pulls/comments?per_page=100" > "$R/text/review-comments.json"
gh api --paginate "repos/dabay6/biome-config/comments?per_page=100" > "$R/text/commit-comments.json"
gh api --paginate "repos/dabay6/biome-config/releases?per_page=100" > "$R/text/releases.json"
gh api repos/dabay6/biome-config --jq '{has_wiki, has_discussions}'
gitleaks dir "$R/text" --report-format json --report-path "$R/gitleaks-text.json"
```

Expected: the exports succeed; the last `gh api` shows whether a wiki or Discussions is turned on.
If either is, export and scan it the same way. gitleaks exits 0, or 1 with each finding.

- [ ] **Step 4: Search the tracked files for the private names**

```sh
git grep -n -i -E "<name1>|<name2>|..." HEAD
```

Expected: no output. Any hit is fixed under NAME-1 with a commit on this branch, and the scan starts
again from Step 2.

- [ ] **Step 5: Write up the results**

Write `$R/scan.md` with each gitleaks finding, judged as a false positive (and why) or a real secret
(and where to revoke it), the wiki and Discussions status, and the name search's result. Tell the
owner where it is, and that the pull request waits until they have read it and revoked every real
secret.

Expected: the owner has read it.
