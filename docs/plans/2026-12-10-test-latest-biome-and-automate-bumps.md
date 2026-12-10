# Test the presets against the latest Biome 2.x, and automate version bumps: implementation plan

<!-- cspell:words automerge renovatebot customType -->

**Goal:** Projects are held to the Biome versions this repository has tested, CI tests both ends of that
range, and Renovate proposes each move to a newer Biome.

**Architecture:** The range lives in `package.json`; `scripts/check-docs.mjs` holds the docs to it, and a new
`renovate.json` moves both. The preset check also fails on anything Biome prints, the presets move off the
deprecated setting that would trip it, and a new CI job runs it on the oldest Biome in the range.

**Spec:** docs/specs/2026-12-09-test-latest-biome-and-automate-bumps-design.md

**Implements:** RANGE-1 to RANGE-4, PRESET-1, FLOOR-1 to FLOOR-3, NOTICE-1, NOTICE-2, SCHEMA-1 to SCHEMA-3, DOCS-1 to DOCS-3, BUMP-1 to BUMP-3

## Global constraints

- The range is `>=2.5 <2.7`, always written `>=X.Y <X.Y` with one space (RANGE-1, DOCS-3).
- The pin is 2.6.10, still the latest Biome on 2026-12-10, when this plan was written (RANGE-2).
- The schema path is `./node_modules/@biomejs/biome/configuration_schema.json`, and
  `../node_modules/@biomejs/biome/configuration_schema.json` from `src/` (SCHEMA-1).
- The install command in the docs does not change (DOCS-1).
- Dated specs and plans in `docs/` are never checked or edited by a bump (SCHEMA-3, BUMP-2).
- Problem lines start `biome-config:` and go to stderr, as the two checks do today.

## Decisions

All are the session's calls.

- **The range moves in Task 1 and the pin in Task 2,** so each commit passes `npm test`: the docs and the
  range have to agree, and the pin needs the presets off the deprecated setting.
- **A new test file for the docs check,** `scripts/check-docs.test.mjs`. It has had no tests; three of its
  rules are new here. `npm test` now runs every `scripts/*.test.mjs`.
- **A run of five `━` at the end of a line counts as a heading.** Biome draws at least ten, and the preset
  check's passing output has none.
- **A test holds `renovate.json` to the docs:** its pattern must find the package's range, and nothing else,
  in the four pages that state it. Without it, a reworded line would leave Renovate editing nothing, unnoticed
  until a bump.
- **Security alerts are turned off in `renovate.json`.** Renovate can raise a fix for any dependency from
  them, and BUMP-1 says Biome and nothing else. GitHub still shows the alerts themselves.
- **The Biome updates are one Renovate group,** named `biome`, so they cannot split into two pull requests.
- **The floor job is named `floor`,** and reads the floor with a one-line Node expression in the workflow.

## Review focus

- **Renovate's behavior** is configured from its documentation and source, not run here. Task 4's test pins
  the pattern against the docs; the first bump pull request shows the rest, and `npm test` fails on it if the
  docs and the package disagree.
- **A range in another form,** such as `>=2.5 <3`, is not seen by the docs check's pattern. The four pages
  still have to state the package's own range, which Task 1's tests pin.
- **The floor job itself** runs only in CI. Task 3 gives its commands to try in a scratch copy first.
- **`node_modules` between steps:** Task 2 changes the pin, so its tests pass only after `npm ci`.

### Task 1: The range, the docs that state it, and local schemas

**Implements:** RANGE-1, RANGE-4, SCHEMA-1 to SCHEMA-3, DOCS-1 to DOCS-3

**Test:** `node --test scripts/check-docs.test.mjs scripts/check-presets.test.mjs`

**Files:**
- Create: `scripts/check-docs.test.mjs`
- Modify: `scripts/check-presets.test.mjs`, `scripts/check-docs.mjs`, `scripts/build.mjs`, `src/base.json`,
  `biome.json`, `package.json`, `package-lock.json`, `README.md`, `site/index.md`, `site/guide/index.md`,
  `site/guide/presets.md`, `.cspell/dabay6.txt`

**Interfaces:**
- Consumes: `package.json`'s `peerDependencies` and `exports`.
- Produces: `scripts/check-docs.mjs`, exit 1 when a page names a schema version or disagrees with the range;
  built presets with no `$schema`; `npm test` running every `scripts/*.test.mjs`.

- [ ] **Step 1: Write the failing tests**

```js path=scripts/check-docs.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const range = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf-8')).peerDependencies['@biomejs/biome'];

const copies = [];

afterEach(() => {
  for (const copy of copies.splice(0)) {
    rmSync(copy, { force: true, recursive: true });
  }
});

/** A scratch copy of what the docs check reads. */
const copyRepo = () => {
  const copy = mkdtempSync(path.join(tmpdir(), 'check-docs-'));

  copies.push(copy);

  for (const entry of ['package.json', 'biome.json', 'README.md', 'scripts', 'src', 'site/index.md', 'site/guide']) {
    cpSync(path.join(root, entry), path.join(copy, entry), { recursive: true });
  }

  return copy;
};

/** Rewrite a file of the copy with `change`, which must change it. */
const edit = (copy, relative, change) => {
  const file = path.join(copy, relative);
  const text = readFileSync(file, 'utf-8');
  const changed = change(text);

  assert.notEqual(changed, text, `${relative} changes`);
  writeFileSync(file, changed);
};

/** Run the copy's docs check; its exit status and output. */
const check = (copy) => {
  const result = spawnSync(process.execPath, [path.join(copy, 'scripts/check-docs.mjs')], { encoding: 'utf-8' });

  return { status: result.status, stderr: result.stderr, stdout: result.stdout };
};

test('passes, printing one line, when the docs match', () => {
  const result = check(copyRepo());

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'biome-config: the docs match the presets\n');
});

for (const file of ['README.md', 'site/guide/vue.md', 'src/base.json', 'biome.json']) {
  test(`fails on a versioned schema URL in ${file}`, () => {
    const copy = copyRepo();
    const url = 'https://biomejs.dev/schemas/2.6.10/schema.json';

    edit(copy, file, (text) => {
      return file.endsWith('.json') ? JSON.stringify({ ...JSON.parse(text), $schema: url }) : `${text}\n${url}\n`;
    });

    const result = check(copy);

    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(`biome-config: ${file}: names a Biome version in a schema URL`), result.stderr);
  });
}

for (const page of ['README.md', 'site/index.md', 'site/guide/index.md', 'site/guide/presets.md']) {
  test(`fails when ${page} does not state the range`, () => {
    const copy = copyRepo();

    edit(copy, page, (text) => {
      return text.replaceAll(range, 'any version');
    });

    const result = check(copy);

    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(`biome-config: ${page}: does not state the Biome range, ${range}`), result.stderr);
  });
}

test('fails on a page that states another range', () => {
  const copy = copyRepo();

  edit(copy, 'site/guide/vue.md', (text) => {
    return `${text}\nBiome \`>=1.0 <1.1\`.\n`;
  });

  const result = check(copy);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /biome-config: site\/guide\/vue\.md: states the Biome range >=1\.0 <1\.1,/);
});
```

```js edit path=scripts/check-presets.test.mjs
<<<<<<< find
test('fails on a misspelled rule in a delta, pointing at the delta', () => {
=======
test('builds presets that name no schema', () => {
  const copy = copyRepo();

  assert.equal(run(copy, 'scripts/build.mjs').status, 0);

  for (const name of ['base', 'node', 'react', 'vue']) {
    const preset = JSON.parse(readFileSync(path.join(copy, `dist/${name}.json`), 'utf-8'));

    assert.ok(!('$schema' in preset), `dist/${name}.json has no $schema`);
  }
});

test('fails on a misspelled rule in a delta, pointing at the delta', () => {
>>>>>>> replace
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
node --test scripts/check-docs.test.mjs scripts/check-presets.test.mjs
```

Expected: FAIL. The new docs-check tests and `builds presets that name no schema` fail.

- [ ] **Step 3: Write the code**

```js edit path=scripts/check-docs.mjs
<<<<<<< find
 * that exists (CHECK-1). Every Biome schema URL in the README and the site names the version
 * `src/base.json` carries, the one the shipped presets carry (CHECK-2).
 */
=======
 * that exists (CHECK-1). No page or configuration names a Biome version in a schema URL (SCHEMA-3), and
 * the pages state the Biome range `package.json` allows, and no other (DOCS-3).
 */
>>>>>>> replace
<<<<<<< find
/** A Biome schema URL, capturing its version. */
const SCHEMA_URL = /https:\/\/biomejs\.dev\/schemas\/([^/]+)\/schema\.json/g;

/** One Biome schema URL, capturing its version, for a single match. */
const SCHEMA_URL_ONE = new RegExp(SCHEMA_URL.source);
=======
/** How a versioned Biome schema URL starts (SCHEMA-3). */
const VERSIONED_SCHEMA = 'https://biomejs.dev/schemas/';

/** The pages that state the Biome range (DOCS-3). */
const RANGE_PAGES = ['README.md', 'site/index.md', 'site/guide/index.md', PRESETS_PAGE];

/** Text in the form of the Biome range; `renovate.json` finds the range by the same form (DOCS-3). */
const RANGE_FORM = />=\d+\.\d+ <\d+\.\d+/g;
>>>>>>> replace
<<<<<<< find
/**
 * The Biome version the shipped presets carry, from `src/base.json`'s `$schema`, or undefined when
 * it holds no Biome schema URL, which is recorded as a problem.
 */
const readShippedVersion = () => {
  const version = SCHEMA_URL_ONE.exec(String(JSON.parse(readText('src/base.json')).$schema))?.[1];

  if (version === undefined) {
    problems.push('src/base.json has no Biome schema URL in its $schema');
  }

  return version;
};

=======
>>>>>>> replace
<<<<<<< find
/** The Biome version the shipped presets carry. */
const shippedVersion = readShippedVersion();

/** The pages whose schema URLs must name the shipped version (CHECK-2). */
const pages = ['README.md', 'site/index.md', ...readGuidePages()];

if (shippedVersion !== undefined) {
  for (const page of pages) {
    if (!existsSync(path.join(root, page))) {
      problems.push(`${page} is missing`);

      continue;
    }

    for (const [, version] of readText(page).matchAll(SCHEMA_URL)) {
      if (version !== shippedVersion) {
        problems.push(`${page}: schema version ${version}, but src/base.json carries ${shippedVersion}`);
      }
    }
  }
}
=======
/** The Biome versions a project may use, as `package.json` states them. */
const biomeRange = JSON.parse(readText('package.json')).peerDependencies['@biomejs/biome'];

/** The files checked for schema URLs and ranges, each once (SCHEMA-3, DOCS-3). */
const files = new Set([...RANGE_PAGES, ...readGuidePages(), 'src/base.json', 'biome.json']);

for (const file of files) {
  if (!existsSync(path.join(root, file))) {
    problems.push(`${file} is missing`);

    continue;
  }

  /** The file's text. */
  const text = readText(file);

  if (text.includes(VERSIONED_SCHEMA)) {
    problems.push(`${file}: names a Biome version in a schema URL; use the schema in node_modules/@biomejs/biome`);
  }

  if (RANGE_PAGES.includes(file) && !text.includes(biomeRange)) {
    problems.push(`${file}: does not state the Biome range, ${biomeRange}`);
  }

  for (const [stated] of text.matchAll(RANGE_FORM)) {
    if (stated !== biomeRange) {
      problems.push(`${file}: states the Biome range ${stated}, but package.json allows ${biomeRange}`);
    }
  }
}
>>>>>>> replace
```

```js edit path=scripts/build.mjs
<<<<<<< find
const base = readJson('src/base.json');
=======
/** The base preset without `$schema`, a path that means nothing in a consumer's project (SCHEMA-2). */
const { $schema: _editorSchema, ...base } = readJson('src/base.json');
>>>>>>> replace
```

```json edit path=src/base.json
<<<<<<< find
  "$schema": "https://biomejs.dev/schemas/2.5.4/schema.json",
=======
  "$schema": "../node_modules/@biomejs/biome/configuration_schema.json",
>>>>>>> replace
```

```json edit path=biome.json
<<<<<<< find
  "$schema": "https://biomejs.dev/schemas/2.5.4/schema.json",
=======
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
>>>>>>> replace
```

```json edit path=package.json
<<<<<<< find
&& biome check . && node --test scripts/check-presets.test.mjs"
=======
&& biome check . && node --test scripts/*.test.mjs"
>>>>>>> replace
<<<<<<< find
    "@biomejs/biome": ">=2.5 <3"
=======
    "@biomejs/biome": ">=2.5 <2.7"
>>>>>>> replace
```

```json edit path=package-lock.json
<<<<<<< find
        "@biomejs/biome": ">=2.5 <3"
=======
        "@biomejs/biome": ">=2.5 <2.7"
>>>>>>> replace
```

````md edit path=README.md
<<<<<<< find
npm i -D @dabay6/biome-config @biomejs/biome
```
=======
npm i -D @dabay6/biome-config @biomejs/biome
```

It works with Biome `>=2.5 <2.7`. If npm refuses with a peer dependency conflict
(`ERESOLVE`), install a Biome in that range:
`npm i -D @dabay6/biome-config "@biomejs/biome@>=2.5 <2.7"`.
>>>>>>> replace
<<<<<<< find
  "$schema": "https://biomejs.dev/schemas/2.5.4/schema.json",
=======
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
>>>>>>> replace
<<<<<<< find
  against the presets, self-lints the repo, and runs the preset check's tests.
=======
  against the presets, self-lints the repo, and runs the checks' tests.
>>>>>>> replace
<<<<<<< find
- Edit rules in `src/` only — never hand-edit `dist/`.
=======
- Edit rules in `src/` only — never hand-edit `dist/`.
- The Biome versions a project may use are `peerDependencies` in `package.json`.
  Moving to a new Biome minor raises the upper bound to just above it and ships
  as a patch release. Raising the lower bound is a breaking change, so it ships
  as a major release.
>>>>>>> replace
````

````md edit path=site/index.md
<<<<<<< find
npm i -D @dabay6/biome-config @biomejs/biome
```
=======
npm i -D @dabay6/biome-config @biomejs/biome
```

It works with Biome `>=2.5 <2.7`. If npm refuses with a peer dependency conflict (`ERESOLVE`), install a Biome in that
range: `npm i -D @dabay6/biome-config "@biomejs/biome@>=2.5 <2.7"`.
>>>>>>> replace
<<<<<<< find
  "$schema": "https://biomejs.dev/schemas/2.5.4/schema.json",
=======
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
>>>>>>> replace
````

````md edit path=site/guide/index.md
<<<<<<< find
npm i -D @dabay6/biome-config @biomejs/biome
```
=======
npm i -D @dabay6/biome-config @biomejs/biome
```

It works with Biome `>=2.5 <2.7`. If npm refuses with a peer dependency conflict (`ERESOLVE`), install
a Biome in that range: `npm i -D @dabay6/biome-config "@biomejs/biome@>=2.5 <2.7"`.
>>>>>>> replace
<<<<<<< find
  "$schema": "https://biomejs.dev/schemas/2.5.4/schema.json",
=======
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
>>>>>>> replace
````

```md edit path=site/guide/presets.md
<<<<<<< find
All presets pin `lineEnding: lf`. Each preset's `$schema` names the Biome version the presets are built
against, and `peerDependencies` allows Biome `>=2.5 <3`. Keep your installed Biome aligned with the
presets' `$schema` version so `$schema` versions don't drift across repos (the problem this package
exists to solve).
=======
All presets pin `lineEnding: lf`.

They work with Biome `>=2.5 <2.7`. A new Biome minor is added to that range once the presets have been
tested with it.
>>>>>>> replace
```

Two words go in the dictionary: npm's error code, which the docs now name, and part of a Biome rule's name in
a file this task edits.

```text edit path=.cspell/dabay6.txt
<<<<<<< find
formatter
=======
eresolve
filenaming
formatter
>>>>>>> replace
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
node --test scripts/check-docs.test.mjs scripts/check-presets.test.mjs && npm test
```

Expected: PASS, 10 docs-check tests and 6 preset-check tests, then `npm test` exits 0.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: hold projects to the biome versions tested here"
```

Expected: one commit with the thirteen files.

### Task 2: Biome 2.6.10, and notices fail the preset check

**Implements:** RANGE-2, RANGE-3, PRESET-1, NOTICE-1, NOTICE-2

**Test:** `node --test scripts/check-presets.test.mjs`

**Files:**
- Modify: `scripts/check-presets.test.mjs`, `scripts/check-presets.mjs`, `src/base.json`, `biome.json`,
  `package.json`, `package-lock.json`

**Interfaces:**
- Consumes: Task 1's presets with no `$schema`, so a load draws no notice of its own.
- Produces: `scripts/check-presets.mjs` failing on any diagnostic Biome prints, whatever its exit code.

- [ ] **Step 1: Write the failing test**

```js edit path=scripts/check-presets.test.mjs
<<<<<<< find
test('reports a broken base once, however many presets share it', () => {
=======
test('fails on a notice, though Biome exits 0', () => {
  const copy = copyRepo();

  assert.equal(run(copy, 'scripts/build.mjs').status, 0);
  edit(copy, 'dist/react.json', '{', '{ "$schema": "https://biomejs.dev/schemas/2.5.0/schema.json",');

  const result = run(copy, 'scripts/check-presets.mjs');

  assert.equal(result.status, 1);
  assert.match(result.stderr, /biome-config: Biome did not pass with dist[/\\]react\.json\n/);
  assert.match(result.stderr, /schema version does not match/i);
  assert.equal(count(result.stderr, /Biome did not pass with/g), 1);
});

test('reports a broken base once, however many presets share it', () => {
>>>>>>> replace
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
node --test scripts/check-presets.test.mjs
```

Expected: FAIL. `fails on a notice, though Biome exits 0` gets exit status 0.

- [ ] **Step 3: Write the code**

```js edit path=scripts/check-presets.mjs
<<<<<<< find
 * `biome check --config-path` against a fixture that is clean under every preset (LOAD-1 to LOAD-3).
=======
 * `biome check --config-path` against a fixture that is clean under every preset (LOAD-1 to LOAD-3),
 * and must print no diagnostic, since Biome reports some configuration problems and exits 0 (NOTICE-1).
>>>>>>> replace
<<<<<<< find
/** What a source's problem line adds after its file name (LOAD-4). */
=======
/** The heading line of a Biome diagnostic, which ends in a run of `━` (NOTICE-1). */
const DIAGNOSTIC = /━{5,}\s*$/m;

/** What a source's problem line adds after its file name (LOAD-4). */
>>>>>>> replace
<<<<<<< find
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
=======
 * Load `relative` as Biome's configuration against the fixture, recording a problem when Biome does not
 * pass or prints any diagnostic; `note` follows the file name in the problem's line. Whether the load
 * passed (LOAD-2, NOTICE-1, REPORT-1).
 */
const load = (relative, note = '') => {
  const result = runBiome(['check', '--colors=off', `--config-path=${path.join(root, relative)}`, FIXTURE]);
  const passed = result.passed && !DIAGNOSTIC.test(result.output);

  if (!passed) {
    problems.push({ line: `Biome did not pass with ${relative}${note}`, output: result.output });
  }

  return passed;
};
>>>>>>> replace
```

```json edit path=src/base.json
<<<<<<< find
      "recommended": true,
=======
      "preset": "recommended",
>>>>>>> replace
```

```json edit path=biome.json
<<<<<<< find
"*.md", "!package-lock.json"]
=======
"*.md", "!CHANGELOG.md", "!package-lock.json"]
>>>>>>> replace
```

```json edit path=package.json
<<<<<<< find
    "@biomejs/biome": "2.5.4",
=======
    "@biomejs/biome": "2.6.10",
>>>>>>> replace
```

```json edit path=package-lock.json
<<<<<<< find
        "@biomejs/biome": "2.5.4",
=======
        "@biomejs/biome": "2.6.10",
>>>>>>> replace
<<<<<<< find
      "version": "2.5.4",
      "resolved": "https://registry.npmjs.org/@biomejs/biome/-/biome-2.5.4.tgz",
      "integrity": "sha512-xy5FNE5kQJKyK5MR1gJy6ztXYx4WBAbYGlK04lMEgmyPRWKybY9NFwiG9yo0XdzOU8Xvhj41u034J1ywfoWfMw==",
=======
      "version": "2.6.10",
      "resolved": "https://registry.npmjs.org/@biomejs/biome/-/biome-2.6.10.tgz",
      "integrity": "sha512-cpdkEmVimYKUOu9GtaDQs7HEPLknqyfBzlBONfkI05VGR7WkL0kTdQ9Fy/dl7S7Do8KDE3dxO7BJx4teWQRwoQ==",
>>>>>>> replace
<<<<<<< find
        "@biomejs/cli-darwin-arm64": "2.5.4",
        "@biomejs/cli-darwin-x64": "2.5.4",
        "@biomejs/cli-linux-arm64": "2.5.4",
        "@biomejs/cli-linux-arm64-musl": "2.5.4",
        "@biomejs/cli-linux-x64": "2.5.4",
        "@biomejs/cli-linux-x64-musl": "2.5.4",
        "@biomejs/cli-win32-arm64": "2.5.4",
        "@biomejs/cli-win32-x64": "2.5.4"
=======
        "@biomejs/cli-android-arm64": "2.6.10",
        "@biomejs/cli-android-x64": "2.6.10",
        "@biomejs/cli-darwin-arm64": "2.6.10",
        "@biomejs/cli-darwin-x64": "2.6.10",
        "@biomejs/cli-linux-arm64": "2.6.10",
        "@biomejs/cli-linux-arm64-musl": "2.6.10",
        "@biomejs/cli-linux-x64": "2.6.10",
        "@biomejs/cli-linux-x64-musl": "2.6.10",
        "@biomejs/cli-win32-arm64": "2.6.10",
        "@biomejs/cli-win32-x64": "2.6.10"
      }
    },
    "node_modules/@biomejs/cli-android-arm64": {
      "version": "2.6.10",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-android-arm64/-/cli-android-arm64-2.6.10.tgz",
      "integrity": "sha512-VSeOiWI6nIKfqUnwTE9PIA5pzzVt/HGeYR+XR/sKZS2IK6Ow8XrHnYr21/G8gv49qKyJMIVGBg7LSQ+haYTLEQ==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT OR Apache-2.0",
      "optional": true,
      "os": [
        "android"
      ],
      "engines": {
        "node": ">=14.21.3"
      }
    },
    "node_modules/@biomejs/cli-android-x64": {
      "version": "2.6.10",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-android-x64/-/cli-android-x64-2.6.10.tgz",
      "integrity": "sha512-2fDzSCkXkD3QdLP3KXVrZd9ZYzCf3RF4c1fJ8enTdBqo8osd4pxEgBOVdema45OXUqd2ETI9xMCAj4/jdv05Pw==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT OR Apache-2.0",
      "optional": true,
      "os": [
        "android"
      ],
      "engines": {
        "node": ">=14.21.3"
>>>>>>> replace
<<<<<<< find
      "version": "2.5.4",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-darwin-arm64/-/cli-darwin-arm64-2.5.4.tgz",
      "integrity": "sha512-4o3NFRobXHynkgcFVrlZsoDAFtF2ldlEGN8sORSws5ZQqyY4PXnPUIylu4ksfyHuwkfvDREuWh3JK+niRwGq3w==",
=======
      "version": "2.6.10",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-darwin-arm64/-/cli-darwin-arm64-2.6.10.tgz",
      "integrity": "sha512-BHQz2DiXPM8V5B+Mj2cp9+Jva1iMXARf3now7eCy78gtKweKWThvoBxGwWnRRaGtChVasZiKbOwKKfsie8tlBA==",
>>>>>>> replace
<<<<<<< find
      "version": "2.5.4",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-darwin-x64/-/cli-darwin-x64-2.5.4.tgz",
      "integrity": "sha512-D32P5HkU2Y6PySuC/WsVDTOgsDwVFmujzhhhOQjajtATpVWFDXuVd3oRbsWNSEA+aaFzyzZm22szsyydBYlSyQ==",
=======
      "version": "2.6.10",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-darwin-x64/-/cli-darwin-x64-2.6.10.tgz",
      "integrity": "sha512-CbTvsWg1vO4d1Kqtik17RuRdkOkgcqfKvPfdfZa0LzSjexNNr4Jxlqu0T82htFhWwfApNKCmM3BzhJBThY+j5Q==",
>>>>>>> replace
<<<<<<< find
      "version": "2.5.4",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-linux-arm64/-/cli-linux-arm64-2.5.4.tgz",
      "integrity": "sha512-pSEfW7B8kTsXUjUxC1xVVK+y85Ht3C5XxZ9gclmC7/3Ku9Vqz8jmI7k0p/BNIjQ6t4sFERI2sFeH73ybiZl6YQ==",
=======
      "version": "2.6.10",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-linux-arm64/-/cli-linux-arm64-2.6.10.tgz",
      "integrity": "sha512-mgdDObU9esnB4LHDTeHW5rNY97L0cnSBhgz3aVn3xN452kOUJ8aDfEDVdYxzrEL43ifkPFG8IYXvrJS93z9VlQ==",
>>>>>>> replace
<<<<<<< find
      "version": "2.5.4",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-linux-arm64-musl/-/cli-linux-arm64-musl-2.5.4.tgz",
      "integrity": "sha512-Rpm5/AT1m+DlJmUoYvS4/vXc+0tXJPJ2NQz25TGPyHVF5JrWy75PE0GH6kVxsKtQDuCH4OgzquZq0R4kj/wCVg==",
=======
      "version": "2.6.10",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-linux-arm64-musl/-/cli-linux-arm64-musl-2.6.10.tgz",
      "integrity": "sha512-7FQYizRztwR3EKHB5KvT5EsFaql3QRjebOzI7yM896Kt5dVa+bYNqK8wEXWD/sSaQr0p9Acj60w10Dw47OSb/g==",
>>>>>>> replace
<<<<<<< find
      "version": "2.5.4",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-linux-x64/-/cli-linux-x64-2.5.4.tgz",
      "integrity": "sha512-FNxojWJkL7EajAuzBgoLe0T2G0y112M4lBrDIFl/DomFTx8yqenYOIdsRLNXvOvBBofE8hJi85LjzLmBDpY7/Q==",
=======
      "version": "2.6.10",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-linux-x64/-/cli-linux-x64-2.6.10.tgz",
      "integrity": "sha512-GcVJ9SJjWBMQUgwn+VQwEzN5mlKk/XQRlK+Bunu25FohZOtr9wtygIKQSS+9ChWoauUbN/4Y/nFTltng5XghRA==",
>>>>>>> replace
<<<<<<< find
      "version": "2.5.4",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-linux-x64-musl/-/cli-linux-x64-musl-2.5.4.tgz",
      "integrity": "sha512-aby/PohmmgbShcHqFsZVzG8H6D98+P+A6xRWRrQcLW1pCjabcov5UUlke4UqNQBYTkDQav+jB4zyyDDeKB2GaA==",
=======
      "version": "2.6.10",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-linux-x64-musl/-/cli-linux-x64-musl-2.6.10.tgz",
      "integrity": "sha512-stw0eamOkE2DJc3WwuC1KEBo9PGPmE6TJf/1ZHNXfR7JWYgspfRA9WimmFG1Nua2QWQP9+t2znkJfRFKamDLGw==",
>>>>>>> replace
<<<<<<< find
      "version": "2.5.4",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-win32-arm64/-/cli-win32-arm64-2.5.4.tgz",
      "integrity": "sha512-emoXexPZIPAZkz2RKmA95WJUqK3I5MJNYtwEbL5ESciRzhmFMMyekDhNG8hpeOaK+ZGRDxAU4wvGuA5IHQ0h0w==",
=======
      "version": "2.6.10",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-win32-arm64/-/cli-win32-arm64-2.6.10.tgz",
      "integrity": "sha512-Fmv2JxQbQRmx7qSMFZslzzcQVbQq4wo6wfXmql0w8AP6oa5EFPDDuh131kiGMjdmeXyxpc5l1JGhWT+tEOqgsQ==",
>>>>>>> replace
<<<<<<< find
      "version": "2.5.4",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-win32-x64/-/cli-win32-x64-2.5.4.tgz",
      "integrity": "sha512-U1jaluLw1qQc2Tx7/CeSoL9N5XcqIH+GWjpUAy1ouB5nVjSCMNO+NNHdY3RAs8zxNurLWAdj6pehQdCA2zyU+Q==",
=======
      "version": "2.6.10",
      "resolved": "https://registry.npmjs.org/@biomejs/cli-win32-x64/-/cli-win32-x64-2.6.10.tgz",
      "integrity": "sha512-JxmB7xWbMJxYhuEh/3E3GuVyp0aU1Yzw2RZDF6IstobKAlpXvh3FjBx1F6g66sETvqPuBzE6l2CNGWdptIILPA==",
>>>>>>> replace
```

- [ ] **Step 4: Install the new Biome, and run the tests to verify they pass**

```bash
npm ci && node --test scripts/check-presets.test.mjs && npm test
```

Expected: PASS, 7 preset-check tests, then `npm test` exits 0 under Biome 2.6.10.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "fix: move the presets off a setting biome deprecated" -m "Test with Biome 2.6.10, and fail the preset check on any notice."
```

Expected: one commit with the six files.

### Task 3: CI tests the oldest Biome in the range

**Implements:** FLOOR-1 to FLOOR-3

**Test:** `grep -q '^  floor:' .github/workflows/ci.yml && grep -q 'needs: \[build, lint, test, floor, commitlint, site\]' .github/workflows/ci.yml`

**Files:**
- Modify: `.github/workflows/ci.yml`

**Interfaces:**
- Consumes: the range in `package.json`; `scripts/check-presets.mjs`.
- Produces: a `floor` job the final `ci` job needs.

- [ ] **Step 1: Run the test to verify it fails**

```bash
grep -q '^  floor:' .github/workflows/ci.yml
```

Expected: FAIL (exit 1).

- [ ] **Step 2: Add the job**

```yaml edit path=.github/workflows/ci.yml
<<<<<<< find
  commitlint:
    runs-on: ubuntu-latest
=======
  # The presets must also load in the oldest Biome the peer range allows; the
  # `test` job covers the newest, the pinned one.
  floor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22.x
          cache: npm
      - run: npm ci
      - name: Install the oldest Biome in the range
        run: |
          floor="$(node -p "require('./package.json').peerDependencies['@biomejs/biome'].match(/^>=([0-9.]+) /)[1]").0"
          npm install --no-save "@biomejs/biome@$floor"
          test "$(npx biome --version)" = "Version: $floor"
      - run: npm run build
      - run: node scripts/check-presets.mjs

  commitlint:
    runs-on: ubuntu-latest
>>>>>>> replace
<<<<<<< find
    needs: [build, lint, test, commitlint, site]
=======
    needs: [build, lint, test, floor, commitlint, site]
>>>>>>> replace
```

- [ ] **Step 3: Run the test to verify it passes, and try the job's commands**

In a scratch copy of the repository after `npm ci`, so this checkout keeps its own Biome, run the job's
last three steps.

Expected: Biome 2.5.0 is installed, and the check prints `biome-config: Biome loads every preset`.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: check the presets on the oldest biome allowed"
```

Expected: one commit with one file.

### Task 4: Renovate proposes Biome bumps

**Implements:** BUMP-1 to BUMP-3

**Test:** `node --test scripts/renovate.test.mjs`

**Files:**
- Create: `scripts/renovate.test.mjs`, `renovate.json`

**Interfaces:**
- Consumes: the range in `package.json` and in the pages Task 1 wrote.
- Produces: `renovate.json`, which Renovate reads from `main` once its app is installed.

- [ ] **Step 1: Write the failing test**

```js path=scripts/renovate.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const read = (relative) => {
  return readFileSync(path.join(root, relative), 'utf-8');
};

for (const page of ['README.md', 'site/index.md', 'site/guide/index.md', 'site/guide/presets.md']) {
  test(`Renovate finds the Biome range in ${page}`, () => {
    const range = JSON.parse(read('package.json')).peerDependencies['@biomejs/biome'];
    const [pattern] = JSON.parse(read('renovate.json')).customManagers[0].matchStrings;

    const found = [...read(page).matchAll(new RegExp(pattern, 'g'))].map((match) => {
      return match.groups.currentValue;
    });

    assert.deepEqual([...new Set(found)], [range]);
  });
}
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
node --test scripts/renovate.test.mjs
```

Expected: FAIL, since `renovate.json` does not exist.

- [ ] **Step 3: Write the configuration**

```json path=renovate.json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "automerge": false,
  "customManagers": [
    {
      "customType": "regex",
      "datasourceTemplate": "npm",
      "depNameTemplate": "@biomejs/biome",
      "description": "The Biome range the docs state, which scripts/check-docs.mjs holds to package.json",
      "managerFilePatterns": ["README.md", "site/index.md", "site/guide/*.md"],
      "matchStrings": ["(?<currentValue>>=\\d+\\.\\d+ <\\d+\\.\\d+)"],
      "versioningTemplate": "npm"
    }
  ],
  "enabledManagers": ["npm", "custom.regex"],
  "packageRules": [
    {
      "description": "Nothing but Biome",
      "enabled": false,
      "matchPackageNames": ["*"]
    },
    {
      "description": "Everything a Biome bump changes goes in one pull request",
      "enabled": true,
      "groupName": "biome",
      "matchPackageNames": ["@biomejs/biome"]
    },
    {
      "description": "Raise only the upper bound of the range in the docs, as Renovate does in peerDependencies",
      "matchManagers": ["custom.regex"],
      "rangeStrategy": "widen"
    },
    {
      "description": "A minor bump publishes a release; a patch bump stays a chore",
      "matchUpdateTypes": ["minor"],
      "semanticCommitType": "fix"
    },
    {
      "description": "A new Biome major is never proposed",
      "enabled": false,
      "matchUpdateTypes": ["major"]
    }
  ],
  "semanticCommits": "enabled",
  "vulnerabilityAlerts": {
    "enabled": false
  }
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
node --test scripts/renovate.test.mjs && npm test
```

Expected: PASS, 4 tests, then `npm test` exits 0.

- [ ] **Step 5: Commit**

```bash
git add renovate.json scripts/renovate.test.mjs
git commit -m "ci: propose biome bumps with renovate"
```

Expected: one commit with the two files.
