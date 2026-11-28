import type { Metadata } from 'next';
import { StudioFrame } from '@/studio/StudioFrame';
import { PokemonReelStudio } from '@/templates/pokemon/PokemonReelStudio';

export const metadata: Metadata = { title: 'Pokémon Reveal | Hydrilla AI' };

export default function PokemonPage() {
  return <StudioFrame id="pokemon" Studio={PokemonReelStudio} />;
}
