<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo/terrarium-mark-dark.svg">
    <img src="docs/brand/logo/terrarium-mark-light.svg" alt="The @dabay6/biome-config terrarium" width="160">
  </picture>
</p>

# @dabay6/biome-config

Shared [Biome](https://biomejs.dev) configuration presets for dabay6 Node,
TypeScript, and React projects. The companion to
[`@dabay6/eslint-config`](https://github.com/dabay6/eslint-config):
Biome owns formatting plus the formatter-adjacent lint rules; ESLint owns the
type-aware rules and the dabay6 custom type-hygiene rules.

## Presets

| Preset | Extends | Use for |
|---|---|---|
| `base` | — | Formatter (JS + JSON) + the language-agnostic lint rules. The foundation for the other two; usable directly by library packages. |
| `node` | `base` | CLIs / node services. Adds `noDelete: off` and allows `console.log`. |
| `react` | `base` | React apps and component libraries. Adds the a11y, JSX, React-hooks (`useExhaustiveDependencies` + custom hooks, `useHookAtTopLevel`), and security rules. |
| `vue` | `base` | Vue 3 apps using `<script setup>` SFCs. See the caveats below — it is a narrower preset than the others by necessity. |

All presets pin `lineEnding: lf` and target the Biome schema version in
`peerDependencies` — keep your installed Biome aligned so `$schema` versions
don't drift across repos (the problem this package exists to solve).

### The `vue` preset, and what Biome can and cannot see

**Biome analyses only the `<script>` block of a `.vue` file. It does not parse
the `<template>` block at all.** That single fact shapes the whole preset, and
it is why `vue` is not simply `react` with the JSX rules swapped out:

- **There is no a11y coverage.** Every a11y rule in Biome works on JSX, so on a
  Vue SFC they see nothing. Accessibility in templates has to come from
  `eslint-plugin-vue` — this preset does not, and cannot, cover it. Do not read
  a clean Biome run as an a11y result on a Vue project.
- **`noUndeclaredVariables` is off.** `<script setup>` compiler macros —
  `defineProps`, `defineEmits`, `defineModel`, `defineExpose`, `withDefaults` —
  are never imported; the Vue compiler injects them. Biome sees undeclared
  globals and reports every one of them.
- **`noUnusedImports` is off.** A component imported in `<script setup>` is used
  by the `<template>`, which Biome cannot read, so every such import looks
  unused. Leaving this on would flag correct code in essentially every SFC.
- **`noUnusedVariables` is off**, for exactly the same reason and it is the
  easier one to miss. A `const` declared in `<script setup>` purely to be
  rendered — a computed label, a formatted date, a filtered list — has no
  reference Biome can see, so it reads as dead code. BrickLog had 24 of these,
  every one genuinely used by its template.

  ESLint still enforces both rules on `.vue` files, through
  `eslint-plugin-vue`, which *does* parse the template and can tell a
  template-used binding from a dead one. Turning them off here removes the
  false positives without losing the check.

The last two are the reason a `vue` preset has to exist rather than pointing
Vue projects at `base`: without them, `base` reports false positives on any real
SFC, and a config that cries wolf gets switched off.

**Pair this with ESLint.** `@dabay6/eslint-config`'s `vue` export runs
`vue-eslint-parser` and `eslint-plugin-vue`, which do read the template. Biome
handles formatting and script-block correctness; ESLint handles the template and
the Vue-specific semantics. Neither is sufficient alone on a Vue codebase.

## Install

```sh
npm install --save-dev @dabay6/biome-config @biomejs/biome
```

The package is published to GitHub Packages. Ensure your `.npmrc` maps the
`@dabay6` scope to `https://npm.pkg.github.com` (same setup as
`@dabay6/eslint-config`).

## Usage

Reference a preset from your project's `biome.json` via `extends`. Because the
value is a **package specifier** (no leading `.`, no `.json` suffix), Biome
resolves it from `node_modules`:

```jsonc
{
  "$schema": "https://biomejs.dev/schemas/2.5.4/schema.json",
  "extends": ["@dabay6/biome-config/react"],
  "files": {
    "includes": ["src/**/*.ts", "src/**/*.tsx"]
  }
}
```

Keep repo-specific settings **local** — `extends` only carries formatter options
and rules. Things like `files.includes`, `root`, and `vcs` belong in your own
`biome.json`.

### Overriding a rule

Later keys win, so override inline after the `extends`:

```jsonc
{
  "extends": ["@dabay6/biome-config/node"],
  "linter": {
    "rules": {
      "suspicious": {
        "noConsole": "off"
      }
    }
  }
}
```

### Path-scoped overrides

`overrides` are intentionally not shipped in the presets (they are
path-specific). Add them locally — e.g. relaxing rules in tests:

```jsonc
{
  "extends": ["@dabay6/biome-config/base"],
  "overrides": [
    {
      "includes": ["**/__tests__/**"],
      "linter": {
        "rules": {
          "suspicious": {
            "noConsole": "off",
            "noEmptyBlockStatements": "off"
          }
        }
      }
    }
  ]
}
```

### Monorepos (nested configs)

Use one root config that extends a preset, and per-package configs that extend
the root with `"extends": "//"`:

```jsonc
// <repo-root>/biome.json
{ "root": true, "extends": ["@dabay6/biome-config/react"] }

// packages/<pkg>/biome.json
{ "root": false, "extends": "//", "formatter": { "includes": ["!dist/**/*"] } }
```

## Development

The presets are **generated** so they stay a single source of truth while
shipping self-contained (Biome does not resolve a nested `extends` inside an
extended file, so each shipped preset must be complete on its own):

```
src/base.json         ← canonical base (the one place base rules live)
src/node.delta.json   ← node-only overrides
src/react.delta.json  ← react-only overrides
src/vue.delta.json    ← vue-only overrides
scripts/build.mjs     ← deep-merges base + delta → dist/{base,node,react,vue}.json
```

- `npm run build` regenerates `dist/`.
- `npm test` builds and self-lints the repo.
- Edit rules in `src/` only — never hand-edit `dist/`.
- `dist/` is git-ignored and rebuilt on `prepack`, so it is always fresh in the
  published tarball.
