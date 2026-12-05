# Getting started

`@dabay6/biome-config` ships [Biome](https://biomejs.dev) presets, so every dabay6 project formats and
lints the same way from one dependency. Biome owns formatting and the formatter-adjacent lint rules;
`@dabay6/eslint-config` owns the type-aware rules. Its
[Using Biome](https://dabay6.github.io/eslint-config/guide/biome) page covers running the two
together.

## Install

```sh
npm i -D @dabay6/biome-config @biomejs/biome
```

## Usage

Reference a preset from your project's `biome.json` via `extends`. Because the value is a **package
specifier** (no leading `.`, no `.json` suffix), Biome resolves it from `node_modules`:

```jsonc
{
  "$schema": "https://biomejs.dev/schemas/2.5.4/schema.json",
  "extends": ["@dabay6/biome-config/react"],
  "files": {
    "includes": ["src/**/*.ts", "src/**/*.tsx"]
  }
}
```

Keep repo-specific settings **local**: `extends` only carries formatter options and rules. Things like
`files.includes`, `root`, and `vcs` belong in your own `biome.json`.

Next, pick a preset from [Presets](./presets), or adjust one with
[Overriding a rule](./overriding-a-rule).
