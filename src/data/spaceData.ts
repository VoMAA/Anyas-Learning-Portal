/**
 * Space World Data — Solar System planets, moon phases, spotter objects,
 * and Space Station collectible treasures.
 */
import type { AssetId } from './assets';

export interface PlanetInfo {
  id: string;
  name: string;
  assetId: AssetId;
  orbitR: number;
  placedSize: number;
  sizeD: number;
  kind: 'rocky' | 'giant';
  angle: number;
  speed: number;
  fact: string;
  clue: string;
  trait: string;
  orderWord: string;
}

export const SPACE_PLANETS: readonly PlanetInfo[] = [
  {
    id: 'mercury', name: 'Mercury', assetId: 'space-mercury', orbitR: 80, placedSize: 58, sizeD: 112,
    kind: 'rocky', angle: 20, speed: 22,
    fact: 'Mercury! The littlest planet, right next to the Sun!',
    clue: 'I am the smallest planet, covered in craters, and I live closest to the Sun!',
    trait: 'the tiny crater planet closest to the Sun', orderWord: 'first',
  },
  {
    id: 'venus', name: 'Venus', assetId: 'space-venus', orbitR: 104, placedSize: 84, sizeD: 184,
    kind: 'rocky', angle: 158, speed: 16,
    fact: 'Venus! Wrapped in thick golden clouds, the hottest planet!',
    clue: 'I am wrapped in thick golden clouds and I am the hottest planet!',
    trait: 'the hot golden cloudy planet', orderWord: 'second',
  },
  {
    id: 'earth', name: 'Earth', assetId: 'space-earth', orbitR: 128, placedSize: 88, sizeD: 194,
    kind: 'rocky', angle: 296, speed: 13,
    fact: 'Earth! Our home! The only planet with people, plants, and corgis!',
    clue: 'I am covered in blue water and I am the only planet with life!',
    trait: 'the blue water planet we live on', orderWord: 'third',
  },
  {
    id: 'mars', name: 'Mars', assetId: 'space-mars', orbitR: 152, placedSize: 72, sizeD: 140,
    kind: 'rocky', angle: 74, speed: 10,
    fact: 'Mars! The Red Planet where robot rovers drive!',
    clue: 'I am the Red Planet where robot rovers drive!',
    trait: 'the rusty Red Planet', orderWord: 'fourth',
  },
  {
    id: 'jupiter', name: 'Jupiter', assetId: 'space-jupiter', orbitR: 190, placedSize: 150, sizeD: 320,
    kind: 'giant', angle: 212, speed: 6,
    fact: 'Jupiter! The biggest planet of all, with a giant red storm!',
    clue: 'I am the biggest planet and I have a giant red storm!',
    trait: 'the biggest planet with a red storm', orderWord: 'fifth',
  },
  {
    id: 'saturn', name: 'Saturn', assetId: 'space-saturn', orbitR: 228, placedSize: 190, sizeD: 286,
    kind: 'giant', angle: 332, speed: 4.4,
    fact: 'Saturn! With giant sparkling rings made of ice and rock!',
    clue: 'I have giant sparkling rings made of ice and rock!',
    trait: 'the planet with big sparkling rings', orderWord: 'sixth',
  },
  {
    id: 'uranus', name: 'Uranus', assetId: 'space-uranus', orbitR: 262, placedSize: 110, sizeD: 244,
    kind: 'giant', angle: 110, speed: 3.2,
    fact: 'Uranus! It spins sideways like a rolling ball!',
    clue: 'I roll around the Sun tipped right over on my side!',
    trait: 'the pale mint planet on its side', orderWord: 'seventh',
  },
  {
    id: 'neptune', name: 'Neptune', assetId: 'space-neptune', orbitR: 292, placedSize: 104, sizeD: 236,
    kind: 'giant', angle: 248, speed: 2.4,
    fact: 'Neptune! The farthest planet, dark blue with super fast winds!',
    clue: 'I am the farthest planet from the Sun and my winds are the fastest!',
    trait: 'the far dark-blue windy planet', orderWord: 'eighth',
  },
];

export function planetById(id: string): PlanetInfo | undefined {
  return SPACE_PLANETS.find((p) => p.id === id);
}

export interface MoonPhaseInfo {
  id: 'full' | 'half' | 'crescent';
  name: string;
  sayName: string;
  lit: number;
  assetId: AssetId;
}

export const MOON_PHASES: readonly MoonPhaseInfo[] = [
  { id: 'full', name: 'FULL MOON', sayName: 'a round full Moon', lit: 1, assetId: 'space-moon-full' },
  { id: 'half', name: 'HALF MOON', sayName: 'a half Moon', lit: 0.5, assetId: 'space-moon-half' },
  { id: 'crescent', name: 'BANANA MOON', sayName: 'a crescent banana Moon', lit: 0.22, assetId: 'space-moon-crescent' },
];

export interface SpotObjectInfo {
  id: string;
  name: string;
  assetId: AssetId;
  prompt: string;
  clue: string;
  fact: string;
  w: number;
}

export const SPOT_OBJECTS: readonly SpotObjectInfo[] = [
  {
    id: 'comet', name: 'Comet', assetId: 'space-comet',
    prompt: 'TAP THE COMET!', clue: 'Find the comet! An icy snowball with a glowing tail!',
    fact: 'Comet! A snowball of ice whooshing past with a glowing tail!', w: 146,
  },
  {
    id: 'asteroid', name: 'Asteroid', assetId: 'space-asteroid',
    prompt: 'TAP THE SPACE ROCK!', clue: 'Find the asteroid! A bumpy space rock!',
    fact: 'Asteroid! A bumpy lump of space rock!', w: 104,
  },
  {
    id: 'star', name: 'Star', assetId: 'space-sun',
    prompt: 'TAP THE STAR!', clue: 'Find the star! A faraway sun, twinkling bright!',
    fact: 'Star! A sun so far away it looks like a tiny twinkle!', w: 96,
  },
  {
    id: 'planet-earth', name: 'Earth', assetId: 'space-earth',
    prompt: 'TAP EARTH!', clue: 'Find Earth! The blue planet with green land!',
    fact: 'Earth! Our home planet!', w: 100,
  },
];

export interface StationTreasure {
  id: string;
  name: string;
  assetId: AssetId;
  w: number;
}

export const STATION_TREASURES: readonly StationTreasure[] = [
  { id: 'rocket', name: 'rocket', assetId: 'home-rocket', w: 86 },
  { id: 'bofur', name: 'astronaut Bofur', assetId: 'bofur-astronaut', w: 108 },
  { id: 'rover', name: 'rover', assetId: 'space-rover', w: 108 },
  { id: 'satellite', name: 'satellite', assetId: 'space-satellite', w: 118 },
  { id: 'shooting-star', name: 'shooting star', assetId: 'space-shooting-star', w: 118 },
  { id: 'constellation', name: 'corgi constellation', assetId: 'space-constellation', w: 126 },
  { id: 'moon-buddy', name: 'moon buddy', assetId: 'space-moon', w: 86 },
];
