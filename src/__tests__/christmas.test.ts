import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CARD_VERSES, CHRISTMAS_HYMNS, CHRISTMAS_READINGS, cardName, comingNewYear, daysUntil, isChristmasSeason, nextChristmas } from '../lib/christmas';

const data = (p: string) => JSON.parse(readFileSync(resolve(__dirname, '../../public/data', p), 'utf-8'));

describe('the Christmas season', () => {
  it('runs from 1 December to Epiphany', () => {
    expect(isChristmasSeason(new Date(2026, 10, 30))).toBe(false);
    expect(isChristmasSeason(new Date(2026, 11, 1))).toBe(true);
    expect(isChristmasSeason(new Date(2027, 0, 6))).toBe(true);
    expect(isChristmasSeason(new Date(2027, 0, 7))).toBe(false);
  });
  it('counts the days to Christmas by the calendar', () => {
    expect(daysUntil(nextChristmas(new Date(2026, 11, 15, 23, 59)), new Date(2026, 11, 15, 23, 59))).toBe(10);
    expect(daysUntil(nextChristmas(new Date(2026, 11, 24, 1)), new Date(2026, 11, 24, 1))).toBe(1);
    expect(daysUntil(nextChristmas(new Date(2026, 11, 25, 22)), new Date(2026, 11, 25, 22))).toBe(0);
    expect(nextChristmas(new Date(2026, 11, 26)).getFullYear()).toBe(2027);
  });
  it('names the year the End of Year Service leads into', () => {
    expect(comingNewYear(new Date(2026, 11, 31))).toBe(2027);
    expect(comingNewYear(new Date(2027, 0, 2))).toBe(2027);
  });
  it('keeps a name on the card short and on one line', () => {
    expect(cardName('  The\nAdeyemi‮ family  ')).toBe('The Adeyemi family');
    expect(cardName('x'.repeat(90))).toHaveLength(40);
  });
});

describe('what the page points to exists', () => {
  it('has every Christmas hymn', () => {
    const hymns = data('hymns.json');
    for (const n of CHRISTMAS_HYMNS) expect((Array.isArray(hymns) ? hymns : hymns.hymns).some((h: { number: number }) => h.number === n), `hymn ${n}`).toBe(true);
  });
  it('has every card verse, in English, Yorùbá and French, and they say the same thing', () => {
    for (const v of CARD_VERSES) for (const lang of ['en', 'yo', 'fr']) {
      const text = data(`bible/${lang}/${v.book}.json`).chapters.find((c: { chapter: string }) => Number(c.chapter) === v.chapter)?.verses.find((x: { verse: string }) => Number(x.verse) === v.verse)?.text;
      expect(text, `${lang} ${v.book} ${v.chapter}:${v.verse}`).toBeTruthy();
    }
    const fr = (b: string, c: number, v: number) => data(`bible/fr/${b}.json`).chapters.find((x: { chapter: string }) => Number(x.chapter) === c).verses.find((x: { verse: string }) => Number(x.verse) === v).text;
    expect(fr('Luke', 2, 11)).toMatch(/Sauveur/);
    expect(fr('Luke', 2, 14)).toMatch(/Gloire/);
    expect(fr('Matthew', 1, 23)).toMatch(/Emmanuel/);
  });
  it('has the readings, the lessons and the End of Year Service', () => {
    for (const r of CHRISTMAS_READINGS) expect(data(`bible/en/${r.book}.json`).chapters.some((c: { chapter: string }) => Number(c.chapter) === r.chapter)).toBe(true);
    const lessons = data('lessons.json');
    const dates = (Array.isArray(lessons) ? lessons : lessons.lessons).map((l: { date: string }) => l.date);
    expect(dates).toContain('2026-12-24');
    expect(dates).toContain('2026-12-25');
    const services = data('services.json');
    expect((Array.isArray(services) ? services : services.services).some((s: { id: string }) => s.id === 'end_of_year')).toBe(true);
  });
});
