/** Built-in alien artwork, drawn as flat fills in a 100 x 130 view box. */

export interface AlienSilhouetteData {
  id: string;
  name: string;
  species: string;
  homeworld: string;
  category: 'Alien Force' | 'Classic' | 'Ultimate Alien';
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
    // Low, rounded carapace, oversized forearms and short feet.
    svgPath: `M 50 34 C 61 34 68 28 76 35 C 82 40 81 48 85 54 C 90 60 98 65 98 78
              C 98 89 94 100 89 103 Q 84 106 79 102 Q 85 98 81 95 L 77 94 Q 75 94 75 100
              C 70 98 71 91 70 83 C 69 74 69 68 66 65 Q 63 68 63 79 C 73 89 70 99 69 105
              L 69 112 H 57 Q 59 104 54 101 Q 50 99 46 101 Q 41 104 43 112 H 31 L 31 105
              C 30 99 27 89 37 79 Q 37 68 34 65 C 31 68 31 74 30 83 C 29 91 30 98 25 100
              Q 25 94 23 94 L 19 95 Q 15 98 21 102 Q 16 106 11 103 C 6 100 2 89 2 78
              C 2 65 10 60 15 54 C 19 48 18 40 24 35 C 32 28 39 34 50 34 Z`,
  },
  {
    id: 'swampfire',
    name: 'SWAMPFIRE',
    species: 'METHANOSIAN',
    homeworld: 'METHANOS',
    category: 'Alien Force',
    stats: { strength: 80, speed: 65, energy: 95, durability: 90 },
    // Jagged crown, thick vine forearms and splayed root feet.
    svgPath: `M 46.8 7 Q 46 14 50 17 Q 52.4 15 51.6 12 Q 55.6 16 54 22 Q 57.2 21 58 17 Q 60.4 23 57.2 28
              L 60.4 26 L 58 34 L 59.6 40 Q 69.2 43 70.8 51 L 73.2 62 Q 78 71 78 81 L 76.4 90
              Q 77.2 98 70.8 103 L 68.4 103 Q 71.6 99 71.6 94 Q 69.2 99 66 100 Q 63.6 98 66.8 95 Q 70 87 67.6 87
              Q 63.6 86 62 93 L 60.4 96 L 59.6 104 L 60.4 115 L 66 121 Q 69.2 127 64.4 127 L 62 124
              Q 61.2 129 57.2 126 L 55.6 118 L 54.8 105 L 50.8 87 L 48.4 87 L 44.4 104 L 43.6 118 L 42 126
              Q 38 129 37.2 124 L 34.8 127 Q 30 127 33.2 121 L 38.8 115 L 39.6 104 L 38.8 96 L 37.2 92
              Q 34 84 31.6 88 Q 30.8 92 34 96 Q 36.4 99 33.2 101 Q 30 99 28.4 94 Q 28.4 100 31.6 104
              L 28.4 103 Q 22.8 98 23.6 90 L 22 81 Q 22 71 26.8 62 L 29.2 51 Q 30.8 43 40.4 40 L 42.8 33
              L 40.4 27 L 43.6 29 L 41.2 21 L 45.2 24 Q 46 19 43.6 17 Q 43.6 11 46.8 7 Z
              M 36.4 51 Q 33.2 63 33.2 74 Q 35.6 76 39.6 87 Q 39.6 76 41.2 65 Z
              M 63.6 51 L 58.8 65 Q 60.4 76 60.4 87 Q 64.4 76 66.8 74 Q 66.8 63 63.6 51 Z`,
  },
  {
    id: 'humungousaur',
    name: 'HUMUNGOUSAUR',
    species: 'VAXASAURIAN',
    homeworld: 'TERRADINO',
    category: 'Alien Force',
    stats: { strength: 99, speed: 50, energy: 40, durability: 98 },
    // Three-quarter reptilian profile, heavy arms and a curled tail.
    svgPath: `M 47.78 22 C 52.22 16 54.44 7 59.62 6 Q 63.32 4 68.5 10 L 75.16 13 Q 78.86 14 76.64 19 L 74.42 22
              L 76.64 25 Q 78.12 28 74.42 31 L 70.72 32 C 80.34 38 84.04 46 80.34 61 L 77.38 73 Q 82.56 81 82.56 96
              L 83.3 103 Q 82.56 109 78.86 109 Q 74.42 111 72.94 106 L 69.24 96 L 64.8 89 Q 60.36 80 61.84 68
              Q 58.88 71 59.62 85 Q 61.1 91 64.8 97 L 67.02 109 L 71.46 117 Q 69.24 121 61.84 120 Q 56.66 120 54.44 117
              L 53.7 109 Q 49.26 108 46.3 116 L 47.04 121 Q 44.08 125 35.2 124 Q 30.02 124 30.76 121 L 34.46 112
              Q 24.1 116 21.14 122 Q 23.36 125 29.28 124 Q 30.76 126 27.8 129 C 20.4 130 13.74 126 15.22 120
              Q 15.96 111 28.54 103 C 22.62 92 21.88 82 24.84 72 L 28.54 61 C 27.8 42 30.02 34 37.42 29 Z
              M 39.64 60 Q 35.2 69 33.72 77 Q 36.68 84 35.2 96 Q 41.12 90 41.12 79 Q 41.86 67 39.64 60 Z`,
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
    // Rising flame above squared shoulders and rock-like fists.
    svgPath: `M 53 7 Q 51 16 57 19 Q 58 15 57 13 Q 63 18 62 25 L 60 32 L 59 38 L 70 41
              L 78 49 L 78 59 L 82 66 L 87 69 L 89 82 L 82 91 L 73 89 L 70 82 L 73 75
              L 65 62 L 62 76 L 63 89 L 59 100 L 64 115 L 70 120 L 67 125 H 54 L 51 113
              L 50 94 L 47 94 L 44 111 L 43 125 H 29 L 26 120 L 32 115 L 37 99 L 35 89
              L 38 76 L 35 62 L 27 75 L 30 83 L 25 90 L 16 91 L 11 83 L 13 72 L 21 68
              L 23 60 L 22 50 L 30 42 L 42 38 L 41 32 Q 35 25 40 19 Q 40 24 44 25 Q 40 18 46 12
              Q 46 18 50 18 Q 49 12 53 7 Z`,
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
    // Twin back crystals, faceted shoulders and heavy forearms.
    svgPath: `M 25 8 L 40 29 L 44 17 L 50 12 L 57 19 L 61 29 L 75 7 L 71 34 L 83 39 L 88 46
              L 87 56 L 91 64 L 94 77 L 93 91 L 86 101 L 82 102 L 84 94 L 80 96 L 77 91
              L 80 81 L 78 67 L 72 57 L 66 62 L 67 76 L 65 84 L 72 99 L 73 112 L 82 121
              L 80 125 L 66 124 L 60 119 L 59 106 L 53 88 H 47 L 41 106 L 40 119 L 34 124
              L 20 125 L 18 121 L 27 112 L 28 99 L 35 84 L 33 76 L 34 62 L 28 57 L 22 67
              L 20 81 L 23 91 L 20 96 L 16 94 L 18 102 L 14 101 L 7 91 L 6 77 L 9 64
              L 13 56 L 12 46 L 17 39 L 29 34 Z`,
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
  {
    id: 'rath',
    name: 'RATH',
    species: 'APPOPLEXIAN',
    homeworld: 'APPOPLEXIA',
    category: 'Alien Force',
    stats: { strength: 94, speed: 80, energy: 45, durability: 87 },
    // Pointed ears, pronounced shoulders and long clawed hands.
    svgPath: `M 44 16 L 41 9 L 49 14 Q 56 11 63 14 L 68 8 L 67 17 L 70 21 L 68 25
              C 79 28 89 33 89 43 Q 90 52 85 57 C 92 68 92 79 91 91 Q 92 104 85 109
              L 81 113 L 82 103 Q 77 107 73 103 Q 69 100 73 95 Q 78 89 74 87 Q 70 88 70 95
              Q 65 95 65 88 L 68 75 L 66 66 Q 59 69 59 80 L 64 97 Q 66 104 63 111 L 67 117
              Q 76 118 75 124 Q 71 127 58 124 L 53 120 L 53 109 L 48 96 L 43 109 L 43 119
              Q 44 125 38 126 L 28 126 Q 22 124 25 119 L 32 114 Q 33 108 29 103 Q 24 101 24 95
              L 26 86 Q 22 84 20 88 Q 19 93 22 97 Q 17 99 13 92 C 7 80 8 67 14 57
              Q 9 51 11 41 C 14 31 28 29 38 21 Z
              M 30 53 Q 25 60 26 67 L 31 82 Q 37 76 36 62 Z
              M 72 53 L 67 60 L 72 78 Q 78 71 75 62 Z`,
  },
  {
    id: 'waterhazard',
    name: 'WATER HAZARD',
    species: 'ORISHAN',
    homeworld: 'KIUSANA',
    category: 'Ultimate Alien',
    stats: { strength: 78, speed: 66, energy: 93, durability: 91 },
    // Rounded armor, serrated gauntlets and finned feet.
    svgPath: `M 34.23 27 Q 34.23 19 32.57 16 Q 32.57 8 41.7 6 C 55.81 2 66.6 11 69.92 26 Q 81.54 30 81.54 43
              Q 81.54 50 78.22 55 L 81.54 64 L 88.18 60 L 85.69 69 L 87.35 69 L 82.37 79 L 84.86 77 L 80.71 86
              Q 79.88 90 82.37 94 Q 82.37 103 74.07 107 Q 77.39 102 75.73 95 Q 73.24 91 71.58 96 L 70.75 102
              Q 66.6 97 68.26 90 L 71.58 84 Q 73.24 79 70.75 73 L 72.41 64 L 69.09 55 Q 66.6 57 63.28 55
              L 58.3 61 L 58.3 67 L 63.28 69 L 60.79 73 L 64.94 72 L 67.43 84 L 66.6 97 L 71.58 109
              L 70.75 116 L 74.9 125 Q 75.73 130 71.58 128 Q 63.28 126 59.96 120 L 60.79 116 L 56.64 104
              L 54.15 95 Q 48.34 90 48.34 85 L 45.85 84 L 45.02 96 L 48.34 101 L 45.85 106 L 49.17 105 L 46.68 111
              L 49.17 110 L 45.85 116 L 39.21 118 Q 32.57 121 23.44 121 L 27.59 115 L 34.23 111 L 37.55 112
              Q 40.87 108 37.55 99 L 38.38 92 Q 31.74 83 32.57 74 L 34.23 67 L 36.72 68 L 36.72 63 L 38.38 62
              L 37.55 55 L 35.06 52 L 30.08 63 L 30.08 68 L 26.76 75 L 27.59 81 L 25.1 84 Q 25.1 88 28.42 93
              Q 30.08 99 26.76 102 L 25.93 97 L 22.61 92 Q 18.46 96 23.44 104 L 25.93 108 Q 20.12 106 19.29 101
              Q 18.46 104 21.78 109 Q 15.14 105 16.8 97 L 15.14 97 L 15.97 89 L 12.65 82 L 10.16 75 L 14.31 79 L 12.65 70
              L 15.14 71 L 14.31 63 L 18.46 67 L 18.46 57 L 22.61 60 L 26.76 54 L 28.42 49 Q 23.44 34 34.23 27 Z`,
  },
  {
    id: 'ripjaws',
    name: 'RIPJAWS',
    species: 'PISCCISS VOLANN',
    homeworld: 'PISCCISS',
    category: 'Classic',
    stats: { strength: 72, speed: 87, energy: 41, durability: 71 },
    // Curved angler lure, forward jaw and swept fin feet.
    svgPath: `M 36.8 23 Q 42.96 17 57.04 15 C 64.96 9 73.76 4 79.92 7 Q 84.32 8 82.56 10 Q 79.92 12 76.4 9 Q 71.12 8 64.96 14
              L 61.44 19 Q 67.6 19 70.24 25 L 72 23 L 74.64 29 L 76.4 27 Q 79.04 34 72.88 37 L 65.84 36 L 58.8 43
              L 66.72 47 Q 71.12 50 72 58 L 72.88 66 L 76.4 64 L 77.28 73 L 73.76 89 L 74.64 97 Q 78.16 103 76.4 108
              L 73.76 104 L 72.88 110 L 70.24 105 L 67.6 108 L 68.48 100 L 64.96 86 L 63.2 74 L 59.68 63 L 57.04 76
              L 59.68 92 L 57.92 110 Q 58.8 113 65.84 116 L 75.52 119 L 80.8 124 L 73.76 123 L 75.52 126
              L 64.96 125 L 55.28 121 Q 51.76 122 51.76 117 L 53.52 106 L 50.88 91 L 48.24 96 L 45.6 111 L 46.48 118
              L 50 124 L 47.36 129 Q 44.72 125 42.08 127 L 38.56 129 L 36.8 125 L 40.32 116 L 40.32 101 L 36.8 106
              L 36.8 97 L 34.16 101 L 34.16 92 L 31.52 89 Q 28.88 87 29.76 84 L 32.4 78 L 27.12 63 L 27.12 57
              Q 29.76 62 32.4 62 L 33.28 51 Q 33.28 46 40.32 41 L 43.84 35 Z
              M 42.96 53 L 37.68 67 Q 41.2 76 37.68 83 Q 37.68 89 40.32 91 L 44.72 76 Z`,
  },
  {
    id: 'goop',
    name: 'GOOP',
    species: 'POLYMORPH',
    homeworld: 'VISCOSIA',
    category: 'Alien Force',
    stats: { strength: 65, speed: 78, energy: 89, durability: 93 },
    // Tapered body and hanging liquid tendrils.
    svgPath: `M 47 13 C 47 6 54 6 55 13 Q 54 21 61 30 Q 68 39 72 50 C 79 63 84 76 85 89
              Q 87 99 83 106 L 81 102 L 80 112 Q 77 118 72 114 L 69 110 L 66 117
              Q 60 117 56 113 L 55 101 Q 55 84 50 79 Q 45 84 45 101 L 44 113
              Q 39 117 34 117 L 31 110 L 28 114 Q 23 118 20 112 L 19 102 L 17 106
              Q 13 99 15 89 C 16 76 21 63 28 50 Q 32 38 39 30 Q 46 21 47 13 Z
              M 39 47 C 33 54 31 71 28 91 Q 30 98 32 101 L 34 94 L 33 88 Q 38 68 39 47 Z
              M 61 47 Q 62 68 67 88 L 66 94 L 68 101 Q 70 98 72 91 C 69 71 67 54 61 47 Z`,
  },
  {
    id: 'greymatter',
    name: 'GREY MATTER',
    species: 'GALVAN',
    homeworld: 'GALVAN PRIME',
    category: 'Classic',
    stats: { strength: 22, speed: 62, energy: 42, durability: 43 },
    // Wide amphibian head, slim limbs and webbed toes.
    svgPath: `M 50 15 C 56.72 15 62.6 10 68.48 13 C 76.88 16 78.56 28 72.68 36 L 62.6 48 L 55.88 56
              Q 63.44 60 65.96 66 L 67.64 76 L 72.68 87 Q 76.04 94 75.2 104 L 71.84 114 Q 70.16 118 67.64 115
              L 71 105 Q 71.84 100 68.48 99 Q 65.96 100 67.64 106 Q 65.12 109 63.44 104 Q 62.6 99 65.12 94
              L 63.44 81 L 59.24 69 Q 57.56 76 58.4 83 L 60.08 97 L 58.4 108 L 59.24 119 L 72.68 126 L 76.88 128
              L 71 128 L 71.84 129 L 66.8 129 L 64.28 130 L 54.2 122 L 56.72 117 L 55.04 106 L 52.52 95 L 50 88
              L 47.48 95 L 44.96 106 L 43.28 117 L 45.8 122 L 35.72 130 L 33.2 129 L 28.16 129 L 29 128
              L 23.12 128 L 27.32 126 L 40.76 119 L 41.6 108 L 39.92 97 L 41.6 83 Q 42.44 76 40.76 69 L 36.56 81
              L 34.88 94 Q 37.4 99 36.56 104 Q 34.88 109 32.36 106 Q 34.04 100 31.52 99 Q 28.16 100 29 105
              L 32.36 115 Q 29.84 118 28.16 114 L 24.8 104 Q 23.96 94 27.32 87 L 32.36 76 L 34.04 66 Q 36.56 60 44.12 56
              L 37.4 48 L 27.32 36 C 21.44 28 23.12 16 31.52 13 C 37.4 10 43.28 15 50 15 Z`,
  },
];
