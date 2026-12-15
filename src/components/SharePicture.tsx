import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Download, Share2 } from 'lucide-react';
import { Sheet } from './Dialog';
import { showToast } from './Toast';
import { trackEvent } from '../hooks/useAnalytics';
import { PICTURE_BACKGROUNDS, SHAPES, canvasToBlob, drawPicture, pictureFileName, savePicture, sharePicture, type PictureContent, type PictureShape } from '../utils/shareCard';
import { tr } from '../i18n';

const SHAPE_KEY = 'cw-picture-shape';
const BG_KEY = 'cw-picture-background';
const read = <T extends string>(key: string, ok: (v: string) => boolean, fallback: T): T => {
  try { const v = localStorage.getItem(key); return v && ok(v) ? (v as T) : fallback; } catch { return fallback; }
};
const keep = (key: string, v: string) => { try { localStorage.setItem(key, v); } catch {} };

function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={tr(label)} className="flex flex-wrap gap-1.5">
      {options.map(([id, name]) => (
        <button key={id} role="radio" aria-checked={value === id} onClick={() => onChange(id)} className="px-3 py-1.5 rounded-xl text-xs font-semibold border"
                style={value === id ? { backgroundColor: 'var(--color-accent-brand)', color: 'var(--color-text-on-accent)', borderColor: 'transparent' } : { borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>{name}</button>
      ))}
    </div>
  );
}

/**
 * Share a hymn stanza or Bible verses as a picture: a live preview, the shape (WhatsApp Status, a post or a square)
 * and the background. `controls` adds choices of the caller's own, such as which stanza and which language.
 */
export function SharePictureSheet({ content, name, link, kind, controls, onClose }: {
  content: PictureContent | null;
  /** For the file name, e.g. "CCC Hymn 234" */
  name: string;
  /** Sent with the picture, so whoever receives it can open the page */
  link: string;
  kind: 'hymn' | 'verse' | 'verse_of_the_day';
  controls?: ReactNode;
  onClose: () => void;
}) {
  const [shape, setShapeState] = useState<PictureShape>(() => read(SHAPE_KEY, v => v in SHAPES, 'status'));
  const [bg, setBgState] = useState<string>(() => read(BG_KEY, v => PICTURE_BACKGROUNDS.some(b => b.id === v), 'light'));
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const setShape = (s: PictureShape) => { setShapeState(s); keep(SHAPE_KEY, s); };
  const setBg = (b: string) => { setBgState(b); keep(BG_KEY, b); };

  useEffect(() => {
    if (!content || !canvas.current) return;
    let live = true;
    setReady(false);
    const t = setTimeout(() => {
      void drawPicture(canvas.current!, content, { shape, background: PICTURE_BACKGROUNDS.find(b => b.id === bg)?.url ?? null })
        .then(() => { if (live) setReady(true); }).catch(() => {});
    }, 80);
    return () => { live = false; clearTimeout(t); };
  }, [content, shape, bg]);

  const fileName = pictureFileName(name);
  const send = async () => {
    if (!canvas.current) return;
    setBusy(true);
    try {
      const blob = await canvasToBlob(canvas.current);
      if (!blob) { showToast(tr('Couldn\'t create the image')); return; }
      trackEvent('share', { what: 'picture', kind, shape });
      const how = await sharePicture(blob, fileName, `${name}: ${link}`);
      if (how === 'saved') showToast(tr('Picture saved. Send it from your photos.'));
      else onClose();
    } finally { setBusy(false); }
  };
  const save = async () => {
    if (!canvas.current) return;
    const blob = await canvasToBlob(canvas.current);
    if (!blob) return;
    trackEvent('share', { what: 'picture_download', kind, shape });
    savePicture(blob, fileName);
    showToast(tr('Image saved'));
  };

  const { w, h } = SHAPES[shape];
  return (
    <Sheet label={tr('Share as picture')} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid place-items-center rounded-2xl p-2" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
          <canvas ref={canvas} width={w} height={h} aria-label={tr('Preview of the picture')}
                  className="rounded-xl block" style={{ height: shape === 'status' ? '46vh' : '36vh', width: 'auto', aspectRatio: `${w} / ${h}`, backgroundColor: '#0B1B44' }} />
        </div>
        {controls}
        <Chips label="Shape" value={shape} onChange={setShape} options={(Object.keys(SHAPES) as PictureShape[]).map(s => [s, tr(SHAPES[s].label)])} />
        <Chips label="Background" value={bg} onChange={setBg} options={PICTURE_BACKGROUNDS.map(b => [b.id, tr(b.name)])} />
        <div className="flex gap-2">
          <button onClick={() => void send()} disabled={busy || !ready} className="btn-primary flex-1 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"><Share2 size={16} aria-hidden /> {tr('Share the picture')}</button>
          <button onClick={() => void save()} disabled={!ready} aria-label={tr('Download the picture')} className="px-4 rounded-xl border disabled:opacity-50" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}><Download size={18} /></button>
        </div>
      </div>
    </Sheet>
  );
}

export { Chips as PictureChips };
