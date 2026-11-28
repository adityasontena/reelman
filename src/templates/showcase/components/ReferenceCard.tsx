import React, { useLayoutEffect, useRef, useState } from 'react';
import type { ImageLook } from '../looks';
import { STAGE } from '../manifest';

interface Props {
  imageUrl: string | null;
  label: string;
  imageLook: ImageLook;
}

/** Largest size that keeps the whole picture inside the box. Nothing is cropped. */
function fittedSize(boxW: number, boxH: number, ratio: number) {
  if (boxW <= 0 || boxH <= 0 || ratio <= 0) return { w: 0, h: 0 };
  const h = Math.min(boxH, boxW / ratio);
  return { w: h * ratio, h };
}

/** Reference card. The photograph is shown whole, at the largest size the card can hold. */
export const ReferenceCard: React.FC<Props> = ({ imageUrl, label, imageLook }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(0);
  const [fit, setFit] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    if (!imageUrl) {
      setRatio(0);
      return;
    }
    let alive = true;
    const probe = new Image();
    probe.onload = () => {
      if (alive && probe.naturalWidth) setRatio(probe.naturalWidth / probe.naturalHeight);
    };
    probe.src = imageUrl;
    return () => { alive = false; };
  }, [imageUrl]);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const next = fittedSize(box.clientWidth, box.clientHeight, ratio);
      setFit((prev) => (prev.w === next.w && prev.h === next.h ? prev : next));
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(box);
    return () => watcher.disconnect();
  }, [ratio, imageUrl]);

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden"
      style={{
        background: STAGE.cardFill,
        borderRadius: `${STAGE.cardRadius * 100}%`,
        boxShadow: '0 22px 48px rgba(0,0,0,0.24), 0 0 0 1px rgba(255,255,255,0.45)',
        containerType: 'inline-size',
        padding: `${STAGE.cardPad * 100}%`,
        gap: '3.2%',
      }}
    >
      <div ref={boxRef} className="flex min-h-0 flex-1 items-center justify-center overflow-hidden" style={{ borderRadius: '7%' }}>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            draggable={false}
            style={{
              width: fit.w || undefined,
              height: fit.h || undefined,
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center" style={{ background: imageLook.fill, borderRadius: '8%' }}>
            <span style={{ fontSize: '8cqw', color: STAGE.muted }}>Add image</span>
          </div>
        )}
      </div>

      <div
        className="flex shrink-0 items-center justify-center"
        style={{ height: '11%' }}
      >
        <span
          className="min-w-0 truncate"
          style={{
            fontSize: '7.6cqw',
            fontWeight: 600,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: STAGE.ink,
            lineHeight: 1,
          }}
        >
          {label || 'Image'}
        </span>
      </div>
    </div>
  );
};
