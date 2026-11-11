import React from 'react';
import { STAGE } from './manifest';

interface Props {
  imageUrl: string | null;
  index: number;
  label: string;
}

/** Light reference chip used on every solo shot. Sized with the stage so export matches. */
export const ReferenceCard: React.FC<Props> = ({ imageUrl, index, label }) => {
  const num = String(index + 1).padStart(2, '0');

  return (
    <div
      className="h-full w-full overflow-hidden"
      style={{
        background: STAGE.cardFill,
        borderRadius: `${STAGE.cardRadius * 100}%`,
        boxShadow: '0 18px 40px rgba(0,0,0,0.38), 0 2px 0 rgba(255,255,255,0.65) inset',
        containerType: 'inline-size',
        padding: `${STAGE.cardPad * 100}%`,
        display: 'flex',
        flexDirection: 'column',
        gap: '3.2%',
      }}
    >
      <div className="flex items-center justify-between" style={{ minHeight: '14%' }}>
        <div className="flex items-center" style={{ gap: '5%' }}>
          <img
            src="/logo/hyd01-mark.png"
            alt=""
            style={{ height: '1.15em', width: '1.15em', fontSize: '11cqw' }}
          />
          <img
            src="/logo/hydsvgblack.svg"
            alt="Hydrilla"
            style={{ height: '0.72em', width: 'auto', fontSize: '11cqw' }}
          />
          <span
            style={{
              fontSize: '6.4cqw',
              fontWeight: 650,
              letterSpacing: '-0.04em',
              color: STAGE.ink,
              lineHeight: 1,
            }}
          >
            AI
          </span>
        </div>
        <span
          style={{
            fontSize: '5.6cqw',
            fontWeight: 560,
            color: STAGE.muted,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {num}
        </span>
      </div>

      <div
        className="relative flex-1 min-h-0 overflow-hidden"
        style={{
          background: STAGE.wellFill,
          borderRadius: `${STAGE.cardRadius * 58}%`,
        }}
      >
        {imageUrl ? (
          <img src={imageUrl} alt="" className="absolute inset-0 h-full w-full object-contain" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span style={{ fontSize: '7cqw', color: STAGE.muted }}>Add image</span>
          </div>
        )}
      </div>

      <div style={{ minHeight: '8%' }} className="flex items-center">
        <span
          style={{
            fontSize: '6.6cqw',
            fontWeight: 600,
            color: STAGE.ink,
            letterSpacing: '-0.02em',
            lineHeight: 1,
          }}
        >
          {label || 'Input image'}
        </span>
      </div>
    </div>
  );
};
