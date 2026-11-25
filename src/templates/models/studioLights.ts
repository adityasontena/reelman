import type { LightingPreset, Vec3 } from './project';

type StudioLight = { color: string; strength: number; position: Vec3 };

export const STUDIO_LIGHTS: Record<LightingPreset, {
  label: string;
  key: StudioLight;
  fill: StudioLight;
  rim: StudioLight;
  ambient: number;
  environment: number;
  shadow: number;
  softness: number;
}> = {
  softbox: {
    label: 'Softbox',
    key: { color: '#fff1dd', strength: 2.25, position: [-5, 9, 5] },
    fill: { color: '#d4e5ff', strength: 1.3, position: [5, 3, 4] },
    rim: { color: '#edf4ff', strength: 1.9, position: [1, 5, -6] },
    ambient: 1.1, environment: .62, shadow: .7, softness: 3,
  },
  daylight: {
    label: 'Bright daylight',
    key: { color: '#fff8ee', strength: 2.4, position: [-6, 11, 5] },
    fill: { color: '#eef5ff', strength: 1.65, position: [6, 4, 5] },
    rim: { color: '#ffffff', strength: 1.7, position: [0, 6, -8] },
    ambient: 1.25, environment: .72, shadow: .6, softness: 2.4,
  },
  warm: {
    label: 'Warm studio',
    key: { color: '#ffd4a5', strength: 2.6, position: [-7, 6, 4] },
    fill: { color: '#fff1e7', strength: 1.05, position: [6, 3, 4] },
    rim: { color: '#fff5e6', strength: 1.3, position: [1, 5, -7] },
    ambient: .95, environment: .6, shadow: .8, softness: 3,
  },
  contrast: {
    label: 'Dramatic',
    key: { color: '#fff5ec', strength: 3, position: [-7, 6, 2] },
    fill: { color: '#d5e7ff', strength: .32, position: [7, 3, 4] },
    rim: { color: '#dbe8ff', strength: 2.8, position: [2, 5, -7] },
    ambient: .48, environment: .42, shadow: 1, softness: 1.5,
  },
};
