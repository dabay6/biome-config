# Presets

| Preset | Extends | Use for |
|---|---|---|
| `base` | — | Formatter (JS + JSON) + the language-agnostic lint rules. The foundation for the other three; usable directly by library packages. |
| `node` | `base` | CLIs / node services. Adds `noDelete: off` and allows `console.log`. |
| `react` | `base` | React apps and component libraries. Adds the a11y, JSX, React-hooks (`useExhaustiveDependencies` + custom hooks, `useHookAtTopLevel`), and security rules. |
| `vue` | `base` | Vue 3 apps using `<script setup>` SFCs. See [the `vue` preset](./vue): it is a narrower preset than the others by necessity. |

All presets pin `lineEnding: lf`. Each preset's `$schema` names the Biome version the presets are built
against, and `peerDependencies` allows Biome `>=2.5 <3`. Keep your installed Biome aligned with the
presets' `$schema` version so `$schema` versions don't drift across repos (the problem this package
exists to solve).
