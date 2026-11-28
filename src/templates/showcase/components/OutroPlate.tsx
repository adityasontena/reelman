import React from 'react';
import { BrandLockup } from './BrandLockup';
import type { OutroLook } from '../looks';

interface Props {
  look: OutroLook;
  title: string;
  subtitle: string;
  imageUrl?: string | null;
}

function Photo({ src, radius, className = '' }: { src: string; radius?: string; className?: string }) {
  return (
    <div className={`relative min-h-0 w-full overflow-hidden ${className}`} style={{ borderRadius: radius, background: '#ececee' }}>
      <img src={src} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
    </div>
  );
}

function Copy({
  title, subtitle, ink, muted, align, titleSize, tracking, weight,
}: {
  title: string;
  subtitle: string;
  ink: string;
  muted: string;
  align: 'center' | 'left';
  titleSize: string;
  tracking?: string;
  weight?: number;
}) {
  const centered = align === 'center';
  const subTracking = tracking ?? '0.01em';
  const hasTitle = title.trim().length > 0;
  const hasSubtitle = subtitle.trim().length > 0;
  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: centered ? 'center' : 'flex-start',
        textAlign: align,
      }}
    >
      {hasTitle && (
        <p
          style={{
            margin: 0,
            width: centered ? 'auto' : '100%',
            maxWidth: '100%',
            fontSize: titleSize,
            fontWeight: weight ?? 600,
            letterSpacing: '-0.035em',
            marginRight: centered ? '-0.035em' : undefined,
            lineHeight: 1.18,
            color: ink,
            textWrap: 'balance',
            textAlign: align,
          }}
        >
          {title}
        </p>
      )}
      {hasSubtitle && (
        <p
          style={{
            margin: 0,
            marginTop: hasTitle ? '3.4cqw' : 0,
            width: centered ? 'auto' : '100%',
            maxWidth: '100%',
            fontSize: '3.2cqw',
            fontWeight: 500,
            letterSpacing: subTracking,
            marginRight: centered ? `calc(-1 * ${subTracking})` : undefined,
            textTransform: tracking ? 'uppercase' : 'none',
            color: muted,
            lineHeight: 1.35,
            textAlign: align,
          }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

function CenterStack({
  lockup, copy, rule, gap,
}: {
  lockup: React.ReactNode;
  copy: React.ReactNode;
  rule?: React.ReactNode;
  gap: string;
}) {
  return (
    <div
      className="flex w-full flex-col items-center"
      style={{ maxWidth: '82%', margin: '0 auto' }}
    >
      <div className="flex w-full justify-center">{lockup}</div>
      {rule}
      <div className="flex w-full justify-center" style={{ marginTop: gap }}>{copy}</div>
    </div>
  );
}

/** End card. The mark, name, and AI stay on one line in every layout. */
export const OutroPlate: React.FC<Props> = ({ look, title, subtitle, imageUrl }) => {
  const photo = Boolean(imageUrl && look.photo);
  const mark = `${look.mark * 100}cqw`;
  const lockup = <BrandLockup tone={look.tone} mark={mark} />;
  const copy = (
    <Copy
      title={title}
      subtitle={subtitle}
      ink={look.ink}
      muted={look.muted}
      align={look.align}
      titleSize={`${look.title * 100}cqw`}
      tracking={look.track ? '0.16em' : undefined}
      weight={look.weight}
    />
  );
  const field = look.wash
    ? `linear-gradient(180deg, ${look.wash[0]} 0%, ${look.wash[1]} 100%)`
    : look.background;

  if ((look.layout === 'poster' || look.layout === 'editorial') && photo && imageUrl) {
    const editorial = look.layout === 'editorial';
    return (
      <div
        className="flex h-full w-full flex-col"
        style={{
          background: field,
          containerType: 'inline-size',
          padding: editorial ? '9% 10% 8%' : '7% 10% 7%',
          gap: '4.2cqw',
        }}
      >
        <div className={`flex w-full ${editorial ? 'justify-start' : 'justify-center'}`}>{lockup}</div>
        {editorial && (
          <span style={{ width: '12cqw', height: '1px', alignSelf: 'flex-start', background: look.ink, opacity: 0.35 }} />
        )}
        <Photo src={imageUrl} radius="4.2cqw" className="flex-1" />
        <div className="min-h-0 w-full">{copy}</div>
      </div>
    );
  }

  if (look.layout === 'poster' || look.layout === 'editorial') {
    const editorial = look.layout === 'editorial';
    return (
      <div
        className="flex h-full w-full flex-col"
        style={{
          background: field,
          containerType: 'inline-size',
          padding: editorial ? '14% 10% 16%' : '11% 10% 13%',
          justifyContent: editorial ? 'flex-start' : 'space-between',
          gap: editorial ? '6cqw' : undefined,
        }}
      >
        <div className={`flex w-full ${editorial ? 'justify-start' : 'justify-center'}`}>{lockup}</div>
        {editorial && (
          <span style={{ width: '12cqw', height: '1px', alignSelf: 'flex-start', background: look.ink, opacity: 0.35 }} />
        )}
        <div className="w-full" style={{ maxWidth: editorial ? '100%' : '92%' }}>{copy}</div>
      </div>
    );
  }

  if (look.layout === 'plate') {
    return (
      <div className="flex h-full w-full items-center justify-center" style={{ background: field, containerType: 'inline-size', padding: '8%' }}>
        <div
          className="flex w-full flex-col overflow-hidden"
          style={{ background: look.panel, borderRadius: '6.5cqw', boxShadow: '0 24px 60px rgba(0,0,0,0.28)' }}
        >
          {photo && imageUrl && <div style={{ height: '62cqw' }}><Photo src={imageUrl} className="h-full" /></div>}
          <div className="flex flex-col items-center justify-center" style={{ padding: photo ? '6.5% 8% 8%' : '11% 8% 10%' }}>
            <CenterStack lockup={lockup} copy={copy} gap="5.5cqw" />
          </div>
        </div>
      </div>
    );
  }

  if (look.layout === 'night' || look.layout === 'frame') {
    const border = look.layout === 'night' ? '1px solid rgba(255,255,255,0.16)' : '1px solid #111113';
    return (
      <div className="flex h-full w-full" style={{ background: field, containerType: 'inline-size', padding: '7.5%' }}>
        <div className="flex flex-1" style={{ border, borderRadius: look.layout === 'night' ? '4cqw' : '1.2cqw', padding: look.layout === 'frame' ? '1.6cqw' : '8% 7%' }}>
          <div
            className="flex flex-1 flex-col items-center justify-center"
            style={{ border: look.layout === 'frame' ? '1px solid rgba(17,17,19,0.16)' : undefined, padding: look.layout === 'frame' ? '6% 7%' : undefined }}
          >
            {photo && look.layout === 'frame' && imageUrl && (
              <div className="w-[86%]" style={{ height: '52cqw', marginBottom: '5cqw' }}>
                <Photo src={imageUrl} radius="2.4cqw" className="h-full" />
              </div>
            )}
            <CenterStack lockup={lockup} copy={copy} gap="5.8cqw" />
          </div>
        </div>
      </div>
    );
  }

  if (look.layout === 'band') {
    return (
      <div className="flex h-full w-full flex-col" style={{ background: field, containerType: 'inline-size' }}>
        <div className="flex items-center justify-center" style={{ height: '22%', background: look.accent }}>
          {lockup}
        </div>
        <div className="flex flex-1 items-center justify-center px-[10%]">
          <div className="w-full" style={{ maxWidth: '82%' }}>{copy}</div>
        </div>
      </div>
    );
  }

  if (look.layout === 'split') {
    return (
      <div className="flex h-full w-full flex-col" style={{ background: field, containerType: 'inline-size' }}>
        <div className="relative flex flex-1 items-center justify-center" style={{ background: look.accent }}>
          {photo && imageUrl && <img src={imageUrl} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />}
          {photo && <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.1), rgba(0,0,0,0.42))' }} />}
          <div className="relative flex justify-center">{lockup}</div>
        </div>
        <div className="flex flex-1 items-center justify-center px-[12%]">
          <div className="w-full" style={{ maxWidth: '82%' }}>{copy}</div>
        </div>
      </div>
    );
  }

  if (look.layout === 'footer') {
    return (
      <div className="flex h-full w-full flex-col items-center" style={{ background: field, containerType: 'inline-size', padding: '18% 9% 12%' }}>
        <div className="w-full" style={{ maxWidth: '82%' }}>{copy}</div>
        <div className="flex w-full justify-center" style={{ marginTop: 'auto' }}>{lockup}</div>
      </div>
    );
  }

  if (look.layout === 'bold') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center" style={{ background: field, containerType: 'inline-size', padding: '12% 9%' }}>
        <div className="flex w-full flex-col items-center" style={{ maxWidth: '86%' }}>
          <div className="w-full">{copy}</div>
          <div className="flex w-full justify-center" style={{ marginTop: '8cqw' }}>{lockup}</div>
        </div>
      </div>
    );
  }

  if (look.layout === 'ticket') {
    return (
      <div className="flex h-full w-full" style={{ background: field, containerType: 'inline-size', padding: '8%' }}>
        <div
          className="relative flex flex-1 flex-col items-center justify-center"
          style={{ border: '1px solid rgba(28,26,23,0.28)', padding: '10% 8%' }}
        >
          {([
            { left: '3.2cqw', top: '3.2cqw' },
            { right: '3.2cqw', top: '3.2cqw' },
            { left: '3.2cqw', bottom: '3.2cqw' },
            { right: '3.2cqw', bottom: '3.2cqw' },
          ] as const).map((corner, i) => (
            <span
              key={i}
              className="absolute"
              style={{ width: '3.2cqw', height: '3.2cqw', background: look.ink, ...corner }}
            />
          ))}
          <CenterStack lockup={lockup} copy={copy} gap="5.4cqw" />
        </div>
      </div>
    );
  }

  if (look.layout === 'column') {
    return (
      <div className="flex h-full w-full" style={{ background: field, containerType: 'inline-size' }}>
        <div style={{ width: '1.8%', background: look.accent }} />
        <div className="flex flex-1 flex-col justify-center" style={{ padding: '10% 10%', gap: '5cqw' }}>
          <div className="flex justify-start">{lockup}</div>
          {photo && imageUrl && (
            <div style={{ height: '56cqw' }}>
              <Photo src={imageUrl} radius="3.2cqw" className="h-full" />
            </div>
          )}
          <div style={{ width: '100%' }}>{copy}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center"
      style={{ background: field, containerType: 'inline-size', padding: '12% 9%' }}
    >
      <CenterStack
        lockup={lockup}
        copy={copy}
        gap={look.layout === 'atelier' ? '4.8cqw' : '6.2cqw'}
        rule={look.layout === 'atelier' ? (
          <span style={{ width: '10cqw', height: '1px', marginTop: '4.6cqw', background: look.ink, opacity: 0.4 }} />
        ) : undefined}
      />
    </div>
  );
};
