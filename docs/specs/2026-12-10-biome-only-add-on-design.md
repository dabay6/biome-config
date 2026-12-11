# A Biome-only add-on, for projects that use this package without eslint-config

<!-- cspell:words worktree worktrees -->

**Status:** draft.

**Work item:** `2026-12-09-biome-only-presets`; no issue.

Terms used below:

- *The owner* is the repository's maintainer. *Session's call* marks a choice made by the session
  that wrote this spec rather than by the owner.
- A *preset* is one of the four complete Biome configurations the package exports: `base`, `node`,
  `react` and `vue`. A project lists one in the `extends` of its `biome.json`.
- The *add-on* is what this work adds: a small Biome configuration that a project lists after its
  preset. It is not complete on its own.
- A *stack* is a preset followed by the add-on, as in
  `"extends": ["@dabay6/biome-config/react", "@dabay6/biome-config/biome-only"]`.
- *Probed* means tried by hand while this spec was written, with Biome 2.5.0 and 2.6.10, the oldest
  version `package.json` allows and the pinned one. Both gave the same result
  unless said otherwise.

## Intent

Every preset assumes that `@dabay6/eslint-config`, the companion package, runs beside it. ESLint sorts
the imports, so `src/base.json` turns Biome's import sorting off, and ESLint owns the rules that need
to know about types or other files. A project that runs Biome alone therefore gets neither, and
nothing tells it so.

The owner wants to be able to run Biome alone, chiefly because it is much faster than ESLint. The
package is also public now, so people who have never heard of eslint-config can find it on npm.

This work adds one export, `@dabay6/biome-config/biome-only`, that a project without ESLint lists
after its preset to get those checks from Biome.

## Goals, non-goals and anti-goals

**Goals:**

- A project without ESLint gets import sorting, and the three rules of ADDON-2, by adding one line to
  its `biome.json`.
- The docs tell a reader whether the add-on is for them.
- The project's own checks fail if the add-on stops working on any preset, or on the oldest or the
  pinned Biome.

**Non-goals:**

- Matching everything eslint-config checks, or turning on every stable Biome rule that looks at types
  or other files. The owner chose the three in ADDON-2, and left out `noUndeclaredDependencies`, which often needs
  exceptions in monorepos and test files. Also stable on both versions, and left out:
  `noUnresolvedImports` and `noPrivateImports`,
  whose settings suit some projects and not others, or repeat what TypeScript reports, and
  `noDeprecatedImports`.
- Biome's nursery rules, such as `noFloatingPromises`. A nursery rule can change in a Biome patch
  release, which reaches projects untested; one can join the add-on when it becomes stable.
- Biome plugins (custom rules written in GritQL), which are a separate queued item.
- Dividing rules better between Biome and ESLint when both run, which is separate work.

**Anti-goals,** failures even if it technically works:

- Any change for a project that does not add the add-on.
- Two linters reporting the same problem to an eslint-config user because the docs suggested the
  add-on to them.
- A check that passes while the add-on does nothing.

## Requirements

### The add-on

- **ADDON-1** The package exports `./biome-only`, a file in `dist/` (the only folder published), so
  that a project can list `@dabay6/biome-config/biome-only` in `extends`.
- **ADDON-2** The add-on turns on exactly four things, the three rules at level `error`, and sets
  nothing else:
  - `assist.actions.source.organizeImports`, Biome's import sorting;
  - `linter.rules.suspicious.noUnnecessaryConditions`, which reports a condition whose type makes it
    always true or always false;
  - `linter.rules.suspicious.noImportCycles`, which reports files that import each other in a loop;
  - `linter.rules.suspicious.useArraySortCompare`, which reports `.sort()` and `.toSorted()` with no
    compare function, which put 10 before 2.

  All three rules are stable, and in the `suspicious` group, on both versions (probed). *Session's call:*
  the level `error`, which is what the presets use for nearly every rule.
- **ADDON-3** The add-on's source is `src/biome-only.json`. `scripts/build.mjs` writes it to `dist/`
  without its `$schema`, as it does for `src/base.json`. Biome does not resolve an `extends` inside
  an extended file, so the add-on has none. *Session's call.*
- **ADDON-4** The four built presets are unchanged, and the change ships as a minor release (a `feat`
  commit).

### The checks

- **CHECK-1** `scripts/check-presets.mjs` and `scripts/check-docs.mjs` stop treating `biome-only` as a
  preset, through the `NON_PRESET_EXPORTS` list each already has. Before any stack, the presets check
  loads the add-on alone, finding its file through `package.json`'s `./biome-only` export. A missing
  export is one problem. A missing file is one problem, reported as a missing preset file is. A file
  that does not pass is one problem too, after which `src/biome-only.json` is loaded on its own, as a
  failing preset's sources are, to point at the line to edit. Either way nothing is stacked.
- **CHECK-2** `scripts/check-presets.mjs` runs Biome on the add-on stacked on each preset the package
  exports, naming by path the built files the exports point at, and reports a problem for each stack that:
  - does not pass on the clean fixture, `scripts/fixtures/preset-probe.ts`, the way a preset must; or
  - does not report all four parts of ADDON-2, as errors, on fixtures written to break each of them.

  The clean fixture proves a stack draws no configuration notice; the broken ones prove it works. A
  preset whose file is missing or that fails its own load is not stacked, so one mistake in `src/base.json` is not reported
  again for every stack. *Session's call.*
- **CHECK-3** The same check confirms that each preset alone reports none of the four on those
  fixtures, so that what CHECK-2 sees is the add-on's doing. It also fails when a preset, or a newer
  Biome's recommended rules, turns one of the four on, so that a person decides whether the add-on
  still needs it. *Session's call.*
- **CHECK-4** The stack check gives the right verdict in a plain checkout, in a checkout with
  worktrees inside it, as the owner's has in the git-ignored `.worktrees/`, and in the scratch
  copies that `scripts/check-presets.test.mjs` runs the check in, which have no `.git` or
  `.gitignore`. Nothing it creates is left behind or put in `dist/`, which is published whole. Two
  behaviors of Biome make this harder than loading a preset (both probed):
  - when the configuration is outside the folder Biome runs from, Biome silently skips the rules,
    while still sorting imports;
  - with the rules on, Biome reads the whole project, and stops with "Found a nested root
    configuration" at any other `biome.json` with `"root": true`, such as a worktree's. Running
    Biome from a temporary folder holding the configuration and the fixtures avoids it; so does
    `vcs.useIgnoreFile` in the configuration, where there is a `.gitignore`.
- **CHECK-5** The stacks are checked by `npm test` and, with no workflow change, by CI's `floor` job,
  which runs `scripts/check-presets.mjs` on the oldest Biome allowed.
- **CHECK-6** `scripts/check-presets.test.mjs` gains tests that the check fails when each of the
  four settings in turn is off in the add-on, when the add-on's export or file is missing, when the
  add-on holds an unknown rule, and when a preset turns one of the four on.
- **CHECK-7** `scripts/check-docs.mjs` checks `src/biome-only.json` for a versioned schema URL, as it
  does `src/base.json`.

### The docs

- **DOCS-1** A new guide page, `site/guide/biome-only.md`, is listed in the site's sidebar after the
  `vue` preset's page. *Session's call:* a page of its own rather than a section of the Presets page.
  It says:
  - who it is for: projects that do not run ESLint. A project with eslint-config leaves it out: both
    tools would sort the imports, in orders that differ (eslint-config's React configuration puts
    React first), and would report the same unnecessary conditions twice (its TypeScript
    configuration sets `@typescript-eslint/no-unnecessary-condition`). It has no rule for import
    cycles, so a project that wants that one sets it itself;
  - that it does not replace eslint-config: naming what a Biome-only project still has no check for,
    chiefly promises nobody awaits or handles, and the companion's custom rules;
  - how to add it, with an example, and that it goes after the preset. Listed before, import sorting
    stays off with no warning, because the preset turns it off again;
  - what it turns on, and that `biome check` and `biome ci` report all of it and
    `biome check --write` sorts the imports, but `biome lint` does not report unsorted imports
    (probed);
  - how to turn one part off, with an example for a rule and one for import sorting, which is not set
    under `linter.rules`, and a link to the existing page `site/guide/overriding-a-rule.md`;
  - that in a monorepo it goes in the root configuration's `extends`, and packages that use
    `"extends": "//"` get it, also when Biome runs from inside the package (probed);
  - that a project with git-ignored folders holding their own root `biome.json`, such as worktrees,
    needs `vcs.enabled`, `vcs.clientKind` and `vcs.useIgnoreFile` set, or Biome stops with "Found a
    nested root configuration";
  - that a Vue project without ESLint has nothing checking its templates, since Biome reads only the
    `<script>` block, nor unused imports and variables and undeclared variables, which the `vue`
    preset turns off because Biome reports them wrongly there; and that `noUnnecessaryConditions`
    works on `.vue` files but reports a condition on a plain `let` that only the template changes
    (probed), where a `ref` is what Vue needs anyway.
- **DOCS-2** `site/guide/presets.md`, `site/guide/index.md`, `site/guide/vue.md` and `README.md` each
  gain a sentence linking to that page. On the last three it goes beside the text that says ESLint
  owns some of the rules. `site/guide/vue.md` also says its claims that ESLint still makes a check,
  and that neither tool is enough alone, are about a project that runs both. The README's layout
  listing names `src/biome-only.json` and any new fixtures.

## Alternatives considered

- **A second set of four presets,** such as `react-biome-only`. It needs no ordering rule, but doubles
  what the package exports and checks to carry the same four settings.
- **A configuration function,** as eslint-config has, with options to turn parts on. The owner's first
  preference, but Biome reads only `biome.json` and `biome.jsonc`, so it is not possible (probed: a
  `biome.config.js` was ignored).
- **Two add-ons, one for import sorting and one for the rules.** The rules would then be offered to
  eslint-config users too, who already get `noUnnecessaryConditions`'s check from ESLint. With only
  Biome-only projects as the audience, two exports have no second reader.
- **Turning these on in `src/base.json`.** It changes every current project in a minor release, and
  makes Biome and ESLint fight over imports.
- **Documenting the settings for a project to copy.** The smallest change, but each project would keep
  its own copy, and would not get a rule added to the add-on later.

## Risks

- **A project lists the add-on before its preset.** Import sorting stays off silently; the rules
  still work (probed). The package cannot see a project's `extends`, so only the docs guard against
  it (DOCS-1). The owner accepted this.
- **A project with eslint-config adds it anyway.** Nothing can stop it; the docs say what happens and
  who it is for (DOCS-1).
- **Biome moves or changes one of the rules.** The check runs on the pinned Biome and the oldest
  allowed one (CHECK-5), and every Biome bump goes through it.
- **The add-on stops Biome in a project with a nested root configuration,** because the rules
  make Biome read the whole project, where before only `biome check .` did. The error names the file,
  and the docs say how to avoid it (DOCS-1).
- **A rule reports something that is fine.** `noUnnecessaryConditions` believes the types: without
  TypeScript's `noUncheckedIndexedAccess`, it reports `map.key ?? 'none'` on a
  `Record<string, string>` as unnecessary (probed). `useArraySortCompare` reports a sort
  of plain strings, which is usually fine; the owner accepted that. A project can turn either rule
  off (DOCS-1).
- **It slows Biome down,** when speed is the reason to use it. Measured on a generated project of
  3,000 files and 309,000 lines, each file importing up to five others, with no dependencies to
  read, on Biome 2.6.10: linting went from about 0.48 s to 0.72 s. On a real project of 329 files
  with its dependencies installed, it went from about 0.10 s to 0.12 s. *Session's call:* acceptable, with
  no warning in the docs.
- **A rule added to the add-on later breaks a project's CI.** Adding one ships
  as a minor release, whose release notes name it. *Session's call.*

## Left to the builder

- The fixtures' names and layout, within CHECK-2 and CHECK-3. On Biome 2.5.0
  `useArraySortCompare` reports only an array whose type is written out, such as `number[]`, so its
  fixture writes it (probed). TypeScript files are enough: all four
  parts also work on `.vue` files (probed). They sit under `scripts/fixtures/`,
  which the repository's own `biome check .` does not include for `.ts` files.
- Where a stack's configuration lives, within CHECK-4, and whether it is committed or generated.
- The wording of each problem and passing line, and of the docs.
