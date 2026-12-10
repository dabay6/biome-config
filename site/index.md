---
layout: home

hero:
  name: '@dabay6/biome-config'
  text: Shared Biome presets
  tagline: One dependency that keeps formatting and lint rules the same across Node, TypeScript, React and Vue projects.
  image:
    src: /brand/hero.svg
    alt: The terrarium's mister misting an open jar
  actions:
    - theme: brand
      text: Get started
      link: /guide/
---

## Install

```sh
npm i -D @dabay6/biome-config @biomejs/biome
```

It works with Biome `>=2.5 <2.7`. If npm refuses with a peer dependency conflict (`ERESOLVE`), install a Biome in that
range: `npm i -D @dabay6/biome-config "@biomejs/biome@>=2.5 <2.7"`.

## Use

In your project's `biome.json`:

```jsonc
{
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
  "extends": ["@dabay6/biome-config/react"]
}
```
