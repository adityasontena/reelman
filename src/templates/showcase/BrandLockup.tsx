import React from 'react';
import { lockupMetrics } from './lockup';

interface Props {
  tone: 'dark' | 'light';
  /** Mark height, as a container-query length such as 7.4cqw. */
  mark: string;
}

/**
 * Mark, wordmark, and “AI” share one cap line and one baseline.
 * The wordmark SVG is taller than its caps, so the type is placed on the
 * baseline inside the file rather than on the image box.
 */
export const BrandLockup: React.FC<Props> = ({ tone, mark }) => {
  const color = tone === 'dark' ? '#111113' : '#f4f4f5';
  const word = tone === 'dark' ? '/logo/hydsvgblack.svg' : '/logo/hydsvg.svg';
  const m = lockupMetrics(1);
  /** AI advance width at the lockup scale, so the row has no empty end. */
  const aiAdvance = m.aiSize * 0.92;
  const svgWidth = m.wordWidth + m.gap + aiAdvance;
  const part = (prefix: 'mark' | 'word'): React.CSSProperties => ({
    opacity: `var(--${prefix}-o, 1)`,
    transform: `translate(calc(var(--${prefix}-x, 0) * 1em), calc(var(--${prefix}-y, 0) * 1em)) scale(var(--${prefix}-s, 1))`,
    transformOrigin: 'center',
    clipPath: `inset(0 calc((1 - var(--${prefix}-c, 1)) * 100%) 0 0)`,
  });

  return (
    <div
      className="inline-flex items-center justify-center"
      style={{ height: mark, gap: '0.16em', fontSize: mark }}
    >
      <img
        src="/logo/hyd01-mark.png"
        alt=""
        style={{
          height: '1em',
          width: '1em',
          display: 'block',
          filter: tone === 'light' ? 'brightness(0) invert(1)' : undefined,
          ...part('mark'),
        }}
      />
      <svg
        viewBox={`0 0 ${svgWidth} 1`}
        aria-label="Hydrilla AI"
        style={{ height: '1em', width: `${svgWidth}em`, display: 'block', overflow: 'visible', ...part('word') }}
      >
        <image href={word} x={0} y={m.wordTop} width={m.wordWidth} height={m.wordHeight} />
        <text
          x={m.wordWidth + m.gap}
          y={m.baselineY}
          fill={color}
          fontFamily='"Plus Jakarta Sans", sans-serif'
          fontSize={m.aiSize}
          fontWeight={650}
          letterSpacing="-0.045em"
        >
          AI
        </text>
      </svg>
    </div>
  );
};
