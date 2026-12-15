import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Music, BookOpen, MapPin, Flame, Download, Share2, CalendarDays, WifiOff } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle';
import { useHymns } from '../hooks/useHymns';
import { displayTitle } from '../utils/hymnText';
import { trackEvent } from '../hooks/useAnalytics';
import { ShareRow } from '../components/ShareRow';
import { showToast } from '../components/Toast';
import { CARD_VERSES, CHRISTMAS_HYMNS, CHRISTMAS_READINGS, BOOK_NAMES, FROM, GREETING, cardName, comingNewYear, daysUntil, nextChristmas, type CardLanguage } from '../lib/christmas';
import { getUILanguage, tr, trf, useT } from '../i18n';

const card = { backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' };
const muted = { color: 'var(--color-text-muted)' };
const slug = (book: string) => book.toLowerCase().replace(/\s+/g, '-');
const W = 1080, H = 1350;

function Section({ icon, title, children, id }: { icon: React.ReactNode; title: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="space-y-3 scroll-mt-20">
      <h2 className="flex items-center gap-2 text-lg font-bold font-[Outfit]" style={{ color: 'var(--color-text-primary)' }}>
        <span style={{ color: 'var(--color-accent-gold)' }}>{icon}</span>{tr(title)}
      </h2>
      {children}
    </section>
  );
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) { out.push(line); line = word; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** A Christmas card to send: the greeting, a verse and who it is from, in the reader's language */
async function drawCard(canvas: HTMLCanvasElement, verse: string, reference: string, lang: CardLanguage, from: string) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  await Promise.all([document.fonts.load('800 96px Outfit'), document.fonts.load('600 40px Inter')]).catch(() => {});
  ctx.fillStyle = '#0B1B44';
  ctx.fillRect(0, 0, W, H);
  try {
    const bg = await loadImage('/backgrounds/stars.jpg');
    const s = Math.max(W / bg.width, H / bg.height), w = bg.width * s, h = bg.height * s;
    ctx.drawImage(bg, (W - w) / 2, (H - h) / 2, w, h);
    ctx.fillStyle = 'rgba(8,10,40,.45)';
    ctx.fillRect(0, 0, W, H);
  } catch { /* the plain blue stays */ }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  // A star over the greeting
  ctx.fillStyle = '#E8C36A';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 22 : 56, a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(W / 2 + r * Math.cos(a), 170 + r * Math.sin(a));
  }
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  let size = 104;
  ctx.font = `800 ${size}px Outfit, "Segoe UI", sans-serif`;
  while (ctx.measureText(GREETING[lang]).width > W - 120 && size > 60) { size -= 6; ctx.font = `800 ${size}px Outfit, "Segoe UI", sans-serif`; }
  ctx.fillText(GREETING[lang], W / 2, 270);
  ctx.fillStyle = '#E8C36A';
  ctx.fillRect(W / 2 - 70, 270 + size + 36, 140, 6);
  let vs = 50;
  let lines: string[] = [];
  do {
    ctx.font = `600 ${vs}px Inter, "Segoe UI", sans-serif`;
    lines = wrap(ctx, `“${verse.replace(/^[“"]|[”"]$/g, '')}”`, W - 180);
    if (lines.length * vs * 1.4 <= 520) break;
    vs -= 4;
  } while (vs > 30);
  ctx.fillStyle = '#FFFFFF';
  const top = 270 + size + 90;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, top + i * vs * 1.4));
  ctx.font = `700 38px Inter, "Segoe UI", sans-serif`;
  ctx.fillStyle = '#E8C36A';
  ctx.fillText(reference, W / 2, top + lines.length * vs * 1.4 + 24);
  if (from) {
    ctx.font = `700 50px Outfit, "Segoe UI", sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(FROM[lang].replace('{name}', from), W / 2, H - 290, W - 120);
  }
  try {
    const logo = await loadImage('/pwa-192x192.png');
    ctx.save(); ctx.beginPath(); ctx.roundRect(W / 2 - 230, H - 150, 64, 64, 14); ctx.clip(); ctx.drawImage(logo, W / 2 - 230, H - 150, 64, 64); ctx.restore();
  } catch { /* the words alone */ }
  ctx.textAlign = 'left';
  ctx.font = `700 34px Outfit, "Segoe UI", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('CelestialWorship', W / 2 - 150, H - 146);
  ctx.font = `500 26px Inter, "Segoe UI", sans-serif`;
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.fillText('celestialworship.online', W / 2 - 150, H - 104);
}

function CardMaker() {
  const lang: CardLanguage = (['en', 'yo', 'fr'] as const).find(l => l === getUILanguage()) ?? 'en';
  const [pick, setPick] = useState(0);
  const [name, setName] = useState(() => { try { return JSON.parse(localStorage.getItem('cw-profile') || '{}').displayName ?? ''; } catch { return ''; } });
  const [verses, setVerses] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let live = true;
    Promise.all(CARD_VERSES.map(async v => {
      const book = await (await fetch(`/data/bible/${lang}/${v.book}.json`)).json();
      return book.chapters.find((c: { chapter: string | number }) => Number(c.chapter) === v.chapter)?.verses.find((x: { verse: string | number }) => Number(x.verse) === v.verse)?.text ?? '';
    })).then(t => { if (live) setVerses(t); }).catch(() => {});
    return () => { live = false; };
  }, [lang]);

  const v = CARD_VERSES[pick];
  const reference = `${BOOK_NAMES[lang][v.book]} ${v.chapter}:${v.verse}`;
  useEffect(() => {
    if (!verses[pick] || !canvas.current) return;
    const t = setTimeout(() => { void drawCard(canvas.current!, verses[pick], reference, lang, cardName(name)); }, 150);
    return () => clearTimeout(t);
  }, [verses, pick, reference, lang, name]);

  const picture = () => new Promise<Blob | null>(ok => {
    const c = canvas.current;
    if (!c) { ok(null); return; }
    c.toBlob(ok, 'image/jpeg', 0.9);
  });
  const message = `${GREETING[lang]}! ${trf('Make your own Christmas card on CelestialWorship: {link}', { link: 'https://celestialworship.online/christmas' })}`;

  const share = async () => {
    setBusy(true);
    try {
      const blob = await picture();
      if (!blob) return;
      const file = new File([blob], 'christmas-card.jpg', { type: 'image/jpeg' });
      trackEvent('share', { what: 'christmas_card', verse: reference });
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], text: message }); } catch { /* closed */ }
        return;
      }
      save(blob);
      showToast(tr('Card saved. Send it from your photos.'));
    } finally { setBusy(false); }
  };
  const save = (blob: Blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'christmas-card.jpg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
  };
  const download = async () => { const b = await picture(); if (b) { trackEvent('share', { what: 'christmas_card_download' }); save(b); } };

  return (
    <div className="rounded-3xl border p-4 space-y-4" style={card}>
      <canvas ref={canvas} width={W} height={H} className="w-full max-w-sm mx-auto rounded-2xl block bg-[#0B1B44]" aria-label={tr('Your Christmas card')} />
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={tr('Choose a verse')}>
        {CARD_VERSES.map((cv, i) => (
          <button key={i} role="radio" aria-checked={pick === i} onClick={() => setPick(i)} className="py-2 rounded-xl text-xs font-semibold border"
                  style={pick === i ? { backgroundColor: 'var(--color-accent-brand)', color: 'var(--color-text-on-accent)', borderColor: 'transparent' } : { borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>
            {BOOK_NAMES[lang][cv.book]} {cv.chapter}:{cv.verse}
          </button>
        ))}
      </div>
      <label className="block text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>{tr('Your name on the card (optional)')}
        <input value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder={tr('e.g. The Adeyemi family')}
               className="mt-1 w-full rounded-xl px-3 py-2.5 text-sm border outline-none font-normal" style={{ backgroundColor: 'var(--color-bg-primary)', borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }} />
      </label>
      <div className="flex gap-2">
        <button onClick={() => void share()} disabled={busy || !verses[pick]} className="btn-primary flex-1 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"><Share2 size={16} aria-hidden /> {tr('Send the card')}</button>
        <button onClick={() => void download()} disabled={!verses[pick]} aria-label={tr('Download the card')} className="px-4 rounded-xl border disabled:opacity-50" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}><Download size={18} /></button>
      </div>
    </div>
  );
}

export default function Christmas() {
  usePageTitle('christmas', 'Christmas and the New Year');
  const { lang } = useT();
  const { hymns } = useHymns();
  const now = useMemo(() => new Date(), []);
  const christmas = nextChristmas(now);
  const days = daysUntil(christmas, now);
  const newYear = comingNewYear(now);
  const christmasHymns = CHRISTMAS_HYMNS.map(n => hymns.find(h => h.number === n)).filter(Boolean);

  return (
    <div className="px-5 pt-6 pb-28 max-w-xl mx-auto space-y-10">
      <header className="space-y-3">
        <p className="text-sm font-semibold tracking-wide" style={{ color: 'var(--color-accent-gold)' }}>{tr('Halleluyah!')}</p>
        <h1 className="text-[2rem] leading-tight font-[Outfit] font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>{tr('Christmas and the New Year')}</h1>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{tr('Everything for the season in one place: cards to send, the Christmas hymns and readings, the convocation at Imeko, and the End of Year Service.')}</p>
        <div className="rounded-3xl p-5 text-white flex items-center gap-4" style={{ backgroundColor: 'var(--color-accent-brand)' }}>
          <Gift size={36} aria-hidden className="shrink-0" />
          <p className="text-lg font-bold font-[Outfit]">
            {days === 0 ? tr('Christmas is today. Merry Christmas!') : days === 1 ? tr('Christmas is tomorrow') : trf('{n} days to Christmas', { n: days })}
          </p>
        </div>
      </header>

      <Section icon={<Gift size={20} />} title="Send a Christmas card" id="card">
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{tr('Choose a verse, add your name, and send it on WhatsApp or anywhere else.')}</p>
        <CardMaker />
      </Section>

      <Section icon={<Music size={20} />} title="Christmas hymns">
        <ul className="rounded-2xl border overflow-hidden" style={card}>
          {christmasHymns.map((h, i) => (
            <li key={h!.number} style={i ? { borderTop: '1px solid var(--color-border)' } : undefined}>
              <Link to={`/hymns/${h!.number}`} className="flex items-center gap-3 px-4 py-3">
                <span className="w-10 h-10 rounded-xl grid place-items-center text-sm font-bold shrink-0" style={{ backgroundColor: 'var(--color-bg-secondary)', color: 'var(--color-accent-brand)' }}>{h!.number}</span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold truncate" style={{ color: 'var(--color-text-primary)' }}>{displayTitle(h!, 'yo')}</span>
                  <span className="block text-xs truncate" style={muted}>{displayTitle(h!, 'en')}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section icon={<BookOpen size={20} />} title="Christmas readings">
        <div className="flex flex-wrap gap-2">
          <Link to={`/lessons/${christmas.getFullYear()}-12-24`} className="px-3 py-2 rounded-xl text-sm font-semibold border" style={card}>{tr('Christmas Eve lessons')}</Link>
          <Link to={`/lessons/${christmas.getFullYear()}-12-25`} className="px-3 py-2 rounded-xl text-sm font-semibold border" style={card}>{tr('Christmas Day lessons')}</Link>
        </div>
        <ul className="space-y-2">
          {CHRISTMAS_READINGS.map(r => (
            <li key={`${r.book}${r.chapter}`}>
              <Link to={`/bible/${slug(r.book)}/${r.chapter}${lang === 'yo' || lang === 'fr' ? `?lang=${lang}` : ''}`} className="flex items-baseline justify-between gap-3 rounded-2xl border px-4 py-3" style={card}>
                <span className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>{tr(r.label)}</span>
                <span className="text-xs shrink-0" style={muted}>{r.book} {r.chapter}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section icon={<MapPin size={20} />} title="The Christmas convocation at Imeko">
        <div className="rounded-2xl border p-4 space-y-3 text-sm leading-relaxed" style={{ ...card, color: 'var(--color-text-secondary)' }}>
          <p>{tr('Every year members gather for Christmas in remembrance of the birth of Christ (Luke 2:1). The convocation is held at the Celestial City, Imeko, in Ogun State, where the Founder lies, and ends with the Christmas service.')}</p>
          <p>{tr('Holy Communion is held on Christmas Day, and anointment, given only by the Pastor, usually takes place in the Christmas and New Year period.')}</p>
          <p className="text-xs" style={muted}>{tr('Dates vary a little each year: confirm with your parish.')} {tr('Source: the Constitution of the Celestial Church of Christ.')}</p>
        </div>
        <div className="rounded-2xl p-4 flex gap-3 text-sm" style={{ backgroundColor: 'var(--color-bg-secondary)', color: 'var(--color-text-secondary)' }}>
          <WifiOff size={18} className="shrink-0 mt-0.5" aria-hidden style={{ color: 'var(--color-accent-brand)' }} />
          <p>{tr('Travelling to Imeko? The network can be weak in a large crowd. Open the hymnal, the Order of Service and the readings once before you leave, and they will be on your phone without the internet.')}</p>
        </div>
        <Link to="/events" className="text-sm font-semibold inline-flex items-center gap-1.5" style={{ color: 'var(--color-accent-brand)' }}><CalendarDays size={15} aria-hidden /> {tr('See it in the Church calendar')}</Link>
      </Section>

      <Section icon={<Flame size={20} />} title="The End of Year Service" id="new-year">
        <div className="rounded-2xl border p-4 space-y-3 text-sm leading-relaxed" style={{ ...card, color: 'var(--color-text-secondary)' }}>
          <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{trf('31 December, at 10 PM, into {year}', { year: newYear })}</p>
          <p>{tr('Each worshipper holds a lighted candle before entering the church, and the service leads the congregation into the New Year in prayer.')}</p>
          <Link to="/services/end_of_year" className="btn-primary inline-flex px-4 py-2.5 rounded-xl text-sm font-semibold">{tr('Follow the Order of Service')}</Link>
        </div>
      </Section>

      <section className="space-y-3">
        <p className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>{tr('Share this page with your parish')}</p>
        <ShareRow text={tr('Christmas hymns, readings, cards and the End of Year Service, for the Celestial Church of Christ:')} url="https://celestialworship.online/christmas" />
      </section>
    </div>
  );
}
