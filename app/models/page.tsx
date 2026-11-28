import type { Metadata } from 'next';
import { StudioFrame } from '@/studio/StudioFrame';
import { ModelShowcaseStudio } from '@/templates/models/ModelShowcaseStudio';

export const metadata: Metadata = { title: 'Model Showcase | Hydrilla AI' };

export default function ModelsPage() {
  return <StudioFrame id="models" Studio={ModelShowcaseStudio} />;
}
