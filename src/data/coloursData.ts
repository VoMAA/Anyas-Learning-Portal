/**
 * Colours World Data & Pure Colour Math.
 * - Painterly RYB mixing (Gossett & Chen trilinear interpolation)
 * - Kid-friendly colour naming
 * - 7 Rainbow bands
 * - 24 Tap-to-fill colouring templates + 14 drawing palette swatches
 */

export type RgbTuple = [number, number, number];

export interface PaintPigment {
  name: string;
  hex: string;
  ryb: [number, number, number];
  white: number;
  black: number;
}

export function clamp255(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function rgbCss(c: RgbTuple): string {
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function hexToRgb(hex: string): RgbTuple {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

export function textOn(rgb: RgbTuple): string {
  const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  return lum > 165 ? '#141B3D' : '#FFF6E5';
}

const NAMED_COLOURS: ReadonlyArray<[string, RgbTuple]> = [
  ['Red', [255, 45, 45]],
  ['Orange', [255, 138, 0]],
  ['Yellow', [255, 213, 0]],
  ['Green', [46, 204, 64]],
  ['Blue', [45, 125, 255]],
  ['Dark Blue', [30, 30, 155]],
  ['Purple', [155, 93, 229]],
  ['Pink', [255, 111, 165]],
  ['Brown', [150, 95, 50]],
  ['Black', [40, 36, 52]],
  ['White', [255, 246, 229]],
  ['Grey', [150, 150, 155]],
  ['Coral', [255, 107, 107]],
  ['Mint', [78, 205, 196]],
  ['Sky Blue', [78, 168, 255]],
];

const FANCY_NAMES = new Set(['Coral', 'Mint', 'Sky Blue', 'Dark Blue']);

export function nearestColourName(rgb: RgbTuple): string {
  let best = 'Colour';
  let bestDist = Infinity;
  for (const [name, ref] of NAMED_COLOURS) {
    let d =
      (rgb[0] - ref[0]) ** 2 +
      (rgb[1] - ref[1]) ** 2 +
      (rgb[2] - ref[2]) ** 2;
    if (FANCY_NAMES.has(name)) d *= 1.7;
    if (d < bestDist) {
      bestDist = d;
      best = name;
    }
  }
  return best;
}

const RYB_CORNERS: Record<string, RgbTuple> = {
  '000': [255, 246, 229],
  '100': [255, 45, 45],
  '010': [255, 213, 0],
  '001': [45, 110, 255],
  '110': [255, 138, 0],
  '101': [155, 70, 255],
  '011': [46, 204, 64],
  '111': [52, 40, 48],
};

export function rybToRgb(r: number, y: number, b: number): RgbTuple {
  const mix = (a: number, c: number, t: number) => a + (c - a) * t;
  const out: RgbTuple = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const x00 = mix(RYB_CORNERS['000'][i], RYB_CORNERS['100'][i], r);
    const x10 = mix(RYB_CORNERS['010'][i], RYB_CORNERS['110'][i], r);
    const x01 = mix(RYB_CORNERS['001'][i], RYB_CORNERS['101'][i], r);
    const x11 = mix(RYB_CORNERS['011'][i], RYB_CORNERS['111'][i], r);
    out[i] = mix(mix(x00, x10, y), mix(x01, x11, y), b);
  }
  return out;
}

export const PAINTS: readonly PaintPigment[] = [
  { name: 'Red', hex: '#FF2D2D', ryb: [1, 0, 0], white: 0, black: 0 },
  { name: 'Orange', hex: '#FF8A00', ryb: [1, 1, 0], white: 0, black: 0 },
  { name: 'Yellow', hex: '#FFD500', ryb: [0, 1, 0], white: 0, black: 0 },
  { name: 'Green', hex: '#2ECC40', ryb: [0, 1, 1], white: 0, black: 0 },
  { name: 'Blue', hex: '#2D7DFF', ryb: [0, 0, 1], white: 0, black: 0 },
  { name: 'Purple', hex: '#9B5DE5', ryb: [1, 0, 1], white: 0, black: 0 },
  { name: 'Pink', hex: '#FF6FA5', ryb: [1, 0, 0.12], white: 0.55, black: 0 },
  { name: 'Brown', hex: '#965F32', ryb: [0.62, 0.45, 0.3], white: 0, black: 0.28 },
  { name: 'White', hex: '#FFF6E5', ryb: [0, 0, 0], white: 1, black: 0 },
  { name: 'Black', hex: '#343040', ryb: [0, 0, 0], white: 0, black: 1 },
];

export function mixPaints(list: readonly PaintPigment[]): RgbTuple | null {
  if (!list.length) return null;
  let r = 0, y = 0, b = 0, w = 0, k = 0;
  for (const p of list) {
    r += p.ryb[0]; y += p.ryb[1]; b += p.ryb[2]; w += p.white; k += p.black;
  }
  const n = list.length;
  r /= n; y /= n; b /= n; w /= n; k /= n;
  const mx = Math.max(r, y, b);
  if (mx > 0) { r /= mx; y /= mx; b /= mx; }
  let rgb = rybToRgb(r, y, b);
  if (Math.min(r, y, b) > 0.18) {
    const brown: RgbTuple = [150, 95, 50];
    rgb = [
      rgb[0] * 0.55 + brown[0] * 0.45,
      rgb[1] * 0.55 + brown[1] * 0.45,
      rgb[2] * 0.55 + brown[2] * 0.45,
    ];
  }
  if (w > 0) rgb = [rgb[0] + (255 - rgb[0]) * w * 0.85, rgb[1] + (255 - rgb[1]) * w * 0.85, rgb[2] + (255 - rgb[2]) * w * 0.85];
  if (k > 0) rgb = [rgb[0] * (1 - k * 0.85), rgb[1] * (1 - k * 0.85), rgb[2] * (1 - k * 0.85)];
  return [clamp255(rgb[0]), clamp255(rgb[1]), clamp255(rgb[2])];
}

export const RAINBOW_BANDS: ReadonlyArray<{ name: string; hex: string }> = [
  { name: 'Red', hex: '#FF2D2D' },
  { name: 'Orange', hex: '#FF8A00' },
  { name: 'Yellow', hex: '#FFD500' },
  { name: 'Green', hex: '#2ECC40' },
  { name: 'Blue', hex: '#2D7DFF' },
  { name: 'Indigo', hex: '#4B1CC9' },
  { name: 'Violet', hex: '#8F00FF' },
];

export const DRAW_PALETTE: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: '#FF2D2D', name: 'Red' },
  { hex: '#FF8A00', name: 'Orange' },
  { hex: '#FFD500', name: 'Yellow' },
  { hex: '#2ECC40', name: 'Green' },
  { hex: '#4ECDC4', name: 'Mint' },
  { hex: '#2D7DFF', name: 'Blue' },
  { hex: '#9B5DE5', name: 'Purple' },
  { hex: '#FF6FA5', name: 'Pink' },
  { hex: '#FF6B6B', name: 'Coral' },
  { hex: '#965F32', name: 'Brown' },
  { hex: '#FFF6E5', name: 'White' },
  { hex: '#343040', name: 'Black' },
  { hex: '#4EA8FF', name: 'Sky Blue' },
  { hex: '#FFC93C', name: 'Sunny Yellow' },
];

export const RGB_PRESETS: readonly RgbTuple[] = [
  [255, 45, 45], [255, 138, 0], [255, 213, 0], [46, 204, 64], [45, 125, 255],
  [155, 93, 229], [255, 111, 165], [255, 246, 229], [52, 48, 64], [150, 95, 50],
];

export const RGB_TARGETS: readonly RgbTuple[] = [
  [255, 45, 45], [255, 138, 0], [255, 213, 0], [46, 204, 64], [45, 125, 255],
  [155, 93, 229], [255, 111, 165], [78, 205, 196], [255, 107, 107], [150, 95, 50],
];

export interface TemplatePart {
  tag: 'circle' | 'ellipse' | 'rect' | 'polygon' | 'path';
  attrs: Record<string, string | number>;
}

export interface ColourTemplate {
  name: string;
  parts: TemplatePart[];
}

const circle = (cx: number, cy: number, r: number): TemplatePart => ({ tag: 'circle', attrs: { cx, cy, r } });
const ellipse = (cx: number, cy: number, rx: number, ry: number): TemplatePart => ({ tag: 'ellipse', attrs: { cx, cy, rx, ry } });
const rect = (x: number, y: number, width: number, height: number, rx = 18): TemplatePart => ({ tag: 'rect', attrs: { x, y, width, height, rx } });
const poly = (points: string): TemplatePart => ({ tag: 'polygon', attrs: { points } });
const pathD = (d: string): TemplatePart => ({ tag: 'path', attrs: { d } });

export const COLOUR_TEMPLATES: readonly ColourTemplate[] = [
  { name: 'Sun', parts: [poly('600,60 660,210 740,120 720,270 860,210 760,330 900,330 770,400 880,500 730,480 760,640 660,520 600,680 540,520 440,640 470,480 320,500 430,400 300,330 440,330 340,210 480,270 460,120 540,210'), circle(600, 400, 130)] },
  { name: 'Moon', parts: [pathD('M760 90 A260 260 0 1 0 760 710 A330 330 0 1 1 760 90 Z'), poly('930,140 960,220 1045,225 975,280 995,365 930,315 865,365 885,280 815,225 900,220')] },
  { name: 'Rainbow', parts: [pathD('M220 620 A380 380 0 0 1 980 620 L880 620 A280 280 0 0 0 320 620 Z'), pathD('M320 620 A280 280 0 0 1 880 620 L790 620 A190 190 0 0 0 410 620 Z'), pathD('M410 620 A190 190 0 0 1 790 620 L700 620 A100 100 0 0 0 500 620 Z'), ellipse(260, 650, 150, 80), ellipse(940, 650, 150, 80)] },
  { name: 'Flower', parts: [circle(600, 220, 85), circle(450, 330, 85), circle(750, 330, 85), circle(490, 500, 85), circle(710, 500, 85), circle(600, 380, 95), rect(575, 470, 50, 260, 24), ellipse(430, 620, 110, 55), ellipse(770, 560, 110, 55)] },
  { name: 'Fish', parts: [ellipse(540, 400, 300, 180), poly('840,400 1060,240 1060,560'), circle(430, 350, 38), pathD('M540 230 Q640 400 540 570 Q440 400 540 230 Z')] },
  { name: 'Rocket', parts: [pathD('M600 60 Q760 260 720 560 L480 560 Q440 260 600 60 Z'), circle(600, 300, 75), poly('480,480 330,680 500,640'), poly('720,480 870,680 700,640'), poly('530,640 600,790 670,640')] },
  { name: 'Planet', parts: [circle(600, 380, 190), ellipse(600, 430, 430, 95), circle(530, 320, 42), circle(680, 430, 30)] },
  { name: 'Heart', parts: [pathD('M600 720 C300 520 240 340 340 220 C430 115 570 160 600 260 C630 160 770 115 860 220 C960 340 900 520 600 720 Z')] },
  { name: 'Star', parts: [poly('600,80 720,330 990,350 790,520 850,790 600,640 350,790 410,520 210,350 480,330')] },
  { name: 'Butterfly', parts: [ellipse(420, 300, 190, 140), ellipse(780, 300, 190, 140), ellipse(420, 540, 160, 120), ellipse(780, 540, 160, 120), ellipse(600, 420, 55, 190), circle(600, 200, 65)] },
  { name: 'Apple', parts: [pathD('M600 300 C480 190 260 260 270 480 C280 660 450 740 600 690 C750 740 920 660 930 480 C940 260 720 190 600 300 Z'), pathD('M600 290 Q610 170 740 130 Q750 260 600 290 Z'), rect(585, 180, 34, 130, 16)] },
  { name: 'Tree', parts: [circle(600, 300, 190), circle(430, 400, 130), circle(770, 400, 130), rect(560, 500, 80, 240, 24), circle(520, 280, 34), circle(690, 360, 34), circle(600, 430, 34)] },
  { name: 'House', parts: [poly('600,110 1020,430 180,430'), rect(300, 430, 600, 300, 12), rect(540, 560, 120, 170, 16), circle(600, 500, 52)] },
  { name: 'Car', parts: [pathD('M300 520 L400 350 Q430 300 520 300 L720 300 Q800 300 850 380 L920 520 Z'), rect(170, 520, 860, 140, 40), circle(360, 660, 85), circle(840, 660, 85), rect(540, 360, 130, 120, 18)] },
  { name: 'Boat', parts: [poly('600,110 600,480 880,480'), poly('580,180 580,480 350,480'), poly('220,540 980,540 880,700 320,700')] },
  { name: 'Balloon', parts: [ellipse(600, 320, 230, 270), poly('565,580 635,580 600,650'), pathD('M600 650 Q540 700 600 740 Q660 700 600 650')] },
  { name: 'Ice Cream', parts: [poly('420,430 780,430 600,760'), circle(600, 330, 150), circle(490, 400, 95), circle(710, 400, 95), circle(600, 165, 48)] },
  { name: 'Cupcake', parts: [poly('380,430 820,430 760,720 440,720'), pathD('M370 430 Q330 260 600 250 Q870 260 830 430 Z'), circle(600, 215, 55), rect(480, 470, 40, 210, 12), rect(680, 470, 40, 210, 12)] },
  { name: 'Kite', parts: [poly('600,90 880,400 600,720 320,400'), poly('600,90 880,400 600,400'), poly('600,400 320,400 600,720'), circle(680, 560, 30), circle(560, 640, 30)] },
  { name: 'Cat', parts: [poly('330,300 300,110 490,210'), poly('870,300 900,110 710,210'), circle(600, 430, 290), circle(490, 400, 36), circle(710, 400, 36), ellipse(600, 500, 42, 30)] },
  { name: 'Turtle', parts: [ellipse(560, 470, 330, 210), circle(950, 380, 110), ellipse(330, 300, 80, 55), ellipse(330, 640, 80, 55), pathD('M560 280 Q700 470 560 660 Q420 470 560 280 Z')] },
  { name: 'Owl', parts: [ellipse(600, 430, 260, 300), circle(500, 330, 95), circle(700, 330, 95), circle(500, 330, 34), circle(700, 330, 34), poly('560,430 640,430 600,490'), ellipse(600, 580, 130, 110)] },
  { name: 'Crown', parts: [poly('260,620 220,260 420,430 600,210 780,430 980,260 940,620'), circle(340, 230, 42), circle(600, 180, 42), circle(860, 230, 42), rect(260, 620, 680, 90, 24)] },
  { name: 'Train', parts: [rect(220, 380, 500, 280, 24), rect(720, 470, 260, 190, 24), rect(300, 240, 180, 140, 18), rect(760, 300, 70, 170, 14), circle(360, 690, 75), circle(580, 690, 75), circle(880, 690, 65), circle(580, 480, 55)] },
];
