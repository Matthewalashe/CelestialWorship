// Writes public/data/hymns/<number>.json, one small file per hymn with its neighbours, on every build.
// A hymn page opened from a link or a search then draws at once, instead of waiting for all 457 hymns
// (hymns.json still loads behind it, and is what the app keeps for offline use).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'data', 'hymns');
const raw = JSON.parse(readFileSync(join(ROOT, 'public', 'data', 'hymns.json'), 'utf-8'));
const hymns = Array.isArray(raw) ? raw : raw.hymns;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
hymns.forEach((hymn, i) => {
  writeFileSync(join(OUT, `${hymn.number}.json`), JSON.stringify({
    hymn,
    prev: i > 0 ? hymns[i - 1].number : null,
    next: i < hymns.length - 1 ? hymns[i + 1].number : null,
  }));
});
console.log(`hymn pages: ${hymns.length}`);
