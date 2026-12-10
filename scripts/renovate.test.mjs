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
