import type { Object3D } from 'three';

export const MODEL_LIMIT = 9;
export type Vec3 = [number, number, number];
export type DemoShape = 'helix' | 'orbit' | 'fold';
export type Layout = 'auto' | 'line' | 'arc' | 'grid-6' | 'grid-9' | 'stack';
export type LightingPreset = 'softbox' | 'daylight' | 'warm' | 'contrast';
export type Stage = 'plinths' | 'slab' | 'floor' | 'none';
export type Backdrop = 'white' | 'sand' | 'blue' | 'rose' | 'solid' | 'image';

export interface ModelSource {
  bundle: { id: string; files: File[] };
  fileIndex: number;
}

export interface ModelAsset {
  id: string;
  name: string;
  format: string;
  demo?: DemoShape;
  object?: Object3D;
  source?: ModelSource;
  offset: Vec3;
  rotation: Vec3;
  scale: number;
  spin: number;
  visible: boolean;
}

export interface SceneSettings {
  layout: Layout;
  stage: Stage;
  backdrop: Backdrop;
  backgroundColor: string;
  backgroundImage: HTMLImageElement | null;
  floating: boolean;
  spacing: number;
  lighting: number;
  lightingPreset: LightingPreset;
  grid: boolean;
}

export interface CameraPose {
  yaw: number;
  pitch: number;
  distance: number;
  fov: number;
  target: Vec3;
}

export const DEFAULT_CAMERA: CameraPose = { yaw: 0, pitch: 15, distance: 10.5, fov: 34, target: [0, 1, 0] };

export const CAMERA_VIEWS = {
  Front: DEFAULT_CAMERA,
  Angle: { ...DEFAULT_CAMERA, yaw: 32, pitch: 19, distance: 13 },
  Above: { ...DEFAULT_CAMERA, pitch: 69, distance: 15 },
} satisfies Record<string, CameraPose>;

export const ASPECTS = { '16:9': [16, 9], '9:16': [9, 16], '1:1': [1, 1] } as const;
export type Aspect = keyof typeof ASPECTS;

export const BACKDROPS = {
  white: { name: 'White', color: '#ffffff', stage: '#d8dfe8' },
  sand: { name: 'Sand', color: '#f4eadc', stage: '#d5c4ae' },
  blue: { name: 'Powder blue', color: '#e4eefb', stage: '#bacce2' },
  rose: { name: 'Rose', color: '#f7e7e7', stage: '#ddc3c8' },
  solid: { name: 'Custom color', color: '#ffffff', stage: '#d8dfe8' },
  image: { name: 'Image', color: '#ffffff', stage: '#d8dfe8' },
} satisfies Record<Backdrop, { name: string; color: string; stage: string }>;

export const DEFAULT_SCENE: SceneSettings = {
  layout: 'auto',
  stage: 'plinths',
  backdrop: 'white',
  backgroundColor: '#eeeeee',
  backgroundImage: null,
  floating: false,
  spacing: 1,
  lighting: 1,
  lightingPreset: 'softbox',
  grid: false,
};

export const MODEL_TRANSFORM: Pick<ModelAsset, 'offset' | 'rotation' | 'scale' | 'spin'> = {
  offset: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: 1,
  spin: 0,
};

export const DEMO_MODELS: ModelAsset[] = [
  { ...MODEL_TRANSFORM, id: 'orbit', demo: 'orbit', name: 'Orbit', format: 'Demo', visible: true, rotation: [0, -18, 0], spin: -12 },
  { ...MODEL_TRANSFORM, id: 'helix', demo: 'helix', name: 'Helix', format: 'Demo', visible: true, scale: 1.18, spin: 24 },
  { ...MODEL_TRANSFORM, id: 'fold', demo: 'fold', name: 'Fold', format: 'Demo', visible: true, rotation: [0, -12, 0], spin: 14 },
];

export function resolveLayout(layout: Layout, count: number): Exclude<Layout, 'auto'> {
  if (layout === 'auto') return count <= 3 ? 'line' : count <= 6 ? 'grid-6' : 'grid-9';
  if (layout === 'grid-6' && count > 6) return 'grid-9';
  return layout;
}

export function getLayoutCamera(layout: Layout, count: number): CameraPose {
  const resolved = resolveLayout(layout, count);
  if (resolved === 'grid-6' || resolved === 'grid-9') return { ...DEFAULT_CAMERA, pitch: 49 };
  if (resolved === 'stack') return { ...DEFAULT_CAMERA, pitch: 5, yaw: -12 };
  if (resolved === 'arc') return { ...DEFAULT_CAMERA, pitch: 25 };
  return DEFAULT_CAMERA;
}

export function getPlacements(layout: Layout, count: number, spacing: number): Vec3[] {
  const resolved = resolveLayout(layout, count);
  return Array.from({ length: count }, (_, index) => {
    const middle = index - (count - 1) / 2;
    switch (resolved) {
      case 'arc': {
        const angle = middle * Math.min(0.69, 2.5 / Math.max(1, count - 1));
        const radius = (count > 5 ? 5.1 : 3.6) * spacing;
        return [Math.sin(angle) * radius, 0, (Math.cos(angle) - 1) * radius];
      }
      case 'grid-6':
      case 'grid-9': {
        const row = Math.floor(index / 3);
        const inRow = Math.min(3, count - row * 3);
        return [
          (index % 3 - (inRow - 1) / 2) * 2.7 * spacing,
          0,
          (row - (Math.ceil(count / 3) - 1) / 2) * 3.45 * spacing,
        ];
      }
      case 'stack': {
        const columns = count > 3 ? 3 : 1;
        const row = Math.floor(index / columns);
        const inRow = Math.min(columns, count - row * columns);
        return [(index % columns - (inRow - 1) / 2) * 2.15 * spacing, row * (columns === 1 ? 1.6 : 1.22) * spacing, -row * .65 * spacing];
      }
      case 'line':
        return [middle * Math.min(2.9, 13 / Math.max(1, count - 1)) * spacing, 0, 0];
    }
  });
}

export function frameTime(seconds: number) {
  const total = Math.floor(seconds);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
