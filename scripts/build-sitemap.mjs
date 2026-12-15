// Writes public/sitemap.xml from the app's data, on every build: the main pages, every hymn, every Order of
// Service, every chapter of the Bible, every children's story and every listed parish.
// lastmod is left out: it would be the build date for everything, which search engines learn to ignore.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'public', 'data');
const BASE = 'https://celestialworship.online';
const read = p => JSON.parse(readFileSync(join(DATA, p), 'utf-8'));

const PAGES = ['/', '/christmas', '/today', '/hymns', '/bible', '/services', '/devotion', '/lessons', '/events', '/our-church', '/structure', '/constitution',
  '/quiz', '/articles', '/library', '/directory', '/live', '/learn', '/install', '/stories', '/maps'];

const urls = [...PAGES];
const hymns = read('hymns.json');
for (const h of Array.isArray(hymns) ? hymns : hymns.hymns) urls.push(`/hymns/${h.number}`);
const services = read('services.json');
for (const s of Array.isArray(services) ? services : services.services) urls.push(`/services/${s.id}`);
for (const b of read('bible/books.json')) for (let c = 1; c <= b.chapterCount; c++) urls.push(`/bible/${b.name.toLowerCase().replace(/\s+/g, '-')}/${c}`);
for (const c of read('stories/index.json').collections) for (const s of c.stories) urls.push(`/stories/${s.id}`);
for (const p of read('parishes_listed.json')) urls.push(`/directory/${p.id}`);

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...new Set(urls)].map(u => `  <url><loc>${esc(BASE + u)}</loc></url>`), '</urlset>', ''].join('\n');
writeFileSync(join(ROOT, 'public', 'sitemap.xml'), xml);
console.log(`sitemap: ${new Set(urls).size} pages`);
