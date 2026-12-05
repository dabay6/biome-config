# Monorepos

Use one root config that extends a preset, and per-package configs that extend the root with
`"extends": "//"`:

```jsonc
// <repo-root>/biome.json
{ "root": true, "extends": ["@dabay6/biome-config/react"] }

// packages/<pkg>/biome.json
{ "root": false, "extends": "//", "formatter": { "includes": ["!dist/**/*"] } }
```
