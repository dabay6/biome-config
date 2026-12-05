import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Check the documentation site against the package, so the docs cannot drift silently. Every preset
 * in `package.json`'s `exports` has a row in the Presets page's table, and every row names a preset
 * that exists (CHECK-1). Every Biome schema URL in the README and the site names the version
 * `src/base.json` carries, the one the shipped presets carry (CHECK-2).
 */

/** The repository root. */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The Presets page, whose table documents each preset (CHECK-1). */
const PRESETS_PAGE = 'site/guide/presets.md';

/** `exports` keys, without `./`, that are not presets and so have no row in the table; none today. */
const NON_PRESET_EXPORTS = [];

/** A Biome schema URL, capturing its version. */
const SCHEMA_URL = /https:\/\/biomejs\.dev\/schemas\/([^/]+)\/schema\.json/g;

/** One Biome schema URL, capturing its version, for a single match. */
const SCHEMA_URL_ONE = new RegExp(SCHEMA_URL.source);

/** A table row's first cell holding one name in backticks, capturing the name. */
const PRESET_CELL = /^`([^`]+)`$/;

/** Every problem found, all printed before the script fails. */
const problems = [];

/** Read a file relative to the repo root. */
const readText = (relative) => {
  return readFileSync(path.join(root, relative), 'utf-8');
};

/**
 * The names in the first cell of each row of the Presets page's table, or none when the page or its
 * table is missing, which is recorded as a problem.
 */
const readPresetsTable = () => {
  if (!existsSync(path.join(root, PRESETS_PAGE))) {
    problems.push(`${PRESETS_PAGE} is missing`);

    return [];
  }

  const names = readText(PRESETS_PAGE)
    .split('\n')
    .filter((line) => {
      return line.startsWith('|');
    })
    .map((line) => {
      return PRESET_CELL.exec(line.split('|')[1].trim())?.[1];
    })
    .filter((name) => {
      return name !== undefined;
    });

  if (names.length === 0) {
    problems.push(`${PRESETS_PAGE} has no presets table`);
  }

  return names;
};

/** The presets the package exports: each `exports` key without its leading `./`. */
const presets = Object.keys(JSON.parse(readText('package.json')).exports)
  .map((key) => {
    return key.replace(/^\.\//, '');
  })
  .filter((name) => {
    return !NON_PRESET_EXPORTS.includes(name);
  });

/** The presets the Presets page's table names. */
const documented = readPresetsTable();

/** The exported presets with no row in the table. */
const undocumented = presets.filter((preset) => {
  return !documented.includes(preset);
});

for (const name of undocumented) {
  problems.push(`${PRESETS_PAGE}: no table row for the \`${name}\` preset`);
}

/** The table rows naming a preset that is not exported. */
const unknown = documented.filter((preset) => {
  return !presets.includes(preset);
});

for (const name of unknown) {
  problems.push(`${PRESETS_PAGE}: \`${name}\` has a table row but is not in package.json's exports`);
}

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

/** The guide's pages, or none when `site/guide/` is missing, which is recorded as a problem. */
const readGuidePages = () => {
  if (!existsSync(path.join(root, 'site/guide'))) {
    problems.push('site/guide/ is missing');

    return [];
  }

  return readdirSync(path.join(root, 'site/guide'))
    .filter((file) => {
      return file.endsWith('.md');
    })
    .map((file) => {
      return `site/guide/${file}`;
    });
};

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

if (problems.length > 0) {
  for (const problem of problems) {
    console.error(`biome-config: ${problem}`);
  }

  process.exit(1);
}

console.info('biome-config: the docs match the presets');
