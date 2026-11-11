export interface TimelineConfig {
  soloDuration: number;
  groupDuration: number;
  outroDuration: number;
  slotCount: number;
  /** 1 = one full turn about every 12 seconds. */
  rotationSpeed?: number;
}

export type PhaseKind = 'solo' | 'group' | 'outro';

export interface TimelineFrame {
  time: number;
  duration: number;
  phase: PhaseKind;
  index: number;
  local: number;
  progress: number;
  spin: number;
  cardOpacity: number;
  /** Solo / group mesh opacity. Fades at the edges so model swaps are invisible. */
  modelOpacity: number;
  outroOpacity: number;
}

export function totalDuration(config: TimelineConfig): number {
  return config.soloDuration * config.slotCount + config.groupDuration + config.outroDuration;
}

export function frameAt(time: number, config: TimelineConfig): TimelineFrame {
  const duration = Math.max(0.1, totalDuration(config));
  const t = Math.min(Math.max(time, 0), duration);
  const soloSpan = config.soloDuration * config.slotCount;

  let phase: PhaseKind = 'outro';
  let index = -1;
  let local = 0;
  let span = config.outroDuration;

  if (t < soloSpan && config.slotCount > 0) {
    phase = 'solo';
    index = Math.min(config.slotCount - 1, Math.floor(t / Math.max(config.soloDuration, 0.001)));
    local = t - index * config.soloDuration;
    span = config.soloDuration;
  } else if (t < soloSpan + config.groupDuration) {
    phase = 'group';
    local = t - soloSpan;
    span = config.groupDuration;
  } else {
    phase = 'outro';
    local = t - soloSpan - config.groupDuration;
    span = config.outroDuration;
  }

  const progress = span <= 0.001 ? 1 : Math.min(1, local / span);
  let cardOpacity = 0;
  let modelOpacity = 0;
  if (phase === 'solo' || phase === 'group') {
    modelOpacity = 1;
    if (phase === 'solo') {
      const last = index >= config.slotCount - 1;
      const tail = last ? easeInOut(Math.min(1, (span - local) / 0.4)) : 1;
      cardOpacity = tail;
    }
  }

  let outroOpacity = 0;
  if (phase === 'outro') {
    const inn = Math.min(0.55, Math.max(0.22, span * 0.32));
    outroOpacity = easeInOut(Math.min(1, local / inn));
  }

  /** Continuous turn. Speed 1 ≈ one rotation every 12 seconds. */
  const speed = Math.max(0.05, config.rotationSpeed ?? 1);
  const spin = t * ((Math.PI * 2) / 12) * speed;

  return {
    time: t,
    duration,
    phase,
    index,
    local,
    progress,
    spin,
    cardOpacity,
    modelOpacity,
    outroOpacity,
  };
}

function easeInOut(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

export function formatClock(seconds: number): string {
  const t = Math.max(0, Math.round(seconds));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
