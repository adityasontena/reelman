import React from 'react';
import { STAGE } from './manifest';

interface Props {
  title: string;
  subtitle: string;
}

/** End card. White field, lockup, and the two lines of copy. */
export const OutroPlate: React.FC<Props> = ({ title, subtitle }) => {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center text-center"
      style={{ background: STAGE.outro, containerType: 'inline-size', padding: '12%' }}
    >
      <div className="flex items-center justify-center" style={{ gap: '2.2cqw', marginBottom: '5.5cqw' }}>
        <img src="/logo/hyd01-mark.png" alt="" style={{ height: '8.2cqw', width: '8.2cqw' }} />
        <img src="/logo/hydsvgblack.svg" alt="Hydrilla" style={{ height: '4.6cqw', width: 'auto' }} />
        <span
          style={{
            fontSize: '5.4cqw',
            fontWeight: 650,
            letterSpacing: '-0.045em',
            color: STAGE.ink,
            lineHeight: 1,
          }}
        >
          AI
        </span>
      </div>
      <p
        style={{
          maxWidth: '78%',
          fontSize: '5.5cqw',
          fontWeight: 650,
          letterSpacing: '-0.04em',
          lineHeight: 1.12,
          color: STAGE.ink,
          textWrap: 'balance',
        }}
      >
        {title}
      </p>
      <p
        style={{
          marginTop: '3.2cqw',
          fontSize: '2.55cqw',
          fontWeight: 500,
          letterSpacing: '-0.01em',
          color: '#9a9aa0',
        }}
      >
        {subtitle}
      </p>
    </div>
  );
};
