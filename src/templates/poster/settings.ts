export const ART_W = 1024;
export const ART_H = 576;
export const HYDRILLA = { x: 66, y: 243, w: 429 - 66, h: 327 - 243 };
export const MARK_PX = 84;

export const LOGO_SPECS = [
  { id: 'symbol', name: 'Symbol', w: 512, h: 512, ratio: 1, note: 'Square mark' },
  { id: 'wordmark', name: 'Wordmark', w: 1024, h: 320, ratio: 1024 / 320, note: 'Horizontal name' },
] as const;

export const STYLES = [
  { id: 'collab', name: 'Collab', note: 'Artwork lockup' },
  { id: 'lockup', name: 'Lockup', note: 'Centered brands' },
  { id: 'split', name: 'Split', note: 'Partner · Hydrilla' },
  { id: 'announce', name: 'Announce', note: 'Headline + logos' },
  { id: 'stack', name: 'Stack', note: 'Vertical pair' },
] as const;

export const TONES = [
  {
    id: 'beam',
    name: 'Beam',
    field: 'radial-gradient(120% 80% at 12% 0%, #1c406e 0%, #0b1220 46%, #06080d 100%)',
    ink: '#f4f4f5',
    muted: 'rgba(244,244,245,0.48)',
    line: 'rgba(255,255,255,0.38)',
    panel: '#07090e',
    stops: ['#1c406e', '#0b1220', '#06080d'] as [string, string, string],
  },
  {
    id: 'midnight',
    name: 'Midnight',
    field: 'radial-gradient(110% 90% at 80% 0%, #243048 0%, #0c1018 52%, #050608 100%)',
    ink: '#f4f4f5',
    muted: 'rgba(244,244,245,0.48)',
    line: 'rgba(255,255,255,0.34)',
    panel: '#090b10',
    stops: ['#243048', '#0c1018', '#050608'] as [string, string, string],
  },
  {
    id: 'paper',
    name: 'Paper',
    field: 'radial-gradient(120% 90% at 10% 0%, #f7f4ee 0%, #ebe6dc 55%, #e2ddd2 100%)',
    ink: '#111113',
    muted: 'rgba(17,17,19,0.48)',
    line: 'rgba(17,17,19,0.22)',
    panel: '#fbfaf7',
    stops: ['#f7f4ee', '#ebe6dc', '#e2ddd2'] as [string, string, string],
  },
] as const;

export const SIZES = [
  { id: 'wide', name: 'Wide', w: 1920, h: 1080, label: '16:9' },
  { id: 'square', name: 'Square', w: 1080, h: 1080, label: '1:1' },
  { id: 'story', name: 'Story', w: 1080, h: 1920, label: '9:16' },
] as const;

export type LogoSpecId = (typeof LOGO_SPECS)[number]['id'];
export type StyleId = (typeof STYLES)[number]['id'];
export type ToneId = (typeof TONES)[number]['id'];
export type SizeId = (typeof SIZES)[number]['id'];
export type Tone = (typeof TONES)[number];

export const DEFAULTS = {
  partner: '',
  eyebrow: 'In collaboration with',
  headline: 'Create 3D models from images',
  line: 'Image to 3D',
  date: '',
};
