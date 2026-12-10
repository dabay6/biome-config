import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Compose the shipped, self-contained Biome presets from a single canonical
 * `src/base.json` plus per-variant delta fragments. Consumers extend exactly one
 * generated preset (`extends: ["@dabay6/biome-config/react"]`) and get
 * the full config — Biome does not resolve a nested `extends` inside an extended
 * file, so each preset must be complete on its own.
 */

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');

/** Read and parse a JSON file relative to the repo root. */
const readJson = (relative) => {
  return JSON.parse(readFileSync(path.join(root, relative), 'utf-8'));
};

/** Deep-merge `patch` onto `base`: objects merge recursively, arrays and primitives replace. */
const deepMerge = (base, patch) => {
  if (Array.isArray(patch) || typeof patch !== 'object' || patch == null) {
    return patch;
  }

  const out = Array.isArray(base) || typeof base !== 'object' || base == null ? {} : { ...base };

  for (const [key, value] of Object.entries(patch)) {
    out[key] = deepMerge(out[key], value);
  }

  return out;
};

/** Write a preset to dist as formatted JSON with a trailing newline. */
const writePreset = (name, config) => {
  writeFileSync(path.join(distDir, `${name}.json`), `${JSON.stringify(config, null, 2)}\n`);
};

/** The base preset without `$schema`, a path that means nothing in a consumer's project (SCHEMA-2). */
const { $schema: _editorSchema, ...base } = readJson('src/base.json');
const nodeDelta = readJson('src/node.delta.json');
const reactDelta = readJson('src/react.delta.json');
const vueDelta = readJson('src/vue.delta.json');

mkdirSync(distDir, { recursive: true });

writePreset('base', base);
writePreset('node', deepMerge(base, nodeDelta));
writePreset('react', deepMerge(base, reactDelta));
writePreset('vue', deepMerge(base, vueDelta));

console.info('biome-config: built dist/{base,node,react,vue}.json');
