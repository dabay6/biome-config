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

for (const file of ['README.md', 'site/guide/vue.md', 'src/base.json', 'src/biome-only.json', 'biome.json']) {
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
