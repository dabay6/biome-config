# The `vue` preset, and what Biome can and cannot see

**Biome analyses only the `<script>` block of a `.vue` file. It does not parse the `<template>` block
at all.** That single fact shapes the whole preset, and it is why `vue` is not simply `react` with the
JSX rules swapped out:

- **There is no a11y coverage.** Every a11y rule in Biome works on JSX, so on a Vue SFC they see
  nothing. Accessibility in templates has to come from `eslint-plugin-vue`: this preset does not, and
  cannot, cover it. Do not read a clean Biome run as an a11y result on a Vue project.
- **`noUndeclaredVariables` is off.** `<script setup>` compiler macros (`defineProps`, `defineEmits`,
  `defineModel`, `defineExpose`, `withDefaults`) are never imported; the Vue compiler injects them.
  Biome sees undeclared globals and reports every one of them.
- **`noUnusedImports` is off.** A component imported in `<script setup>` is used by the `<template>`,
  which Biome cannot read, so every such import looks unused. Leaving this on would flag correct code
  in essentially every SFC.
- **`noUnusedVariables` is off**, for exactly the same reason, and it is the easier one to miss. A
  `const` declared in `<script setup>` purely to be rendered (a computed label, a formatted date, a
  filtered list) has no reference Biome can see, so it reads as dead code. One Vue project had 24 of
  these, every one genuinely used by its template.

  On a project that also runs ESLint, ESLint still enforces both rules on `.vue` files, through `eslint-plugin-vue`, which *does* parse
  the template and can tell a template-used binding from a dead one. Turning them off here removes
  the false positives without losing the check.

The last two are the reason a `vue` preset has to exist rather than pointing Vue projects at `base`:
without them, `base` reports false positives on any real SFC, and a config that cries wolf gets
switched off.

## Pair this with ESLint

`@dabay6/eslint-config`'s `vue` export runs `vue-eslint-parser` and `eslint-plugin-vue`, which do read
the template. Biome handles formatting and script-block correctness; ESLint handles the template and
the Vue-specific semantics. Neither covers a Vue codebase alone. See eslint-config's
[Using Biome](https://dabay6.github.io/eslint-config/guide/biome) page for running the two together.

If you run Biome alone anyway, [Biome without ESLint](./biome-only) says what you can turn on, and what
nothing then checks.
