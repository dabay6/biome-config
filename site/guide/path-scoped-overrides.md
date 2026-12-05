# Path-scoped overrides

`overrides` are intentionally not shipped in the presets (they are path-specific). Add them locally,
for example relaxing rules in tests:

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
