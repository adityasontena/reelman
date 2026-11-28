'use client';

import React, { useRef, useState } from 'react';
import { LOCKUP_AI, lockupMetrics } from '../showcase/lockup';
import { ART_H, ART_W, DEFAULTS, HYDRILLA, LOGO_SPECS, MARK_PX, SIZES, STYLES, TONES, type LogoSpecId, type SizeId, type StyleId, type ToneId } from './settings';
import { Field } from './components/Field';
import { PosterFrame } from './components/PosterFrame';

interface Props {
  isDark: boolean;
  isCleanMode: boolean;
  onExitCleanMode: () => void;
  showToast: (msg: string) => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the image'));
    img.src = src;
  });
}

export const PosterStudio: React.FC<Props> = ({ isCleanMode, onExitCleanMode, showToast }) => {
  const [styleId, setStyleId] = useState<StyleId>('collab');
  const [toneId, setToneId] = useState<ToneId>('beam');
  const [sizeId, setSizeId] = useState<SizeId>('wide');
  const [specId, setSpecId] = useState<LogoSpecId>('symbol');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoName, setLogoName] = useState<string | null>(null);
  const [partner, setPartner] = useState(DEFAULTS.partner);
  const [eyebrow, setEyebrow] = useState(DEFAULTS.eyebrow);
  const [headline, setHeadline] = useState(DEFAULTS.headline);
  const [line, setLine] = useState(DEFAULTS.line);
  const [date, setDate] = useState(DEFAULTS.date);
  const fileRef = useRef<HTMLInputElement>(null);

  const spec = LOGO_SPECS.find((item) => item.id === specId) ?? LOGO_SPECS[0];
  const tone = TONES.find((item) => item.id === toneId) ?? TONES[0];
  const size = SIZES.find((item) => item.id === sizeId) ?? SIZES[0];
  const previewAspect = styleId === 'collab'
    ? '16 / 9'
    : sizeId === 'square'
      ? '1 / 1'
      : sizeId === 'story'
        ? '9 / 16'
        : '16 / 9';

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
      const W = styleId === 'collab' ? ART_W : size.w;
      const H = styleId === 'collab' ? ART_H : size.h;
      const mark = W * (MARK_PX / ART_W);
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const partnerLabel = partner.trim() || 'Partner';
      const lockTone = tone.id === 'paper' ? 'dark' : 'light';
      const wordSrc = lockTone === 'dark' ? '/logo/hydsvgblack.svg' : '/logo/hydsvg.svg';
      const ink = tone.ink;
      const muted = tone.muted;

      const paintField = () => {
        const paint = ctx.createLinearGradient(0, 0, W * 0.45, H);
        paint.addColorStop(0, tone.stops[0]);
        paint.addColorStop(0.46, tone.stops[1]);
        paint.addColorStop(1, tone.stops[2]);
        ctx.fillStyle = paint;
        ctx.fillRect(0, 0, W, H);
      };

      const [markImg, wordImg, logo] = await Promise.all([
        loadImage('/logo/hyd01-mark.png'),
        loadImage(wordSrc),
        logoUrl ? loadImage(logoUrl) : Promise.resolve(null),
      ]);

      const drawPartner = (x: number, y: number) => {
        const boxW = mark * spec.ratio;
        const boxH = mark;
        if (!logo) {
          ctx.strokeStyle = tone.line;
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
        if (lockTone === 'light') ctx.filter = 'brightness(0) invert(1)';
        ctx.drawImage(markImg, x, y, mark, mark);
        ctx.restore();
        ctx.drawImage(wordImg, x + mark + m.gap, y + m.wordTop, m.wordWidth, m.wordHeight);
        ctx.fillStyle = ink;
        ctx.font = `${LOCKUP_AI.weight} ${Math.round(m.aiSize)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.letterSpacing = `${m.aiSize * LOCKUP_AI.trackingEm}px`;
        const aiX = x + mark + m.gap + m.wordWidth + m.gap;
        ctx.fillText('AI', aiX, y + m.baselineY);
        ctx.letterSpacing = '0px';
        return mark + m.gap + m.wordWidth + m.gap + m.aiAdvance;
      };

      const drawMeta = (text: string, x: number, y: number, align: CanvasTextAlign, sizePx: number) => {
        if (!text.trim()) return;
        ctx.fillStyle = muted;
        ctx.font = `500 ${Math.round(sizePx)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.letterSpacing = `${sizePx * 0.22}px`;
        ctx.fillText(text.toUpperCase(), x, y);
        ctx.letterSpacing = '0px';
      };

      const drawCollabRow = (x: number, y: number) => {
        const lockW = drawLockup(x, y);
        let cursor = x + lockW + mark * 0.18;
        ctx.fillStyle = tone.line;
        ctx.fillRect(cursor, y + mark * 0.19, 1, mark * 0.62);
        cursor += mark * 0.16;
        ctx.fillStyle = ink;
        ctx.font = `500 ${Math.round(mark * 0.42)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('×', cursor, y + mark / 2);
        drawPartner(cursor + mark * 0.42, y);
        return lockW + mark * 0.76 + mark * spec.ratio;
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
        ctx.fillStyle = tone.panel;
        ctx.fillRect(W / 2, 0, W / 2, H);
        drawPartner(W * 0.25 - (mark * spec.ratio) / 2, H * 0.42);
        ctx.fillStyle = ink;
        ctx.font = `600 ${Math.round(W * 0.018)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(partnerLabel, W * 0.25, H * 0.42 + mark + H * 0.04);
        const m = lockupMetrics(mark);
        const lockW = mark + m.gap + m.wordWidth + m.gap + m.aiAdvance;
        drawLockup(W * 0.75 - lockW / 2, H * 0.42);
        drawMeta(line || 'Image to 3D', W * 0.75, H * 0.42 + mark + H * 0.05, 'center', W * 0.014);
      } else if (styleId === 'announce') {
        paintField();
        const padX = W * 0.07;
        const padY = H * (size.id === 'story' ? 0.1 : 0.08);
        drawMeta(eyebrow || DEFAULTS.eyebrow, padX, padY, 'left', W * 0.014);
        ctx.fillStyle = ink;
        const titleSize = W * (size.id === 'story' ? 0.072 : 0.048);
        ctx.font = `600 ${Math.round(titleSize)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.letterSpacing = `${titleSize * -0.045}px`;
        const words = (headline || DEFAULTS.headline).split(' ');
        const lines: string[] = [];
        let row = '';
        words.forEach((word) => {
          const next = row ? `${row} ${word}` : word;
          if (ctx.measureText(next).width > W * 0.86 && row) {
            lines.push(row);
            row = word;
          } else row = next;
        });
        if (row) lines.push(row);
        const titleY = H * (size.id === 'story' ? 0.28 : 0.3);
        lines.forEach((entry, i) => ctx.fillText(entry, padX, titleY + i * titleSize * 1.08));
        ctx.letterSpacing = '0px';
        if (line.trim()) {
          ctx.fillStyle = muted;
          ctx.font = `500 ${Math.round(W * 0.017)}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(line, padX, titleY + lines.length * titleSize * 1.08 + H * 0.03);
        }
        const rowY = H - padY - mark - H * 0.06;
        drawCollabRow(padX, rowY);
        ctx.fillStyle = ink;
        ctx.font = `500 ${Math.round(W * 0.015)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`Hydrilla AI × ${partnerLabel}`, padX, rowY + mark + H * 0.028);
        if (date.trim()) {
          ctx.fillStyle = muted;
          ctx.font = `500 ${Math.round(W * 0.013)}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'right';
          ctx.fillText(date, W - padX, rowY + mark + H * 0.028);
        }
      } else if (styleId === 'stack') {
        paintField();
        drawMeta(eyebrow || DEFAULTS.eyebrow, W / 2, H * 0.16, 'center', W * 0.014);
        const m = lockupMetrics(mark);
        const lockW = mark + m.gap + m.wordWidth + m.gap + m.aiAdvance;
        const y1 = H * 0.3;
        drawLockup((W - lockW) / 2, y1);
        ctx.fillStyle = tone.line;
        ctx.fillRect(W / 2 - 0.5, y1 + mark + H * 0.04, 1, H * 0.05);
        const y2 = y1 + mark + H * 0.12;
        drawPartner(W / 2 - (mark * spec.ratio) / 2, y2);
        ctx.fillStyle = ink;
        ctx.font = `600 ${Math.round(W * 0.018)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(partnerLabel, W / 2, y2 + mark + H * 0.035);
        let metaY = y2 + mark + H * 0.09;
        if (line.trim()) {
          drawMeta(line, W / 2, metaY, 'center', W * 0.013);
          metaY += H * 0.04;
        }
        if (date.trim()) {
          ctx.fillStyle = muted;
          ctx.font = `500 ${Math.round(W * 0.013)}px "JetBrains Mono", monospace`;
          ctx.fillText(date, W / 2, metaY);
        }
      } else {
        paintField();
        drawMeta(eyebrow || DEFAULTS.eyebrow, W / 2, H * 0.22, 'center', W * 0.014);
        const m = lockupMetrics(mark);
        const rowW = mark + m.gap + m.wordWidth + m.gap + m.aiAdvance + mark * 0.76 + mark * spec.ratio;
        const y = H * 0.4;
        drawCollabRow((W - rowW) / 2, y);
        ctx.fillStyle = ink;
        ctx.font = `500 ${Math.round(W * 0.017)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`Hydrilla AI × ${partnerLabel}`, W / 2, y + mark + H * 0.05);
        let metaY = y + mark + H * 0.1;
        if (line.trim()) {
          drawMeta(line, W / 2, metaY, 'center', W * 0.013);
          metaY += H * 0.04;
        }
        if (date.trim()) {
          ctx.fillStyle = muted;
          ctx.font = `500 ${Math.round(W * 0.013)}px "JetBrains Mono", monospace`;
          ctx.fillText(date, W / 2, metaY);
        }
      }

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `hydrilla-poster-${styleId}-${size.id}.png`;
      link.click();
      showToast('Poster downloaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not download the poster');
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <input
        ref={fileRef}
        type="file"
        accept="image/*,.svg"
        className="hidden"
        onChange={(e) => pickLogo(e.target.files?.[0])}
      />

      <div className="flex min-h-0 flex-1">
      {!isCleanMode && (
        <aside className="flex h-full min-h-0 w-[420px] min-w-[340px] shrink-0 flex-col overflow-y-auto border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#0c0d12]">
          <div className="flex flex-col gap-6 px-5 py-5">
            <div>
              <h2 className="text-[16px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">Poster</h2>
              <p className="mt-1 text-[13px] text-neutral-500">Collaboration artwork. Export saves this preview.</p>
            </div>

            <section className="flex flex-col gap-2">
              <span className="text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">Style</span>
              {STYLES.map((item) => {
                const selected = item.id === styleId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setStyleId(item.id)}
                    className={`flex h-12 items-center justify-between rounded-xl px-4 text-left ${
                      selected
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                        : 'bg-neutral-50 text-neutral-800 hover:bg-neutral-100 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span className="shrink-0 text-[14px] font-medium">{item.name}</span>
                    <span className={`min-w-0 truncate text-[13px] ${selected ? 'text-white/70 dark:text-neutral-500' : 'text-neutral-400'}`}>{item.note}</span>
                  </button>
                );
              })}
            </section>

            {styleId !== 'collab' && (
              <>
                <section className="flex flex-col gap-2">
                  <span className="text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">Tone</span>
                  {TONES.map((item) => {
                    const selected = item.id === toneId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setToneId(item.id)}
                        className={`flex h-14 items-center gap-3 rounded-xl border px-3 text-left ${
                          selected ? 'border-neutral-900 dark:border-neutral-100' : 'border-neutral-200 dark:border-neutral-800'
                        }`}
                      >
                        <span className="h-8 w-12 shrink-0 rounded-lg" style={{ background: item.field }} />
                        <span className="text-[14px] font-medium text-neutral-800 dark:text-neutral-100">{item.name}</span>
                      </button>
                    );
                  })}
                </section>

                <section className="flex flex-col gap-2">
                  <span className="text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">Size</span>
                  {SIZES.map((item) => {
                    const selected = item.id === sizeId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSizeId(item.id)}
                        className={`flex h-12 items-center justify-between rounded-xl px-4 text-left ${
                          selected
                            ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                            : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200'
                        }`}
                      >
                        <span className="text-[14px] font-medium">{item.name}</span>
                        <span className={`font-mono text-[13px] ${selected ? 'text-white/70 dark:text-neutral-500' : 'text-neutral-400'}`}>{item.label}</span>
                      </button>
                    );
                  })}
                </section>
              </>
            )}

            <section className="flex flex-col gap-3 rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
              <span className="text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">Partner logo</span>
              <p className="text-[13px] leading-snug text-neutral-500">
                Match the Hydrilla mark. Crop the file to the logo, with no empty margin.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {LOGO_SPECS.map((item) => {
                  const selected = item.id === specId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSpecId(item.id)}
                      className={`rounded-xl px-3 py-3 text-left ${
                        selected
                          ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                          : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200'
                      }`}
                    >
                      <span className="block text-[14px] font-semibold">{item.name}</span>
                      <span className={`mt-1 block font-mono text-[12px] ${selected ? 'text-white/70 dark:text-neutral-500' : 'text-neutral-400'}`}>{item.w} × {item.h}</span>
                      <span className={`block text-[13px] ${selected ? 'text-white/60 dark:text-neutral-500' : 'text-neutral-400'}`}>{item.note}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-neutral-300 bg-neutral-950 text-[13px] font-medium text-neutral-400"
                >
                  {logoUrl ? <img src={logoUrl} alt="" className="h-full w-full object-contain" /> : 'Add'}
                </button>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium text-neutral-800 dark:text-neutral-100">{logoName || 'Add a company logo'}</p>
                  <p className="font-mono text-[13px] text-neutral-400">{spec.w} × {spec.h} px</p>
                  {logoUrl && (
                    <button type="button" onClick={clearLogo} className="mt-1 text-[13px] font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200">
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </section>

            {styleId !== 'collab' && (
              <section className="flex flex-col gap-4">
                <Field label="Partner name" value={partner} onChange={setPartner} placeholder="Company name" />
                <Field label="Eyebrow" value={eyebrow} onChange={setEyebrow} placeholder="In collaboration with" />
                {styleId === 'announce' && (
                  <Field label="Headline" value={headline} onChange={setHeadline} placeholder="Create 3D models from images" />
                )}
                <Field label="Line" value={line} onChange={setLine} placeholder="Image to 3D" />
                <Field label="Date" value={date} onChange={setDate} placeholder="2026" />
              </section>
            )}

            {styleId === 'collab' && (
              <p className="text-[13px] leading-snug text-neutral-500">
                Collab uses the beam artwork. Upload the partner logo and it sits after the ×, matched to the Hydrilla mark.
              </p>
            )}
          </div>
        </aside>
      )}

      <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden p-6" style={{ containerType: 'size' }}>
        <div
          className="relative overflow-hidden rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.28)]"
          style={{
            width: styleId === 'collab' || sizeId === 'wide'
              ? 'min(100cqw, calc(100cqh * 16 / 9))'
              : sizeId === 'square'
                ? 'min(100cqw, 100cqh)'
                : 'min(100cqw, calc(100cqh * 9 / 16))',
            aspectRatio: previewAspect,
          }}
        >
          <PosterFrame
            styleId={styleId}
            url={logoUrl}
            ratio={spec.ratio}
            tone={tone}
            partner={partner}
            eyebrow={eyebrow}
            headline={headline}
            line={line}
            date={date}
            sizeId={sizeId}
          />
        </div>
      </div>
      </div>

      {!isCleanMode && (
        <footer className="flex h-16 shrink-0 items-center justify-start gap-4 border-t border-neutral-200 bg-white px-4 dark:border-neutral-800 dark:bg-[#0c0d12]">
          <button
            type="button"
            onClick={download}
            className="flex h-11 items-center gap-2 rounded-xl bg-neutral-900 px-5 text-[14px] font-semibold text-white dark:bg-neutral-100 dark:text-neutral-900"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export
          </button>
          <span className="text-[14px] text-neutral-500">
            {styleId === 'collab' ? 'Artwork' : `${size.name} · ${size.label}`}
          </span>
        </footer>
      )}

      {isCleanMode && (
        <div className="fixed bottom-5 left-5 z-50">
          <button
            type="button"
            onClick={onExitCleanMode}
            className="h-11 rounded-xl border border-neutral-200 bg-white/95 px-4 text-[14px] font-medium text-neutral-700 shadow-2xl dark:border-neutral-700 dark:bg-[#12141a]/95 dark:text-neutral-200"
          >
            Exit
          </button>
        </div>
      )}
    </div>
  );
};
