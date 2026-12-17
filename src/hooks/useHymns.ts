import { useState, useEffect, useMemo } from 'react';
import { Hymn, HymnCategory, HymnVerse } from '../types';
import { searchHymns, filterByCategory } from '../utils/search';

// Cache the in-flight promise so pages mounting together share one fetch
let hymnsPromise: Promise<Hymn[]> | null = null;
/** The hymnal once it has arrived, for a screen's first drawing */
let hymnsHere: Hymn[] | null = null;

export function loadHymns(): Promise<Hymn[]> {
  if (!hymnsPromise) {
    hymnsPromise = fetchHymns().then(h => { hymnsHere = h; return h; }).catch(err => {
      hymnsPromise = null; // allow a retry after a failure
      throw err;
    });
  }
  return hymnsPromise;
}

async function fetchHymns(): Promise<Hymn[]> {
  const response = await fetch('/data/hymns.json');
  if (!response.ok) throw new Error(`Couldn't load hymns (HTTP ${response.status})`);
  const raw: any[] = await response.json();
  return raw.map(normalizeHymn);
}

/** Map snake_case JSON fields (written by scripts/build_hymns.py) to the camelCase interface */
export function normalizeHymn(h: any): Hymn {
  const verses: HymnVerse[] = (h.verses || []).map((v: any) => ({
    kind: v.kind === 'chorus' ? 'chorus' : 'verse',
    number: v.number ?? null,
    englishLines: v.english_lines ?? [],
    yorubaLines: v.yoruba_lines ?? [],
    repeat: v.repeat ?? false,
  }));

  return {
    number: h.number,
    yorubaTitle: h.yoruba_title ?? null,
    englishTitle: h.english_title ?? null,
    section: h.section ?? null,
    yorubaLyrics: h.yoruba_lyrics ?? h.yorubaLyrics ?? '',
    englishLyrics: h.english_lyrics ?? h.englishLyrics ?? '',
    solfaNotation: h.solfa_notation ?? h.solfaNotation ?? null,
    categories: h.categories ?? [],
    needsClergyReview: h.needs_clergy_review ?? h.needsClergyReview ?? false,
    needsVerseSplitReview: h.needs_verse_split_review ?? h.needsVerseSplitReview ?? false,
    verses,
  };
}

export function useHymns() {
  const [hymns, setHymns] = useState<Hymn[]>(() => hymnsHere ?? []);
  const [loading, setLoading] = useState(() => !hymnsHere);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hymnsHere) return;
    loadHymns()
      .then(setHymns)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return { hymns, loading, error };
}

export function useHymnSearch(query: string, categories: HymnCategory[] = []) {
  const { hymns, loading, error } = useHymns();

  const results = useMemo(() => {
    let filtered = hymns;
    if (categories.length > 0) {
      filtered = filterByCategory(filtered, categories);
    }
    if (query.trim()) {
      filtered = searchHymns(filtered, query);
    }
    return filtered;
  }, [hymns, query, categories]);

  return { results, loading, error, total: hymns.length, hymns };
}

/** One hymn on its own: a small file, so a hymn opened from a link draws before the whole hymnal has arrived */
async function fetchOneHymn(number: number): Promise<{ hymn: Hymn; prev: number | null; next: number | null } | null> {
  try {
    const r = await fetch(`/data/hymns/${number}.json`);
    if (!r.ok) return null;
    const d = await r.json();
    return { hymn: normalizeHymn(d.hymn), prev: d.prev ?? null, next: d.next ?? null };
  } catch { return null; }
}

/** The hymn the server put in the page (middleware.ts), when this is the one it was for */
function hymnInPage(number: number): { number: number; hymn: Hymn; prev: number | null; next: number | null } | null {
  const d = (window as unknown as { __CW_HYMN__?: { hymn?: { number?: number }; prev?: number | null; next?: number | null } }).__CW_HYMN__;
  if (!d?.hymn || d.hymn.number !== number) return null;
  try { return { number, hymn: normalizeHymn(d.hymn), prev: d.prev ?? null, next: d.next ?? null }; } catch { return null; }
}

export function useHymn(number: number) {
  const { hymns, loading, error } = useHymns();
  const [single, setSingle] = useState<{ number: number; hymn: Hymn; prev: number | null; next: number | null } | null>(() => hymnInPage(number));
  const haveAll = hymns.length > 0;

  useEffect(() => {
    if (haveAll || single?.number === number) return;
    let live = true;
    void fetchOneHymn(number).then(one => { if (live && one) setSingle({ number, ...one }); });
    return () => { live = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [number, haveAll]);

  const { hymn, prevNumber, nextNumber } = useMemo(() => {
    if (!haveAll && single?.number === number) return { hymn: single.hymn, prevNumber: single.prev, nextNumber: single.next };
    const index = hymns.findIndex(h => h.number === number);
    return {
      hymn: index >= 0 ? hymns[index] : null,
      // Hymn numbers have gaps (reserved ranges), so neighbours come from the list itself
      prevNumber: index > 0 ? hymns[index - 1].number : null,
      nextNumber: index >= 0 && index < hymns.length - 1 ? hymns[index + 1].number : null,
    };
  }, [hymns, number, haveAll, single]);

  return { hymn, prevNumber, nextNumber, loading: loading && !hymn, error: hymn ? null : error };
}
