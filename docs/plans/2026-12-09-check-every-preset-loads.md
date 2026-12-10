# Check that every preset loads in Biome: implementation plan

**Goal:** `npm test` fails, with Biome's own message and the source file to edit, whenever a preset the
package exports does not load in Biome.

**Architecture:** A new script, `scripts/check-presets.mjs`, runs after the build. It loads each built
preset in `dist/` with `biome check --config-path` against a committed one-line fixture. When a preset
fails, it also loads that preset's source files on their own, to point at the line to edit. It collects
every problem and prints them the way `scripts/check-docs.mjs` does. A `node:test` file proves it on
copies of the repository with a broken delta, a broken base, a missing export and a missing Biome.

**Spec:** docs/specs/2026-12-09-check-every-preset-loads-design.md

**Implements:** LOAD-1 to LOAD-5, REPORT-1, REPORT-2, RUN-1 to RUN-3

## Global constraints

- Biome is the repo's own, run as `process.execPath` with `node_modules/@biomejs/biome/bin/biome`, no
  shell, with `BIOME_BINARY` dropped from the child's environment (LOAD-2).
- A load passes only when Biome exits 0 (LOAD-2); only the built presets decide the verdict (LOAD-1).
- Each Biome run has a one-minute timeout (RUN-2).
- Every path resolves from the repository root, found from the script's own location; the root is the
  child's working directory (RUN-2).
- Problem lines start `biome-config:` and go to stderr; a passing run prints one `biome-config:` line
  and no Biome output (REPORT-1, REPORT-2).

## Decisions

- *Session's call:* the fixture is `scripts/fixtures/preset-probe.ts`, with a comment line saying what
  it is for. The repo's `biome.json` does not lint `.ts` files, so its own `biome check .` leaves it out
  (LOAD-3).
- *Session's call:* the check's own tests live in `scripts/check-presets.test.mjs`, run with Node's
  built-in `node:test`, so no test dependency is added. `npm test` runs them after the check, so CI
  runs them too. The spec does not ask for this; it is what makes LOAD-4 and LOAD-5 testable without a
  broken preset in the repository.
- *Session's call:* each test builds a scratch copy of the repository (`package.json`, `scripts/`,
  `src/`) in the system temp folder, links the real `node_modules` into it (a junction on Windows),
  breaks one thing, runs the build and the check there, and removes the copy.
- *Session's call:* the problem line for a source reads `Biome did not pass with src/<file>, loaded on
  its own: a source is only part of a preset, so this may not be the preset's error`. The missing-Biome
  line reads `Biome did not start, so no preset was loaded`. The passing line reads
  `biome-config: Biome loads every preset`.
- *Session's call:* a missing preset file's problem line suggests `npm run build`, since that is
  what writes `dist/`.

## Review focus

- **A preset that fails only through the merge**, with both sources passing alone. Rare, since a merge
  of valid parts is usually valid; the check still fails on the preset (its `dist/` load is the
  verdict), it just has no source output to show. Pinned by the design, not a test: LOAD-1's loads
  decide, and Task 1's broken-delta test asserts the preset's own line appears.
- **Biome killed by a signal** exits 0 through the launcher and passes unseen; accepted by the owner as
  a documented risk in the spec, so no test.
- **A hung Biome:** the timeout turns into a failed run through `spawnSync`'s `status: null`; no test
  waits a minute for it, so it rests on `runBiome` treating any status but 0 as failure, which the
  missing-Biome test exercises.

### Task 1: The preset check, its fixture and its tests

**Implements:** LOAD-1 to LOAD-5, REPORT-1, REPORT-2, RUN-1, RUN-2

**Test:** `node scripts/build.mjs && node --test scripts/check-presets.test.mjs`

**Files:**
- Create: `scripts/check-presets.test.mjs`
- Create: `scripts/fixtures/preset-probe.ts`
- Create: `scripts/check-presets.mjs`
- Modify: `package.json`

**Interfaces:**
- Consumes: `package.json` `exports`; `dist/*.json` from `scripts/build.mjs`; `src/base.json` and
  `src/*.delta.json`; Biome from `node_modules/@biomejs/biome/bin/biome`.
- Produces: `scripts/check-presets.mjs`, exit 0 with one `biome-config:` line when every preset loads,
  exit 1 with every problem on stderr otherwise; `npm test` running it after the build and its tests
  after the self-lint.

- [ ] **Step 1: Write the failing test**

```js path=scripts/check-presets.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const copies = [];

afterEach(() => {
  for (const copy of copies.splice(0)) {
    rmSync(copy, { force: true, recursive: true });
  }
});

/** A scratch copy of the repository, with the real node_modules linked in unless `biome` is false. */
const copyRepo = ({ biome = true } = {}) => {
  const copy = mkdtempSync(path.join(tmpdir(), 'check-presets-'));

  copies.push(copy);

  for (const entry of ['package.json', 'scripts', 'src']) {
    cpSync(path.join(root, entry), path.join(copy, entry), { recursive: true });
  }

  if (biome) {
    symlinkSync(path.join(root, 'node_modules'), path.join(copy, 'node_modules'), 'junction');
  }

  return copy;
};

/** Replace `from` with `to` in a file of the copy; the text must be there. */
const edit = (copy, relative, from, to) => {
  const file = path.join(copy, relative);
  const text = readFileSync(file, 'utf-8');

  assert.ok(text.includes(from), `${relative} holds ${from}`);
  writeFileSync(file, text.replace(from, to));
};

/** Run a script of the copy with Node, from an unrelated folder; its exit status and output. */
const run = (copy, script) => {
  const result = spawnSync(process.execPath, [path.join(copy, script)], { cwd: tmpdir(), encoding: 'utf-8' });

  return { status: result.status, stderr: result.stderr, stdout: result.stdout };
};

/** Build the copy's presets, then run its check. */
const check = (copy) => {
  assert.equal(run(copy, 'scripts/build.mjs').status, 0);

  return run(copy, 'scripts/check-presets.mjs');
};

/** How many times `pattern`, a global regular expression, matches `text`. */
const count = (text, pattern) => {
  return text.match(pattern)?.length ?? 0;
};

test('passes, printing one line, when every preset loads', () => {
  const result = check(copyRepo());

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'biome-config: Biome loads every preset\n');
  assert.equal(result.stderr, '');
});

test('fails on a misspelled rule in a delta, pointing at the delta', () => {
  const copy = copyRepo();

  edit(copy, 'src/react.delta.json', '"noChildrenProp"', '"noChildrenProps"');

  const result = check(copy);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /biome-config: Biome did not pass with dist[/\\]react\.json\n/);
  assert.match(result.stderr, /biome-config: Biome did not pass with src[/\\]react\.delta\.json, loaded on its own/);
  assert.match(result.stderr, /Found an unknown key `noChildrenProps`/);
  assert.doesNotMatch(result.stderr, /dist[/\\](base|node|vue)\.json/);
  assert.doesNotMatch(result.stderr, /src[/\\]base\.json/);
  assert.equal(result.stdout, '');
});

test('reports a broken base once, however many presets share it', () => {
  const copy = copyRepo();

  edit(copy, 'src/base.json', '"noUnusedImports"', '"noUnusedImported"');

  const result = check(copy);

  assert.equal(result.status, 1);
  assert.equal(count(result.stderr, /Biome did not pass with dist/g), 4);
  assert.equal(count(result.stderr, /Biome did not pass with src[/\\]base\.json/g), 1);
});

test('reports an export whose file does not exist, without crashing', () => {
  const copy = copyRepo();

  edit(
    copy,
    'package.json',
    '"./vue": "./dist/vue.json"',
    '"./vue": "./dist/vue.json",\n    "./extra": "./dist/extra.json"'
  );

  const result = check(copy);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /biome-config: dist[/\\]extra\.json, the `extra` export, does not exist/);
  assert.equal(count(result.stderr, /Biome did not pass with/g), 0);
});

test('reports one problem, and loads nothing, when Biome cannot start', () => {
  const copy = copyRepo({ biome: false });
  const result = check(copy);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /^biome-config: Biome did not start, so no preset was loaded\n/);
  assert.equal(count(result.stderr, /Biome did not pass with/g), 0);
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
node scripts/build.mjs && node --test scripts/check-presets.test.mjs
```

Expected: FAIL, every test, since `scripts/check-presets.mjs` does not exist yet.

- [ ] **Step 3: Write the fixture, the check, and wire it into `npm test`**

```ts path=scripts/fixtures/preset-probe.ts
// scripts/check-presets.mjs has Biome check this file under every preset: keep it clean under each.
export const probe = 1;
```

```js path=scripts/check-presets.mjs
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Check that Biome loads every preset the package exports, so a preset that would stop a consumer's
 * Biome with a configuration error fails `npm test` instead. Each built preset is loaded with
 * `biome check --config-path` against a fixture that is clean under every preset (LOAD-1 to LOAD-3).
 * When a preset fails, its sources are loaded on their own too, to point at the line to edit; they
 * never decide the verdict (LOAD-4). A missing preset file, or a Biome that cannot start, is reported
 * as one problem (LOAD-5).
 */

/** The repository root. */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Biome's JavaScript entry point, run with Node so no shell is needed (LOAD-2). */
const BIOME = path.join(root, 'node_modules/@biomejs/biome/bin/biome');

/** The file each preset checks; it must stay clean under every preset (LOAD-3). */
const FIXTURE = path.join(root, 'scripts/fixtures/preset-probe.ts');

/** `exports` keys, without `./`, that are not presets and so are not loaded; none today (LOAD-1). */
const NON_PRESET_EXPORTS = [];

/** The longest one Biome run may take, in milliseconds (RUN-2). */
const TIMEOUT_MS = 60_000;

/** What a source's problem line adds after its file name (LOAD-4). */
const SOURCE_NOTE = ", loaded on its own: a source is only part of a preset, so this may not be the preset's error";

/** The child's environment, without the variable that would run another Biome than the pinned one (LOAD-2). */
const { BIOME_BINARY: _replacedBiome, ...env } = process.env;

/** Every problem found, each a line and Biome's output, all printed before the script fails (REPORT-1). */
const problems = [];

/**
 * Run Biome with `args` from the root: whether it exited 0, and its stdout, stderr and any error
 * starting it, as one text. A timeout or a failed start leaves no exit status, so it does not pass.
 */
const runBiome = (args) => {
  const result = spawnSync(process.execPath, [BIOME, ...args], {
    cwd: root,
    encoding: 'utf-8',
    env,
    timeout: TIMEOUT_MS,
  });

  const output = [result.stdout, result.stderr, result.error?.message]
    .filter((part) => {
      return Boolean(part);
    })
    .join('\n')
    .trimEnd();

  return { output, passed: result.status === 0 };
};

/**
 * Load `relative` as Biome's configuration against the fixture, recording a problem when Biome does not
 * pass; `note` follows the file name in the problem's line. Whether Biome passed (LOAD-2, REPORT-1).
 */
const load = (relative, note = '') => {
  const { output, passed } = runBiome(['check', `--config-path=${path.join(root, relative)}`, FIXTURE]);

  if (!passed) {
    problems.push({ line: `Biome did not pass with ${relative}${note}`, output });
  }

  return passed;
};

/** Whether `relative` exists under the root. */
const exists = (relative) => {
  return existsSync(path.join(root, relative));
};

/** Biome's answer to `--version`, run before any load (LOAD-5). */
const version = runBiome(['--version']);

if (!version.passed) {
  console.error(`biome-config: Biome did not start, so no preset was loaded\n${version.output}`);
  process.exit(1);
}

/** The presets the package exports: each name, the `exports` key without `./`, and its file (LOAD-1). */
const presets = Object.entries(JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf-8')).exports)
  .map(([key, target]) => {
    return { file: path.normalize(target), name: key.replace(/^\.\//, '') };
  })
  .filter(({ name }) => {
    return !NON_PRESET_EXPORTS.includes(name);
  });

/** The names of the presets Biome did not pass, whose sources are loaded next (LOAD-4). */
const failed = [];

for (const preset of presets) {
  if (!exists(preset.file)) {
    problems.push({ line: `${preset.file}, the \`${preset.name}\` export, does not exist; run npm run build` });

    continue;
  }

  if (!load(preset.file)) {
    failed.push(preset.name);
  }
}

/** The sources of the failing presets, each once, however many presets share it (LOAD-4). */
const sources = new Set(
  failed.flatMap((name) => {
    return [path.normalize('src/base.json'), path.normalize(`src/${name}.delta.json`)];
  })
);

for (const source of sources) {
  if (exists(source)) {
    load(source, SOURCE_NOTE);
  }
}

if (problems.length > 0) {
  for (const { line, output } of problems) {
    console.error(`biome-config: ${line}`);

    if (output) {
      console.error(output);
    }
  }

  process.exit(1);
}

console.info('biome-config: Biome loads every preset');
```

```json edit path=package.json
<<<<<<< find
    "test": "node scripts/build.mjs && node scripts/check-docs.mjs && biome check ."
=======
    "test": "node scripts/build.mjs && node scripts/check-presets.mjs && node scripts/check-docs.mjs && biome check . && node --test scripts/check-presets.test.mjs"
>>>>>>> replace
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
node scripts/build.mjs && node --test scripts/check-presets.test.mjs
```

Expected: PASS, 5 tests.

```bash
npm test
```

Expected: exit 0, printing `biome-config: Biome loads every preset` after the build line.

- [ ] **Step 5: Commit**

```bash
git add scripts/check-presets.mjs scripts/check-presets.test.mjs scripts/fixtures/preset-probe.ts package.json
git commit -m "test: check that every preset loads in Biome"
```

Expected: one commit with the four files.

### Task 2: The README names the check

**Implements:** RUN-3

**Test:** `grep -q 'scripts/check-presets.mjs' README.md && grep -q 'every preset loads' README.md`

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: the script and fixture from Task 1.
- Produces: the README's layout listing and `npm test` line naming the check.

- [ ] **Step 1: Run the test to verify it fails**

```bash
grep -q 'scripts/check-presets.mjs' README.md && grep -q 'every preset loads' README.md
```

Expected: FAIL (exit 1), since the README does not name the check yet.

- [ ] **Step 2: Update the README**

````md edit path=README.md
<<<<<<< find
scripts/check-docs.mjs  ← checks the documentation site against the presets
```
=======
scripts/check-docs.mjs  ← checks the documentation site against the presets
scripts/check-presets.mjs  ← checks that Biome loads every built preset
scripts/fixtures/preset-probe.ts  ← the file each preset checks; keep it clean
```
>>>>>>> replace
<<<<<<< find
- `npm test` builds, checks the docs against the presets, and self-lints the repo.
=======
- `npm test` builds, checks that every preset loads in Biome, checks the docs
  against the presets, self-lints the repo, and runs the preset check's tests.
>>>>>>> replace
````

- [ ] **Step 3: Run the test to verify it passes**

```bash
grep -q 'scripts/check-presets.mjs' README.md && grep -q 'every preset loads' README.md
```

Expected: PASS (exit 0).

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: name the preset check in the readme"
```

Expected: one commit with the README.
