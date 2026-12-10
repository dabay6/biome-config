import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Check that Biome loads every preset the package exports, so a preset that would stop a consumer's
 * Biome with a configuration error fails `npm test` instead. Each built preset is loaded with
 * `biome check --config-path` against a fixture that is clean under every preset (LOAD-1 to LOAD-3),
 * and must print no diagnostic, since Biome reports some configuration problems and exits 0 (NOTICE-1).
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

/** The heading line of a Biome diagnostic, which ends in a run of `━` (NOTICE-1). */
const DIAGNOSTIC = /━{5,}\s*$/m;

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
