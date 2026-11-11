import type { ReelTemplateMeta } from './types';

/**
 * Template catalog.
 * The split studio stays built in. Folder templates are added here, in order.
 * First template: Collectible Showcase (four models, reference card, music, outro).
 */
export const REEL_TEMPLATES: ReelTemplateMeta[] = [
  {
    id: 'showcase',
    name: 'Collectible Showcase',
    tagline: 'Four solo turns, a group shot, music, and a title card.',
    aspect: '9:16',
    slots: 4,
    acceptsMusic: true,
  },
];
