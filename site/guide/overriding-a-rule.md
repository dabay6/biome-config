# Overriding a rule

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
