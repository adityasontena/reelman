export interface TimelineConfig {
  soloDuration: number;
  groupDuration: number;
  outroDuration: number;
  slotCount: number;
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
  const fade = Math.min(0.26, Math.max(0.12, span * 0.18));

  let cardOpacity = 0;
  if (phase === 'solo') {
    const inn = Math.min(1, local / fade);
    const out = Math.min(1, (span - local) / fade);
    cardOpacity = Math.max(0, Math.min(inn, out));
  }

  let outroOpacity = 0;
  if (phase === 'outro') {
    const inn = Math.min(0.4, Math.max(0.15, span * 0.28));
    outroOpacity = Math.min(1, local / inn);
  }

  return {
    time: t,
    duration,
    phase,
    index,
    local,
    progress,
    spin: progress * Math.PI * 2,
    cardOpacity,
    outroOpacity,
  };
}

export function formatClock(seconds: number): string {
  const t = Math.max(0, Math.round(seconds));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
