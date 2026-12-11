import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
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
 *
 * The `biome-only` add-on is checked too, stacked on each preset: every stack must be as clean as a
 * preset, and must report each part of the add-on on fixtures that break it, which the preset alone
 * must not (CHECK-1 to CHECK-3). Biome runs for it in a temporary folder that holds the fixtures,
 * since the add-on's rules make Biome read the whole folder it runs in, and stop at a worktree's own
 * root configuration (CHECK-4).
 */

/** The repository root. */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Biome's JavaScript entry point, run with Node so no shell is needed (LOAD-2). */
const BIOME = path.join(root, 'node_modules/@biomejs/biome/bin/biome');

/** The file each preset checks; it must stay clean under every preset (LOAD-3). */
const FIXTURE = path.join(root, 'scripts/fixtures/preset-probe.ts');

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

/** The longest one Biome run may take, in milliseconds (RUN-2). */
const TIMEOUT_MS = 60_000;

/** The heading line of a Biome diagnostic, which ends in a run of `━` (NOTICE-1). */
const DIAGNOSTIC = /━{5,}\s*$/m;

/** The line Biome ends a check with, once it has checked at least one file (CHECK-3). */
const CHECKED = /^Checked [1-9]\d* files? in /m;

/** What a source's problem line adds after its file name (LOAD-4). */
const SOURCE_NOTE = ", loaded on its own: a source is only part of a preset, so this may not be the preset's error";

/** The child's environment, without the variable that would run another Biome than the pinned one (LOAD-2). */
const { BIOME_BINARY: _replacedBiome, ...env } = process.env;

/** Every problem found, each a line and Biome's output, all printed before the script fails (REPORT-1). */
const problems = [];

/**
 * Run Biome with `args` from `cwd`, the root by default: whether it exited 0, and its stdout, stderr and any error
 * starting it, as one text. A timeout or a failed start leaves no exit status, so it does not pass.
 */
const runBiome = (args, cwd = root) => {
  const result = spawnSync(process.execPath, [BIOME, ...args], {
    cwd,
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

/** What the package exports: each key, such as `./react`, and the file it points at. */
const packageExports = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf-8')).exports;

/** The presets the package exports: each name, the `exports` key without `./`, and its file (LOAD-1). */
const presets = Object.entries(packageExports)
  .map(([key, target]) => {
    return { file: path.normalize(target), name: key.replace(/^\.\//, '') };
  })
  .filter(({ name }) => {
    return !NON_PRESET_EXPORTS.includes(name);
  });

/** The names of the presets Biome did not pass, whose sources are loaded next (LOAD-4). */
const failed = [];

/** The files of the presets Biome passed, which the add-on is stacked on (CHECK-2). */
const passed = [];

for (const preset of presets) {
  if (!exists(preset.file)) {
    problems.push({ line: `${preset.file}, the \`${preset.name}\` export, does not exist; run npm run build` });

    continue;
  }

  if (load(preset.file)) {
    passed.push(preset.file);
  } else {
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
 * Check in `folder` that the add-on in `addOn`, stacked on the preset in `preset`, reports each of its
 * parts as an error, leaving warnings out: its rules must fail a consumer's check (CHECK-2).
 */
const checkTogether = (folder, preset, addOn) => {
  const { output } = checkWith(folder, [preset, addOn], ['biome-only'], ['--diagnostic-level=error']);
  const reported = reportedParts(output);

  const missing = ADD_ON_PARTS.filter((part) => {
    return !reported.includes(part);
  });

  if (missing.length > 0) {
    const line = `${preset} and ${addOn} together do not report, as an error, ${missing.join(', ')}`;

    problems.push({ line, output });
  }
};

/** Check in `folder` that the preset in `preset` alone reports no part of the add-on in `addOn` (CHECK-3). */
const checkAlone = (folder, preset, addOn) => {
  const { output } = checkWith(folder, [preset], ['biome-only']);
  const already = reportedParts(output);

  if (!CHECKED.test(output)) {
    const line = `Biome did not finish checking what ${preset} alone reports`;

    problems.push({ line, output });
  }

  if (already.length > 0) {
    const line = `${preset} alone reports ${already.join(', ')}, which ${addOn} is there to turn on`;

    problems.push({ line, output });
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
    if (checkClean(folder, [preset, addOn])) {
      checkTogether(folder, preset, addOn);
      checkAlone(folder, preset, addOn);
    }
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
  for (const { line, output } of problems) {
    console.error(`biome-config: ${line}`);

    if (output) {
      console.error(output);
    }
  }

  process.exit(1);
}

console.info('biome-config: Biome loads every preset');
