/** Stage, outdoor, end-card, and input-image looks. Fractions are of the 9:16 frame width. */

export type StageId =
  | 'ink' | 'gallery' | 'slate' | 'dune' | 'midnight'
  | 'porcelain' | 'concrete' | 'softbox' | 'graphite' | 'ivory'
  | 'daylight' | 'coast' | 'dusk' | 'grove' | 'city'
  | 'snow' | 'desert' | 'nightfall' | 'meadow' | 'harbor';

export type OutroId =
  | 'center' | 'night' | 'atelier' | 'poster' | 'plate'
  | 'editorial' | 'quiet' | 'band' | 'split' | 'footer'
  | 'bold' | 'ticket' | 'column' | 'dusk' | 'frame';

export type OutroLayout = OutroId;

export type ImageId =
  | 'white' | 'mist' | 'ink' | 'paper' | 'studio'
  | 'sky' | 'sand' | 'slate' | 'blush' | 'graphite';

export interface StageLook {
  id: StageId;
  name: string;
  kind: 'studio' | 'outdoor';
  /** CSS background. Outdoor looks use a sky-to-ground gradient. */
  stage: string;
  sky: [string, string] | null;
  ground: string;
  deck: string;
  floor: [string, string, string, string];
  vignette: string;
  ambient: number;
  key: number;
  keyColor: string;
  rim: string;
  swatch: string;
}

export interface OutroLook {
  id: OutroId;
  name: string;
  layout: OutroLayout;
  background: string;
  ink: string;
  muted: string;
  tone: 'dark' | 'light';
  swatch: string;
  mark: number;
  title: number;
  align: 'center' | 'left';
  track?: boolean;
  weight?: number;
  panel?: string;
  accent?: string;
  wash?: [string, string];
  /** This end card has a photo well. Other cards ignore an uploaded image. */
  photo?: boolean;
}

export interface ImageLook {
  id: ImageId;
  name: string;
  /** CSS background for the photo well. */
  fill: string;
  /** Solid color, or a top-to-bottom pair for the recorder. */
  canvas: string | [string, string];
  swatch: string;
}

const SHADOW: StageLook['floor'] = ['rgba(0,0,0,0.2)', 'rgba(0,0,0,0.08)', 'rgba(0,0,0,0.02)', 'rgba(0,0,0,0)'];

function studio(look: Omit<StageLook, 'kind' | 'sky' | 'ground' | 'keyColor'> & { ground?: string; keyColor?: string }): StageLook {
  return {
    kind: 'studio',
    sky: null,
    ground: look.ground ?? look.stage,
    keyColor: look.keyColor ?? '#fff7ee',
    ...look,
  };
}

function outdoor(
  look: Omit<StageLook, 'kind' | 'stage' | 'sky' | 'floor'> & { sky: [string, string]; ground: string },
): StageLook {
  const [top, horizon] = look.sky;
  return {
    ...look,
    kind: 'outdoor',
    sky: look.sky,
    stage: `linear-gradient(180deg, ${top} 0%, ${horizon} 46%, ${look.ground} 68%, ${look.ground} 100%)`,
    floor: SHADOW,
  };
}

export const STAGE_LOOKS: StageLook[] = [
  studio({
    id: 'ink', name: 'Ink', stage: '#070708', deck: '#2a2a2f',
    floor: ['rgba(124,124,130,0.92)', 'rgba(54,54,58,0.78)', 'rgba(16,16,18,0.32)', 'rgba(0,0,0,0)'],
    vignette: 'radial-gradient(ellipse at 50% 40%, transparent 38%, rgba(0,0,0,0.5) 100%)',
    ambient: 0.72, key: 2.35, rim: '#ffffff', swatch: '#121214',
  }),
  studio({
    id: 'gallery', name: 'Gallery', stage: '#f3f0ea', deck: '#e4ddd3',
    floor: ['rgba(88,74,58,0.16)', 'rgba(88,74,58,0.08)', 'rgba(88,74,58,0.025)', 'rgba(88,74,58,0)'],
    vignette: 'radial-gradient(ellipse at 50% 42%, transparent 52%, rgba(72,58,40,0.14) 100%)',
    ambient: 1.28, key: 1.65, rim: '#fffaf3', swatch: '#f3f0ea',
  }),
  studio({
    id: 'slate', name: 'Slate', stage: '#171d27', deck: '#243041',
    floor: ['rgba(156,174,198,0.5)', 'rgba(72,88,112,0.42)', 'rgba(18,24,34,0.2)', 'rgba(0,0,0,0)'],
    vignette: 'radial-gradient(ellipse at 50% 40%, transparent 40%, rgba(4,8,16,0.55) 100%)',
    ambient: 0.82, key: 2.15, rim: '#d5e2f2', swatch: '#1c2633',
  }),
  studio({
    id: 'dune', name: 'Dune', stage: '#e6d4b8', deck: '#d3bd9e',
    floor: ['rgba(96,66,30,0.18)', 'rgba(96,66,30,0.08)', 'rgba(96,66,30,0.02)', 'rgba(96,66,30,0)'],
    vignette: 'radial-gradient(ellipse at 50% 42%, transparent 50%, rgba(92,60,22,0.16) 100%)',
    ambient: 1.22, key: 1.8, rim: '#fff6e8', swatch: '#e6d4b8',
  }),
  studio({
    id: 'midnight', name: 'Midnight', stage: '#070b16', deck: '#12182b',
    floor: ['rgba(110,132,210,0.5)', 'rgba(40,54,110,0.42)', 'rgba(8,12,28,0.22)', 'rgba(0,0,0,0)'],
    vignette: 'radial-gradient(ellipse at 50% 38%, transparent 34%, rgba(0,0,10,0.62) 100%)',
    ambient: 0.64, key: 2.1, rim: '#9eb0e8', swatch: '#10182c', keyColor: '#e7eeff',
  }),
  studio({
    id: 'porcelain', name: 'Porcelain', stage: '#f7f6f4', deck: '#eceae6',
    floor: ['rgba(40,40,40,0.1)', 'rgba(40,40,40,0.04)', 'rgba(40,40,40,0.01)', 'rgba(40,40,40,0)'],
    vignette: 'radial-gradient(ellipse at 50% 42%, transparent 58%, rgba(40,40,40,0.08) 100%)',
    ambient: 1.4, key: 1.45, rim: '#ffffff', swatch: '#f7f6f4',
  }),
  studio({
    id: 'concrete', name: 'Concrete', stage: '#b9b9b6', deck: '#a8a8a4',
    floor: ['rgba(40,40,38,0.2)', 'rgba(40,40,38,0.08)', 'rgba(40,40,38,0.02)', 'rgba(40,40,38,0)'],
    vignette: 'radial-gradient(ellipse at 50% 40%, transparent 48%, rgba(30,30,28,0.2) 100%)',
    ambient: 1.05, key: 1.9, rim: '#f4f4f2', swatch: '#b9b9b6',
  }),
  studio({
    id: 'softbox', name: 'Softbox', stage: '#ececef', deck: '#e0e1e6',
    floor: ['rgba(30,30,40,0.1)', 'rgba(30,30,40,0.04)', 'rgba(30,30,40,0)', 'rgba(30,30,40,0)'],
    vignette: 'radial-gradient(ellipse at 50% 42%, transparent 60%, rgba(20,20,30,0.08) 100%)',
    ambient: 1.45, key: 1.35, rim: '#ffffff', swatch: '#ececef',
  }),
  studio({
    id: 'graphite', name: 'Graphite', stage: '#232328', deck: '#32323a',
    floor: ['rgba(180,180,190,0.35)', 'rgba(80,80,90,0.28)', 'rgba(20,20,24,0.12)', 'rgba(0,0,0,0)'],
    vignette: 'radial-gradient(ellipse at 50% 40%, transparent 42%, rgba(0,0,0,0.45) 100%)',
    ambient: 0.78, key: 2.2, rim: '#d8d8e0', swatch: '#2a2a30',
  }),
  studio({
    id: 'ivory', name: 'Ivory', stage: '#f6f1e7', deck: '#ebe3d4',
    floor: ['rgba(90,70,40,0.12)', 'rgba(90,70,40,0.05)', 'rgba(90,70,40,0)', 'rgba(90,70,40,0)'],
    vignette: 'radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(80,60,30,0.1) 100%)',
    ambient: 1.3, key: 1.6, rim: '#fffaf3', swatch: '#f6f1e7',
  }),
  outdoor({
    id: 'daylight', name: 'Daylight', sky: ['#7ebbe8', '#e8f3fb'], ground: '#d5d8dc', deck: '#c4c8cd',
    vignette: 'radial-gradient(ellipse at 50% 35%, transparent 60%, rgba(20,40,70,0.12) 100%)',
    ambient: 1.35, key: 2.05, keyColor: '#fff6e8', rim: '#eaf4ff', swatch: 'linear-gradient(#7ebbe8, #d5d8dc)',
  }),
  outdoor({
    id: 'coast', name: 'Coast', sky: ['#6eafd8', '#f6e7cf'], ground: '#e4cfae', deck: '#d4bc96',
    vignette: 'radial-gradient(ellipse at 50% 38%, transparent 58%, rgba(80,60,30,0.12) 100%)',
    ambient: 1.32, key: 1.95, keyColor: '#fff1dc', rim: '#fff8ee', swatch: 'linear-gradient(#6eafd8, #e4cfae)',
  }),
  outdoor({
    id: 'dusk', name: 'Dusk', sky: ['#e8894f', '#f6d2a8'], ground: '#c47c62', deck: '#b36d54',
    vignette: 'radial-gradient(ellipse at 50% 32%, transparent 50%, rgba(80,30,10,0.18) 100%)',
    ambient: 1.15, key: 2.15, keyColor: '#ffc896', rim: '#ffe0c2', swatch: 'linear-gradient(#e8894f, #c47c62)',
  }),
  outdoor({
    id: 'grove', name: 'Grove', sky: ['#9db8a4', '#e3eee4'], ground: '#8b9e86', deck: '#7b9074',
    vignette: 'radial-gradient(ellipse at 50% 36%, transparent 54%, rgba(20,40,24,0.16) 100%)',
    ambient: 1.2, key: 1.75, keyColor: '#f4ffe8', rim: '#eef8e8', swatch: 'linear-gradient(#9db8a4, #8b9e86)',
  }),
  outdoor({
    id: 'city', name: 'City', sky: ['#8f9bab', '#d5dde6'], ground: '#8d9298', deck: '#7c8187',
    vignette: 'radial-gradient(ellipse at 50% 38%, transparent 52%, rgba(20,24,30,0.18) 100%)',
    ambient: 1.18, key: 1.7, keyColor: '#e8eef6', rim: '#f2f5f8', swatch: 'linear-gradient(#8f9bab, #8d9298)',
  }),
  outdoor({
    id: 'snow', name: 'Snow', sky: ['#c5d7e8', '#f4f7fb'], ground: '#e7eef3', deck: '#d5dee6',
    vignette: 'radial-gradient(ellipse at 50% 34%, transparent 62%, rgba(80,110,140,0.12) 100%)',
    ambient: 1.45, key: 1.7, keyColor: '#f7fbff', rim: '#ffffff', swatch: 'linear-gradient(#c5d7e8, #e7eef3)',
  }),
  outdoor({
    id: 'desert', name: 'Desert', sky: ['#f0c27a', '#f8e6c4'], ground: '#e2b56a', deck: '#d4a45a',
    vignette: 'radial-gradient(ellipse at 50% 32%, transparent 55%, rgba(120,70,20,0.14) 100%)',
    ambient: 1.28, key: 2.2, keyColor: '#ffe0a8', rim: '#fff4dc', swatch: 'linear-gradient(#f0c27a, #e2b56a)',
  }),
  outdoor({
    id: 'nightfall', name: 'Nightfall', sky: ['#141a33', '#3a4468'], ground: '#1c2233', deck: '#151a28',
    vignette: 'radial-gradient(ellipse at 50% 30%, transparent 42%, rgba(0,0,8,0.35) 100%)',
    ambient: 0.7, key: 1.55, keyColor: '#c9d4f0', rim: '#9eb0d8', swatch: 'linear-gradient(#141a33, #1c2233)',
  }),
  outdoor({
    id: 'meadow', name: 'Meadow', sky: ['#b7d4ef', '#e7f2df'], ground: '#7ea36a', deck: '#6e9460',
    vignette: 'radial-gradient(ellipse at 50% 36%, transparent 56%, rgba(30,60,24,0.12) 100%)',
    ambient: 1.3, key: 1.9, keyColor: '#fff6dc', rim: '#f4ffe8', swatch: 'linear-gradient(#b7d4ef, #7ea36a)',
  }),
  outdoor({
    id: 'harbor', name: 'Harbor', sky: ['#6f93ad', '#d5e0e6'], ground: '#8a9398', deck: '#7a848a',
    vignette: 'radial-gradient(ellipse at 50% 36%, transparent 54%, rgba(20,36,48,0.16) 100%)',
    ambient: 1.16, key: 1.75, keyColor: '#e4eef4', rim: '#f3f7f8', swatch: 'linear-gradient(#6f93ad, #8a9398)',
  }),
];

export const OUTRO_LOOKS: OutroLook[] = [
  { id: 'center', name: 'Center', layout: 'center', background: '#ffffff', ink: '#111113', muted: '#8e8e93', tone: 'dark', swatch: '#ffffff', mark: 0.111, title: 0.07, align: 'center' },
  { id: 'night', name: 'Night', layout: 'night', background: '#0c0c0f', ink: '#f4f4f5', muted: '#a1a1aa', tone: 'light', swatch: '#0c0c0f', mark: 0.105, title: 0.07, align: 'center' },
  { id: 'atelier', name: 'Atelier', layout: 'atelier', background: '#f4f1ea', ink: '#1c1a17', muted: '#8a8378', tone: 'dark', swatch: '#f4f1ea', mark: 0.102, title: 0.067, align: 'center', track: true },
  { id: 'poster', name: 'Poster', layout: 'poster', background: '#fbfbfb', ink: '#111113', muted: '#8e8e93', tone: 'dark', swatch: '#f7f7f7', mark: 0.09, title: 0.079, align: 'left', photo: true },
  { id: 'plate', name: 'Plate', layout: 'plate', background: '#121214', ink: '#111113', muted: '#8e8e93', tone: 'dark', swatch: 'linear-gradient(#121214 0 28%, #fff 28% 72%, #121214 72%)', mark: 0.093, title: 0.064, align: 'center', panel: '#ffffff', photo: true },
  { id: 'editorial', name: 'Editorial', layout: 'editorial', background: '#ffffff', ink: '#111113', muted: '#8e8e93', tone: 'dark', swatch: '#f4f4f5', mark: 0.087, title: 0.082, align: 'left', photo: true },
  { id: 'quiet', name: 'Quiet', layout: 'quiet', background: '#f7f7f5', ink: '#1a1a1a', muted: '#8d8d88', tone: 'dark', swatch: '#f7f7f5', mark: 0.075, title: 0.059, align: 'center', track: true, weight: 520 },
  { id: 'band', name: 'Band', layout: 'band', background: '#ffffff', ink: '#111113', muted: '#8e8e93', tone: 'light', swatch: 'linear-gradient(#111 0 30%, #fff 30%)', mark: 0.09, title: 0.067, align: 'center', accent: '#111113' },
  { id: 'split', name: 'Split', layout: 'split', background: '#f6f4ef', ink: '#1c1a17', muted: '#8a8378', tone: 'light', swatch: 'linear-gradient(#111 0 50%, #f6f4ef 50%)', mark: 0.096, title: 0.064, align: 'center', accent: '#111113', photo: true },
  { id: 'footer', name: 'Footer', layout: 'footer', background: '#ffffff', ink: '#111113', muted: '#8e8e93', tone: 'dark', swatch: '#ffffff', mark: 0.084, title: 0.077, align: 'center' },
  { id: 'bold', name: 'Bold', layout: 'bold', background: '#0e0e10', ink: '#f5f5f6', muted: '#a1a1aa', tone: 'light', swatch: '#0e0e10', mark: 0.078, title: 0.094, align: 'center', weight: 660 },
  { id: 'ticket', name: 'Ticket', layout: 'ticket', background: '#f3efe6', ink: '#1c1a17', muted: '#8a8378', tone: 'dark', swatch: '#f3efe6', mark: 0.09, title: 0.061, align: 'center' },
  { id: 'column', name: 'Column', layout: 'column', background: '#ffffff', ink: '#111113', muted: '#8e8e93', tone: 'dark', swatch: 'linear-gradient(90deg, #111 0 8%, #fff 8%)', mark: 0.084, title: 0.072, align: 'left', accent: '#111113', photo: true },
  { id: 'dusk', name: 'Dusk', layout: 'dusk', background: '#f6d7b8', ink: '#2a160f', muted: '#8a5a42', tone: 'dark', swatch: 'linear-gradient(#f6d7b8, #f3efe8)', mark: 0.096, title: 0.067, align: 'center', wash: ['#f6d7b8', '#f4efe6'] },
  { id: 'frame', name: 'Frame', layout: 'frame', background: '#ffffff', ink: '#111113', muted: '#8e8e93', tone: 'dark', swatch: '#ffffff', mark: 0.09, title: 0.061, align: 'center', photo: true },
];

export const IMAGE_LOOKS: ImageLook[] = [
  { id: 'white', name: 'White', fill: '#ffffff', canvas: '#ffffff', swatch: '#ffffff' },
  { id: 'mist', name: 'Mist', fill: '#e6e7eb', canvas: '#e6e7eb', swatch: '#e6e7eb' },
  { id: 'ink', name: 'Ink', fill: '#141416', canvas: '#141416', swatch: '#141416' },
  { id: 'paper', name: 'Paper', fill: '#f3ecdf', canvas: '#f3ecdf', swatch: '#f3ecdf' },
  { id: 'studio', name: 'Studio', fill: 'linear-gradient(180deg, #f8f8f9 0%, #e3e4e8 100%)', canvas: ['#f8f8f9', '#e3e4e8'], swatch: 'linear-gradient(#f8f8f9, #e3e4e8)' },
  { id: 'sky', name: 'Sky', fill: 'linear-gradient(180deg, #d5e6f6 0%, #f7fbff 100%)', canvas: ['#d5e6f6', '#f7fbff'], swatch: 'linear-gradient(#d5e6f6, #f7fbff)' },
  { id: 'sand', name: 'Sand', fill: '#f0e2cc', canvas: '#f0e2cc', swatch: '#f0e2cc' },
  { id: 'slate', name: 'Slate', fill: '#d5dbe3', canvas: '#d5dbe3', swatch: '#d5dbe3' },
  { id: 'blush', name: 'Blush', fill: '#f6e4e0', canvas: '#f6e4e0', swatch: '#f6e4e0' },
  { id: 'graphite', name: 'Graphite', fill: '#2c2e33', canvas: '#2c2e33', swatch: '#2c2e33' },
];

export const DEFAULT_STAGE_ID: StageId = 'ink';
export const DEFAULT_OUTRO_ID: OutroId = 'center';
export const DEFAULT_IMAGE_ID: ImageId = 'white';

export function stageLook(id: StageId): StageLook {
  return STAGE_LOOKS.find((look) => look.id === id) ?? STAGE_LOOKS[0];
}

export function outroLook(id: OutroId): OutroLook {
  return OUTRO_LOOKS.find((look) => look.id === id) ?? OUTRO_LOOKS[0];
}

export function imageLook(id: ImageId): ImageLook {
  return IMAGE_LOOKS.find((look) => look.id === id) ?? IMAGE_LOOKS[0];
}
