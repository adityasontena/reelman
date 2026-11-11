/** Split-reel templates. The 3D column carries the place; the logo follows the tone. */

export type ReelLookId =
  | 'studio' | 'gallery' | 'ink' | 'porcelain' | 'concrete'
  | 'daylight' | 'coast' | 'dusk' | 'grove' | 'city'
  | 'snow' | 'desert' | 'nightfall' | 'harbor' | 'midnight';

export interface ReelLook {
  id: ReelLookId;
  name: string;
  kind: 'studio' | 'place';
  swatch: string;
  frame: string;
  image: string;
  stage: string;
  /** Top-to-bottom fill for the 3D column. Null means a flat stage color. */
  stageStops: [string, string] | null;
  tone: 'dark' | 'light';
  logo: 'center' | 'left';
  ink: string;
  muted: string;
  badgeBg: string;
  badgeText: string;
  border: string;
  key: string;
}

function studio(look: Omit<ReelLook, 'kind' | 'stageStops' | 'logo'> & { logo?: ReelLook['logo'] }): ReelLook {
  return { kind: 'studio', stageStops: null, logo: look.logo ?? 'center', ...look };
}

function place(look: Omit<ReelLook, 'kind' | 'stage' | 'stageStops' | 'logo'> & {
  sky: [string, string];
  logo?: ReelLook['logo'];
}): ReelLook {
  const [top, ground] = look.sky;
  return {
    ...look,
    kind: 'place',
    logo: look.logo ?? 'left',
    stageStops: look.sky,
    stage: `linear-gradient(180deg, ${top} 0%, ${top} 42%, ${ground} 72%, ${ground} 100%)`,
  };
}

export const REEL_LOOKS: ReelLook[] = [
  studio({
    id: 'studio', name: 'Studio', swatch: '#f5f6f9',
    frame: '#f5f6f9', image: '#ffffff', stage: '#f3f4f6',
    tone: 'dark', ink: '#18181b', muted: '#64748b',
    badgeBg: 'rgba(255,255,255,0.92)', badgeText: '#334155', border: 'rgba(0,0,0,0.08)', key: '#fff7ee',
  }),
  studio({
    id: 'gallery', name: 'Gallery', swatch: '#f3f0ea',
    frame: '#f3f0ea', image: '#fffdf9', stage: '#efeae2',
    tone: 'dark', ink: '#1c1a17', muted: '#8a8378',
    badgeBg: 'rgba(255,253,249,0.92)', badgeText: '#3f3a34', border: 'rgba(60,40,20,0.1)', key: '#fff6ea',
  }),
  studio({
    id: 'ink', name: 'Ink', swatch: '#111113',
    frame: '#111113', image: '#1a1a1d', stage: '#0c0c0e',
    tone: 'light', ink: '#f4f4f5', muted: '#a1a1aa',
    badgeBg: 'rgba(20,20,22,0.88)', badgeText: '#e4e4e7', border: 'rgba(255,255,255,0.1)', key: '#f2f2f4',
  }),
  studio({
    id: 'porcelain', name: 'Porcelain', swatch: '#f7f6f4',
    frame: '#f7f6f4', image: '#ffffff', stage: '#efeeeb',
    tone: 'dark', ink: '#18181b', muted: '#71717a',
    badgeBg: 'rgba(255,255,255,0.94)', badgeText: '#3f3f46', border: 'rgba(0,0,0,0.06)', key: '#ffffff',
  }),
  studio({
    id: 'concrete', name: 'Concrete', swatch: '#c8c8c4',
    frame: '#d4d4d0', image: '#ececea', stage: '#c2c2be',
    tone: 'dark', ink: '#1c1c1a', muted: '#52524e',
    badgeBg: 'rgba(244,244,242,0.9)', badgeText: '#27272a', border: 'rgba(0,0,0,0.1)', key: '#f4f4f2',
  }),
  place({
    id: 'daylight', name: 'Daylight', swatch: 'linear-gradient(#7ebbe8,#d5d8dc)',
    frame: '#eef3f7', image: '#ffffff', sky: ['#8ec8ee', '#d7dbe0'],
    tone: 'dark', ink: '#142033', muted: '#5b6b7c',
    badgeBg: 'rgba(255,255,255,0.9)', badgeText: '#1e293b', border: 'rgba(20,40,70,0.1)', key: '#fff6e8',
  }),
  place({
    id: 'coast', name: 'Coast', swatch: 'linear-gradient(#6eafd8,#e4cfae)',
    frame: '#f6f0e6', image: '#fffdf8', sky: ['#7eb6dc', '#e6d2b0'],
    tone: 'dark', ink: '#2a241c', muted: '#8a7560',
    badgeBg: 'rgba(255,252,246,0.92)', badgeText: '#3f3428', border: 'rgba(80,60,30,0.1)', key: '#fff1dc',
  }),
  place({
    id: 'dusk', name: 'Dusk', swatch: 'linear-gradient(#e8894f,#c47c62)',
    frame: '#f8efe6', image: '#fff8f2', sky: ['#f0a06a', '#c98468'],
    tone: 'dark', ink: '#3a2418', muted: '#9a6a52',
    badgeBg: 'rgba(255,246,238,0.92)', badgeText: '#4a2c1c', border: 'rgba(120,60,20,0.12)', key: '#ffd0a0',
  }),
  place({
    id: 'grove', name: 'Grove', swatch: 'linear-gradient(#9db8a4,#7ea36a)',
    frame: '#eef3ea', image: '#fbfdf8', sky: ['#b7d0b4', '#86a474'],
    tone: 'dark', ink: '#1c2a18', muted: '#5e7058',
    badgeBg: 'rgba(251,253,248,0.92)', badgeText: '#243222', border: 'rgba(30,60,24,0.1)', key: '#f4ffe8',
  }),
  place({
    id: 'city', name: 'City', swatch: 'linear-gradient(#8f9bab,#8d9298)',
    frame: '#e6eaee', image: '#f7f8f9', sky: ['#9aabbc', '#8e949a'],
    tone: 'dark', ink: '#1c242c', muted: '#5c6874',
    badgeBg: 'rgba(247,248,249,0.92)', badgeText: '#1e293b', border: 'rgba(20,30,40,0.1)', key: '#e8eef6',
  }),
  place({
    id: 'snow', name: 'Snow', swatch: 'linear-gradient(#c5d7e8,#e7eef3)',
    frame: '#f4f7fb', image: '#ffffff', sky: ['#d5e2ee', '#e8eef3'],
    tone: 'dark', ink: '#1c2833', muted: '#6b7c8c',
    badgeBg: 'rgba(255,255,255,0.92)', badgeText: '#243240', border: 'rgba(80,110,140,0.12)', key: '#f7fbff',
  }),
  place({
    id: 'desert', name: 'Desert', swatch: 'linear-gradient(#f0c27a,#e2b56a)',
    frame: '#f8f0e0', image: '#fffaf2', sky: ['#f2c98a', '#e2b56a'],
    tone: 'dark', ink: '#3a2a14', muted: '#8a7048',
    badgeBg: 'rgba(255,250,242,0.92)', badgeText: '#4a3418', border: 'rgba(120,80,20,0.12)', key: '#ffe0a8',
  }),
  place({
    id: 'nightfall', name: 'Nightfall', swatch: 'linear-gradient(#141a33,#1c2233)',
    frame: '#121624', image: '#1a2030', sky: ['#1a2240', '#2a3148'],
    tone: 'light', ink: '#e8eaf2', muted: '#9aa3b8',
    badgeBg: 'rgba(16,20,32,0.88)', badgeText: '#e4e7f0', border: 'rgba(255,255,255,0.1)', key: '#c9d4f0',
  }),
  place({
    id: 'harbor', name: 'Harbor', swatch: 'linear-gradient(#6f93ad,#8a9398)',
    frame: '#e7eef1', image: '#f6fafb', sky: ['#7fa3b8', '#8d989c'],
    tone: 'dark', ink: '#16242c', muted: '#5c727c',
    badgeBg: 'rgba(246,250,251,0.92)', badgeText: '#16303a', border: 'rgba(20,40,50,0.1)', key: '#e4eef4',
  }),
  place({
    id: 'midnight', name: 'Midnight', swatch: '#0c1020',
    frame: '#0c1020', image: '#14182a', sky: ['#12183a', '#1a2038'],
    tone: 'light', ink: '#eef0f8', muted: '#9aa3c0',
    badgeBg: 'rgba(12,16,32,0.88)', badgeText: '#e4e8f6', border: 'rgba(255,255,255,0.1)', key: '#b8c4ee',
  }),
];

export function reelLook(id: string): ReelLook {
  return REEL_LOOKS.find((look) => look.id === id) ?? REEL_LOOKS[0];
}
