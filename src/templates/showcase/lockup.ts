/**
 * Hydrilla wordmark geometry.
 * The SVG is 937×274. Caps sit at y 3.6 and the baseline at y 213.6;
 * the y descender continues to the bottom of the view box.
 * “AI” uses the same cap height and the same baseline.
 */
const WORD_WIDTH = 937;
const WORD_HEIGHT = 274;
const CAP_TOP = 3.6;
const BASELINE = 213.6;
/**
 * Cap height of “AI” in Plus Jakarta Sans at weight 700
 * (loaded weights are 400/500/600/700/800 — never use 650).
 */
const AI_CAP_RATIO = 152 / 200;

/** Shared by BrandLockup (preview) and drawLockup (export) so they stay in sync. */
export const LOCKUP_AI = {
  weight: 700,
  /** em tracking — tightens A–I to sit like the wordmark. */
  trackingEm: -0.04,
  /**
   * Advance width of “AI” as a fraction of font size at weight 700 + tracking.
   * Used for lockup row width in both DOM and canvas.
   */
  advance: 0.9,
} as const;

export function lockupMetrics(mark: number) {
  const wordHeight = mark * 0.62;
  const wordWidth = wordHeight * (WORD_WIDTH / WORD_HEIGHT);
  const capTop = wordHeight * (CAP_TOP / WORD_HEIGHT);
  const baseline = wordHeight * (BASELINE / WORD_HEIGHT);
  const capHeight = baseline - capTop;
  const aiSize = capHeight / AI_CAP_RATIO;
  const wordTop = mark / 2 - (capTop + baseline) / 2;
  const baselineY = wordTop + baseline;
  const gap = mark * 0.16;
  const aiAdvance = aiSize * LOCKUP_AI.advance;
  return { wordHeight, wordWidth, aiSize, aiAdvance, wordTop, baselineY, gap };
}

/** Full lockup width: mark + gap + wordmark + gap + AI. */
export function lockupWidth(mark: number) {
  const m = lockupMetrics(mark);
  return mark + m.gap + m.wordWidth + m.gap + m.aiAdvance;
}
