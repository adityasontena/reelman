/**
 * Authentic Ben 10 Alien Silhouettes for the Omnitrix Dial Face
 * Crisp, clean, high-contrast vector silhouettes displayed directly on the green dial face.
 */

export interface AlienSilhouetteData {
  id: string;
  name: string;
  species: string;
  homeworld: string;
  category: 'Alien Force' | 'Classic';
  stats: {
    strength: number;
    speed: number;
    energy: number;
    durability: number;
  };
  svgPath: string;
  imageUrl?: string;
}

export const ALIEN_SILHOUETTES: AlienSilhouetteData[] = [
  {
    id: 'cannonbolt',
    name: 'CANNONBOLT',
    species: 'ARBURIEAN PELAROTA',
    homeworld: 'ARBURIA',
    category: 'Classic',
    stats: { strength: 92, speed: 85, energy: 45, durability: 99 },
    // Broad hunched carapace, curved heavy arms with claws, solid stout legs
    svgPath: `M 50,14 C 44,14 41,18 41,25 C 41,29 44,32 50,32 C 56,32 59,29 59,25 C 59,18 56,14 50,14 Z
              M 36,30 C 26,34 16,44 14,58 C 12,72 16,84 21,90 C 24,93 28,90 27,85 C 24,78 22,68 25,56 C 27,48 33,42 38,38 L 35,66 C 30,76 25,86 28,94 C 30,97 34,95 34,90 C 34,82 38,72 41,64 L 43,84 L 34,116 L 43,118 L 47,88 L 53,88 L 57,118 L 66,116 L 57,84 L 59,64 C 62,72 66,82 66,90 C 66,95 70,97 72,94 C 75,86 70,76 65,66 L 62,38 C 67,42 73,48 75,56 C 78,68 76,78 73,85 C 72,90 76,93 79,90 C 84,84 88,72 86,58 C 84,44 74,34 64,30 Z`,
  },
  {
    id: 'swampfire',
    name: 'SWAMPFIRE',
    species: 'METHANOSIAN',
    homeworld: 'METHANOS',
    category: 'Alien Force',
    stats: { strength: 80, speed: 65, energy: 95, durability: 90 },
    // Distinctive flame/plant head petals, lean athletic torso, flame hands
    svgPath: `M 50,14 C 47,19 45,23 46,27 C 43,26 40,29 41,33 C 44,37 47,39 50,39 C 53,39 56,37 59,33 C 60,29 57,26 54,27 C 55,23 53,19 50,14 Z
              M 39,41 C 33,43 24,48 18,56 C 16,59 19,63 23,61 C 28,59 34,54 38,50 L 37,66 C 33,73 27,81 21,87 C 19,90 22,93 25,91 C 31,86 37,77 40,70 L 43,87 L 36,116 L 44,118 L 49,89 L 51,89 L 56,118 L 64,116 L 57,87 L 60,70 C 63,77 69,86 75,91 C 78,93 81,90 79,87 C 73,81 67,73 63,66 L 62,50 C 66,54 72,59 77,61 C 81,63 84,59 82,56 C 76,48 67,43 61,41 Z`,
  },
  {
    id: 'humungousaur',
    name: 'HUMUNGOUSAUR',
    species: 'VAXASAURIAN',
    homeworld: 'TERRADINO',
    category: 'Alien Force',
    stats: { strength: 99, speed: 50, energy: 40, durability: 98 },
    // Massive dinosaur powerhouse: broad trapezoid shoulders, thick tail, heavy legs
    svgPath: `M 43,18 C 43,14 46,12 50,12 C 54,12 57,14 57,18 L 58,28 C 58,32 55,34 50,34 C 45,34 42,32 42,28 Z
              M 32,36 C 24,38 12,46 8,56 C 6,61 10,65 15,63 C 22,60 28,52 33,46 L 31,68 C 24,76 16,86 12,94 C 10,98 14,102 18,99 C 24,94 30,83 34,74 L 36,88 L 26,118 L 38,120 L 46,92 L 54,92 L 62,120 L 74,118 L 64,88 L 66,74 C 70,83 76,94 82,99 C 86,102 90,98 88,94 C 84,86 76,76 69,68 L 67,46 C 72,52 78,60 85,63 C 90,65 94,61 92,56 C 88,46 76,38 68,36 Z`,
  },
  {
    id: 'bigchill',
    name: 'BIG CHILL',
    species: 'NECROFRIGGIAN',
    homeworld: 'KYLMYYS',
    category: 'Alien Force',
    stats: { strength: 65, speed: 85, energy: 95, durability: 80 },
    // Moth-like wings folded as cloak, antennae, ethereal phantom posture
    svgPath: `M 50,10 C 47,15 44,20 46,24 C 42,23 40,26 41,30 C 43,34 47,37 50,37 C 53,37 57,34 59,30 C 60,26 58,23 54,24 C 56,20 53,15 50,10 Z
              M 36,36 C 26,42 14,52 8,66 C 5,72 9,78 15,75 C 23,71 31,60 36,52 L 34,76 C 28,88 20,102 15,114 C 13,118 18,122 22,119 C 29,112 36,97 40,84 L 43,88 L 35,118 L 44,120 L 49,92 L 51,92 L 56,120 L 65,118 L 57,88 L 60,84 C 64,97 71,112 78,119 C 82,122 87,118 85,114 C 80,102 72,88 66,76 L 64,52 C 69,60 77,71 85,75 C 91,78 95,72 92,66 C 86,52 74,42 64,36 Z`,
  },
  {
    id: 'echoecho',
    name: 'ECHO ECHO',
    species: 'SONOROSIAN',
    homeworld: 'SONOROSIA',
    category: 'Alien Force',
    stats: { strength: 55, speed: 70, energy: 98, durability: 75 },
    // Small silicon suit, headphone node ears, speaker mouth
    svgPath: `M 50,16 C 44,16 39,21 39,28 C 39,35 44,40 50,40 C 56,40 61,35 61,28 C 61,21 56,16 50,16 Z
              M 35,24 L 30,24 L 30,32 L 35,32 Z M 65,24 L 70,24 L 70,32 L 65,32 Z
              M 38,42 C 30,46 20,52 16,60 C 14,64 17,68 21,66 C 26,64 33,58 37,53 L 38,84 L 31,115 L 39,117 L 46,88 L 54,88 L 61,117 L 69,115 L 62,84 L 63,53 C 67,58 74,64 79,66 C 83,68 86,64 84,60 C 80,52 70,46 62,42 Z`,
  },
  {
    id: 'chromastone',
    name: 'CHROMASTONE',
    species: 'CRYSTALSAPIEN',
    homeworld: 'PETROPIA',
    category: 'Alien Force',
    stats: { strength: 85, speed: 70, energy: 99, durability: 92 },
    // Single crystal horn, angular crystalline torso and shoulders
    svgPath: `M 50,8 L 47,18 L 43,26 L 47,34 L 53,34 L 57,26 L 53,18 Z
              M 36,28 L 26,18 L 30,36 L 37,42 Z M 64,28 L 74,42 L 70,36 L 74,18 Z
              M 38,44 L 22,50 L 26,60 L 37,55 L 38,82 L 32,116 L 41,118 L 47,88 L 53,88 L 59,118 L 68,116 L 62,82 L 63,55 L 74,60 L 78,50 L 62,44 Z`,
  },
  {
    id: 'fourarms',
    name: 'FOUR ARMS',
    species: 'TETRAMAND',
    homeworld: 'KHOROS',
    category: 'Classic',
    stats: { strength: 98, speed: 65, energy: 50, durability: 95 },
    // 4 distinct muscular arms outstretched, powerful brawler stance
    svgPath: `M 50,15 C 45,15 42,20 42,26 C 42,32 45,36 50,36 C 55,36 58,32 58,26 C 58,20 55,15 50,15 Z
              M 35,34 C 30,35 20,40 14,48 C 11,52 14,56 18,55 C 24,53 30,48 34,44 L 32,58 C 25,62 16,68 12,75 C 10,79 14,82 17,80 C 23,76 30,68 35,62 L 37,85 L 28,115 L 36,117 L 44,88 L 47,88 L 50,72 L 53,88 L 56,88 L 64,117 L 72,115 L 63,85 L 65,62 C 70,68 77,76 83,80 C 86,82 90,79 88,75 C 84,68 75,62 68,58 L 66,44 C 70,48 76,53 82,55 C 86,56 89,52 86,48 C 80,40 70,35 65,34 Z`,
  },
  {
    id: 'heatblast',
    name: 'HEATBLAST',
    species: 'PYRONITE',
    homeworld: 'PYROS',
    category: 'Classic',
    stats: { strength: 75, speed: 70, energy: 96, durability: 85 },
    // Flame crown head, magma torso, raised fiery hands
    svgPath: `M 50,10 C 46,16 43,20 45,25 C 41,24 39,27 40,31 C 42,35 46,38 50,38 C 54,38 58,35 60,31 C 61,27 59,24 55,25 C 57,20 54,16 50,10 Z
              M 38,40 C 32,42 22,47 16,55 C 14,58 17,62 21,60 C 26,58 33,53 37,49 L 36,65 C 32,72 26,80 20,86 C 18,89 21,92 24,90 C 30,85 36,76 39,69 L 42,86 L 35,115 L 43,117 L 48,88 L 52,88 L 57,117 L 65,115 L 58,86 L 61,69 C 64,76 70,85 76,90 C 79,92 82,89 80,86 C 74,80 68,72 64,65 L 63,49 C 67,53 74,58 79,60 C 83,62 86,58 84,55 C 78,47 68,42 62,40 Z`,
  },
  {
    id: 'xlr8',
    name: 'XLR8',
    species: 'KINECELERAN',
    homeworld: 'KINET',
    category: 'Classic',
    stats: { strength: 55, speed: 100, energy: 72, durability: 60 },
    // Velociraptor helmet visor, tail, aerodynamic stance
    svgPath: `M 46,12 C 42,16 38,22 41,28 C 43,32 48,35 55,33 C 62,31 72,23 75,16 C 68,20 56,22 51,18 Z
              M 42,36 L 28,48 L 32,54 L 41,46 L 39,68 C 35,76 28,84 20,88 L 23,94 C 33,90 41,80 43,71 L 45,86 L 36,112 C 34,116 37,120 42,118 C 46,116 47,112 48,108 L 52,86 L 56,108 C 57,112 59,116 63,118 C 67,120 70,116 68,112 L 60,86 L 62,66 C 68,70 76,74 84,76 L 87,70 C 79,67 70,62 65,56 L 64,45 L 73,52 L 78,46 L 60,36 Z`,
  },
  {
    id: 'diamondhead',
    name: 'DIAMONDHEAD',
    species: 'PETROSAPIEN',
    homeworld: 'PETROPIA',
    category: 'Classic',
    stats: { strength: 88, speed: 60, energy: 78, durability: 99 },
    // Twin crystal back shards, pointed crystalline head
    svgPath: `M 50,12 L 43,24 L 46,34 L 54,34 L 57,24 Z
              M 36,28 L 24,16 L 28,36 L 36,42 Z M 64,28 L 72,42 L 80,36 L 76,16 Z
              M 38,45 L 20,52 L 26,62 L 37,56 L 38,84 L 30,116 L 39,118 L 46,88 L 54,88 L 61,118 L 70,116 L 62,84 L 63,56 L 74,62 L 80,52 L 62,45 Z`,
  },
  {
    id: 'alienx',
    name: 'ALIEN X',
    species: 'CELESTIALSAPIEN',
    homeworld: 'FORGE OF CREATION',
    category: 'Alien Force',
    stats: { strength: 100, speed: 100, energy: 100, durability: 100 },
    // 3 celestial horns, transcendent humanoid silhouette
    svgPath: `M 50,8 L 46,22 L 40,14 L 42,26 C 38,28 36,32 38,37 C 40,41 45,44 50,44 C 55,44 60,41 62,37 C 64,32 62,28 58,26 L 60,14 L 54,22 Z
              M 38,46 C 30,50 20,56 15,65 C 13,69 16,73 20,71 C 26,68 32,62 36,57 L 38,85 L 32,116 L 40,118 L 46,88 L 54,88 L 60,118 L 68,116 L 62,85 L 64,57 C 68,62 74,68 80,71 C 84,73 87,69 85,65 C 80,56 70,50 62,46 Z`,
  },
];
