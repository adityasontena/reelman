import React, { useRef, useState } from 'react';
import { BrandLockup } from '../showcase/BrandLockup';
import { lockupMetrics } from '../showcase/lockup';

interface Props {
  isDark: boolean;
  isCleanMode: boolean;
  onExitCleanMode: () => void;
  showToast: (msg: string) => void;
}

const ART_W = 1024;
const ART_H = 576;
/** Hydrilla mark + “Hydrilla AI” on the collab artwork, in source pixels. */
const HYDRILLA = { x: 66, y: 243, w: 429 - 66, h: 327 - 243 };
/** The flower is the height a partner logo should match. */
const MARK_PX = 84;
const MARK = `${(MARK_PX / ART_W) * 100}cqw`;

const LOGO_SPECS = [
  { id: 'symbol', name: 'Symbol', w: 512, h: 512, ratio: 1, note: 'Square mark' },
  { id: 'wordmark', name: 'Wordmark', w: 1024, h: 320, ratio: 1024 / 320, note: 'Horizontal name' },
] as const;

const STYLES = [
  { id: 'collab', name: 'Collab' },
  { id: 'lockup', name: 'Lockup' },
  { id: 'split', name: 'Split' },
] as const;

type LogoSpecId = (typeof LOGO_SPECS)[number]['id'];
type StyleId = (typeof STYLES)[number]['id'];

const FIELD = 'radial-gradient(120% 80% at 12% 0%, #1c406e 0%, #0b1220 46%, #06080d 100%)';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the image'));
    img.src = src;
  });
}

function PartnerMark({ url, ratio }: { url: string | null; ratio: number }) {
  return (
    <div className="flex items-center justify-center" style={{ height: MARK, width: `calc(${MARK} * ${ratio})` }}>
      {url ? (
        <img src={url} alt="" draggable={false} className="max-h-full max-w-full object-contain" />
      ) : (
        <div className="h-full w-full rounded-md border border-dashed border-white/40" />
      )}
    </div>
  );
}

function CollabRow({ url, ratio }: { url: string | null; ratio: number }) {
  return (
    <div className="flex items-center" style={{ gap: '0.2em', fontSize: MARK }}>
      <BrandLockup tone="light" mark={MARK} />
      <span style={{ width: '1px', height: '0.62em', background: 'rgba(255,255,255,0.38)' }} />
      <span style={{ color: '#f4f4f5', fontSize: '0.42em', fontWeight: 500, lineHeight: 1 }}>×</span>
      <PartnerMark url={url} ratio={ratio} />
    </div>
  );
}

function PosterFrame({ styleId, url, ratio }: { styleId: StyleId; url: string | null; ratio: number }) {
  if (styleId === 'collab') {
    const boxW = (MARK_PX * ratio) / ART_W * 100;
    const boxH = (MARK_PX / ART_H) * 100;
    return (
      <div className="relative h-full w-full" style={{ containerType: 'inline-size' }}>
        <img src="/posters/collab.jpg" alt="" draggable={false} className="absolute inset-0 h-full w-full" />
        <div
          className="absolute flex items-center justify-center"
          style={{
            left: `${(572 / ART_W) * 100}%`,
            top: `${((HYDRILLA.y + HYDRILLA.h / 2) / ART_H) * 100}%`,
            width: `${boxW}%`,
            height: `${boxH}%`,
            transform: 'translateY(-50%)',
          }}
        >
          {url ? (
            <img src={url} alt="" draggable={false} className="max-h-full max-w-full object-contain" />
          ) : (
            <div className="h-full w-full rounded-md border border-dashed border-white/45" />
          )}
        </div>
      </div>
    );
  }

  if (styleId === 'split') {
    return (
      <div className="flex h-full w-full" style={{ background: '#07090e', containerType: 'inline-size' }}>
        <div className="flex flex-1 items-center justify-center" style={{ background: FIELD }}>
          <PartnerMark url={url} ratio={ratio} />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-[2.4cqw]">
          <BrandLockup tone="light" mark={MARK} />
          <p className="text-[1.5cqw] font-medium uppercase tracking-[0.22em] text-white/45">Image to 3D</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center" style={{ background: FIELD, containerType: 'inline-size' }}>
      <CollabRow url={url} ratio={ratio} />
      <p className="mt-[3.6cqw] text-[1.35cqw] font-medium uppercase tracking-[0.24em] text-white/45">In collaboration</p>
    </div>
  );
}

export const PosterStudio: React.FC<Props> = ({ isCleanMode, onExitCleanMode, showToast }) => {
  const [styleId, setStyleId] = useState<StyleId>('collab');
  const [specId, setSpecId] = useState<LogoSpecId>('symbol');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoName, setLogoName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const spec = LOGO_SPECS.find((item) => item.id === specId) ?? LOGO_SPECS[0];

  const pickLogo = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/') && !file.name.toLowerCase().endsWith('.svg')) {
      showToast('Use a PNG, SVG, or JPG logo');
      return;
    }
    const url = URL.createObjectURL(file);
    setLogoUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return url;
    });
    setLogoName(file.name);
  };

  const clearLogo = () => {
    setLogoUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
    setLogoName(null);
  };

  const download = async () => {
    try {
      const W = styleId === 'collab' ? ART_W : 1920;
      const H = styleId === 'collab' ? ART_H : 1080;
      const mark = W * (MARK_PX / ART_W);
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const paintField = () => {
        const paint = ctx.createLinearGradient(0, 0, W * 0.45, H);
        paint.addColorStop(0, '#1c406e');
        paint.addColorStop(0.46, '#0b1220');
        paint.addColorStop(1, '#06080d');
        ctx.fillStyle = paint;
        ctx.fillRect(0, 0, W, H);
      };

      const [markImg, wordImg, logo] = await Promise.all([
        loadImage('/logo/hyd01-mark.png'),
        loadImage('/logo/hydsvg.svg'),
        logoUrl ? loadImage(logoUrl) : Promise.resolve(null),
      ]);

      const drawPartner = (x: number, y: number) => {
        const boxW = mark * spec.ratio;
        const boxH = mark;
        if (!logo) {
          ctx.strokeStyle = 'rgba(255,255,255,0.4)';
          ctx.strokeRect(x, y, boxW, boxH);
          return;
        }
        const scale = Math.min(boxW / logo.naturalWidth, boxH / logo.naturalHeight);
        const dw = logo.naturalWidth * scale;
        const dh = logo.naturalHeight * scale;
        ctx.drawImage(logo, x + (boxW - dw) / 2, y + (boxH - dh) / 2, dw, dh);
      };

      const drawLockup = (x: number, y: number) => {
        const m = lockupMetrics(mark);
        ctx.save();
        ctx.filter = 'brightness(0) invert(1)';
        ctx.drawImage(markImg, x, y, mark, mark);
        ctx.restore();
        ctx.drawImage(wordImg, x + mark + m.gap, y + m.wordTop, m.wordWidth, m.wordHeight);
        ctx.fillStyle = '#f4f4f5';
        ctx.font = `650 ${Math.round(m.aiSize)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.letterSpacing = `${m.aiSize * -0.045}px`;
        const aiX = x + mark + m.gap + m.wordWidth + m.gap;
        ctx.fillText('AI', aiX, y + m.baselineY);
        const aiW = ctx.measureText('AI').width;
        ctx.letterSpacing = '0px';
        return mark + m.gap + m.wordWidth + m.gap + aiW;
      };

      if (styleId === 'collab') {
        const art = await loadImage('/posters/collab.jpg');
        ctx.drawImage(art, 0, 0, W, H);
        const boxH = mark;
        const boxW = mark * spec.ratio;
        const x = W * (572 / ART_W);
        const y = H * ((HYDRILLA.y + HYDRILLA.h / 2) / ART_H) - boxH / 2;
        if (!logo) {
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.strokeRect(x, y, boxW, boxH);
        } else {
          const scale = Math.min(boxW / logo.naturalWidth, boxH / logo.naturalHeight);
          const dw = logo.naturalWidth * scale;
          const dh = logo.naturalHeight * scale;
          ctx.drawImage(logo, x + (boxW - dw) / 2, y + (boxH - dh) / 2, dw, dh);
        }
      } else if (styleId === 'split') {
        paintField();
        ctx.fillStyle = '#07090e';
        ctx.fillRect(W / 2, 0, W / 2, H);
        drawPartner(W * 0.25 - (mark * spec.ratio) / 2, (H - mark) / 2);
        const m = lockupMetrics(mark);
        ctx.font = `650 ${Math.round(m.aiSize)}px "Plus Jakarta Sans", sans-serif`;
        ctx.letterSpacing = `${m.aiSize * -0.045}px`;
        const aiW = ctx.measureText('AI').width;
        ctx.letterSpacing = '0px';
        const lockW = mark + m.gap + m.wordWidth + m.gap + aiW;
        drawLockup(W * 0.75 - lockW / 2, H * 0.42);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.font = `500 ${Math.round(W * 0.015)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.letterSpacing = `${W * 0.003}px`;
        ctx.fillText('IMAGE TO 3D', W * 0.75, H * 0.62);
        ctx.letterSpacing = '0px';
      } else {
        paintField();
        const m = lockupMetrics(mark);
        ctx.font = `650 ${Math.round(m.aiSize)}px "Plus Jakarta Sans", sans-serif`;
        ctx.letterSpacing = `${m.aiSize * -0.045}px`;
        const aiW = ctx.measureText('AI').width;
        ctx.letterSpacing = '0px';
        const rowW = mark + m.gap + m.wordWidth + m.gap + aiW + mark * 0.76 + mark * spec.ratio;
        let x = (W - rowW) / 2;
        const y = H * 0.4;
        x += drawLockup(x, y) + mark * 0.18;
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.fillRect(x, y + mark * 0.19, 1, mark * 0.62);
        x += mark * 0.16;
        ctx.fillStyle = '#f4f4f5';
        ctx.font = `500 ${Math.round(mark * 0.42)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('×', x, y + mark / 2);
        drawPartner(x + mark * 0.42, y);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.font = `500 ${Math.round(W * 0.014)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.letterSpacing = `${W * 0.004}px`;
        ctx.fillText('IN COLLABORATION', W / 2, y + mark + H * 0.08);
        ctx.letterSpacing = '0px';
      }

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `hydrilla-poster-${styleId}.png`;
      link.click();
      showToast('Poster downloaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not download the poster');
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <input
        ref={fileRef}
        type="file"
        accept="image/*,.svg"
        className="hidden"
        onChange={(e) => pickLogo(e.target.files?.[0])}
      />

      {!isCleanMode && (
        <aside className="flex max-h-[42vh] w-full shrink-0 flex-col overflow-hidden border-b border-neutral-200 bg-white/80 md:h-full md:max-h-none md:w-[392px] md:border-b-0 md:border-r dark:border-neutral-800 dark:bg-[#0c0d12]/80">
          <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3">
            <h2 className="text-[15px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">Poster</h2>
            <div className="text-right leading-tight">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Hydrilla</p>
              <p className="font-mono text-[11px] text-neutral-800 dark:text-neutral-100">{HYDRILLA.w} × {HYDRILLA.h}</p>
              <p className="font-mono text-[10px] text-neutral-400">x {HYDRILLA.x} · y {HYDRILLA.y}</p>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
            <section>
              <span className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Style</span>
              <div className="grid grid-cols-3 gap-1.5">
                {STYLES.map((item) => {
                  const selected = item.id === styleId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setStyleId(item.id)}
                      className={`rounded-xl px-2 py-2 text-[11px] font-medium ${selected ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-300'}`}
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-neutral-200 p-3 dark:border-neutral-800">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Partner logo</span>
              <p className="mt-1.5 text-[12px] leading-snug text-neutral-600 dark:text-neutral-300">
                Match the Hydrilla mark. Crop the file to the logo, with no empty margin.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {LOGO_SPECS.map((item) => {
                  const selected = item.id === specId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSpecId(item.id)}
                      className={`rounded-xl border px-2.5 py-2 text-left ${selected ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900' : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900'}`}
                    >
                      <span className="block text-[11px] font-semibold">{item.name}</span>
                      <span className={`mt-0.5 block font-mono text-[10px] ${selected ? 'text-white/70 dark:text-neutral-500' : 'text-neutral-400'}`}>{item.w} × {item.h}</span>
                      <span className={`block text-[10px] ${selected ? 'text-white/60 dark:text-neutral-500' : 'text-neutral-400'}`}>{item.note}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-neutral-300 bg-neutral-950 text-[10px] font-medium text-neutral-400"
              >
                {logoUrl ? <img src={logoUrl} alt="" className="h-full w-full object-contain" /> : 'Add'}
              </button>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-neutral-800 dark:text-neutral-100">{logoName || 'Add a company logo'}</p>
                <p className="font-mono text-[10px] text-neutral-400">{spec.w} × {spec.h} px</p>
                {logoUrl && (
                  <button type="button" onClick={clearLogo} className="mt-0.5 text-[10px] font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200">
                    Remove
                  </button>
                )}
              </div>
            </section>

            <button
              type="button"
              onClick={download}
              className="mt-auto rounded-xl bg-neutral-900 px-3 py-2 text-[12px] font-semibold text-white dark:bg-neutral-100 dark:text-neutral-900"
            >
              Download PNG
            </button>
          </div>
        </aside>
      )}

      <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center p-6">
        <div className="relative w-full overflow-hidden rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.28)]" style={{ maxWidth: 'min(100%, calc(78vh * 16 / 9))', aspectRatio: '16 / 9' }}>
          <PosterFrame styleId={styleId} url={logoUrl} ratio={spec.ratio} />
        </div>
      </div>

      {isCleanMode && (
        <div className="fixed bottom-5 right-6 z-50">
          <button
            type="button"
            onClick={onExitCleanMode}
            className="rounded-xl border border-neutral-200 bg-white/90 px-3 py-2 text-xs font-medium text-neutral-700 shadow-2xl dark:border-neutral-700 dark:bg-[#12141a]/90 dark:text-neutral-200"
          >
            Exit
          </button>
        </div>
      )}
    </div>
  );
};
