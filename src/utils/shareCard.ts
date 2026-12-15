/**
 * Pictures to share: a hymn stanza or Bible verses on a calm background, with the app's name and address so
 * whoever receives one can find the rest. Drawn on a canvas, so it works offline and needs no server.
 */

export type PictureShape = 'status' | 'post' | 'square';
export const SHAPES: Record<PictureShape, { w: number; h: number; label: string }> = {
  status: { w: 1080, h: 1920, label: 'Status' },
  post: { w: 1080, h: 1350, label: 'Post' },
  square: { w: 1080, h: 1080, label: 'Square' },
};

export const PICTURE_BACKGROUNDS: { id: string; name: string; url: string | null }[] = [
  { id: 'light', name: 'Light on blue', url: '/backgrounds/light-royal.jpg' },
  { id: 'stars', name: 'Stars', url: '/backgrounds/stars.jpg' },
  { id: 'clouds', name: 'Blue sky', url: '/backgrounds/clouds-night.jpg' },
  { id: 'glass', name: 'Stained glass', url: '/backgrounds/stained-glass.jpg' },
  { id: 'plain', name: 'Plain', url: null },
];

/** A run of lines: hymn lines keep their breaks; a Bible passage is one line that wraps */
export interface PictureBlock { lines: string[]; soft?: boolean }

export interface PictureContent {
  /** Small gold line at the top, e.g. "CCC Hymn 234" */
  kicker?: string;
  title?: string;
  blocks: PictureBlock[];
  /** Under the words, e.g. "John 3:16 (KJV)" */
  reference?: string;
}

const SANS = 'Inter, "Noto Sans", "Segoe UI", sans-serif';
const DISPLAY = 'Outfit, Inter, "Noto Sans", "Segoe UI", sans-serif';

/** Lines of text that fit a width, keeping the breaks that were there */
export function wrapLines(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure(next) > maxWidth) { out.push(line); line = word; } else line = next;
    }
    if (line) out.push(line);
  }
  return out;
}

/**
 * The largest type at which every block fits the space, and the lines at that size.
 * Below the smallest size the words are cut short with "…" rather than spill off the picture.
 */
export function fitBlocks(blocks: PictureBlock[], maxWidth: number, maxHeight: number, measureAt: (s: string, size: number) => number, sizes = [68, 62, 56, 52, 48, 44, 40, 36, 33, 30, 27]) {
  const GAP = 0.9;
  const lay = (size: number) => {
    const out = blocks.map(b => ({ soft: !!b.soft, lines: b.lines.flatMap(l => wrapLines(l, maxWidth, s => measureAt(s, size))) }));
    const height = out.reduce((h, b) => h + b.lines.length * size * 1.38, 0) + Math.max(0, out.length - 1) * size * GAP;
    return { size, blocks: out, height };
  };
  for (const size of sizes) {
    const l = lay(size);
    if (l.height <= maxHeight) return l;
  }
  const smallest = lay(sizes[sizes.length - 1]);
  const room = Math.max(1, Math.floor(maxHeight / (smallest.size * 1.38)));
  let left = room;
  const blocksCut = smallest.blocks.map(b => {
    const lines = b.lines.slice(0, Math.max(0, left));
    left -= lines.length;
    return { ...b, lines };
  }).filter(b => b.lines.length);
  const last = blocksCut[blocksCut.length - 1];
  if (last) last.lines[last.lines.length - 1] = `${last.lines[last.lines.length - 1].replace(/[\s,.;:]+$/, '')}…`;
  return { size: smallest.size, blocks: blocksCut, height: room * smallest.size * 1.38, cut: true };
}

const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string): Promise<HTMLImageElement> {
  if (!images.has(src)) {
    images.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }));
    images.get(src)!.catch(() => images.delete(src));
  }
  return images.get(src)!;
}

export async function drawPicture(canvas: HTMLCanvasElement, content: PictureContent, opts: { shape: PictureShape; background: string | null }) {
  const { w: W, h: H } = SHAPES[opts.shape];
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  await Promise.all([document.fonts?.load(`800 80px ${DISPLAY}`), document.fonts?.load(`500 40px ${SANS}`), document.fonts?.load(`italic 500 40px ${SANS}`)]).catch(() => {});

  ctx.fillStyle = '#0B1B44';
  ctx.fillRect(0, 0, W, H);
  if (opts.background) {
    try {
      const bg = await loadImage(opts.background);
      const s = Math.max(W / bg.width, H / bg.height), w = bg.width * s, h = bg.height * s;
      ctx.drawImage(bg, (W - w) / 2, (H - h) / 2, w, h);
      ctx.fillStyle = 'rgba(6,8,34,.55)';
      ctx.fillRect(0, 0, W, H);
    } catch { /* the plain blue stays */ }
  }

  const margin = 96, maxW = W - margin * 2;
  const footer = 170;
  let top = opts.shape === 'status' ? 260 : 120;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  if (content.kicker) {
    ctx.font = `700 34px ${SANS}`;
    ctx.fillStyle = '#E8C36A';
    ctx.fillText(content.kicker.toUpperCase(), W / 2, top, maxW);
    top += 62;
  }
  if (content.title) {
    let size = 70;
    ctx.font = `800 ${size}px ${DISPLAY}`;
    let lines = wrapLines(content.title, maxW, s => ctx.measureText(s).width);
    while (lines.length > 2 && size > 46) { size -= 4; ctx.font = `800 ${size}px ${DISPLAY}`; lines = wrapLines(content.title, maxW, s => ctx.measureText(s).width); }
    ctx.fillStyle = '#FFFFFF';
    lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, W / 2, top + i * size * 1.15, maxW));
    top += Math.min(2, lines.length) * size * 1.15 + 28;
    ctx.fillStyle = '#E8C36A';
    ctx.fillRect(W / 2 - 60, top, 120, 5);
    top += 50;
  }

  const refSize = 38;
  const bottom = H - footer - (content.reference ? refSize + 60 : 20);
  const fit = fitBlocks(content.blocks, maxW, bottom - top, (s, size) => { ctx.font = `500 ${size}px ${SANS}`; return ctx.measureText(s).width; });
  // The words sit in the middle of the space they have
  let y = top + Math.max(0, (bottom - top - fit.height) / 2);
  fit.blocks.forEach((b, i) => {
    if (i) y += fit.size * 0.9;
    ctx.font = `${b.soft ? 'italic ' : ''}500 ${fit.size}px ${SANS}`;
    ctx.fillStyle = b.soft ? 'rgba(255,255,255,.78)' : '#FFFFFF';
    for (const line of b.lines) { ctx.fillText(line, W / 2, y, maxW); y += fit.size * 1.38; }
  });
  if (content.reference) {
    ctx.font = `700 ${refSize}px ${SANS}`;
    ctx.fillStyle = '#E8C36A';
    ctx.fillText(content.reference, W / 2, y + 34, maxW);
  }

  // Who it is from, and where to find the rest
  const fy = H - footer + 40;
  try {
    const logo = await loadImage('/pwa-192x192.png');
    ctx.save(); ctx.beginPath(); ctx.roundRect(W / 2 - 220, fy, 64, 64, 14); ctx.clip(); ctx.drawImage(logo, W / 2 - 220, fy, 64, 64); ctx.restore();
  } catch { /* the words alone */ }
  ctx.textAlign = 'left';
  ctx.font = `700 34px ${DISPLAY}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('CelestialWorship', W / 2 - 140, fy + 2);
  ctx.font = `500 26px ${SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.fillText('celestialworship.online', W / 2 - 140, fy + 42);
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise(ok => canvas.toBlob(ok, 'image/jpeg', 0.9));
}

export function savePicture(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** To the phone's share sheet with a link back, or saved where a device cannot share pictures */
export async function sharePicture(blob: Blob, fileName: string, text: string): Promise<'shared' | 'saved'> {
  const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); } catch { /* closed by the person */ }
    return 'shared';
  }
  savePicture(blob, fileName);
  return 'saved';
}

export const pictureFileName = (name: string) => `${name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'celestialworship'}.jpg`;
