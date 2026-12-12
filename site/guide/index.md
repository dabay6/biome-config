# Getting started

`@dabay6/biome-config` ships [Biome](https://biomejs.dev) presets, so every dabay6 project formats and
lints the same way from one dependency. Biome owns formatting and the formatter-adjacent lint rules;
`@dabay6/eslint-config` owns the type-aware rules. Its
[Using Biome](https://dabay6.github.io/eslint-config/guide/biome) page covers running the two
together. If you run Biome alone, see [Biome without ESLint](./biome-only).

## Install

```sh
npm i -D @dabay6/biome-config @biomejs/biome
```

It works with Biome `>=2.5 <2.7`. If npm refuses with a peer dependency conflict (`ERESOLVE`), install
a Biome in that range: `npm i -D @dabay6/biome-config "@biomejs/biome@>=2.5 <2.7"`.

## Usage

Reference a preset from your project's `biome.json` via `extends`. Because the value is a **package
specifier** (no leading `.`, no `.json` suffix), Biome resolves it from `node_modules`:

```jsonc
{
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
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
