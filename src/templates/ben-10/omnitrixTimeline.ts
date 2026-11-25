export const OMNITRIX_TIMING = { slide: 0.8, lock: 2.1, slam: 6.35, flash: 6.6, reveal: 7.01, duration: 13.01 } as const;
export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
export const smoothstep = (n: number) => { const t = clamp01(n); return t * t * (3 - 2 * t); };

/** One clock drives preview, scrubbing, sound-reactive lights and every exported frame. */
export function omnitrixFrame(time: number) {
  const t = Math.max(0, time);
  const hero = t >= OMNITRIX_TIMING.reveal;
  const turn = clamp01((t - OMNITRIX_TIMING.reveal - 0.35) / 5.3);
  // A symmetric acceleration/deceleration ramp integrates to exactly one revolution.
  const ramp = 0.12;
  const integral = turn < ramp ? turn * turn / (2 * ramp)
    : turn > 1 - ramp ? 1 - ramp - (1 - turn) ** 2 / (2 * ramp)
    : turn - ramp / 2;
  return {
    phase: hero ? 'transformed' as const : t >= OMNITRIX_TIMING.flash ? 'flash' as const : t >= OMNITRIX_TIMING.slam ? 'slam' as const : t >= OMNITRIX_TIMING.lock ? 'locked' as const : 'dialing' as const,
    slide: smoothstep((t - OMNITRIX_TIMING.slide) / 1.05),
    flash: t < OMNITRIX_TIMING.flash ? 0 : t < OMNITRIX_TIMING.reveal ? smoothstep((t - OMNITRIX_TIMING.flash) / 0.18) : 1 - smoothstep((t - OMNITRIX_TIMING.reveal) / 0.42),
    hero,
    reveal: smoothstep((t - OMNITRIX_TIMING.reveal) / 0.8),
    rotation: integral / (1 - ramp) * Math.PI * 2,
  };
}
