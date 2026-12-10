# Check that every preset loads in Biome, not only base

<!-- cspell:words Filenaming -->

**Status:** draft.

**Work item:** `2026-12-09-check-every-preset-loads`; no issue.

Terms used below: *the owner* is the repository's maintainer; *Session's call* marks a choice made by
the session that wrote this spec rather than by the owner; *probed* means tried by hand with Biome
2.5.4, the pinned version, while this spec was written.

## Intent

The package ships four Biome presets, `dist/base.json`, `dist/node.json`, `dist/react.json` and
`dist/vue.json`. `scripts/build.mjs` builds them by deep-merging `src/base.json` with
`src/<variant>.delta.json`. A consumer extends exactly one of them.

Today only `src/base.json` is ever loaded by Biome as a configuration: the repo's own `biome.json`
extends it. The delta files are linted only as plain JSON, and `dist/` is never loaded at all. So a
misspelled rule name in `src/react.delta.json` passes `npm test`, while every consumer of the react
preset gets a hard configuration error ("Found an unknown key") the moment Biome starts. The idea
came from a session looking for improvements to the project.

This work adds a check, run by `npm test`, that has Biome load every built preset as a
configuration, and fails with Biome's own message when one does not load, pointing also at the
source file to fix.

## Goals, non-goals and anti-goals

**Goals:**

- `npm test`, locally and in CI, fails when any preset a consumer can extend has a configuration
  error.
- The failure identifies the problem and, where it is in a source file, points at that file and line,
  since `dist/` is regenerated on every run and is never where the fix goes.
- One run reports every broken file, not only the first.

**Non-goals:**

- Checking how the presets behave on code (that a rule fires, or a style is enforced). The owner set
  the scope at configuration validity only.
- A "did you mean" suggestion for a misspelled rule. The owner called it nice to have, not required,
  and Biome's message already lists every valid key in the group, the right name among them.
- Proving the presets load under every Biome version the peer range `>=2.5 <3` allows. The check runs
  the Biome version pinned in `devDependencies`; testing the latest Biome is a separate queued item.
- The `linter.rules.recommended` deprecation warning Biome 2.5 prints for these presets. It is not an
  error, and changing the presets is a separate concern.

**Anti-goals,** failures even if it technically works:

- A preset declared to have a configuration error when it has none, for example because Biome found
  a lint or format problem in the test file (REPORT-1 words each problem so it never claims that).
- A check that passes because Biome skipped the test file or never loaded the preset.
- Noise on a passing run: Biome's output, including the deprecation note, printed when nothing failed.

## Requirements

### What is checked

- **LOAD-1** The check has Biome load, one at a time, the file each `package.json` `exports` entry
  points at (today `dist/base.json`, `dist/node.json`, `dist/react.json` and `dist/vue.json`). These
  loads alone decide whether the check passes. An entry's preset name is its key without the leading
  `./` (`./react` is `react`). Every export is a preset today; if one that is not is ever added, it is
  left out through a `NON_PRESET_EXPORTS` list kept like the one in `scripts/check-docs.mjs` (empty
  today). *Session's call:* a second short list rather than a shared module, for one empty list.
- **LOAD-2** Each load runs `biome check --config-path <file> <fixture>` against one committed fixture
  file, and a load passes only when Biome exits 0. Biome is the repo's own, run as
  `node node_modules/@biomejs/biome/bin/biome` (Node's own executable, `process.execPath`, with
  Biome's JavaScript entry point), so the script itself needs no shell on any platform (probed: it
  runs, and exits 1 on a bad configuration; the launcher's own `ldd --version` probe on Linux is
  Biome's concern). The child's environment drops `BIOME_BINARY`, which the launcher would otherwise
  use in place of the pinned Biome.
- **LOAD-3** The fixture is a committed TypeScript file outside `dist/` that every preset checks
  cleanly, today one line, `export const probe = 1;` (probed: exit 0 under all four built presets,
  with the file both in this repository and in an unrelated folder). Its file name is kebab-case, as
  `src/base.json`'s `useFilenamingConvention` requires. Its name or a comment says what it is for and
  that it must stay clean under every preset. The repo's own `biome check .` does not include it: the
  repo's `biome.json` lints only `src/**/*.json`, `scripts/**/*.mjs` and root `*.json` and `*.md`. A clean fixture is what lets a non-zero exit mean a real problem; if the fixture ever draws
  a lint or format error, Biome's printed message shows that, so it is not mistaken for a
  configuration error.
- **LOAD-4** When a built preset fails, the check then loads its sources the same way, each on its own:
  `src/base.json`, and `src/<name>.delta.json` when that file exists, `<name>` being the preset name
  from LOAD-1 (the base preset has no delta). Each source is loaded at most once per
  run, however many failing presets share it. A source that fails is a problem reported after the
  presets' problems: its one `biome-config:` line (REPORT-1) also says the source was loaded on its
  own and may fail for reasons that are not the preset's error. It is reported because its output
  points at the line in the file to edit (probed with Biome 2.5.4: a delta with a misspelled rule exits 1 with "Found an unknown key" at
  the delta's own file and line). A source load never decides the verdict: a delta is only part of a
  configuration and may rightly fail alone, for example a rule's `options` without the `level` that
  `src/base.json` supplies (probed: "The key `level` is missing"). *Session's call.*
- **LOAD-5** An `exports` entry whose file does not exist is a problem reported like the others, not a
  crash, and its sources are not loaded. Before any load, the check runs Biome once with `--version`;
  when that does not exit 0 (for example `node_modules`, or Biome's platform binary, missing), or
  Biome cannot be started at all, the check reports that one problem with Biome's output, loads
  nothing, and exits non-zero, so a missing or unusable Biome is never reported as every preset
  failing.

### What the failure says

- **REPORT-1** The check loads every file before it reports. Each failing preset, and each failing
  source, is one problem: the check prints it on its own `biome-config:` line naming the file and
  saying Biome did not pass with it, never that its configuration is broken, since the cause (a
  configuration error, or a fixture that stopped being clean) is in Biome's output. Below that line
  comes Biome's full output for the file (Biome's stdout, then its stderr; Biome writes configuration
  errors to stderr). Everything the check prints for a problem goes to stderr, as
  `scripts/check-docs.mjs` prints its problems with `console.error`, and the check then exits
  non-zero. Biome's output names the error, the file and the line, and lists the valid
  keys for an unknown key.
- **REPORT-2** On a run with no problem, the check prints only one `biome-config:` line saying every
  preset loads, and none of Biome's output. *Session's call.*

### Where it runs

- **RUN-1** The check is a new script, `scripts/check-presets.mjs`, and `npm test` runs it right after
  the build and before `scripts/check-docs.mjs`. CI's `test` job runs `npm test`, so no workflow
  changes. *Session's call.*
- **RUN-2** The script runs Biome as a child process without a shell, capturing its output, with
  every path (Biome's entry point, each configuration, the fixture) resolved from the repository
  root, found from the script's own location as `scripts/check-docs.mjs` finds it, and the root as
  the child's working directory, so it works from any current directory. Each Biome run has a
  timeout (one minute, far above the ~60 ms a load takes); a run that hits it is a problem like a
  failed load, so a hung Biome cannot stall `npm test` without a verdict. *Session's call.*
- **RUN-3** The README's layout listing names the new script and the fixture, and its `npm test` line
  says that it checks every preset loads.

## Alternatives considered

- **Load only the built presets.** Simpler, and it is what consumers get, but Biome then points only
  at a line in `dist/<name>.json`, a generated file the reader must not edit. The owner preferred
  pointing at the source when that is easy (LOAD-4).
- **Load the sources as the verdict, and skip a preset whose sources failed.** A correct delta can
  fail on its own (a rule's `options` without its `level`), so a preset that ships fine would be
  reported broken, and its real load skipped.
- **Load each built preset through `extends` from a wrapper `biome.json`,** the way a consumer does.
  Probed: Biome reports the same error either way, but through a wrapper it gives the error's line
  against the wrapper file, not the preset, and it needs one more file per run. Loading the preset
  directly with `--config-path` reads the same file with the same rules.
- **Find the bad key in the source by parsing Biome's message.** Works for an unknown key only, and
  ties the check to Biome's wording. Loading the source directly gets the right location for every
  kind of configuration error with no parsing.
- **Pipe the fixture in with `--stdin-file-path`, so no file is committed.** Probed: it exits 1 with
  "The contents aren't fixed" even on a good preset, so its exit code means nothing here.
- **`biome rage`.** Probed: it exits 0 on a broken configuration; only its text says "Loaded with
  errors".
- **Biome's JSON reporter.** Probed: on a configuration error it prints nothing on stdout, so it tells
  no more than the exit code.
- **Add the deltas to the repo's own `biome.json` `extends`.** Biome merges every `extends` entry into
  one configuration, so the react and vue deltas would apply to the repo itself, and it still would
  not load what ships in `dist/`.
- **A home-made "did you mean".** Extra code to maintain for a nice-to-have Biome's known-keys list
  already covers.

## Risks

- **The fixture stops being clean,** say a later preset adds a rule it breaks. Every preset that has
  the rule then fails, each problem worded as Biome not passing (REPORT-1), with Biome's lint or
  format message for the fixture, which says plainly what to fix (LOAD-3). *Session's call:* no
  separate check of the fixture, since only a preset's own rules can say whether it is clean.
- **Biome skips the fixture,** and exits non-zero with "no files were processed", making every preset
  look broken. The fixture is committed and `src/base.json` sets no `files` or `vcs` filters, so it is
  processed; if a preset ever ignores it, the failure says so. The check never passes
  `--no-errors-on-unmatched`, which would hide it.
- **A source load fails for a reason unrelated to the preset's error,** since a delta is only part of
  a configuration. Source output is shown only when its preset failed, labelled as loaded on its own,
  and never decides the verdict (LOAD-4).
- **`dist/` is stale or missing** when the script runs outside `npm test`. `npm test` builds first
  (RUN-1); a missing preset file is reported (LOAD-5).
- **Biome's binary is killed by a signal mid-run.** Biome's npm launcher then sets its exit code from
  the child's status, which is null after a signal, so it exits 0 and that load passes without being
  checked. Accepted by the owner as a known risk: it is very unlikely, and the next run catches it.
  Guarding it would mean Biome's JSON reporter, which Biome labels unstable, or matching Biome's
  printed wording.
- **Running time.** A passing run makes five Biome runs on a one-line file (the `--version` check and
  four presets), a failing one at most nine (adding `src/base.json` and three deltas); probed, one
  load takes about 60 ms.

## Left to the builder

- The fixture's path and file name, within LOAD-3.
- The exact wording of each `biome-config:` line and the passing line.
- Whether the script also gets its own `npm run` entry.
