<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo/terrarium-mark-dark.svg">
    <img src="docs/brand/logo/terrarium-mark-light.svg" alt="The @dabay6/biome-config terrarium" width="160">
  </picture>
</p>

# @dabay6/biome-config

Shared [Biome](https://biomejs.dev) configuration presets for dabay6 Node,
TypeScript, React, and Vue projects. The companion to
[`@dabay6/eslint-config`](https://github.com/dabay6/eslint-config):
Biome owns formatting plus the formatter-adjacent lint rules; ESLint owns the
type-aware rules and the dabay6 custom type-hygiene rules. For a project that
runs Biome without ESLint, there is a
[`biome-only` add-on](https://dabay6.github.io/biome-config/guide/biome-only).

## Install

```sh
npm i -D @dabay6/biome-config @biomejs/biome
```

It works with Biome `>=2.5 <2.7`. If npm refuses with a peer dependency conflict
(`ERESOLVE`), install a Biome in that range:
`npm i -D @dabay6/biome-config "@biomejs/biome@>=2.5 <2.7"`.

## Usage

In your project's `biome.json`:

```jsonc
{
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
  "extends": ["@dabay6/biome-config/react"]
}
```

The presets, the `vue` preset's caveats, overriding a rule, path-scoped
overrides and monorepos are covered in the documentation:
<https://dabay6.github.io/biome-config/>.

## Development

The presets are **generated** so they stay a single source of truth while
shipping self-contained (Biome does not resolve a nested `extends` inside an
extended file, so each shipped preset must be complete on its own):

```
src/base.json           ← canonical base (the one place base rules live)
src/node.delta.json     ← node-only overrides
src/react.delta.json    ← react-only overrides
src/vue.delta.json      ← vue-only overrides
src/biome-only.json     ← the add-on for projects without ESLint
scripts/build.mjs       ← deep-merges base + delta → dist/{base,node,react,vue}.json,
                          and copies the add-on to dist/biome-only.json
scripts/check-docs.mjs  ← checks the documentation site against the presets
scripts/check-presets.mjs  ← checks that Biome loads every built preset,
                          and that the add-on works on each
scripts/fixtures/preset-probe.ts  ← the file each preset checks; keep it clean
scripts/fixtures/biome-only/  ← files that break each part of the add-on
```

- `npm run build` regenerates `dist/`.
- `npm test` builds, checks that every preset loads in Biome, checks the docs
  against the presets, self-lints the repo, and runs the checks' tests.
- Edit rules in `src/` only — never hand-edit `dist/`.
- The Biome versions a project may use are `peerDependencies` in `package.json`.
  Moving to a new Biome minor raises the upper bound to just above it and ships
  as a patch release. Raising the lower bound is a breaking change, so it ships
  as a major release.
- `dist/` is git-ignored and rebuilt on `prepack`, so it is always fresh in the
  published tarball.
- The documentation site is its own package in `site/`. Run `npm ci` there
  once, then `npm run docs:dev` there for a live preview, or `npm run docs:build`
  and `npm run docs:preview` for the built site.

## License

The code is [MIT](LICENSE). The images in `docs/brand/` are not covered by it:
see [`docs/brand/NOTICE.md`](docs/brand/NOTICE.md).
