import { BrandLockup } from '../../showcase/components/BrandLockup';
import { ART_H, ART_W, DEFAULTS, HYDRILLA, MARK_PX, type SizeId, type StyleId, type Tone } from '../settings';

function PartnerMark({
  url, ratio, mark, dashed,
}: {
  url: string | null;
  ratio: number;
  mark: string;
  dashed: string;
}) {
  return (
    <div className="flex items-center justify-center" style={{ height: mark, width: `calc(${mark} * ${ratio})` }}>
      {url ? (
        <img src={url} alt="" draggable={false} className="max-h-full max-w-full object-contain" />
      ) : (
        <div className="h-full w-full rounded-md border border-dashed" style={{ borderColor: dashed }} />
      )}
    </div>
  );
}

function CollabRow({
  url, ratio, mark, tone,
}: {
  url: string | null;
  ratio: number;
  mark: string;
  tone: Tone;
}) {
  const lockTone = tone.id === 'paper' ? 'dark' : 'light';
  return (
    <div className="flex items-center" style={{ gap: '0.2em', fontSize: mark }}>
      <BrandLockup tone={lockTone} mark={mark} />
      <span style={{ width: '1px', height: '0.62em', background: tone.line }} />
      <span style={{ color: tone.ink, fontSize: '0.42em', fontWeight: 500, lineHeight: 1 }}>×</span>
      <PartnerMark url={url} ratio={ratio} mark={mark} dashed={tone.line} />
    </div>
  );
}

function MetaLine({ text, tone, size = '1.35cqw' }: { text: string; tone: Tone; size?: string }) {
  if (!text.trim()) return null;
  return (
    <p
      className="font-medium uppercase"
      style={{ color: tone.muted, fontSize: size, letterSpacing: '0.22em', lineHeight: 1.3 }}
    >
      {text}
    </p>
  );
}

export function PosterFrame({
  styleId, url, ratio, tone, partner, eyebrow, headline, line, date, sizeId,
}: {
  styleId: StyleId;
  url: string | null;
  ratio: number;
  tone: Tone;
  partner: string;
  eyebrow: string;
  headline: string;
  line: string;
  date: string;
  sizeId: SizeId;
}) {
  const mark = `${(MARK_PX / ART_W) * 100}cqw`;
  const lockTone = tone.id === 'paper' ? 'dark' : 'light';
  const partnerLabel = partner.trim() || 'Partner';
  const aspect = sizeId === 'square' ? '1 / 1' : sizeId === 'story' ? '9 / 16' : '16 / 9';

  if (styleId === 'collab') {
    const boxW = (MARK_PX * ratio) / ART_W * 100;
    const boxH = (MARK_PX / ART_H) * 100;
    return (
      <div className="relative h-full w-full overflow-hidden" style={{ containerType: 'inline-size', aspectRatio: '16 / 9' }}>
        <img src="/posters/collab.jpg" alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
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
      <div className="flex h-full w-full overflow-hidden" style={{ background: tone.panel, containerType: 'inline-size', aspectRatio: aspect }}>
        <div className="flex flex-1 flex-col items-center justify-center gap-[2.2cqw] px-[4%]" style={{ background: tone.field }}>
          <PartnerMark url={url} ratio={ratio} mark={mark} dashed={tone.line} />
          <p className="text-center text-[1.7cqw] font-semibold tracking-[-0.02em]" style={{ color: tone.ink }}>{partnerLabel}</p>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-[2.2cqw] px-[4%]">
          <BrandLockup tone={lockTone} mark={mark} />
          <MetaLine text={line || 'Image to 3D'} tone={tone} size="1.4cqw" />
        </div>
      </div>
    );
  }

  if (styleId === 'announce') {
    return (
      <div
        className="flex h-full w-full flex-col justify-between overflow-hidden"
        style={{ background: tone.field, containerType: 'inline-size', aspectRatio: aspect, padding: sizeId === 'story' ? '12% 9%' : '8% 7%' }}
      >
        <MetaLine text={eyebrow || DEFAULTS.eyebrow} tone={tone} size="1.25cqw" />
        <div className="flex flex-col gap-[3.2cqw]">
          <p
            className="max-w-[92%] font-semibold tracking-[-0.045em]"
            style={{ color: tone.ink, fontSize: sizeId === 'story' ? '7.2cqw' : '4.8cqw', lineHeight: 1.05 }}
          >
            {headline || DEFAULTS.headline}
          </p>
          {line.trim() && (
            <p className="text-[1.7cqw] font-medium" style={{ color: tone.muted }}>{line}</p>
          )}
        </div>
        <div className="flex flex-col gap-[2.8cqw]">
          <CollabRow url={url} ratio={ratio} mark={mark} tone={tone} />
          <div className="flex items-center justify-between gap-4">
            <p className="text-[1.5cqw] font-medium" style={{ color: tone.ink }}>
              Hydrilla AI × {partnerLabel}
            </p>
            {date.trim() && <p className="font-mono text-[1.25cqw]" style={{ color: tone.muted }}>{date}</p>}
          </div>
        </div>
      </div>
    );
  }

  if (styleId === 'stack') {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center overflow-hidden"
        style={{ background: tone.field, containerType: 'inline-size', aspectRatio: aspect, padding: '8% 8%', gap: '3.6cqw' }}
      >
        <MetaLine text={eyebrow || DEFAULTS.eyebrow} tone={tone} />
        <BrandLockup tone={lockTone} mark={mark} />
        <span style={{ width: '1px', height: '4.2cqw', background: tone.line }} />
        <PartnerMark url={url} ratio={ratio} mark={mark} dashed={tone.line} />
        <p className="text-[1.8cqw] font-semibold tracking-[-0.02em]" style={{ color: tone.ink }}>{partnerLabel}</p>
        {(line.trim() || date.trim()) && (
          <div className="mt-[1.2cqw] flex flex-col items-center gap-[1.2cqw]">
            {line.trim() && <MetaLine text={line} tone={tone} />}
            {date.trim() && <p className="font-mono text-[1.25cqw]" style={{ color: tone.muted }}>{date}</p>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center overflow-hidden"
      style={{ background: tone.field, containerType: 'inline-size', aspectRatio: aspect, padding: '8%' }}
    >
      <MetaLine text={eyebrow || DEFAULTS.eyebrow} tone={tone} />
      <div className="mt-[3.4cqw]">
        <CollabRow url={url} ratio={ratio} mark={mark} tone={tone} />
      </div>
      <p className="mt-[3.2cqw] text-[1.7cqw] font-medium tracking-[-0.01em]" style={{ color: tone.ink }}>
        Hydrilla AI × {partnerLabel}
      </p>
      {(line.trim() || date.trim()) && (
        <div className="mt-[2.4cqw] flex flex-col items-center gap-[1cqw]">
          {line.trim() && <MetaLine text={line} tone={tone} size="1.25cqw" />}
          {date.trim() && <p className="font-mono text-[1.2cqw]" style={{ color: tone.muted }}>{date}</p>}
        </div>
      )}
    </div>
  );
}
