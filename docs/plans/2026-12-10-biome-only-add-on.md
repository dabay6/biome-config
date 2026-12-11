# The Biome-only add-on: implementation plan

<!-- cspell:words worktree worktrees -->

**Goal:** a project that runs Biome without ESLint gets import sorting and three more rules by listing
`@dabay6/biome-config/biome-only` after its preset.

**Architecture:** The add-on is one small file, `src/biome-only.json`, which `scripts/build.mjs` copies to
`dist/` without its `$schema`. `scripts/check-presets.mjs` proves it works on every preset by running Biome
in a temporary folder, with the preset and the add-on, on files that break each part of it. A new guide page
explains who it is for.

**Spec:** docs/specs/2026-12-10-biome-only-add-on-design.md

**Implements:** ADDON-1 to ADDON-4, CHECK-1 to CHECK-7, DOCS-1, DOCS-2

## Global constraints

- The add-on sets exactly `organizeImports` to `on`, and `noImportCycles`, `noUnnecessaryConditions` and
  `useArraySortCompare`, all in `suspicious`, to `error` (ADDON-2).
- The four built presets do not change, and Task 1 is a `feat` commit, so it ships as a minor release
  (ADDON-4).
- Everything holds on Biome 2.5.0, the oldest allowed, and 2.6.10, the pinned one (CHECK-5).
- The stack check leaves nothing behind, puts nothing in `dist/`, and works beside a worktree (CHECK-4).

## Decisions

All are the session's calls.

- The stack check runs Biome in a temporary folder holding copies of the fixtures and a generated
  `biome.json` that extends the built files by path. Biome's project scan follows where the configuration
  it starts from sits, so a worktree in the checkout is never read. It was tried with a nested root
  configuration on both Biome versions.
- The add-on alone is checked the same way. Loading `dist/biome-only.json` with `--config-path`, as a preset
  is loaded, stops at a worktree's configuration on both versions.
- When the add-on fails, its source is loaded with the existing `load`, to point at the line to edit. In
  a checkout with a worktree, and only when the source itself is fine, that second output is the
  worktree's error instead. It never decides the verdict.
- "As an error" is checked by running Biome with `--diagnostic-level=error`, which hides warnings, since
  Biome's normal output does not print a rule's level.
- The passing line stays `biome-config: Biome loads every preset`.
- `site/guide/biome-only.md` is titled "Biome without ESLint".
- "worktree" and "worktrees" go in the project's spelling dictionary.

## Review focus

- **A preset whose own configuration breaks** must not add a problem for its stack. Pinned by the existing
  tests on a misspelled delta and a broken base, which count the problem lines and still pass unchanged.
- **A check that passes because Biome never ran.** The stack half of the check is positive: it needs all
  four reports, so a Biome that fails or skips the files fails it. Pinned by the four tests that turn one
  part off.
- **The oldest Biome.** On 2.5.0 `useArraySortCompare` reports only an array whose type is written out, so
  `array-sort.ts` writes it. No test runs 2.5.0; CI's `floor` job runs the check on it, and the check was
  run on it by hand while this plan was written.

### Task 1: The add-on and its checks

**Implements:** ADDON-1 to ADDON-4, CHECK-1 to CHECK-7

**Test:** `node scripts/build.mjs && node --test scripts/check-presets.test.mjs scripts/check-docs.test.mjs`

**Files:**
- Modify: `scripts/check-presets.test.mjs`, `scripts/check-docs.test.mjs`
- Create: `src/biome-only.json`, `scripts/fixtures/biome-only/` with five files
- Modify: `package.json`, `scripts/build.mjs`, `scripts/check-presets.mjs`, `scripts/check-docs.mjs`,
  `.cspell/dabay6.txt`

**Interfaces:**
- Consumes: `package.json` `exports`, the built presets in `dist/`, and `runBiome`, `load`, `problems`,
  `DIAGNOSTIC` and `SOURCE_NOTE` in `scripts/check-presets.mjs`.
- Produces: the `./biome-only` export, pointing at `dist/biome-only.json`; `scripts/check-presets.mjs`
  failing when the add-on does not work on a preset.

- [ ] **Step 1: Write the failing tests**

```js edit path=scripts/check-presets.test.mjs
<<<<<<< find
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
=======
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
>>>>>>> replace
<<<<<<< find
/** Run a script of the copy with Node, from an unrelated folder; its exit status and output. */
const run = (copy, script) => {
  const result = spawnSync(process.execPath, [path.join(copy, script)], { cwd: tmpdir(), encoding: 'utf-8' });
=======
/** Run a script of the copy with Node, from an unrelated folder; its exit status and output. */
const run = (copy, script, env = process.env) => {
  const result = spawnSync(process.execPath, [path.join(copy, script)], { cwd: tmpdir(), encoding: 'utf-8', env });
>>>>>>> replace
<<<<<<< find

/** Build the copy's presets, then run its check. */
const check = (copy) => {
  assert.equal(run(copy, 'scripts/build.mjs').status, 0);

  return run(copy, 'scripts/check-presets.mjs');
};
=======

/** Build the copy's presets, then run its check, with `env` as its environment. */
const check = (copy, env = process.env) => {
  assert.equal(run(copy, 'scripts/build.mjs').status, 0);

  return run(copy, 'scripts/check-presets.mjs', env);
};
>>>>>>> replace
<<<<<<< find

  for (const name of ['base', 'node', 'react', 'vue']) {
    const preset = JSON.parse(readFileSync(path.join(copy, `dist/${name}.json`), 'utf-8'));
=======

  for (const name of ['base', 'biome-only', 'node', 'react', 'vue']) {
    const preset = JSON.parse(readFileSync(path.join(copy, `dist/${name}.json`), 'utf-8'));
>>>>>>> replace
<<<<<<< find
  assert.match(result.stderr, /^biome-config: Biome did not start, so no preset was loaded\n/);
  assert.equal(count(result.stderr, /Biome did not pass with/g), 0);
});
=======
  assert.match(result.stderr, /^biome-config: Biome did not start, so no preset was loaded\n/);
  assert.equal(count(result.stderr, /Biome did not pass with/g), 0);
});

/** A part of the add-on: what Biome calls it, and its setting in src/biome-only.json. */
const parts = [
  { name: 'assist/source/organizeImports', setting: '"organizeImports": "on"' },
  { name: 'lint/suspicious/noImportCycles', setting: '"noImportCycles": "error"' },
  { name: 'lint/suspicious/noUnnecessaryConditions', setting: '"noUnnecessaryConditions": "error"' },
  { name: 'lint/suspicious/useArraySortCompare', setting: '"useArraySortCompare": "error"' },
];

/** The `setting` of a part with its value replaced by `value`. */
const withValue = (setting, value) => {
  return setting.replace(/"[a-z]+"$/, `"${value}"`);
};

for (const { name, setting } of parts) {
  test(`fails on every stack when the add-on leaves ${name} off`, () => {
    const copy = copyRepo();

    edit(copy, 'src/biome-only.json', setting, withValue(setting, 'off'));

    const result = check(copy);

    assert.equal(result.status, 1);

    for (const preset of ['base', 'node', 'react', 'vue']) {
      const line = `dist/${preset}.json and dist/biome-only.json together do not report, as an error, ${name}\n`;

      assert.ok(result.stderr.replaceAll('\\', '/').includes(line), result.stderr);
    }
  });
}

test('fails when the add-on reports a rule only as a warning', () => {
  const copy = copyRepo();

  edit(copy, 'src/biome-only.json', '"noImportCycles": "error"', '"noImportCycles": "warn"');

  const result = check(copy);

  assert.equal(result.status, 1);
  assert.equal(count(result.stderr, /do not report, as an error, lint\/suspicious\/noImportCycles\n/g), 4);
});

test('fails when a preset turns a part of the add-on on itself', () => {
  const copy = copyRepo();

  edit(copy, 'src/node.delta.json', '"suspicious": {', '"suspicious": { "noImportCycles": "error",');

  const result = check(copy);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /biome-config: dist[/\\]node\.json alone reports lint\/suspicious\/noImportCycles,/);
  assert.equal(count(result.stderr, /^biome-config: /gm), 1);
});

test('fails when the package does not export the add-on', () => {
  const copy = copyRepo();

  edit(copy, 'package.json', '    "./biome-only": "./dist/biome-only.json",\n', '');

  const result = check(copy);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /^biome-config: package\.json does not export the add-on, \.\/biome-only\n$/);
});

test("fails once when the add-on's file does not exist", () => {
  const copy = copyRepo();

  assert.equal(run(copy, 'scripts/build.mjs').status, 0);
  rmSync(path.join(copy, 'dist/biome-only.json'));

  const result = run(copy, 'scripts/check-presets.mjs');

  assert.equal(result.status, 1);
  assert.match(result.stderr, /^biome-config: dist[/\\]biome-only\.json, the `biome-only` export, does not exist/);
  assert.equal(count(result.stderr, /^biome-config: /gm), 1);
});

test('fails once on an unknown rule in the add-on, pointing at its source', () => {
  const copy = copyRepo();

  edit(copy, 'src/biome-only.json', '"noImportCycles"', '"noImportCycle"');

  const result = check(copy);

  assert.equal(result.status, 1);
  assert.equal(count(result.stderr, /^biome-config: /gm), 2);
  assert.match(result.stderr, /biome-config: Biome did not pass with dist[/\\]biome-only\.json\n/);
  assert.match(result.stderr, /biome-config: Biome did not pass with src[/\\]biome-only\.json, loaded on its own/);
  assert.match(result.stderr, /src[/\\]biome-only\.json:\d+:\d+ deserialize/);
});

test('passes beside a worktree, which has a root configuration of its own', () => {
  const copy = copyRepo();

  mkdirSync(path.join(copy, '.worktrees/other'), { recursive: true });
  writeFileSync(path.join(copy, '.worktrees/other/biome.json'), '{ "root": true }\n');

  const result = check(copy);

  assert.equal(result.status, 0, result.stderr);
});

test('leaves nothing behind', () => {
  const copy = copyRepo();
  const temp = path.join(copy, 'temp');

  mkdirSync(temp);

  const result = check(copy, { ...process.env, TEMP: temp, TMP: temp, TMPDIR: temp });

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readdirSync(temp), []);
  assert.deepEqual(readdirSync(path.join(copy, 'dist')).sort(), [
    'base.json',
    'biome-only.json',
    'node.json',
    'react.json',
    'vue.json',
  ]);
});
>>>>>>> replace
```

```js edit path=scripts/check-docs.test.mjs
<<<<<<< find

for (const file of ['README.md', 'site/guide/vue.md', 'src/base.json', 'biome.json']) {
  test(`fails on a versioned schema URL in ${file}`, () => {
=======

for (const file of ['README.md', 'site/guide/vue.md', 'src/base.json', 'src/biome-only.json', 'biome.json']) {
  test(`fails on a versioned schema URL in ${file}`, () => {
>>>>>>> replace
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
node scripts/build.mjs && node --test scripts/check-presets.test.mjs scripts/check-docs.test.mjs
```

Expected: FAIL: the tests of the add-on, since `src/biome-only.json` and its export do not exist yet.

- [ ] **Step 3: Write the add-on, its fixtures and its checks**

```json path=src/biome-only.json
{
  "$schema": "../node_modules/@biomejs/biome/configuration_schema.json",
  "assist": {
    "actions": {
      "source": {
        "organizeImports": "on"
      }
    }
  },
  "linter": {
    "rules": {
      "suspicious": {
        "noImportCycles": "error",
        "noUnnecessaryConditions": "error",
        "useArraySortCompare": "error"
      }
    }
  }
}
```

```ts path=scripts/fixtures/biome-only/always-true.ts
// noUnnecessaryConditions reports the condition: an object is never falsy.
const value = { name: 'probe' };

export const describe = (): string => {
  if (value) {
    return value.name;
  }

  return 'none';
};
```

```ts path=scripts/fixtures/biome-only/array-sort.ts
// useArraySortCompare reports the sort. Biome 2.5 needs the array's type written out to report it.
const numbers: number[] = [10, 2];

export const sorted = numbers.sort();
```

```ts path=scripts/fixtures/biome-only/cycle-a.ts
// noImportCycles reports this file and cycle-b.ts, which import each other.
import { second } from './cycle-b';

export const first = (): number => {
  return second() + 1;
};
```

```ts path=scripts/fixtures/biome-only/cycle-b.ts
// noImportCycles reports this file and cycle-a.ts, which import each other.
import { first } from './cycle-a';

export const second = (): number => {
  return first() + 1;
};
```

```ts path=scripts/fixtures/biome-only/unsorted-imports.ts
// Import sorting reports these imports, which are out of order.
import { sorted } from './array-sort';
import { describe } from './always-true';

export const probes = [describe, sorted];
```

```json edit path=package.json
<<<<<<< find
    "./base": "./dist/base.json",
    "./node": "./dist/node.json",
=======
    "./base": "./dist/base.json",
    "./biome-only": "./dist/biome-only.json",
    "./node": "./dist/node.json",
>>>>>>> replace
```

```js edit path=scripts/build.mjs
<<<<<<< find
 * the full config — Biome does not resolve a nested `extends` inside an extended
 * file, so each preset must be complete on its own.
 */
=======
 * the full config — Biome does not resolve a nested `extends` inside an extended
 * file, so each preset must be complete on its own. The `biome-only` add-on, which a consumer lists
 * after its preset, is built from `src/biome-only.json` as it stands (ADDON-3).
 */
>>>>>>> replace
<<<<<<< find
  return JSON.parse(readFileSync(path.join(root, relative), 'utf-8'));
};
=======
  return JSON.parse(readFileSync(path.join(root, relative), 'utf-8'));
};

/** Read a source without its `$schema`, a path that means nothing in a consumer's project (SCHEMA-2). */
const readSource = (relative) => {
  const { $schema: _editorSchema, ...config } = readJson(relative);

  return config;
};
>>>>>>> replace
<<<<<<< find

/** The base preset without `$schema`, a path that means nothing in a consumer's project (SCHEMA-2). */
const { $schema: _editorSchema, ...base } = readJson('src/base.json');
const nodeDelta = readJson('src/node.delta.json');
=======

const base = readSource('src/base.json');
const nodeDelta = readJson('src/node.delta.json');
>>>>>>> replace
<<<<<<< find
writePreset('base', base);
writePreset('node', deepMerge(base, nodeDelta));
=======
writePreset('base', base);
writePreset('biome-only', readSource('src/biome-only.json'));
writePreset('node', deepMerge(base, nodeDelta));
>>>>>>> replace
<<<<<<< find

console.info('biome-config: built dist/{base,node,react,vue}.json');
=======

console.info('biome-config: built dist/{base,biome-only,node,react,vue}.json');
>>>>>>> replace
```

```js edit path=scripts/check-presets.mjs
<<<<<<< find
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
=======
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
>>>>>>> replace
<<<<<<< find
 * as one problem (LOAD-5).
 */
=======
 * as one problem (LOAD-5).
 *
 * The `biome-only` add-on is checked too, stacked on each preset: every stack must be as clean as a
 * preset, and must report each part of the add-on on fixtures that break it, which the preset alone
 * must not (CHECK-1 to CHECK-3). Biome runs for it in a temporary folder that holds the fixtures,
 * since the add-on's rules make Biome read the whole folder it runs in, and stop at a worktree's own
 * root configuration (CHECK-4).
 */
>>>>>>> replace
<<<<<<< find

/** `exports` keys, without `./`, that are not presets and so are not loaded; none today (LOAD-1). */
const NON_PRESET_EXPORTS = [];
=======

/** `exports` keys, without `./`, that are not presets: the add-on, checked on its own (LOAD-1, CHECK-1). */
const NON_PRESET_EXPORTS = ['biome-only'];

/** The add-on's key in `exports` (ADDON-1). */
const ADD_ON_EXPORT = './biome-only';

/** The add-on's source, loaded on its own when the built add-on fails (CHECK-1). */
const ADD_ON_SOURCE = path.normalize('src/biome-only.json');

/** The folder of fixtures that break each part of the add-on (CHECK-2). */
const ADD_ON_FIXTURES = path.join(root, 'scripts/fixtures/biome-only');

/** What Biome calls each part of the add-on when it reports it (ADDON-2). */
const ADD_ON_PARTS = [
  'assist/source/organizeImports',
  'lint/suspicious/noImportCycles',
  'lint/suspicious/noUnnecessaryConditions',
  'lint/suspicious/useArraySortCompare',
];
>>>>>>> replace
<<<<<<< find
/**
 * Run Biome with `args` from the root: whether it exited 0, and its stdout, stderr and any error
 * starting it, as one text. A timeout or a failed start leaves no exit status, so it does not pass.
 */
const runBiome = (args) => {
  const result = spawnSync(process.execPath, [BIOME, ...args], {
    cwd: root,
    encoding: 'utf-8',
=======
/**
 * Run Biome with `args` from `cwd`, the root by default: whether it exited 0, and its stdout, stderr and any error
 * starting it, as one text. A timeout or a failed start leaves no exit status, so it does not pass.
 */
const runBiome = (args, cwd = root) => {
  const result = spawnSync(process.execPath, [BIOME, ...args], {
    cwd,
    encoding: 'utf-8',
>>>>>>> replace
<<<<<<< find

/** The presets the package exports: each name, the `exports` key without `./`, and its file (LOAD-1). */
const presets = Object.entries(JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf-8')).exports)
  .map(([key, target]) => {
=======

/** What the package exports: each key, such as `./react`, and the file it points at. */
const packageExports = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf-8')).exports;

/** The presets the package exports: each name, the `exports` key without `./`, and its file (LOAD-1). */
const presets = Object.entries(packageExports)
  .map(([key, target]) => {
>>>>>>> replace
<<<<<<< find

for (const preset of presets) {
=======

/** The files of the presets Biome passed, which the add-on is stacked on (CHECK-2). */
const passed = [];

for (const preset of presets) {
>>>>>>> replace
<<<<<<< find

  if (!load(preset.file)) {
    failed.push(preset.name);
=======

  if (load(preset.file)) {
    passed.push(preset.file);
  } else {
    failed.push(preset.name);
>>>>>>> replace
<<<<<<< find

if (problems.length > 0) {
=======

/**
 * Run `biome check` in `folder` on the files named by `fixtures`, with a configuration that extends
 * `files` in order, and any further `args`: what `runBiome` returns (CHECK-4).
 */
const checkWith = (folder, files, fixtures, args = []) => {
  const extended = files.map((file) => {
    return path.join(root, file);
  });

  writeFileSync(path.join(folder, 'biome.json'), JSON.stringify({ extends: extended, root: true }));

  return runBiome(['check', '--colors=off', ...args, ...fixtures], folder);
};

/**
 * Check the clean fixture in `folder` with `files`, as `load` does, recording a problem when Biome does
 * not pass or prints any diagnostic. Whether it passed (CHECK-1, CHECK-2).
 */
const checkClean = (folder, files) => {
  const result = checkWith(folder, files, ['preset-probe.ts']);
  const clean = result.passed && !DIAGNOSTIC.test(result.output);

  if (!clean) {
    problems.push({ line: `Biome did not pass with ${files.join(' and ')}`, output: result.output });
  }

  return clean;
};

/** The parts of the add-on that Biome's `output` reports (CHECK-2, CHECK-3). */
const reportedParts = (output) => {
  return ADD_ON_PARTS.filter((part) => {
    return output.includes(` ${part} `);
  });
};

/**
 * Check the preset in `preset` alone and with the add-on in `addOn` stacked on it, in `folder`,
 * recording each problem (CHECK-2, CHECK-3).
 */
const checkStack = (folder, preset, addOn) => {
  if (!checkClean(folder, [preset, addOn])) {
    return;
  }

  /** The stack's errors, without its warnings: the add-on's rules must fail a consumer's check. */
  const stacked = checkWith(folder, [preset, addOn], ['biome-only'], ['--diagnostic-level=error']);
  const reported = reportedParts(stacked.output);

  const missing = ADD_ON_PARTS.filter((part) => {
    return !reported.includes(part);
  });

  if (missing.length > 0) {
    const line = `${preset} and ${addOn} together do not report, as an error, ${missing.join(', ')}`;

    problems.push({ line, output: stacked.output });
  }

  const alone = checkWith(folder, [preset], ['biome-only']);
  const already = reportedParts(alone.output);

  if (already.length > 0) {
    const line = `${preset} alone reports ${already.join(', ')}, which ${addOn} is there to turn on`;

    problems.push({ line, output: alone.output });
  }
};

/** Load the add-on in `addOn` alone, then stacked on each preset that passed, in `folder` (CHECK-1, CHECK-2). */
const checkAddOn = (folder, addOn) => {
  cpSync(FIXTURE, path.join(folder, 'preset-probe.ts'));
  cpSync(ADD_ON_FIXTURES, path.join(folder, 'biome-only'), { recursive: true });

  if (!checkClean(folder, [addOn])) {
    load(ADD_ON_SOURCE, SOURCE_NOTE);

    return;
  }

  for (const preset of passed) {
    checkStack(folder, preset, addOn);
  }
};

/** The file the add-on's export points at, or nothing when the package does not export it (CHECK-1). */
const addOnTarget = packageExports[ADD_ON_EXPORT];

if (!addOnTarget) {
  problems.push({ line: `package.json does not export the add-on, ${ADD_ON_EXPORT}` });
} else if (exists(addOnTarget)) {
  const folder = mkdtempSync(path.join(tmpdir(), 'biome-only-'));

  try {
    checkAddOn(folder, path.normalize(addOnTarget));
  } finally {
    rmSync(folder, { force: true, recursive: true });
  }
} else {
  const line = `${path.normalize(addOnTarget)}, the \`biome-only\` export, does not exist; run npm run build`;

  problems.push({ line });
}

if (problems.length > 0) {
>>>>>>> replace
```

```js edit path=scripts/check-docs.mjs
<<<<<<< find

/** `exports` keys, without `./`, that are not presets and so have no row in the table; none today. */
const NON_PRESET_EXPORTS = [];
=======

/** `exports` keys, without `./`, that are not presets and so have no row in the table: the add-on. */
const NON_PRESET_EXPORTS = ['biome-only'];
>>>>>>> replace
<<<<<<< find
/** The files checked for schema URLs and ranges, each once (SCHEMA-3, DOCS-3). */
const files = new Set([...RANGE_PAGES, ...readGuidePages(), 'src/base.json', 'biome.json']);
=======
/** The files checked for schema URLs and ranges, each once (SCHEMA-3, DOCS-3). */
const files = new Set([...RANGE_PAGES, ...readGuidePages(), 'src/base.json', 'src/biome-only.json', 'biome.json']);
>>>>>>> replace
```

```text edit path=.cspell/dabay6.txt
<<<<<<< find
webawesome
=======
webawesome
worktree
worktrees
>>>>>>> replace
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
node scripts/build.mjs && node --test scripts/check-presets.test.mjs scripts/check-docs.test.mjs
```

Expected: PASS, 29 tests.

```bash
npm test
```

Expected: exit 0, printing `biome-config: Biome loads every preset` and
`biome-config: the docs match the presets`.

- [ ] **Step 5: Commit**

```bash
git add src scripts package.json .cspell/dabay6.txt
git commit -m "feat: add a biome-only add-on for projects without eslint"
```

Expected: one commit with the thirteen files.

### Task 2: The docs

**Implements:** DOCS-1, DOCS-2

**Test:** `for f in README.md site/.vitepress/config.mts site/guide/index.md site/guide/presets.md site/guide/vue.md; do grep -q 'biome-only' $f || exit 1; done; grep -q '@dabay6/biome-config/biome-only' site/guide/biome-only.md && node scripts/check-docs.mjs`

**Files:**
- Create: `site/guide/biome-only.md`
- Modify: `site/.vitepress/config.mts`, `site/guide/presets.md`, `site/guide/index.md`,
  `site/guide/vue.md`, `README.md`

**Interfaces:**
- Consumes: the `./biome-only` export and `src/biome-only.json` from Task 1.
- Produces: the guide page at `/guide/biome-only`, linked from the sidebar and four pages.

- [ ] **Step 1: Run the check to verify it fails**

Run the Test line's command.

Expected: FAIL (exit 1), since no page names the add-on yet.

- [ ] **Step 2: Write the guide page and link it**

````md path=site/guide/biome-only.md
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
````

```ts edit path=site/.vitepress/config.mts
<<<<<<< find
  { link: '/guide/vue', text: 'The vue preset' },
  { link: '/guide/overriding-a-rule', text: 'Overriding a rule' },
=======
  { link: '/guide/vue', text: 'The vue preset' },
  { link: '/guide/biome-only', text: 'Biome without ESLint' },
  { link: '/guide/overriding-a-rule', text: 'Overriding a rule' },
>>>>>>> replace
```

```md edit path=site/guide/presets.md
<<<<<<< find

They work with Biome `>=2.5 <2.7`. A new Biome minor is added to that range once the presets have been
=======

If your project does not run ESLint, add the `biome-only` add-on after your preset: see
[Biome without ESLint](./biome-only).

They work with Biome `>=2.5 <2.7`. A new Biome minor is added to that range once the presets have been
>>>>>>> replace
```

```md edit path=site/guide/index.md
<<<<<<< find
[Using Biome](https://dabay6.github.io/eslint-config/guide/biome) page covers running the two
together.
=======
[Using Biome](https://dabay6.github.io/eslint-config/guide/biome) page covers running the two
together. If you run Biome alone, see [Biome without ESLint](./biome-only).
>>>>>>> replace
```

```md edit path=site/guide/vue.md
<<<<<<< find

  ESLint still enforces both rules on `.vue` files, through `eslint-plugin-vue`, which *does* parse
  the template and can tell a template-used binding from a dead one. Turning them off here removes
=======

  On a project that also runs ESLint, ESLint still enforces both rules on `.vue` files, through `eslint-plugin-vue`, which *does* parse
  the template and can tell a template-used binding from a dead one. Turning them off here removes
>>>>>>> replace
<<<<<<< find
the template. Biome handles formatting and script-block correctness; ESLint handles the template and
the Vue-specific semantics. Neither is sufficient alone on a Vue codebase. See eslint-config's
[Using Biome](https://dabay6.github.io/eslint-config/guide/biome) page for running the two together.
=======
the template. Biome handles formatting and script-block correctness; ESLint handles the template and
the Vue-specific semantics. Neither covers a Vue codebase alone. See eslint-config's
[Using Biome](https://dabay6.github.io/eslint-config/guide/biome) page for running the two together.

If you run Biome alone anyway, [Biome without ESLint](./biome-only) says what you can turn on, and what
nothing then checks.
>>>>>>> replace
```

````md edit path=README.md
<<<<<<< find
Biome owns formatting plus the formatter-adjacent lint rules; ESLint owns the
type-aware rules and the dabay6 custom type-hygiene rules.
=======
Biome owns formatting plus the formatter-adjacent lint rules; ESLint owns the
type-aware rules and the dabay6 custom type-hygiene rules. For a project that
runs Biome without ESLint, there is a
[`biome-only` add-on](https://dabay6.github.io/biome-config/guide/biome-only).
>>>>>>> replace
<<<<<<< find
src/vue.delta.json      ← vue-only overrides
scripts/build.mjs       ← deep-merges base + delta → dist/{base,node,react,vue}.json
scripts/check-docs.mjs  ← checks the documentation site against the presets
scripts/check-presets.mjs  ← checks that Biome loads every built preset
scripts/fixtures/preset-probe.ts  ← the file each preset checks; keep it clean
```
=======
src/vue.delta.json      ← vue-only overrides
src/biome-only.json     ← the add-on for projects without ESLint
scripts/build.mjs       ← deep-merges base + delta → dist/{base,node,react,vue}.json,
                          and copies the add-on to dist/biome-only.json
scripts/check-docs.mjs  ← checks the documentation site against the presets
scripts/check-presets.mjs  ← checks that Biome loads every built preset,
                          and that the add-on works on each
scripts/fixtures/preset-probe.ts  ← the file each preset checks; keep it clean
scripts/fixtures/biome-only/  ← files that break each part of the add-on
```
>>>>>>> replace
````

- [ ] **Step 3: Run the check, and build the site**

Run the Test line's command.

Expected: PASS, printing `biome-config: the docs match the presets`.

```bash
(cd site && npm ci && npm run docs:build)
```

Expected: exit 0, ending `build complete`. The build fails on a link to a page that does not exist.

- [ ] **Step 4: Commit**

```bash
git add site README.md
git commit -m "docs: explain running biome without eslint"
```

Expected: one commit with the six files.
