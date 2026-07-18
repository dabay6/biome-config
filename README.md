# @hsp-direct-llc/biome-config

Shared [Biome](https://biomejs.dev) configuration presets for HSP Node,
TypeScript, and React projects. The companion to
[`@hsp-direct-llc/eslint-config`](https://github.com/HSP-Direct-LLC/eslint-config):
Biome owns formatting plus the formatter-adjacent lint rules; ESLint owns the
type-aware rules and the HSP custom type-hygiene rules.

## Presets

| Preset | Extends | Use for |
|---|---|---|
| `base` | — | Formatter (JS + JSON) + the language-agnostic lint rules. The foundation for the other two; usable directly by library packages. |
| `node` | `base` | CLIs / node services. Adds `noDelete: off` and allows `console.log`. |
| `react` | `base` | React apps and component libraries. Adds the a11y, JSX, React-hooks (`useExhaustiveDependencies` + custom hooks, `useHookAtTopLevel`), and security rules. |

All presets pin `lineEnding: lf` and target the Biome schema version in
`peerDependencies` — keep your installed Biome aligned so `$schema` versions
don't drift across repos (the problem this package exists to solve).

## Install

```sh
npm install --save-dev @hsp-direct-llc/biome-config @biomejs/biome
```

The package is published to GitHub Packages. Ensure your `.npmrc` maps the
`@hsp-direct-llc` scope to `https://npm.pkg.github.com` (same setup as
`@hsp-direct-llc/eslint-config`).

## Usage

Reference a preset from your project's `biome.json` via `extends`. Because the
value is a **package specifier** (no leading `.`, no `.json` suffix), Biome
resolves it from `node_modules`:

```jsonc
{
  "$schema": "https://biomejs.dev/schemas/2.5.4/schema.json",
  "extends": ["@hsp-direct-llc/biome-config/react"],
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
  "extends": ["@hsp-direct-llc/biome-config/node"],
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
  "extends": ["@hsp-direct-llc/biome-config/base"],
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
{ "root": true, "extends": ["@hsp-direct-llc/biome-config/react"] }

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
scripts/build.mjs     ← deep-merges base + delta → dist/{base,node,react}.json
```

- `npm run build` regenerates `dist/`.
- `npm test` builds and self-lints the repo.
- Edit rules in `src/` only — never hand-edit `dist/`.
- `dist/` is git-ignored and rebuilt on `prepack`, so it is always fresh in the
  published tarball.
