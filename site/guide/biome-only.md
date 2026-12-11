# Biome without ESLint

The presets assume [`@dabay6/eslint-config`](https://github.com/dabay6/eslint-config) runs beside
them: ESLint sorts the imports and owns the rules that look at types and other files, so the presets
leave those off. If your project runs Biome alone, add the `biome-only` add-on and Biome takes some
of that on.

**If your project runs eslint-config, leave it out.** Both tools would sort your imports, in orders
that differ, and both would report the same unnecessary conditions. The add-on's import cycle rule is
one eslint-config does not have: to get only that, turn `noImportCycles` on as in
[Overriding a rule](./overriding-a-rule).

## Add it

List it **after** your preset:

```jsonc
{
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
  "extends": ["@dabay6/biome-config/react", "@dabay6/biome-config/biome-only"]
}
```

Later entries win. Listed before the preset, import sorting stays off with no warning, because the
preset turns it off again.

## What it turns on

| Setting | What it reports |
|---|---|
| `organizeImports` | Imports that are out of order. |
| `noImportCycles` | Files that import each other in a loop. |
| `noUnnecessaryConditions` | A condition whose type makes it always true or always false. |
| `useArraySortCompare` | `.sort()` or `.toSorted()` with no compare function, which puts 10 before 2. |

`biome check` and `biome ci` report all four. `biome check --write` sorts the imports. `biome lint`
reports the three rules, but not unsorted imports, since import sorting is not a lint rule.

## What it does not cover

It does not replace eslint-config. With Biome alone, nothing reports a promise you forgot to await or
handle, and you do not get eslint-config's own rules.

On a Vue project it leaves more out, because Biome reads only the `<script>` block of a `.vue` file:

- Nothing checks your templates.
- [The `vue` preset](./vue) turns off unused imports, unused variables and undeclared variables, which
  Biome reports wrongly there, so nothing reports those either.
- `noUnnecessaryConditions` reports a condition on a plain `let` that only the template changes. Make
  it a `ref`, which Vue needs to notice the change anyway.

## Turn part of it off

Later keys win, so turn off a rule you do not want after the `extends`, as in
[Overriding a rule](./overriding-a-rule):

```jsonc
{
  "extends": ["@dabay6/biome-config/react", "@dabay6/biome-config/biome-only"],
  "linter": {
    "rules": {
      "suspicious": {
        "noUnnecessaryConditions": "off"
      }
    }
  }
}
```

Import sorting is set somewhere else:

```jsonc
{
  "extends": ["@dabay6/biome-config/react", "@dabay6/biome-config/biome-only"],
  "assist": {
    "actions": {
      "source": {
        "organizeImports": "off"
      }
    }
  }
}
```

## Monorepos

Put the add-on in the root configuration. Packages that use `"extends": "//"` get it, also when you
run Biome from inside the package. See [Monorepos](./monorepos).

## "Found a nested root configuration"

With the add-on on, Biome reads your whole project, and stops if it finds another `biome.json` with
`"root": true`. Git worktrees kept inside the project are one way to have one. If git ignores the
folder, have Biome ignore it too:

```jsonc
{
  "extends": ["@dabay6/biome-config/react", "@dabay6/biome-config/biome-only"],
  "vcs": {
    "clientKind": "git",
    "enabled": true,
    "useIgnoreFile": true
  }
}
```
