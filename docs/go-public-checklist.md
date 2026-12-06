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
