/** Collectible Showcase — ready-made 9:16 reel. Swap the pairs and a track; the design stays. */

export const SHOWCASE_ID = 'showcase';

/** Default pair count. Users can pick 1–5 in the studio. */
export const SLOT_COUNT = 4;
export const MIN_SLOT_COUNT = 1;
export const MAX_SLOT_COUNT = 5;

export const DEMO_MODEL = '/demo/sample-model.glb';

export const DEMO_IMAGES = [
  '/templates/showcase/1.jpg',
  '/templates/showcase/2.jpg',
  '/templates/showcase/3.jpg',
  '/templates/showcase/4.jpg',
] as const;

export const SHOWCASE_DEFAULTS = {
  /** 3s × N models + 5s group + 3s end card. */
  soloDuration: 3,
  groupDuration: 5,
  outroDuration: 3,
  /** 1 = one full turn about every 12 seconds. */
  rotationSpeed: 1,
  cardLabel: 'Image',
  outroTitle: 'What you upload is what you print',
  outroSubtitle: 'Create 3D Models from Images',
  musicVolume: 0.92,
};

/** Ratios shared by the live stage and the exported frames. */
export const STAGE = {
  cardWidth: 0.37,
  cardLeft: 0.04,
  cardTop: 0.026,
  cardAspect: 1.38,
  cardRadius: 0.055,
  cardPad: 0.07,
  cardFill: '#ffffff',
  wellFill: '#f2f2f4',
  ink: '#111113',
  muted: '#8a8a90',
  stage: '#070708',
  outro: '#ffffff',
};
