/**
 * Search engines and sharing previews for a single-page app (Vercel Routing Middleware, runs at the edge).
 *
 * WhatsApp, Facebook, X, Telegram, Bing and AI crawlers read a page without running the app, and Google ranks
 * best what is in the page as sent. So for every public page this puts into index.html, before it is sent:
 * the right title, description, picture and structured data, and the page's own words (a hymn's lyrics,
 * a Bible chapter, a service's steps, a parish's address) with links onward. The app then draws over them.
 */

export const config = {
  matcher: [
    '/',
    '/articles/:id', '/live/:id', '/hymns/:number', '/stories/:id', '/directory/:id', '/bible/:book/:chapter',
    '/services/:id', '/lessons/:date', '/people/:id',
    '/library', '/structure', '/directory', '/install', '/today', '/lessons', '/christmas',
    '/stories', '/learn', '/quiz', '/maps', '/events', '/live', '/articles', '/our-church', '/constitution', '/hymns', '/bible', '/services', '/devotion',
  ],
};

const SITE = 'CelestialWorship';
const CHURCH = 'Celestial Church of Christ';
// Printable ASCII only: a pasted value can carry an invisible byte-order mark
const clean = (v: string | undefined) => v?.replace(/[^\x21-\x7E]/g, '') || undefined;
const env = typeof process !== 'undefined' ? process.env : {};
const SUPABASE_URL = clean(env.VITE_SUPABASE_URL) || 'https://cwguzsvmghowmnfkovyx.supabase.co';
const SUPABASE_ANON = clean(env.VITE_SUPABASE_ANON_KEY)
  || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3Z3V6c3ZtZ2hvd21uZmtvdnl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY2MzAzNTUsImV4cCI6MjEwMjIwNjM1NX0.dgRxebcfnTK7-IHwE2Zqwh09OE4DoEZnLbRxDr7fswg';

export interface Meta {
  title: string;
  description: string;
  image?: string;
  kind?: string;
  type?: string;
  jsonLd?: object[];
  /** Where the page sits, for the breadcrumb: [name, path] from the top */
  trail?: [string, string][];
  /** The page's own words, as plain HTML, shown until the app draws over them */
  body?: string;
  /** A page someone came to read (a hymn, a chapter): its words show at once, with no loading screen over them */
  reading?: boolean;
  /** The source file of the screen that shows this page, whose code the browser is told to fetch at once */
  screen?: string;
  /** Data the screen would otherwise fetch, put in the page: [global name, value] */
  inline?: [string, unknown];
  /** Data files the screen will fetch, named in advance */
  preload?: string[];
  /** Filled in from the build's manifest */
  screenFiles?: string[];
}

export const esc = (s: string) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s: string, n = 160) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const plain = (md: string) => md.replace(/[#>*_`[\]()!-]+/g, ' ').replace(/\s+/g, ' ').trim();
const titleCase = (s: string) => s.replace(/(^|\s)\S/g, c => c.toUpperCase()).replace(/\b(Of|The|And)\b/g, w => (w === 'The' ? w : w.toLowerCase()));
/** A first line as a title: no trailing commas or "Amin" */
const asTitle = (line = '') => line.replace(/\s*(amin|amen)\.?$/i, '').replace(/[\s,;:.!]+$/, '').trim();
const link = (path: string, text: string) => `<a href="${esc(path)}">${esc(text)}</a>`;
const list = (items: string[]) => (items.length ? `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>` : '');

const MAIN_LINKS: [string, string][] = [
  ['/hymns', 'CCC Hymnal'], ['/bible', 'Holy Bible'], ['/services', 'Order of Service'], ['/devotion', 'Daily devotion'],
  ['/lessons', 'Bible lessons'], ['/stories', 'Bible stories for children'], ['/our-church', 'Our Church'],
  ['/structure', 'Ranks and symbols'], ['/constitution', 'The Constitution'], ['/directory', 'Parishes'],
  ['/live', 'Online Church'], ['/install', 'Get the app'],
];
const nav = () => `<nav aria-label="${SITE}">${list(MAIN_LINKS.map(([p, t]) => link(p, t)))}</nav>`;

const STATIC: Record<string, Meta> = {
  '/christmas': { title: 'Christmas and the New Year: CCC hymns, readings and cards', description: `Christmas hymns of the ${CHURCH} in Yorùbá and English, the Christmas readings, the convocation at Imeko, the End of Year Service, and free Christmas cards to send on WhatsApp.`, kind: 'Christmas' },
  '/today': { title: 'Today', description: `Today's services, the verse of the day and the Bible readings of the ${CHURCH}.`, kind: 'Today' },
  '/lessons': { title: 'Bible lessons', description: `The weekly Bible readings of the ${CHURCH}, with the lessons for every day of the year.`, kind: 'Bible lessons' },
  '/stories': { title: 'Bible stories for children', description: '136 Bible stories for children, with pictures and questions, from the Creation to the early Church.', kind: 'Stories' },
  '/learn': { title: 'Learn', description: `Bible stories for children, lessons, articles by shepherds, the history and Constitution of the ${CHURCH}, quizzes and Bible maps.`, kind: 'Learn' },
  '/quiz': { title: 'Quizzes', description: 'Bible, hymn, doctrine and Constitution quizzes with a daily challenge.', kind: 'Quiz' },
  '/maps': { title: 'Bible map games', description: 'Walk where Jesus and Paul walked: Bible places on old and modern maps, and their names today.', kind: 'Maps' },
  '/events': { title: 'Church calendar', description: `Observances of the ${CHURCH} and parish events: Imeko, Harvest, Holy Week and more.`, kind: 'Events' },
  '/live': { title: 'Online Church', description: 'Watch services and ministrations streaming live from Celestial parishes and shepherds.', kind: 'Live' },
  '/articles': { title: 'Articles', description: `Teaching, Bible commentaries and devotionals by shepherds of the ${CHURCH}.`, kind: 'Articles' },
  '/our-church': { title: 'Our Church', description: `The history, beliefs and practice of the ${CHURCH}, founded in 1947 in Porto-Novo.`, kind: 'Our Church' },
  '/constitution': { title: 'The Constitution', description: `How the ${CHURCH} is founded, led and organised.`, kind: 'Constitution' },
  '/hymns': { title: 'CCC Hymnal: 457 hymns in Yorùbá and English', description: `All 457 hymns of the ${CHURCH} in Yorùbá and English, with sol-fa, searchable by number or words.`, kind: 'Hymnal' },
  '/bible': { title: 'Holy Bible in English, Yorùbá and French', description: 'The King James Bible in English, the Bible in Yorùbá and in French, with highlights, notes and reading plans.', kind: 'Bible' },
  '/services': { title: 'Order of Service', description: `The liturgy of the ${CHURCH}, step by step, with hymns and readings, for every service.`, kind: 'Service' },
  '/install': { title: 'Get the app for Android and iPhone', description: 'Install CelestialWorship free on Android or iPhone, straight from the browser: the CCC Hymnal, the Bible, the Order of Service and daily devotion, working offline.', kind: 'Get the app' },
  '/library': { title: 'Library', description: `Articles and commentaries by shepherds, books and resources for the ${CHURCH}.`, kind: 'Library' },
  '/structure': { title: 'Ranks, structure and symbols', description: `The ranks and robes of the ${CHURCH}, how the Church is governed, and the meaning of its emblem, altar, candles and colours.`, kind: 'Our Church' },
  '/directory': { title: 'Celestial Church parishes near you', description: `${CHURCH} parishes and ministries around the world, by continent, country and state, with addresses and shepherds.`, kind: 'Parishes' },
  '/devotion': { title: 'Daily devotion', description: 'Pray the Order of Service at home, step by step, with readings and hymns.', kind: 'Devotion' },
};

async function rest(path: string): Promise<any[]> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` } });
    return r.ok ? await r.json() : [];
  } catch {
    return [];
  }
}

/** The app's own data files, kept between requests */
const cache = new Map<string, Promise<any>>();
function data(origin: string, path: string): Promise<any> {
  if (!cache.has(path)) {
    const p = fetch(path.startsWith('../') ? `${origin}/${path.slice(3)}` : `${origin}/data/${path}`).then(r => (r.ok ? r.json() : null)).catch(() => null);
    cache.set(path, p);
    void p.then(v => { if (v === null) cache.delete(path); });
  }
  return cache.get(path)!;
}
/** The build's list of which code files each screen needs (vite's asset-manifest.json) */
async function screenFiles(origin: string, screen: string): Promise<string[]> {
  const manifest = await data(origin, '../asset-manifest.json');
  if (!manifest?.[screen]) return [];
  const seen = new Set<string>();
  const walk = (key: string) => {
    const chunk = manifest[key];
    if (!chunk || seen.has(chunk.file)) return;
    seen.add(chunk.file);
    (chunk.imports ?? []).forEach(walk);
  };
  walk(screen);
  return [...seen].map(f => `/${f}`);
}

const hymnList = async (origin: string): Promise<any[]> => { const d = await data(origin, 'hymns.json'); return Array.isArray(d) ? d : d?.hymns ?? []; };
const serviceList = async (origin: string): Promise<any[]> => { const d = await data(origin, 'services.json'); return Array.isArray(d) ? d : d?.services ?? []; };

export function hymnNames(h: any): { yoruba: string; english: string } {
  const v = h.verses?.[0] ?? {};
  return {
    yoruba: h.yoruba_title || asTitle(v.yoruba_lines?.[0]) || '',
    english: h.english_title || asTitle(v.english_lines?.[0]) || '',
  };
}
const bibleSlug = (name: string) => name.toLowerCase().replace(/\s+/g, '-');

const SCREENS: Record<string, string> = {
  '/today': 'Home', '/lessons': 'Lessons', '/stories': 'Stories', '/learn': 'Learn', '/quiz': 'Quiz', '/maps': 'MapGames',
  '/events': 'Events', '/live': 'Live', '/articles': 'Articles', '/our-church': 'OurChurch', '/constitution': 'Constitution',
  '/hymns': 'Hymns', '/bible': 'Bible', '/services': 'Services', '/install': 'Install', '/library': 'Library',
  '/structure': 'ChurchStructure', '/directory': 'Directory', '/devotion': 'Devotion', '/christmas': 'Christmas',
};

async function staticBody(origin: string, path: string, m: Meta): Promise<string> {
  let more = '';
  if (path === '/hymns') {
    more = list((await hymnList(origin)).map(h => { const n = hymnNames(h); return link(`/hymns/${h.number}`, `Hymn ${h.number}: ${n.yoruba}${n.english ? ` (${n.english})` : ''}`); }));
  } else if (path === '/services') {
    more = list((await serviceList(origin)).map(s => link(`/services/${s.id}`, `${s.displayName}${s.day ? `, ${s.day}` : ''}${s.time ? `, ${s.time}` : ''}`)));
  } else if (path === '/bible') {
    const books = (await data(origin, 'bible/books.json')) ?? [];
    more = list(books.map((b: any) => link(`/bible/${bibleSlug(b.name)}/1`, b.name)));
  } else if (path === '/stories') {
    const idx = await data(origin, 'stories/index.json');
    const all = (idx?.collections ?? []).flatMap((c: any) => c.stories);
    more = `<div class="grid grid-cols-2 gap-3 mb-6">${all.slice(0, 4).map((s: any) => `<a href="/stories/${esc(s.id)}" class="block"><img src="${esc(s.image)}" alt="" class="w-full aspect-[4/3] object-cover rounded-xl" width="400" height="300"><span class="block text-sm font-semibold mt-1">${esc(s.title)}</span></a>`).join('')}</div>`
      + list(all.slice(4).map((s: any) => link(`/stories/${s.id}`, s.title)));
  } else if (path === '/christmas') {
    const all = await hymnList(origin);
    const hymns = [851, 852, 853, 854, 855, 909].map(n => all.find(h => h.number === n)).filter(Boolean);
    more = `<h2>Christmas hymns</h2>${list(hymns.map(h => { const n = hymnNames(h); return link(`/hymns/${h.number}`, `Hymn ${h.number}: ${n.yoruba}${n.english ? ` (${n.english})` : ''}`); }))}`
      + `<h2>Christmas readings</h2>${list([['luke', 2, 'Luke 2: the birth of Jesus'], ['matthew', 1, 'Matthew 1: Emmanuel'], ['matthew', 2, 'Matthew 2: the wise men'], ['isaiah', 9, 'Isaiah 9: unto us a child is born'], ['john', 1, 'John 1: the Word made flesh']].map(([b, c, t]) => link(`/bible/${b}/${c}`, String(t))))}`
      + `<h2>The Christmas convocation at Imeko</h2><p>Every year members gather for Christmas in remembrance of the birth of Christ (Luke 2:1), at the Celestial City, Imeko, Ogun State. Holy Communion is held on Christmas Day. Dates vary a little each year: confirm with your parish.</p>`
      + `<h2>The End of Year Service</h2><p>31 December at 10 PM, with a lighted candle for each worshipper. ${link('/services/end_of_year', 'The Order of Service')}</p>`;
  } else if (path === '/devotion') {
    more = `<p class="text-base leading-relaxed mb-4" style="color:var(--color-text-secondary)">Worshipping alone? Take every part yourself, the service conductor’s words and the congregation’s answers. Each step shows who does what, and how it is done.</p>` + list((await serviceList(origin)).map(s => link(`/services/${s.id}`, `${s.displayName}${s.day ? `, ${s.day}` : ''}${s.time ? `, ${s.time}` : ''}`)));
  } else if (path === '/our-church') {
    more = `<figure class="rounded-2xl border overflow-hidden" style="border-color:var(--color-border)"><img src="/leaders/founder-sbj-oshoffa.jpg" alt="Rev. S. B. J. Oshoffa, seated, in a white and gold cap and a blue and white robe, holding a Bible" class="w-full object-cover aspect-[4/5]" fetchpriority="high" width="800" height="1000"><figcaption class="p-4"><p class="font-semibold">Rev. Samuel Bilewu Joseph Oshoffa</p><p class="text-xs" style="color:var(--color-text-muted)">Pastor and Founder · 11 October 1909 – 10 September 1985</p></figcaption></figure>`;
  } else if (path === '/directory') {
    const parishes = (await data(origin, 'parishes_listed.json')) ?? [];
    more = list(parishes.map((p: any) => link(`/directory/${p.id}`, `${p.name}${p.city ? `, ${p.city}` : ''}${p.country ? `, ${p.country}` : ''}`)));
  }
  return `<div class="max-w-2xl mx-auto px-4 py-6 pb-24"><h1 class="text-[2rem] leading-tight font-bold font-[Outfit] tracking-tight" style="color:var(--color-text-primary)">${esc(m.title)}</h1>`
    + `<p class="text-base mt-3 leading-relaxed" style="color:var(--color-text-secondary)">${esc(m.description)}</p>`
    + `<div class="mt-6 text-sm leading-relaxed space-y-1" style="color:var(--color-text-primary)">${more}</div></div>`;
}

export async function metaFor(url: URL): Promise<Meta | null> {
  const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  const origin = url.origin;
  if (parts.length === 0) {
    const m: Meta = { title: 'CCC Hymnal, Bible, Order of Service and devotion', description: `Free app for the ${CHURCH}: all 457 CCC hymns in Yorùbá and English, the Bible in English, Yorùbá and French, the Order of Service, daily devotion and parishes worldwide. Works offline.`, kind: SITE };
    const hymns = (await hymnList(origin)).slice(0, 40);
    // The greeting by the hour in Lagos, as most readers see it; the app puts each reader's own hour in place
    const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Africa/Lagos' }).format(new Date()));
    const greeting = hour >= 5 && hour < 12 ? 'Good Morning' : hour >= 12 && hour < 17 ? 'Good Afternoon' : hour >= 17 && hour < 21 ? 'Good Evening' : 'Peace Be Unto You';
    const pill = 'px-4 py-1.5 rounded-full text-sm font-semibold border';
    // Phones only: a computer opens on the Studio, so it is hidden there (lg:hidden)
    const body = `<div class="px-5 pt-6 pb-28 max-w-xl mx-auto space-y-12 lg:hidden">`
      + `<header class="space-y-5"><div><p class="text-sm font-semibold tracking-wide" style="color:var(--color-accent-gold)">Halleluyah!</p>`
      + `<h1 class="text-[2rem] leading-tight font-[Outfit] font-bold tracking-tight mt-1" style="color:var(--color-text-primary)">${greeting}</h1></div></header>`
      + `<section class="rounded-3xl border p-5 space-y-4" style="background-color:var(--color-bg-card);border-color:var(--color-border)"><div>`
      + `<h2 class="text-xl font-bold font-[Outfit]" style="color:var(--color-text-primary)">Welcome to CelestialWorship</h2>`
      + `<p class="text-sm mt-1 leading-relaxed" style="color:var(--color-text-secondary)">Hymns, the Bible, the Order of Service and your devotion, together, and working offline.</p></div>`
      + `<div class="flex flex-wrap gap-2"><span class="${pill}" style="background-color:var(--color-accent-brand);color:var(--color-text-on-accent);border-color:transparent">English</span><span class="${pill}" style="border-color:var(--color-border);color:var(--color-text-secondary)">Yorùbá</span><span class="${pill}" style="border-color:var(--color-border);color:var(--color-text-secondary)">Français</span></div>`
      + `<a href="/welcome" class="btn-primary flex items-center justify-center gap-2 w-full py-3 rounded-2xl text-sm font-semibold">Set up the app</a></section>`
      + `<section class="text-sm space-y-2" style="color:var(--color-text-secondary)"><p>${esc(m.description)}</p><h2 class="font-semibold" style="color:var(--color-text-primary)">Popular hymns</h2>${list(hymns.map(h => { const n = hymnNames(h); return link(`/hymns/${h.number}`, `Hymn ${h.number}: ${n.yoruba}`); }))}<p>${link('/hymns', 'All 457 hymns')}</p></section></div>`;
    return { ...m, reading: true, screen: 'src/pages/Home.tsx', jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE, url: `${origin}/` }], body };
  }
  if (parts.length === 1) {
    const m = STATIC[`/${parts[0]}`];
    return m ? { ...m, trail: [[m.kind ?? m.title, `/${parts[0]}`]], body: await staticBody(origin, `/${parts[0]}`, m), reading: true, screen: SCREENS[`/${parts[0]}`] ? `src/pages/${SCREENS[`/${parts[0]}`]}.tsx` : undefined } : null;
  }
  const [section, id, extra] = parts;

  switch (section) {
    case 'articles': {
      if (!/^[0-9a-f-]{36}$/.test(id)) return null;
      const [a] = await rest(`articles?id=eq.${id}&status=eq.published&select=title,summary,body,author_name,published_at,kind`);
      if (!a) return null;
      const description = clip(a.summary || plain(a.body));
      return {
        title: a.title, description, kind: 'Article', type: 'article', reading: true, screen: 'src/pages/ArticleDetail.tsx', trail: [['Articles', '/articles'], [a.title, url.pathname]],
        jsonLd: [{ '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description, datePublished: a.published_at, author: { '@type': 'Person', name: a.author_name }, publisher: { '@type': 'Organization', name: SITE } }],
        image: `${origin}/api/og?${new URLSearchParams({ title: a.title, sub: `by ${a.author_name}`, kind: 'Article' })}`,
        body: `<article><h1>${esc(a.title)}</h1><p>By ${esc(a.author_name)}</p>${String(a.body ?? '').split(/\n{2,}/).map(p => `<p>${esc(plain(p))}</p>`).join('')}</article>`,
      };
    }
    case 'live': {
      if (!/^[0-9a-f-]{36}$/.test(id)) return null;
      const [s] = await rest(`livestreams?id=eq.${id}&select=title,description,status,scheduled_at,started_at,parish_id`);
      if (!s) return null;
      const [p] = await rest(`parish_directory?id=eq.${s.parish_id}&select=name`);
      const when = s.status === 'live' ? 'Live now' : s.scheduled_at ? new Date(s.scheduled_at).toUTCString().slice(0, 22) : 'Broadcast';
      return {
        title: `${s.title}: ${p?.name ?? 'Live'}`, description: clip(s.description || `${when}. Watch with us on ${SITE}.`), kind: s.status === 'live' ? '● LIVE' : 'Broadcast', type: 'video.other',
        trail: [['Online Church', '/live'], [s.title, url.pathname]],
        jsonLd: [{ '@context': 'https://schema.org', '@type': 'BroadcastEvent', name: s.title, isLiveBroadcast: true, startDate: s.started_at ?? s.scheduled_at, publishedOn: { '@type': 'BroadcastService', name: p?.name } }],
        image: `${origin}/api/og?${new URLSearchParams({ title: s.title, sub: `${p?.name ?? ''} · ${when}`, kind: s.status === 'live' ? 'LIVE' : 'Broadcast' })}`,
      };
    }
    case 'directory': {
      // A parish from the Church's published list, or one that joined the app
      let p: any;
      if (/^[0-9a-f-]{36}$/.test(id)) [p] = await rest(`parish_directory?id=eq.${id}&select=name,city,state_region,country,address,shepherd_name,kind,cover_url`);
      else if (/^listed-[a-z0-9-]+$/.test(id)) p = ((await data(origin, 'parishes_listed.json')) ?? []).find((x: any) => x.id === id);
      if (!p) return null;
      const where = [p.city, p.state_region, p.country].filter(Boolean).join(', ');
      const what = p.kind === 'ministry' ? 'Ministry' : `${CHURCH} parish`;
      return {
        title: `${p.name}${p.city ? `, ${p.city}` : ''}`,
        description: clip(`${what}${where ? ` in ${where}` : ''}${p.shepherd_name ? `. Shepherd: ${p.shepherd_name}` : ''}. Address, services, events and livestreams.`),
        kind: p.kind === 'ministry' ? 'Ministry' : 'Parish', image: p.cover_url || undefined, reading: true, screen: 'src/pages/ParishPage.tsx',
        trail: [['Parishes', '/directory'], [p.name, url.pathname]],
        jsonLd: [{ '@context': 'https://schema.org', '@type': 'Church', name: p.name, address: { '@type': 'PostalAddress', streetAddress: p.address || undefined, addressLocality: p.city || undefined, addressRegion: p.state_region || undefined, addressCountry: p.country || undefined }, ...(p.latitude && p.longitude ? { geo: { '@type': 'GeoCoordinates', latitude: p.latitude, longitude: p.longitude } } : {}) }],
        body: `<h1>${esc(p.name)}</h1><p>${esc(what)}${where ? ` in ${esc(where)}` : ''}.</p>${p.address ? `<p>Address: ${esc(p.address)}</p>` : ''}${p.shepherd_name ? `<p>Shepherd: ${esc(p.shepherd_name)}</p>` : ''}<p>${link('/directory', 'All parishes')}</p>`,
      };
    }
    case 'people': {
      if (!/^[0-9a-f-]{36}$/.test(id)) return null;
      const [p] = await rest(`public_profiles?id=eq.${id}&select=display_name,church_title,rank,office,office_scope,bio,avatar_url`);
      if (!p || !p.display_name) return null;
      const name = [p.church_title, p.display_name].filter(Boolean).join(' ');
      const role = [p.rank, [p.office, p.office_scope].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
      return {
        title: name, description: clip(p.bio || role || `Member of the ${CHURCH}`), kind: 'Profile', type: 'profile', image: p.avatar_url || undefined,
        jsonLd: [{ '@context': 'https://schema.org', '@type': 'Person', name, jobTitle: role || undefined }],
      };
    }
    case 'hymns': {
      const all = await hymnList(origin);
      const at = all.findIndex((x: any) => String(x.number) === id);
      if (at < 0) return null;
      const h = all[at];
      const n = hymnNames(h);
      const section = h.section?.english ? ` · ${h.section.english}` : '';
      const lines = (h.verses ?? []).flatMap((v: any) => v.yoruba_lines ?? []);
      const english = (h.verses ?? []).flatMap((v: any) => v.english_lines ?? []);
      const name = `${n.yoruba}${n.english ? ` (${n.english})` : ''}`;
      const verses = (h.verses ?? []).map((v: any) => {
        const label = v.kind === 'chorus' ? 'Chorus' : `Verse ${v.number ?? ''}`.trim();
        return `<h3>${esc(label)}</h3><p lang="yo">${(v.yoruba_lines ?? []).map(esc).join('<br>')}</p>${v.english_lines?.length ? `<p lang="en">${v.english_lines.map(esc).join('<br>')}</p>` : ''}`;
      }).join('');
      const prev = all[at - 1], next = all[at + 1];
      return {
        title: `CCC Hymn ${h.number}: ${name}`,
        description: clip(`${lines.slice(0, 2).join(' ')}${english.length ? ` · ${english.slice(0, 2).join(' ')}` : ''}. Celestial Church of Christ hymn ${h.number}, lyrics in Yorùbá and English${section}.`),
        kind: `Hymn ${h.number}`, reading: true, screen: 'src/pages/HymnDetail.tsx', inline: ['__CW_HYMN__', { hymn: h, prev: prev?.number ?? null, next: next?.number ?? null }],
        trail: [['CCC Hymnal', '/hymns'], [`Hymn ${h.number}`, url.pathname]],
        jsonLd: [{ '@context': 'https://schema.org', '@type': 'MusicComposition', name: `CCC Hymn ${h.number}: ${n.yoruba}`, alternateName: n.english || undefined, inLanguage: ['yo', 'en'], genre: 'Hymn', isPartOf: { '@type': 'CreativeWork', name: 'Celestial Church of Christ Hymnal' }, lyrics: { '@type': 'CreativeWork', text: [...lines, ...english].join('\n') } }],
        image: `${origin}/api/og?${new URLSearchParams({ title: n.yoruba || `Hymn ${h.number}`, sub: n.english, kind: `CCC Hymn ${h.number}` })}`,
        body: `<div class="p-4 max-w-3xl mx-auto pb-36"><header class="text-center mb-8">`
          + `<div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl text-2xl font-black font-[Outfit] mb-3" style="background-color:var(--color-accent-gold);color:var(--color-text-on-accent)">${esc(h.number)}</div>`
          + `<h1 class="text-xl md:text-2xl font-bold font-[Outfit] leading-snug" style="color:var(--color-text-primary)" lang="yo">${esc(n.yoruba || n.english)}</h1>`
          + `${n.english && n.yoruba ? `<p class="text-sm mt-1 italic" style="color:var(--color-text-secondary)">${esc(n.english)}</p>` : ''}`
          + `${h.section?.english ? `<p class="text-xs mt-2 uppercase font-bold tracking-wider" style="color:var(--color-text-muted)">${esc(h.section.english)}</p>` : ''}</header>`
          + `<article class="space-y-7" style="line-height:1.6;font-size:1.15rem;font-family:Georgia,'Times New Roman',serif">${(h.verses ?? []).map((v: any) => {
              const label = v.kind === 'chorus' ? 'Ègbè' : String(v.number ?? '');
              return `<div class="grid grid-cols-[2.25rem_1fr] gap-x-2"><div class="pt-[0.2em] text-right"><span class="font-[Outfit] font-bold text-[0.8em]" style="color:var(--color-accent-brand)">${esc(label)}</span></div>`
                + `<div class="grid gap-3 md:grid-cols-2 md:gap-8${v.kind === 'chorus' ? ' italic' : ''}"><p lang="yo" class="text-[0.9em] md:text-[1em]" style="color:var(--color-text-primary)">${(v.yoruba_lines ?? []).map(esc).join('<br>')}</p>`
                + `${v.english_lines?.length ? `<p lang="en" class="text-[0.9em] md:text-[1em]" style="color:var(--color-text-secondary)">${v.english_lines.map(esc).join('<br>')}</p>` : ''}</div></div>`;
            }).join('')}</article>`
          + `<p class="flex justify-between text-sm font-semibold mt-8" style="color:var(--color-accent-brand)">${prev ? link(`/hymns/${prev.number}`, `‹ Hymn ${prev.number}`) : '<span></span>'} ${link('/hymns', 'All hymns')} ${next ? link(`/hymns/${next.number}`, `Hymn ${next.number} ›`) : '<span></span>'}</p></div>`,
      };
    }
    case 'stories': {
      if (!/^(bs|cl)-[a-z0-9-]+$/.test(id)) return null;
      const s = await data(origin, `stories/${id}.json`);
      if (!s?.title) return null;
      return {
        title: `${s.title}: a Bible story for children`, description: clip(s.paragraphs?.[0] ?? ''), kind: `Story ${s.number ?? ''}`.trim(), type: 'article', reading: true, screen: 'src/pages/StoryDetail.tsx',
        trail: [['Bible stories', '/stories'], [s.title, url.pathname]],
        image: s.image?.src ? `${origin}${s.image.src}` : undefined,
        jsonLd: [{ '@context': 'https://schema.org', '@type': 'Article', headline: s.title, audience: { '@type': 'PeopleAudience', suggestedMaxAge: 12 }, publisher: { '@type': 'Organization', name: SITE } }],
        body: `<article class="max-w-2xl mx-auto px-4 py-6">${s.image?.src ? `<img src="${esc(s.image.src)}" alt="" class="w-full rounded-2xl" width="800" height="600">` : ''}<h1 class="text-2xl font-bold font-[Outfit] mt-4" style="color:var(--color-text-primary)">${esc(s.title)}</h1>${s.ref ? `<p class="text-sm" style="color:var(--color-text-muted)">${esc(s.ref)}</p>` : ''}${(s.paragraphs ?? []).map((p: string) => `<p>${esc(p)}</p>`).join('')}${s.questions?.length ? `<h2>Questions</h2>${list(s.questions.map(esc))}` : ''}</article><p>${link('/stories', 'All Bible stories')}</p>`,
      };
    }
    case 'bible': {
      const books: any[] = (await data(origin, 'bible/books.json')) ?? [];
      const book = books.find(b => bibleSlug(b.name) === id.toLowerCase());
      const chapter = Number(extra);
      if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > book.chapterCount) return null;
      const file = `${book.name.replace(/\s+/g, '')}.json`;
      const [en, yo] = await Promise.all([data(origin, `bible/en/${file}`), data(origin, `bible/yo/${file}`)]);
      const verses = (d: any) => d?.chapters?.find((c: any) => Number(c.chapter) === chapter)?.verses ?? [];
      const e = verses(en), y = verses(yo);
      const first = e[0]?.text ?? '';
      const ref = `${book.name} ${chapter}`;
      const nextRef = chapter < book.chapterCount ? `/bible/${id}/${chapter + 1}` : null;
      const prevRef = chapter > 1 ? `/bible/${id}/${chapter - 1}` : null;
      return {
        title: `${ref} KJV and Yorùbá Bible`,
        description: clip(first ? `${ref}:1 “${first}” Read ${ref} in the King James Version and in Yorùbá.` : `Read ${ref} in the King James Version and in Yorùbá.`),
        kind: 'Holy Bible', trail: [['Holy Bible', '/bible'], [ref, url.pathname]], reading: true, screen: 'src/pages/BibleChapter.tsx', preload: url.searchParams.get('lang') ? [] : [`/data/bible/en/${file}`],
        image: `${origin}/api/og?${new URLSearchParams({ title: ref, sub: clip(first, 120), kind: 'Holy Bible' })}`,
        body: `<div class="max-w-2xl mx-auto px-4 py-5 pb-24"><h1 class="text-2xl font-bold font-[Outfit] mb-1" style="color:var(--color-text-primary)">${esc(ref)}</h1><p class="text-xs mb-5" style="color:var(--color-text-muted)">King James Version</p>`
          + `<p style="font-family:Georgia,'Times New Roman',serif;font-size:1.15rem;line-height:1.8;color:var(--color-text-primary)">${e.map((v: any) => `<sup style="color:var(--color-accent-gold);font-weight:700">${esc(v.verse)}</sup> ${esc(v.text)}`).join(' ')}</p>`
          + `${y.length ? `<h2 lang="yo" class="text-lg font-bold font-[Outfit] mt-8 mb-3" style="color:var(--color-text-primary)">${esc(ref)} ní Yorùbá</h2><p lang="yo" style="font-family:Georgia,'Times New Roman',serif;font-size:1.05rem;line-height:1.8;color:var(--color-text-secondary)">${y.map((v: any) => `<sup>${esc(v.verse)}</sup> ${esc(v.text)}`).join(' ')}</p>` : ''}`
          + `<p class="flex justify-between text-sm font-semibold mt-8" style="color:var(--color-accent-brand)">${prevRef ? link(prevRef, `‹ ${book.name} ${chapter - 1}`) : '<span></span>'} ${link('/bible', 'All books')} ${nextRef ? link(nextRef, `${book.name} ${chapter + 1} ›`) : '<span></span>'}</p></div>`,
      };
    }
    case 'services': {
      const s = (await serviceList(origin)).find((x: any) => x.id === id);
      if (!s) return null;
      const steps = (s.steps ?? []).filter((st: any) => !st.isHeader && st.text).map((st: any) => esc(st.text));
      const when = [s.day, s.time].filter(Boolean).join(', ');
      return {
        title: `${s.displayName}: Order of Service`,
        description: clip(`The order of the ${s.displayName}${when ? ` (${when})` : ''} of the ${CHURCH}, step by step, with hymns and readings.`),
        kind: 'Order of Service', trail: [['Order of Service', '/services'], [s.displayName, url.pathname]], reading: true, screen: 'src/pages/ServiceDetail.tsx',
        jsonLd: [{ '@context': 'https://schema.org', '@type': 'HowTo', name: `${s.displayName}: Order of Service`, step: steps.slice(0, 60).map((t: string, i: number) => ({ '@type': 'HowToStep', position: i + 1, text: t })) }],
        body: `<article class="max-w-2xl mx-auto px-4 py-6"><h1 class="text-2xl font-bold font-[Outfit]" style="color:var(--color-text-primary)">${esc(s.displayName)}: Order of Service</h1>${when ? `<p class="text-sm mt-1" style="color:var(--color-text-muted)">${esc(when)}</p>` : ''}${steps.length ? `<ol class="mt-5 space-y-3 text-base leading-relaxed" style="color:var(--color-text-primary)">${steps.map((t: string) => `<li>${t}</li>`).join('')}</ol>` : ''}</article><p>${link('/services', 'All services')}</p>`,
      };
    }
    case 'lessons':
      return /^\d{4}-\d{2}-\d{2}$/.test(id) ? { title: `Bible lessons for ${id}`, description: `The readings of the ${CHURCH} for this day.`, kind: 'Bible lessons', trail: [['Bible lessons', '/lessons'], [id, url.pathname]] } : null;
  }
  return null;
}

export function inject(html: string, url: URL, m: Meta): string {
  const title = url.pathname === '/' ? `${SITE}: ${m.title}` : `${m.title} | ${SITE}`;
  const image = m.image ?? `${url.origin}/api/og?${new URLSearchParams({ title: m.title, sub: clip(m.description, 110), kind: m.kind ?? SITE })}`;
  const canonical = `${url.origin}${url.pathname}`;
  const crumbs = m.trail?.length ? [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [[SITE, '/'], ...m.trail].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${url.origin}${path}` })) }] : [];
  const ld = [...(m.jsonLd ?? []), ...crumbs];
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:type" content="${m.type ?? 'website'}" />`,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(m.title)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    ...ld.map(x => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`),
    ...(m.preload ?? []).map(href => `<link rel="preload" as="fetch" href="${esc(href)}" crossorigin />`),
    ...(m.screenFiles ?? []).map(href => `<link rel="modulepreload" crossorigin href="${esc(href)}" />`),
    m.inline ? `<script>window.${m.inline[0]}=${JSON.stringify(m.inline[1]).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')}</script>` : '',
  ].join('\n    ');
  // Replace the defaults in index.html
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta (name|property)="(description|og:[a-z:]+|twitter:[a-z:]+)"[^>]*>\s*/g, '')
    .replace(/<link rel="canonical"[^>]*>\s*/, '')
    .replace('</head>', `    ${tags}\n  </head>`);
  // The page's own words, until the app draws over them: in plain view on a page someone came to read,
  // under the loading screen elsewhere
  const words = m.body ?? `<h1>${esc(m.title)}</h1><p>${esc(m.description)}</p>`;
  const body = m.reading
    ? `<main id="cw-page" style="background-color:var(--color-bg-primary);min-height:100vh">${words}<div class="max-w-2xl mx-auto px-4 pb-24 text-sm" style="color:var(--color-text-muted)">${nav()}</div></main>`
    : `<main id="cw-page" style="max-width:720px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;line-height:1.6;color:#1A1A2E">${words}${nav()}</main>`;
  if (m.reading) {
    out = out.replace(/<div id="splash"[\s\S]*?<span class="splash-dots">[\s\S]*?<\/span>\s*<\/div>/, '');
    return out.replace('<div id="root">', `<div id="root">\n      ${body}`);
  }
  return out.replace(/(<div id="root">[\s\S]*?<div id="splash"[\s\S]*?<span class="splash-dots">[\s\S]*?<\/span>\s*<\/div>)/, `$1\n      ${body}`);
}

let shell: { origin: string; at: number; html: string } | null = null;

/** Let Vercel serve the request as if there were no middleware */
const passThrough = () => new Response(null, { headers: { 'x-middleware-next': '1' } });

export default async function middleware(request: Request): Promise<Response> {
  if (request.method !== 'GET') return passThrough();
  const url = new URL(request.url);
  let html: string;
  try {
    if (shell && shell.origin === url.origin && Date.now() - shell.at < 60_000) html = shell.html;
    else {
      const page = await fetch(`${url.origin}/index.html`, { headers: { accept: 'text/html' } });
      if (!page.ok) return passThrough();
      html = await page.text();
      shell = { origin: url.origin, at: Date.now(), html };
    }
  } catch {
    return passThrough();
  }
  let meta: Meta | null = null;
  try { meta = await metaFor(url); } catch { meta = null; }
  if (!meta) return passThrough();
  if (meta.screen) meta.screenFiles = await screenFiles(url.origin, meta.screen).catch(() => []);
  return new Response(inject(html, url, meta), {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // Previews may be cached briefly at the edge; the app itself still updates through its service worker
      'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
