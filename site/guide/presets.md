# Presets

| Preset | Extends | Use for |
|---|---|---|
| `base` | — | Formatter (JS + JSON) + the language-agnostic lint rules. The foundation for the other three; usable directly by library packages. |
| `node` | `base` | CLIs / node services. Adds `noDelete: off` and allows `console.log`. |
| `react` | `base` | React apps and component libraries. Adds the a11y, JSX, React-hooks (`useExhaustiveDependencies` + custom hooks, `useHookAtTopLevel`), and security rules. |
| `vue` | `base` | Vue 3 apps using `<script setup>` SFCs. See [the `vue` preset](./vue): it is a narrower preset than the others by necessity. |

All presets pin `lineEnding: lf`.

If your project does not run ESLint, add the `biome-only` add-on after your preset: see
[Biome without ESLint](./biome-only).

They work with Biome `>=2.5 <2.7`. A new Biome minor is added to that range once the presets have been
tested with it.
