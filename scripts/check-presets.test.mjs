import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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
const run = (copy, script, env = process.env) => {
  const result = spawnSync(process.execPath, [path.join(copy, script)], { cwd: tmpdir(), encoding: 'utf-8', env });

  return { status: result.status, stderr: result.stderr, stdout: result.stdout };
};

/** Build the copy's presets, then run its check, with `env` as its environment. */
const check = (copy, env = process.env) => {
  assert.equal(run(copy, 'scripts/build.mjs').status, 0);

  return run(copy, 'scripts/check-presets.mjs', env);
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

test('builds presets that name no schema', () => {
  const copy = copyRepo();

  assert.equal(run(copy, 'scripts/build.mjs').status, 0);

  for (const name of ['base', 'biome-only', 'node', 'react', 'vue']) {
    const preset = JSON.parse(readFileSync(path.join(copy, `dist/${name}.json`), 'utf-8'));

    assert.ok(!('$schema' in preset), `dist/${name}.json has no $schema`);
  }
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

/** A part of the add-on: what Biome calls it, and its setting in src/biome-only.json. */
const parts = [
  { name: 'assist/source/organizeImports', setting: '"organizeImports": "on"' },
  { name: 'lint/suspicious/noImportCycles', setting: '"noImportCycles": "error"' },
  { name: 'lint/suspicious/noUnnecessaryConditions', setting: '"noUnnecessaryConditions": "error"' },
  { name: 'lint/suspicious/useArraySortCompare', setting: '"useArraySortCompare": "error"' },
];

for (const { name, setting } of parts) {
  test(`fails on every stack when the add-on leaves ${name} off`, () => {
    const copy = copyRepo();

    edit(copy, 'src/biome-only.json', setting, setting.replace(/"[a-z]+"$/, '"off"'));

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

test('fails when Biome does not finish checking a preset alone', () => {
  const copy = copyRepo({ biome: false });
  const bin = path.join(copy, 'node_modules/@biomejs/biome/bin');
  const real = path.join(root, 'node_modules/@biomejs/biome/bin/biome');

  mkdirSync(bin, { recursive: true });
  writeFileSync(
    path.join(bin, 'biome'),
    `const { argv } = process;
if (argv.includes('biome-only') && !argv.includes('--diagnostic-level=error')) process.exit(1);
require(${JSON.stringify(real)});
`
  );

  const result = check(copy);

  assert.equal(result.status, 1);
  assert.equal(count(result.stderr, /Biome did not finish checking what dist[/\\]\w+\.json alone reports\n/g), 4);
  assert.equal(count(result.stderr, /^biome-config: /gm), 4);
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
