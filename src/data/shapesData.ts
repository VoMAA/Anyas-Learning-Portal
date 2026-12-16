/**
 * Shapes World Data & Educational Geometry Helpers.
 * Geometric shapes are mathematically generated so every round can rotate,
 * stretch, and vary orientations per Kindergarten geometry readiness.
 */

export const SHAPE_FILLS = {
  sunny: '#FFC93C',
  coral: '#FF6B6B',
  mint: '#4ECDC4',
  grape: '#9B5DE5',
  sky: '#4EA8FF',
  starlight: '#FFF6E5',
} as const;

export type ShapeKind = 'circle' | 'square' | 'rectangle' | 'triangle' | 'hexagon' | 'trapezoid' | 'diamond';

export interface ShapeDef {
  name: string;
  straight: number;
  corners: number;
  curved?: boolean;
}

export const SHAPE_DEFS: Record<ShapeKind, ShapeDef> = {
  circle: { name: 'circle', straight: 0, corners: 0, curved: true },
  square: { name: 'square', straight: 4, corners: 4 },
  rectangle: { name: 'rectangle', straight: 4, corners: 4 },
  triangle: { name: 'triangle', straight: 3, corners: 3 },
  hexagon: { name: 'hexagon', straight: 6, corners: 6 },
  trapezoid: { name: 'trapezoid', straight: 4, corners: 4 },
  diamond: { name: 'diamond', straight: 4, corners: 4 },
};

export type Point2D = [number, number];

export function basePoints(kind: ShapeKind, lean?: '' | 'right' | 'scalene'): Point2D[] {
  switch (kind) {
    case 'square': return [[55, 55], [145, 55], [145, 145], [55, 145]];
    case 'rectangle': return [[30, 65], [170, 65], [170, 135], [30, 135]];
    case 'triangle':
      if (lean === 'right') return [[55, 50], [150, 150], [55, 150]];
      if (lean === 'scalene') return [[35, 145], [95, 45], [168, 145]];
      return [[100, 40], [165, 155], [35, 155]];
    case 'hexagon': return [[100, 35], [156, 67], [156, 133], [100, 165], [44, 133], [44, 67]];
    case 'trapezoid': return [[60, 60], [140, 60], [170, 145], [30, 145]];
    case 'diamond': return [[100, 30], [155, 100], [100, 170], [45, 100]];
    default: return [];
  }
}

export function xformPoints(points: Point2D[], rotDeg = 0, sx = 1, sy = 1): Point2D[] {
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return points.map(([px, py]) => {
    const x = (px - 100) * sx;
    const y = (py - 100) * sy;
    return [
      Math.round((100 + x * cos - y * sin) * 10) / 10,
      Math.round((100 + x * sin + y * cos) * 10) / 10,
    ];
  });
}

export function ptsAttr(points: Point2D[]): string {
  return points.map(([x, y]) => `${x},${y}`).join(' ');
}

export function faceSVG(): string {
  return (
    '<circle cx="82" cy="94" r="8" fill="#141B3D"/>' +
    '<circle cx="118" cy="94" r="8" fill="#141B3D"/>' +
    '<path d="M82 116 Q100 132 118 116" fill="none" stroke="#141B3D" stroke-width="7" stroke-linecap="round"/>'
  );
}

export function shapeSVG(
  kind: ShapeKind,
  fill: string,
  opts: { rot?: number; sx?: number; sy?: number; face?: boolean; lean?: '' | 'right' | 'scalene' } = {},
): string {
  let inner: string;
  if (kind === 'circle') {
    inner = `<ellipse cx="100" cy="100" rx="${72 * (opts.sx ?? 1)}" ry="${72 * (opts.sy ?? 1)}" fill="${fill}" stroke="#141B3D" stroke-width="8" transform="rotate(${opts.rot ?? 0} 100 100)"/>`;
  } else {
    const pts = xformPoints(basePoints(kind, opts.lean), opts.rot ?? 0, opts.sx ?? 1, opts.sy ?? 1);
    inner = `<polygon points="${ptsAttr(pts)}" fill="${fill}" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/>`;
  }
  return `<svg viewBox="0 0 200 200" aria-hidden="true">${inner}${opts.face ? faceSVG() : ''}</svg>`;
}

export interface PuzzlePieceSpec {
  id: string;
  pts?: Point2D[];
  circle?: number;
  fill: string;
  slot: [number, number];
  rot: number;
  start: [number, number];
  srot: number;
}

export interface PuzzleSpec {
  name: string;
  pieces: PuzzlePieceSpec[];
}

export const SHAPE_PUZZLES: readonly PuzzleSpec[] = [
  {
    name: 'house',
    pieces: [
      { id: 'base', pts: [[-58, -58], [58, -58], [58, 58], [-58, 58]], fill: SHAPE_FILLS.sky, slot: [320, 205], rot: 0, start: [115, 360], srot: 0 },
      { id: 'roof', pts: [[-85, 42], [85, 42], [0, -62]], fill: SHAPE_FILLS.coral, slot: [320, 92], rot: 0, start: [310, 362], srot: 0 },
      { id: 'door', pts: [[-23, -40], [23, -40], [23, 40], [-23, 40]], fill: SHAPE_FILLS.sunny, slot: [320, 222], rot: 0, start: [505, 358], srot: 90 },
    ],
  },
  {
    name: 'rocket',
    pieces: [
      { id: 'nose', pts: [[0, -58], [-50, 36], [50, 36]], fill: SHAPE_FILLS.coral, slot: [320, 72], rot: 0, start: [105, 355], srot: 45 },
      { id: 'body', pts: [[-48, -66], [48, -66], [48, 66], [-48, 66]], fill: SHAPE_FILLS.sky, slot: [320, 178], rot: 0, start: [265, 360], srot: 0 },
      { id: 'finL', pts: [[-6, -38], [-58, 38], [-6, 38]], fill: SHAPE_FILLS.grape, slot: [252, 240], rot: 0, start: [425, 355], srot: 0 },
      { id: 'finR', pts: [[6, -38], [6, 38], [58, 38]], fill: SHAPE_FILLS.mint, slot: [388, 240], rot: 0, start: [545, 355], srot: 0 },
      { id: 'window', circle: 24, fill: SHAPE_FILLS.starlight, slot: [320, 160], rot: 0, start: [185, 362], srot: 0 },
    ],
  },
  {
    name: 'hexagon',
    pieces: [
      { id: 'top', pts: [[-88, 0], [-44, -74], [44, -74], [88, 0]], fill: SHAPE_FILLS.sunny, slot: [320, 142], rot: 0, start: [150, 358], srot: 0 },
      { id: 'bottom', pts: [[-88, 0], [-44, -74], [44, -74], [88, 0]], fill: SHAPE_FILLS.mint, slot: [320, 142], rot: 180, start: [470, 358], srot: 0 },
    ],
  },
];

export type SolidKind = 'sphere' | 'cube' | 'cylinder' | 'cone' | 'cuboid';

export function solidSVG(kind: SolidKind): string {
  const face =
    '<circle cx="-14" cy="-6" r="6" fill="#141B3D"/><circle cx="14" cy="-6" r="6" fill="#141B3D"/>' +
    '<path d="M-13 12 Q0 22 13 12" fill="none" stroke="#141B3D" stroke-width="6" stroke-linecap="round"/>';
  if (kind === 'sphere') return `<circle class="solid-face" r="62" fill="${SHAPE_FILLS.coral}"/>${face}`;
  if (kind === 'cube') {
    return (
      `<polygon class="solid-face" points="0,-64 56,-32 56,34 0,66 -56,34 -56,-32" fill="${SHAPE_FILLS.sky}"/>` +
      `<polygon class="solid-face" points="0,-64 56,-32 0,0 -56,-32" fill="${SHAPE_FILLS.mint}"/>` +
      `<polygon class="solid-face" points="0,0 56,-32 56,34 0,66" fill="${SHAPE_FILLS.grape}"/>${face}`
    );
  }
  if (kind === 'cuboid') {
    return (
      `<polygon class="solid-face" points="-30,-58 62,-30 62,28 -30,58 -84,28 -84,-30" fill="${SHAPE_FILLS.sky}"/>` +
      `<polygon class="solid-face" points="-30,-58 62,-30 -30,2 -84,-30" fill="${SHAPE_FILLS.sunny}"/>${face}`
    );
  }
  if (kind === 'cylinder') {
    return (
      `<path class="solid-face" d="M-52 -48 L-52 48 A52 17 0 0 0 52 48 L52 -48 Z" fill="${SHAPE_FILLS.grape}"/>` +
      `<ellipse class="solid-face" cx="0" cy="-48" rx="52" ry="17" fill="${SHAPE_FILLS.mint}"/>${face}`
    );
  }
  return (
    `<polygon class="solid-face" points="0,-70 58,44 -58,44" fill="${SHAPE_FILLS.sunny}"/>` +
    `<ellipse class="solid-face" cx="0" cy="44" rx="58" ry="15" fill="${SHAPE_FILLS.coral}"/>${face}`
  );
}

export const ROLL_SOLIDS: Record<'sphere' | 'cube' | 'cylinder' | 'cone', { name: string; behaviour: 'ROLL' | 'STACK' | 'SLIDE'; why: string }> = {
  sphere: { name: 'ball', behaviour: 'ROLL', why: 'A ball is round all over, so it rolls!' },
  cube: { name: 'block', behaviour: 'STACK', why: 'A block has flat faces, so it stacks!' },
  cylinder: { name: 'can', behaviour: 'ROLL', why: 'A can is round on its side, so it rolls!' },
  cone: { name: 'party hat', behaviour: 'SLIDE', why: 'A party hat slides down on its side!' },
};

export const STAMP_SOLIDS: ReadonlyArray<{ solid: SolidKind; face: 'square' | 'circle' | 'rectangle'; colour: string }> = [
  { solid: 'cube', face: 'square', colour: SHAPE_FILLS.coral },
  { solid: 'cylinder', face: 'circle', colour: SHAPE_FILLS.grape },
  { solid: 'cone', face: 'circle', colour: SHAPE_FILLS.sunny },
  { solid: 'cuboid', face: 'rectangle', colour: SHAPE_FILLS.mint },
];

export const SPOT_PROMPTS: ReadonlyArray<{ target: string; say: string }> = [
  { target: 'sun', say: 'Find the circle ABOVE the rocket!' },
  { target: 'roof', say: 'Find the triangle ABOVE the house!' },
  { target: 'house', say: 'Find the square BELOW the triangle!' },
  { target: 'door', say: 'Find the rectangle INSIDE the house!' },
  { target: 'ball', say: 'Find the circle BELOW the rocket!' },
  { target: 'planet', say: 'Find the circle BESIDE the house!' },
  { target: 'box', say: 'Find the square BESIDE the rocket!' },
  { target: 'star', say: 'Find the star BESIDE the moon!' },
  { target: 'moon', say: 'Find the circle ABOVE the planet!' },
];

export interface CityPieceDef {
  id: string;
  name: string;
  svg: string;
}

export const CITY_PIECES: readonly CityPieceDef[] = [
  { id: 'tower', name: 'tower', svg: '<svg viewBox="0 0 200 200"><rect x="55" y="30" width="90" height="150" fill="#4EA8FF" stroke="#141B3D" stroke-width="8"/><rect x="78" y="58" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/><rect x="108" y="58" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/><rect x="78" y="94" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/><rect x="108" y="94" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/></svg>' },
  { id: 'roof', name: 'roof', svg: '<svg viewBox="0 0 200 200"><polygon points="100,28 182,150 18,150" fill="#FF6B6B" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/></svg>' },
  { id: 'dome', name: 'dome', svg: '<svg viewBox="0 0 200 200"><path d="M22 158 A78 78 0 0 1 178 158 Z" fill="#4ECDC4" stroke="#141B3D" stroke-width="8"/><circle cx="100" cy="62" r="13" fill="#FFC93C" stroke="#141B3D" stroke-width="6"/></svg>' },
  { id: 'arch', name: 'arch', svg: '<svg viewBox="0 0 200 200"><path d="M28 180 L28 96 A72 68 0 0 1 172 96 L172 180 L126 180 L126 108 A26 26 0 0 0 74 108 L74 180 Z" fill="#9B5DE5" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/></svg>' },
  { id: 'window', name: 'window', svg: '<svg viewBox="0 0 200 200"><rect x="38" y="38" width="124" height="124" fill="#FFC93C" stroke="#141B3D" stroke-width="8"/><line x1="100" y1="38" x2="100" y2="162" stroke="#141B3D" stroke-width="8"/><line x1="38" y1="100" x2="162" y2="100" stroke="#141B3D" stroke-width="8"/></svg>' },
  { id: 'house', name: 'house', svg: '<svg viewBox="0 0 200 200"><rect x="38" y="78" width="124" height="96" fill="#4EA8FF" stroke="#141B3D" stroke-width="8"/><polygon points="28,82 100,22 172,82" fill="#FF6B6B" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/><rect x="84" y="118" width="32" height="56" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/></svg>' },
];
