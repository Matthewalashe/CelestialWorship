/**
 * Christmas and the New Year: the season's dates, and the greeting cards people send from the app.
 * The Church's own material behind the page: the Constitution (the annual convocation at Christmas, Holy Communion on
 * Christmas Day, anointment by the Pastor at Christmas and the New Year) and the End of Year Service.
 */

/** From the first of December to Epiphany, the app points people to Christmas */
export function isChristmasSeason(d: Date): boolean {
  const m = d.getMonth(), day = d.getDate();
  return m === 11 || (m === 0 && day <= 6);
}

/** Whole days from one date to another, counted by the calendar, not by hours */
export function daysUntil(target: Date, now: Date): number {
  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const b = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((b - a) / 86_400_000);
}

/** The next Christmas Day: this year's until it has passed, then next year's */
export function nextChristmas(now: Date): Date {
  const thisYear = new Date(now.getFullYear(), 11, 25);
  return daysUntil(thisYear, now) >= 0 ? thisYear : new Date(now.getFullYear() + 1, 11, 25);
}

/** The year the End of Year Service leads into */
export function comingNewYear(now: Date): number {
  return now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1;
}

export const CHRISTMAS_HYMNS = [851, 852, 853, 854, 855, 909];

export const CHRISTMAS_READINGS: { book: string; chapter: number; label: string }[] = [
  { book: 'Luke', chapter: 2, label: 'The birth of Jesus, and the shepherds' },
  { book: 'Matthew', chapter: 1, label: 'Emmanuel, God with us' },
  { book: 'Matthew', chapter: 2, label: 'The wise men from the East' },
  { book: 'Isaiah', chapter: 9, label: 'Unto us a child is born' },
  { book: 'John', chapter: 1, label: 'The Word was made flesh' },
];

/** Verses for the cards. All three are numbered alike in the English, Yorùbá and French Bibles. */
export const CARD_VERSES: { book: string; chapter: number; verse: number }[] = [
  { book: 'Luke', chapter: 2, verse: 11 },
  { book: 'Luke', chapter: 2, verse: 14 },
  { book: 'Matthew', chapter: 1, verse: 23 },
];

export type CardLanguage = 'en' | 'yo' | 'fr';
export const GREETING: Record<CardLanguage, string> = { en: 'Merry Christmas', yo: 'Ẹ kú ọdún Kérésìmesì', fr: 'Joyeux Noël' };
export const FROM: Record<CardLanguage, string> = { en: 'From {name}', yo: 'Láti ọ̀dọ̀ {name}', fr: 'De la part de {name}' };
export const BOOK_NAMES: Record<CardLanguage, Record<string, string>> = {
  en: { Luke: 'Luke', Matthew: 'Matthew' },
  yo: { Luke: 'Lúùkù', Matthew: 'Mátíù' },
  fr: { Luke: 'Luc', Matthew: 'Matthieu' },
};

/** A name typed for the card, kept short and on one line */
export function cardName(input: string): string {
  return input.replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
}
