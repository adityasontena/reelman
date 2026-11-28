import { ALIEN_SILHOUETTES, type AlienSilhouetteData } from './alienSilhouettes';

export type OmnitrixPhase = 'dialing' | 'locked' | 'slam' | 'flash' | 'transformed';
export type OmnitrixWatchStyle = 'classic' | 'hologram';

export interface OmnitrixAlienPreset extends AlienSilhouetteData {
  customImageUrl?: string;
  defaultModelUrl?: string;
}

export interface OmnitrixStudioConfig {
  watchDisplayMode: OmnitrixWatchStyle;
  initialAlienId: string;
  activeAlienId: string;
  alienName: string;
  alienSpecies: string;
  alienHomeworld: string;
  alienPowerLevel: number;
  customImageUrl: string | null;
  customModelUrl: string | null;
  customModelName: string | null;
  modelScale: number;
  modelElevation: number;
  turntableSpeed: number;
  turntableDirection: 1 | -1;
  lightingIntensity: number;
  wireframe: boolean;
  emeraldGlowIntensity: number;
  showHudTelemetry: boolean;
  showPedestalRunes: boolean;
  showWatermark: boolean;
  soundEnabled: boolean;
  masterVolume: number;
  autoLoopTransformation: boolean;
  flashDurationSeconds: number;
  turntableDurationSeconds: number;
}

export const OMNITRIX_ALIEN_PRESETS: OmnitrixAlienPreset[] = ALIEN_SILHOUETTES.map((a) => ({
  ...a,
  colorAccent: '#00FF66',
}));

export const DEFAULT_OMNITRIX_CONFIG: OmnitrixStudioConfig = {
  watchDisplayMode: 'classic',
  initialAlienId: 'omnitrix',
  activeAlienId: 'swampfire',
  alienName: 'SWAMPFIRE',
  alienSpecies: 'METHANOSIAN',
  alienHomeworld: 'METHANOS',
  alienPowerLevel: 85,
  customImageUrl: null,
  customModelUrl: null,
  customModelName: null,
  modelScale: 1.0,
  modelElevation: 0,
  turntableSpeed: 1,
  turntableDirection: 1,
  lightingIntensity: 1.2,
  wireframe: false,
  emeraldGlowIntensity: 1.0,
  showHudTelemetry: true,
  showPedestalRunes: true,
  showWatermark: true,
  soundEnabled: true,
  masterVolume: 0.85,
  autoLoopTransformation: false,
  flashDurationSeconds: 1.0,
  turntableDurationSeconds: 8.0,
};
