# A documentation site for the Biome config

**Status:** draft.

**Work item:** `2026-12-05-docs-site` in this repository. No issue. Related items:
`2026-12-05-go-public-npm` (this repository; makes the repository and package public, and puts the
site live), and `dabay6/eslint-config`'s `2026-11-10-docs-site`, whose site this one is modelled on.

"The owner's call" marks a choice the repository's owner made; "the session's call" marks one made
while writing this spec, which the owner reviews on approval.

## Intent

`@dabay6/biome-config` ships four Biome presets (`base`, `node`, `react`, `vue`). Its only
documentation is `README.md`, 168 lines: the presets table, the `vue` preset's caveats (what Biome
cannot see in a `.vue` file), install, usage, overriding a rule, path-scoped overrides, monorepos, and
a Development section for contributors.

Its companion, `@dabay6/eslint-config`, now has a documentation site (that repository's pull request
#32, merged as `ec4e1e5` on its `main`): VitePress in its own `site/` package, a Guide split from its
README, built on every pull request and deployed to GitHub Pages from `main` once the repository is
public. The owner wants biome-config to have the same kind of site, so the two packages read as one
family when they go public (the owner's call; the question of whether a 168-line README needs a site
is settled: it does, to match eslint-config).

This work builds that site, served at `https://dabay6.github.io/biome-config/`. The repository is
private today, so the site is built and checked on every pull request but deployed only once the
repository is public, which `2026-12-05-go-public-npm` does.

## Goals, non-goals and anti-goals

**Goals:**

- A newcomer can learn what the presets are, install one and adjust it from the Guide, reading short
  pages in a set order.
- The site looks and works like eslint-config's site: same generator, version, layout and workflows,
  and the two link to each other where using both comes up.
- The README becomes a short entry point that sends readers to the site, keeping what contributors
  need.
- The site cannot drift silently from the package: a preset missing from the docs fails `npm test`.

**Non-goals:**

- Making the repository or package public: the license, `publishConfig`, dropping GitHub Packages and
  `.npmrc`, trusted publishing in `release.yml`, enabling GitHub Pages in the repository's settings,
  and the launch order. Those belong to `2026-12-05-go-public-npm` (the owner's call).
- A Rules section: the package has no custom rules of its own.
- Changing eslint-config's guide to link back to this site. That is eslint-config's job.
- New content beyond what the README says today, apart from the home page, short introductions that
  link pages together, and the corrections of GUIDE-2.
- Docs for each release version, search, a blog, translations or a playground.

**Anti-goals,** failures even if it technically works:

- Content lost in moving the README to the guide.
- A guide page that copies the README instead of replacing it, so the two drift apart.
- A second hand-kept copy of a brand image in git.
- Anything the site needs ending up in the published package, or a commit that only touches the site
  cutting a release.
- The site's tooling slowing down or breaking the package's own CI jobs.

## Requirements

### The site

- **SITE-1** The site is built with [VitePress](https://vitepress.dev/) 1.6.4, the version
  eslint-config's site pins, using its default theme. Customization is limited to the site title,
  description, nav, sidebar, logo, favicon, social link and the home page's hero.
- **SITE-2** The site lives in `site/` at the repository root, a separate package with its own
  `package.json` (private, named `@dabay6/biome-config-site`) and its own `package-lock.json`. It is
  not an npm workspace of the root package, so VitePress is not a dependency of the package and the
  root `npm ci` does not install it. Its scripts match eslint-config's: `docs:build`, `docs:dev` and
  `docs:preview`, with the brand copy of SITE-6 run before `docs:build` and `docs:dev`. The root
  package's `files: ["dist"]` already keeps `site/` out of the published tarball; nothing in this
  work changes `files` or `exports`.
- **SITE-3** VitePress's source folder is `site/`. Its base path is `/biome-config/` and `cleanUrls`
  is on. The top nav has one entry, **Guide**, and the guide has one sidebar in the order of GUIDE-1.
  The social link points at `https://github.com/dabay6/biome-config`.
- **SITE-4** The home page (`site/index.md`, VitePress `layout: home`) says in a few lines what the
  package is, links to the Guide's first page, and shows the install line of SITE-5 and the minimal
  `biome.json` that extends a preset.
- **SITE-5** Every install line on the site installs from the public npm registry:
  `npm i -D @dabay6/biome-config @biomejs/biome` (the Biome peer dependency is installed alongside, as
  the README does). The GitHub Packages steps (the `.npmrc` scope mapping) do not appear on the site.
  The site goes live with `2026-12-05-go-public-npm`, when that line works (the owner's call).
- **SITE-6** The site uses the terrarium brand from `docs/brand/`: the light and dark logos as the
  nav logo (`themeConfig.logo` with `light` and `dark`), `icons/favicon.svg` as the favicon, and
  `illustrations/hero.svg` as the home page's `hero.image`. `docs/brand/` stays the only copy in git:
  a script in `site/scripts/` copies these four files into a folder under `site/public/` before each
  build and dev server, and those copies are git-ignored. The script fails, and so the build fails,
  when a file it copies is missing, so a moved image cannot become a silent 404. The spot
  illustrations are not used. (The session's call: a copy step like eslint-config's
  `copy-rule-docs.mjs` is the least configuration; see Alternatives.)
- **SITE-7** The site states no license over the brand images: it adds no footer, or a footer that
  claims nothing about the images' license, so `docs/brand/NOTICE.md`'s all-rights-reserved terms
  stand (the session's call).

### The guide

- **GUIDE-1** Everything in the README from its Presets section through Monorepos moves into pages
  under `site/guide/`, in this sidebar order (the owner confirmed this split):
  1. **Getting started** (`site/guide/index.md`): install (SITE-5) and usage: the `extends` example,
     why the value is a package specifier, and keeping repo-specific settings local.
  2. **Presets** (`presets.md`): the presets table, and the note on `lineEnding` and keeping the
     installed Biome aligned with the schema version.
  3. **The vue preset** (`vue.md`): "The `vue` preset, and what Biome can and cannot see", in full.
  4. **Overriding a rule** (`overriding-a-rule.md`).
  5. **Path-scoped overrides** (`path-scoped-overrides.md`).
  6. **Monorepos** (`monorepos.md`): nested configs.

  Page file names other than `index.md` are the session's call. Nothing is cut in the move except
  the GitHub Packages install note, replaced by SITE-5. A section may be reworded only so it stands
  on its own page. The pull request's description lists each README heading and the page it moved
  to, as the checklist the reviewer works through.
- **GUIDE-2** The text is reviewed as it moves, not copied blindly. Known fix: the presets table says
  `base` is "the foundation for the other two" when three presets build on it; it becomes "the other
  three" or names them.
- **GUIDE-3** Where the guide talks about using Biome with ESLint (the introduction on Getting
  started, and "Pair this with ESLint" on the vue page), it links to eslint-config's "Using Biome"
  page, `https://dabay6.github.io/eslint-config/guide/biome`. The README's link to the
  eslint-config repository may stay as it is.

### The README

- **README-1** The README keeps its logo `<picture>` block, its title and its introduction paragraph,
  then has, in this order: the install line of SITE-5, the minimal `biome.json` that extends a preset
  (the first `extends` example in today's Usage section), a link to the site
  (`https://dabay6.github.io/biome-config/`), and the Development section unchanged. Everything else
  moves to the guide (GUIDE-1).
- **README-2** The README switches to the npm install line and drops the GitHub Packages note in this
  branch, although the package is not on npm and the site is not live until
  `2026-12-05-go-public-npm`. The owner accepted that gap, as eslint-config did, because the
  repository is private and only the owner reads it until then (the owner's call).
- **README-3** The Development section adds the commands to build and preview the site locally:
  `npm ci` in `site/`, then `npm run docs:dev` (or `docs:build` and `docs:preview`) there.

### Keeping the docs in step

- **CHECK-1** `npm test` also checks that every preset in the root `package.json`'s `exports` (today
  `./base`, `./node`, `./react`, `./vue`) is named on the Presets page (`site/guide/presets.md`) as
  `` `<name>` ``, and fails with a message naming each missing preset. It is a plain Node script run
  from the existing `test` script, with no test framework and no dependency on `site/`'s packages.
  A new preset added without its docs then fails CI.

### Releases and repository hygiene

- **REPO-1** `release-please-config.json` gives the `"."` package `"exclude-paths": ["site"]`, so no
  commit that touches only `site/` (including a dependency bump of the site's packages) can cut a
  release of the package. Commits that touch only the site still use the `docs:` type.
- **REPO-2** The root `.gitignore` adds `site/.vitepress/cache/` and the brand copies of SITE-6.
  `site/.vitepress/dist/` is already ignored by the existing unanchored `dist/` line.
- **REPO-3** The root `biome check` keeps leaving `site/` out: `biome.json`'s `files.includes` is an
  allowlist that does not list `site/`, and this work does not add it, as eslint-config left its
  site out of its own lint (the session's call). cspell runs only on commit messages here, so it
  needs no change.

### CI and deployment

- **CI-1** `ci.yml` gets a `site` job, matching eslint-config's: checkout, Node 22.x with npm cache
  keyed on `site/package-lock.json` (`cache-dependency-path`), `npm ci` and `npm run docs:build` with
  `working-directory: site`. The `ci` gate job's `needs` adds `site`, so a failed site build (which
  includes a dead internal link, VitePress's default) blocks merging. The existing jobs are unchanged.
- **CI-2** A new `.github/workflows/pages.yml`, matching eslint-config's, deploys the site to GitHub
  Pages on every push to `main` and on `workflow_dispatch`, with only the `contents: read`,
  `pages: write` and `id-token: write` permissions, a `pages` concurrency group that never cancels a
  deploy in progress, and the site built as in CI-1 and uploaded from `site/.vitepress/dist`.
- **CI-3** The deploy job runs only when `github.ref` is `refs/heads/main` and the repository is not
  private (`github.event.repository.private == false`): while the repository is private the job is
  skipped, not failed. `workflow_dispatch` lets the owner run the first deploy at the moment the
  repository goes public; enabling Pages in the repository's settings is a step of
  `2026-12-05-go-public-npm`.

## Alternatives considered

- **No site; tidy the README.** At 168 lines the README is readable as one page, and a site is more to
  keep up. Rejected by the owner: the point is that both dabay6 config packages present the same way
  when they go public.
- **One site for both packages,** a biome section inside eslint-config's site. Rejected: it couples
  the two repositories' releases and deploys, and eslint-config's own spec put biome-config's docs
  out of its scope, into this item.
- **Another generator** (Docusaurus, Starlight, a plain GitHub Pages Jekyll theme). Rejected: matching
  eslint-config is the goal, and a second toolchain doubles what the owner maintains.
- **Doing the npm preparation in the same branch.** Rejected by the owner: it is its own item,
  `2026-12-05-go-public-npm`, as in eslint-config.
- **Keeping the full README until go-public.** Rejected by the owner (README-2): the repository is
  private, so the gap has no readers.
- **Brand images by path reference or committed copies,** pointing VitePress at `../docs/brand/` or
  committing copies into `site/public/`. A reference outside the source folder needs Vite
  configuration (`server.fs.allow`, `publicDir` or aliases) and still would not cover the favicon
  `<link>`; committed copies are a hand-synced third copy (the images are already copies of
  eslint-config's). The git-ignored copy step (SITE-6) is the session's call.
- **Relying on the `docs:` habit to stop site commits releasing.** Rejected (REPO-1): commitlint
  allows `feat:` and `fix:` on any path, and a dependency bot's `fix(deps):` on `site/` would publish
  an empty release.
- **A docs test framework** checking each page against the presets' contents. Rejected as over-built
  for four presets: CHECK-1 catches the drift that matters (a preset with no docs).

## Risks

- **`exclude-paths` not honored** by the release-please version the `release-please-action@v5` uses,
  so a site-only commit still cuts a release. Handled: the builder confirms the option in
  release-please's config schema (`schemas/config.json`, which `release-please-config.json` already
  references) before relying on it; site-only commits keep the `docs:` type as a second guard.
- **Content lost in the split.** Handled by GUIDE-1's heading-by-heading checklist in the pull
  request's description.
- **A broken internal link or a missing brand image** going unnoticed. Handled: VitePress's build
  fails on dead internal links, the copy script fails on a missing image (SITE-6), and the build runs
  in the required `site` job (CI-1). Links to eslint-config's site are external and not checked; they
  point at a site built from that repository's `main`.
- **The README links to a site that is not live, and shows an install line that does not work yet.**
  Accepted by the owner (README-2) until `2026-12-05-go-public-npm`.
- **Pages deploy at the flip.** The deploy runs only on a push to `main` after the repository is
  public; `workflow_dispatch` (CI-3) lets the owner deploy at once instead of waiting for the next
  push. Enabling Pages in the settings is noted for `2026-12-05-go-public-npm`.
- **The guide falls behind the presets' rules,** for example the vue page's list of rules turned off.
  Partly handled: CHECK-1 catches a missing preset, not a changed rule. Accepted: the presets change
  rarely, and a rule change goes through a pull request where the vue page sits beside
  `src/vue.delta.json`.
- **The brand images' terms blurred** by a license footer. Handled by SITE-7.

## Left to the builder

- The guide page file names other than `site/guide/index.md` and `site/guide/presets.md`, and the
  sidebar group headings, if any.
- The home page's wording, within SITE-4.
- The name of the brand copy script, the folder under `site/public/` the copies go to, and the exact
  `.gitignore` lines for them.
- The name and location of CHECK-1's script, and how it finds a preset's name on the page (a
  name in backticks anywhere on the page is enough).
- Whether the site sets `themeConfig.footer` at all, within SITE-7.
- Comments in the workflows, in the style of the existing ones.
