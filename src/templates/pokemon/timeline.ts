export const REEL_DURATION = 9;
export const OPEN_TIME = 1.18;
export const RELEASE_TIME = 2.22;
export const TURN_START = 3.12;

export function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

export function reelFrame(time: number) {
  const lift = ease((time - .12) / 1.02);
  const open = ease((time - OPEN_TIME) / .60);
  const charge = ease((time - 1.54) / .44);
  const release = ease((time - 1.97) / (RELEASE_TIME - 1.97)) * (1 - ease((time - RELEASE_TIME) / .56));
  const appear = ease((time - RELEASE_TIME) / .68);
  const turn = Math.max(0, Math.min(1, (time - TURN_START) / (8.47 - TURN_START)));
  const ramp = .10;
  // Ease up to a steady speed, then brake to the exact starting angle.
  const travel = turn < ramp ? turn ** 2 / (2 * ramp)
    : turn > 1 - ramp ? 1 - ramp - (1 - turn) ** 2 / (2 * ramp) : turn - ramp / 2;
  return {
    lift, open, charge, release, appear, angle: travel / (1 - ramp) * Math.PI * 2,
    title: ease((time - 2.69) / .43),
  };
}
