import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Check the documentation site against the package, so the docs cannot drift silently. Every preset
 * in `package.json`'s `exports` has a row in the Presets page's table, and every row names a preset
 * that exists (CHECK-1). No page or configuration names a Biome version in a schema URL (SCHEMA-3), and
 * the pages state the Biome range `package.json` allows, and no other (DOCS-3).
 */

/** The repository root. */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The Presets page, whose table documents each preset (CHECK-1). */
const PRESETS_PAGE = 'site/guide/presets.md';

/** `exports` keys, without `./`, that are not presets and so have no row in the table: the add-on. */
const NON_PRESET_EXPORTS = ['biome-only'];

/** How a versioned Biome schema URL starts (SCHEMA-3). */
const VERSIONED_SCHEMA = 'https://biomejs.dev/schemas/';

/** The pages that state the Biome range (DOCS-3). */
const RANGE_PAGES = ['README.md', 'site/index.md', 'site/guide/index.md', PRESETS_PAGE];

/** Text in the form of the Biome range; `renovate.json` finds the range by the same form (DOCS-3). */
const RANGE_FORM = />=\d+\.\d+ <\d+\.\d+/g;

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

/** The Biome versions a project may use, as `package.json` states them. */
const biomeRange = JSON.parse(readText('package.json')).peerDependencies['@biomejs/biome'];

/** The files checked for schema URLs and ranges, each once (SCHEMA-3, DOCS-3). */
const files = new Set([...RANGE_PAGES, ...readGuidePages(), 'src/base.json', 'src/biome-only.json', 'biome.json']);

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

if (problems.length > 0) {
  for (const problem of problems) {
    console.error(`biome-config: ${problem}`);
  }

  process.exit(1);
}

console.info('biome-config: the docs match the presets');
