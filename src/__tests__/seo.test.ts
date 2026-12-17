import { describe, it, expect, beforeAll, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

/** What search engines and link previews get for each kind of page (middleware.ts), with the app's real data */
const ROOT = resolve(__dirname, '../..');
const ORIGIN = 'https://celestialworship.online';
const INDEX = readFileSync(resolve(ROOT, 'index.html'), 'utf-8');
let mw: typeof import('../../middleware');

beforeAll(async () => {
  vi.stubGlobal('fetch', async (input: string) => {
    const u = new URL(input);
    if (u.origin !== ORIGIN) return new Response('[]', { status: 200 });
    const file = u.pathname === '/index.html' ? resolve(ROOT, 'index.html') : resolve(ROOT, 'public', u.pathname.slice(1));
    return existsSync(file) ? new Response(readFileSync(file)) : new Response('', { status: 404 });
  });
  mw = await import('../../middleware');
});

const page = async (path: string) => {
  const url = new URL(ORIGIN + path);
  const m = await mw.metaFor(url);
  return { m, html: m ? mw.inject(INDEX, url, m) : '' };
};
const head = (html: string) => html.slice(0, html.indexOf('</head>'));
const count = (html: string, s: string) => html.split(s).length - 1;

describe('every public page tells search engines what it is', () => {
  it('gives a hymn its real name and lyrics, never "null"', async () => {
    const { m, html } = await page('/hymns/234');
    expect(m!.title).toBe('CCC Hymn 234: Arakunrin o (Oh my brothers)');
    // What people and search engines read (the app's own data in the page may hold empty fields)
    expect(html.replace(/<script>window\.__CW_[A-Z]+__=[\s\S]*?<\/script>/, '')).not.toMatch(/null|undefined/);
    expect(html).toContain('O ti gbemi Mimo bi?');
    expect(html).toContain('Art thou with Holy Spirit');
    expect(html).toContain('href="/hymns/235"');
    expect(html).toContain('O ti gbemi Mimo bi?<br>');
    expect(html).toContain('"@type":"MusicComposition"');
  });

  it('names every one of the 457 hymns', async () => {
    const data = JSON.parse(readFileSync(resolve(ROOT, 'public/data/hymns.json'), 'utf-8'));
    for (const h of Array.isArray(data) ? data : data.hymns) {
      const n = mw.hymnNames(h);
      expect(n.yoruba || n.english, `hymn ${h.number}`).toBeTruthy();
    }
  });

  it('sends one title, description, canonical and picture, replacing the defaults', async () => {
    for (const path of ['/hymns/1', '/bible/john/3', '/services/morning_service', '/stories/bs-01', '/hymns', '/directory']) {
      const h = head((await page(path)).html);
      expect(count(h, '<title>'), path).toBe(1);
      expect(count(h, 'name="description"'), path).toBe(1);
      expect(count(h, 'rel="canonical"'), path).toBe(1);
      expect(count(h, 'property="og:title"'), path).toBe(1);
      expect(h).toContain(`<link rel="canonical" href="${ORIGIN}${path}" />`);
    }
  });

  it('puts a whole Bible chapter in the page, in English and Yorùbá', async () => {
    const { m, html } = await page('/bible/john/3');
    expect(m!.title).toBe('John 3 KJV and Yorùbá Bible');
    expect(html).toContain('For God so loved the world');
    expect(html).toContain('lang="yo"');
    expect(html).toContain('href="/bible/john/4"');
    expect((await page('/bible/song-of-solomon/2')).m!.title).toBe('Song of Solomon 2 KJV and Yorùbá Bible');
    expect((await page('/bible/1-kings/3')).html).toContain('Solomon');
  });

  it('turns away chapters and pages that do not exist', async () => {
    for (const path of ['/bible/john/22', '/bible/john/0', '/bible/johnny/1', '/hymns/9999', '/services/nothing', '/stories/bs-999', '/directory/listed-nowhere', '/nowhere']) {
      expect((await page(path)).m, path).toBeNull();
    }
  });

  it('lists the steps of a service, and every hymn on the hymnal page', async () => {
    const svc = await page('/services/morning_service');
    expect(svc.m!.title).toBe('Morning Service: Order of Service');
    expect(svc.html).toContain('<ol class=');
    expect(count((await page('/hymns')).html, 'href="/hymns/')).toBeGreaterThanOrEqual(457);
  });

  it('gives every listed parish a page of its own', async () => {
    const { m, html } = await page('/directory/listed-canada-scarborough-altar-of-life-parish');
    expect(m!.title).toBe('Altar of Life Parish, Scarborough');
    expect(html).toContain('2220 Midland Avenue');
    expect(html).toContain('"@type":"Church"');
  });

  it('shows the words of a page someone came to read at once, inside the root the app draws into', async () => {
    for (const path of ['/stories/bs-01', '/hymns/234', '/bible/john/3', '/services/morning_service']) {
      const { html } = await page(path);
      expect(html, path).not.toContain('id="splash"');
      const root = html.indexOf('<div id="root">'), words = html.indexOf('<main id="cw-page"');
      expect(root, path).toBeGreaterThan(0);
      expect(words, path).toBeGreaterThan(root);
      expect(html.indexOf('</main>'), path).toBeLessThan(html.indexOf('</body>'));
    }
  });

  it('shows section pages at once too, laid out like the app', async () => {
    for (const path of ['/hymns', '/services', '/stories', '/directory', '/christmas']) {
      const { m, html } = await page(path);
      expect(html, path).not.toContain('id="splash"');
      expect(m!.screen, path).toMatch(/^src\/pages\/\w+\.tsx$/);
      expect(html.indexOf('<main id="cw-page"'), path).toBeGreaterThan(html.indexOf('<div id="root">'));
    }
    expect((await page('/stories')).html).toContain('<img src="/stories/');
  });

  it('cannot be broken by what a parish or article contains', async () => {
    const url = new URL(`${ORIGIN}/x`);
    const html = mw.inject(INDEX, url, { title: '</title><script>alert(1)</script>', description: '"><img onerror=x>', body: `<p>${mw.esc('<script>')}</p>` });
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('"><img');
  });

  it('gives the Christmas page its hymns, readings and the End of Year Service', async () => {
    const { m, html } = await page('/christmas');
    expect(m!.title).toContain('Christmas');
    for (const s of ['href="/hymns/851"', 'href="/hymns/909"', 'href="/bible/luke/2"', 'Imeko', 'href="/services/end_of_year"']) expect(html).toContain(s);
  });

  it('gives the homepage its own description and links into the app', async () => {
    const { m, html } = await page('/');
    expect(html).toContain('<title>CelestialWorship: CCC Hymnal, Bible, Order of Service and devotion</title>');
    expect(m!.description).toContain('457');
    expect(m!.reading).toBe(true);
    expect(html).toContain('Welcome to CelestialWorship');
    expect(html).not.toContain('id="splash"');
    expect(html).toContain('href="/hymns/1"');
    expect(head(html)).toContain(`<link rel="canonical" href="${ORIGIN}/" />`);
  });

  it('puts the hymn in the page for the app, safely', async () => {
    const { m, html } = await page('/hymns/234');
    expect(m!.screen).toBe('src/pages/HymnDetail.tsx');
    const at = html.indexOf('window.__CW_HYMN__=');
    expect(at).toBeGreaterThan(0);
    const json = html.slice(at + 'window.__CW_HYMN__='.length, html.indexOf('</script>', at));
    const d = JSON.parse(json);
    expect(d.hymn.number).toBe(234);
    expect(d.next).toBe(235);
    const evil = mw.inject(INDEX, new URL(`${ORIGIN}/x`), { title: 't', description: 'd', inline: ['__X__', { a: '</script><script>alert(1)</script>' }] });
    expect(evil).not.toContain('</script><script>alert(1)');
  });

  it('names the Bible book file in advance on an English chapter', async () => {
    expect((await page('/bible/john/3')).html).toContain('<link rel="preload" as="fetch" href="/data/bible/en/John.json" crossorigin />');
  });

  it('uses no em dashes in what it writes', async () => {
    for (const path of ['/hymns/234', '/stories/bs-01', '/services/morning_service', '/events', '/stories', '/directory']) {
      const { m } = await page(path);
      expect(`${m!.title} ${m!.description}`, path).not.toContain('—');
    }
  });
});
