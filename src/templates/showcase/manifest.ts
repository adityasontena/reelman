/** Collectible Showcase — ready-made 9:16 reel. Swap the four pairs and a track; the design stays. */

export const SHOWCASE_ID = 'showcase';

export const SLOT_COUNT = 4;

export const DEMO_MODEL = '/demo/sample-model.glb';

export const DEMO_IMAGES = [
  '/templates/showcase/1.jpg',
  '/templates/showcase/2.jpg',
  '/templates/showcase/3.jpg',
  '/templates/showcase/4.jpg',
] as const;

export const SHOWCASE_DEFAULTS = {
  soloDuration: 2.5,
  groupDuration: 6,
  outroDuration: 2.4,
  cardLabel: 'Input image',
  outroTitle: 'What you upload is what you print',
  outroSubtitle: 'Create 3D Models from Images',
  musicVolume: 0.92,
};

/** Ratios shared by the live stage and the exported frames. */
export const STAGE = {
  cardWidth: 0.36,
  cardLeft: 0.03,
  cardTop: 0.028,
  cardAspect: 1.38,
  cardRadius: 0.055,
  cardPad: 0.085,
  cardFill: '#ffffff',
  wellFill: '#f2f2f4',
  ink: '#111113',
  muted: '#8a8a90',
  stage: '#070708',
  outro: '#ffffff',
};
