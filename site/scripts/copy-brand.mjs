import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Where the brand images live: `docs/brand/` at the repository root, their only copy in git (SITE-6). */
const SOURCE_DIR = fileURLToPath(new URL('../../docs/brand/', import.meta.url));

/** Where the site serves them from: `site/public/brand/`, git-ignored (SITE-6, REPO-2). */
const TARGET_DIR = fileURLToPath(new URL('../public/brand/', import.meta.url));

/** The images the site uses, each a path under `docs/brand/`, copied flat into the target folder. */
const BRAND_FILES = [
  'logo/terrarium-mark-light.svg',
  'logo/terrarium-mark-dark.svg',
  'icons/favicon.svg',
  'illustrations/hero.svg',
];

/** The brand images missing from `docs/brand/`; any one fails the build rather than becoming a 404. */
const missing = BRAND_FILES.filter((file) => {
  return !fs.existsSync(path.join(SOURCE_DIR, file));
});

if (missing.length > 0) {
  console.error(`copy-brand: missing from docs/brand/: ${missing.join(', ')}`);
  process.exit(1);
}

fs.mkdirSync(TARGET_DIR, { recursive: true });

for (const file of BRAND_FILES) {
  fs.copyFileSync(path.join(SOURCE_DIR, file), path.join(TARGET_DIR, path.basename(file)));
}
