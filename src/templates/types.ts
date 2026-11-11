/** Shared contract for reel templates. Drop a sibling folder next to `showcase` and register it. */
export interface ReelTemplateMeta {
  id: string;
  name: string;
  tagline: string;
  aspect: '9:16';
  slots: number;
  acceptsMusic: boolean;
}
