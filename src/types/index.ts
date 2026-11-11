export type AspectRatio  = 'landscape' | 'reel' | 'square';
export type BgTheme      =
  | 'studio' | 'gallery' | 'ink' | 'porcelain' | 'concrete'
  | 'daylight' | 'coast' | 'dusk' | 'grove' | 'city'
  | 'snow' | 'desert' | 'nightfall' | 'harbor' | 'midnight';
export type AppTheme     = 'light' | 'dark';

export interface ReelSettings {
  // ── App UI
  appTheme: AppTheme;

  // ── Layout
  aspectRatio: AspectRatio;
  bgTheme: BgTheme;
  showGrid: boolean;
  showGlow: boolean;

  // ── Header / Logo
  showHeader: boolean;
  headerSubtitle: string;
  logoScale: number;

  // ── Column labels
  leftLabel: string;
  rightLabel: string;
  showLabels: boolean;
  imageFit: 'contain' | 'cover';

  // ── 3D Viewer
  autoRotate: boolean;
  rotationSpeed: number;
  rotationDirection: 1 | -1;
  wireframe: boolean;
  lightingIntensity: number;
  showShadow: boolean;
  show3dGrid: boolean;
  modelScale: number;
  modelElevation: number;
}

export const DEFAULT_SETTINGS: ReelSettings = {
  appTheme: 'light',

  aspectRatio: 'landscape',
  bgTheme: 'studio',
  showGrid: false,
  showGlow: false,

  showHeader: true,
  headerSubtitle: 'Image-to-3D Generation',
  logoScale: 1,

  leftLabel: 'Input Image',
  rightLabel: 'Generated 3D Model',
  showLabels: true,
  imageFit: 'contain',

  autoRotate: true,
  rotationSpeed: 1.0,
  rotationDirection: 1,
  wireframe: false,
  lightingIntensity: 1.2,
  showShadow: true,
  show3dGrid: true,
  modelScale: 1.0,
  modelElevation: 0,
};
