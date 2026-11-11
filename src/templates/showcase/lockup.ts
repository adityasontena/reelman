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
/** Cap height of “AI” in Plus Jakarta Sans, measured at weight 650. */
const AI_CAP_RATIO = 149 / 200;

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
  return { wordHeight, wordWidth, aiSize, wordTop, baselineY, gap };
}
