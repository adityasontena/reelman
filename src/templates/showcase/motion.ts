/** End-card motion for the Hydrilla mark and the “Hydrilla AI” word. Distances are in mark heights. */

export const END_MOTIONS = [
  { id: 'rise', name: 'Rise' },
  { id: 'mark', name: 'Mark' },
  { id: 'slide', name: 'Slide' },
  { id: 'bloom', name: 'Bloom' },
  { id: 'reveal', name: 'Reveal' },
] as const;

export type EndMotionId = (typeof END_MOTIONS)[number]['id'];

export const DEFAULT_END_MOTION: EndMotionId = 'rise';

export interface PartPose {
  opacity: number;
  x: number;
  y: number;
  scale: number;
  /** 0 hides the part from the left, 1 shows it whole. */
  clip: number;
}

const REST: PartPose = { opacity: 1, x: 0, y: 0, scale: 1, clip: 1 };

function clamp(t: number): number {
  return Math.min(1, Math.max(0, t));
}

function easeOut(t: number): number {
  const c = clamp(t);
  return 1 - (1 - c) ** 3;
}

function easeBack(t: number): number {
  const c = clamp(t);
  const s = 1.6;
  const p = c - 1;
  return p * p * ((s + 1) * p + s) + 1;
}

function play(local: number, start: number, dur: number, ease: (t: number) => number): number {
  return ease((local - start) / dur);
}

export function lockupMotion(id: EndMotionId, local: number): { mark: PartPose; word: PartPose } {
  if (id === 'rise') {
    const markT = play(local, 0.08, 0.52, easeOut);
    const wordT = play(local, 0.2, 0.52, easeOut);
    return {
      mark: { opacity: markT, x: 0, y: (1 - markT) * 0.62, scale: 1, clip: 1 },
      word: { opacity: wordT, x: 0, y: (1 - wordT) * 0.62, scale: 1, clip: 1 },
    };
  }

  if (id === 'mark') {
    const pop = play(local, 0.06, 0.5, easeBack);
    const fade = play(local, 0.06, 0.28, easeOut);
    const wordT = play(local, 0.28, 0.48, easeOut);
    return {
      mark: { opacity: fade, x: 0, y: 0, scale: 0.42 + 0.58 * pop, clip: 1 },
      word: { opacity: wordT, x: (1 - wordT) * 0.55, y: 0, scale: 1, clip: 1 },
    };
  }

  if (id === 'slide') {
    const markT = play(local, 0.06, 0.5, easeOut);
    const wordT = play(local, 0.16, 0.5, easeOut);
    return {
      mark: { opacity: markT, x: (1 - markT) * -0.95, y: 0, scale: 1, clip: 1 },
      word: { opacity: wordT, x: (1 - wordT) * 0.72, y: 0, scale: 1, clip: 1 },
    };
  }

  if (id === 'bloom') {
    const markT = play(local, 0.05, 0.62, easeBack);
    const wordT = play(local, 0.18, 0.58, easeBack);
    return {
      mark: { opacity: play(local, 0.05, 0.26, easeOut), x: 0, y: (1 - Math.min(markT, 1)) * 0.1, scale: 0.7 + 0.3 * markT, clip: 1 },
      word: { opacity: play(local, 0.18, 0.28, easeOut), x: 0, y: 0, scale: 0.84 + 0.16 * wordT, clip: 1 },
    };
  }

  const markT = play(local, 0.12, 0.38, easeOut);
  const wordT = play(local, 0.32, 0.42, easeOut);
  return {
    mark: { ...REST, clip: markT },
    word: { ...REST, clip: wordT },
  };
}

export function writePose(el: HTMLElement, prefix: 'mark' | 'word', pose: PartPose) {
  el.style.setProperty(`--${prefix}-o`, pose.opacity.toFixed(3));
  el.style.setProperty(`--${prefix}-x`, pose.x.toFixed(3));
  el.style.setProperty(`--${prefix}-y`, pose.y.toFixed(3));
  el.style.setProperty(`--${prefix}-s`, pose.scale.toFixed(3));
  el.style.setProperty(`--${prefix}-c`, pose.clip.toFixed(3));
}
