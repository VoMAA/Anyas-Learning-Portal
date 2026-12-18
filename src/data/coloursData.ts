/**
 * Colours World Data & Pure Colour Math.
 * - Perceptual OKLab colour naming (~52 kid-friendly chromatic shades + strict neutral gate)
 * - Painterly RYB mixing (Gossett & Chen trilinear interpolation) across 16 rich pigments
 * - 7 Rainbow bands
 * - 24 Tap-to-fill colouring templates + 24 Crayola-style drawing swatches
 * - 16 RGB Light Lab presets + 20 Copy-Me light targets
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
  return lum > 160 ? '#141B3D' : '#FFF6E5';
}

/* ---- Perceptual OKLab Conversion (Björn Ottosson) ---- */
function srgbToLinear(channel: number): number {
  const v = clamp255(channel) / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function rgbToOklab(rgb: RgbTuple): [number, number, number] {
  const r = srgbToLinear(rgb[0]);
  const g = srgbToLinear(rgb[1]);
  const b = srgbToLinear(rgb[2]);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

/**
 * Curated kid-friendly chromatic dictionary spanning the full 360° hue wheel
 * across bright, light/pastel, soft, and deep/dark shades.
 * Neutrals (Black, Dark Grey, Grey, Light Grey, White) are gated separately
 * by OKLab chroma so greenish, bluish, or pastel hues NEVER misclassify as Grey or White.
 */
const CHROMATIC_PALETTE: ReadonlyArray<[string, RgbTuple]> = [
  // Reds & Corals
  ['Red', [238, 36, 40]],
  ['Bright Red', [255, 45, 45]],
  ['Dark Red', [140, 20, 26]],
  ['Maroon', [96, 18, 32]],
  ['Coral', [255, 107, 94]],
  ['Salmon', [250, 148, 124]],

  // Oranges, Peaches & Browns
  ['Red Orange', [255, 82, 24]],
  ['Orange', [255, 138, 0]],
  ['Dark Orange', [200, 92, 0]],
  ['Light Orange', [255, 176, 86]],
  ['Peach', [255, 198, 156]],
  ['Gold', [255, 196, 36]],
  ['Amber', [230, 152, 16]],
  ['Tan', [214, 176, 130]],
  ['Light Brown', [182, 128, 78]],
  ['Brown', [140, 86, 46]],
  ['Dark Brown', [84, 50, 28]],

  // Yellows & Olives
  ['Yellow', [255, 222, 0]],
  ['Light Yellow', [255, 238, 124]],
  ['Cream Yellow', [252, 244, 196]],
  ['Mustard', [204, 164, 24]],
  ['Olive Green', [122, 144, 42]],
  ['Dark Olive', [74, 88, 28]],

  // Greens (vivid, yellow-green, lime, light/pastel, sage, sea, forest, dark)
  ['Yellow Green', [176, 232, 32]],
  ['Chartreuse Green', [156, 196, 36]],
  ['Lime Green', [120, 230, 32]],
  ['Green', [46, 204, 64]],
  ['Light Green', [152, 236, 148]],
  ['Pale Green', [204, 246, 200]],
  ['Sage Green', [140, 182, 142]],
  ['Soft Green', [106, 162, 112]],
  ['Forest Green', [32, 128, 52]],
  ['Dark Green', [18, 86, 34]],
  ['Deep Green', [12, 54, 22]],
  ['Emerald', [16, 172, 106]],
  ['Sea Green', [54, 176, 136]],

  // Mints, Cyans & Teals
  ['Mint', [94, 220, 198]],
  ['Light Mint', [176, 242, 228]],
  ['Light Teal', [118, 196, 190]],
  ['Aqua', [64, 232, 240]],
  ['Cyan', [0, 212, 240]],
  ['Turquoise', [36, 194, 196]],
  ['Teal', [16, 136, 140]],
  ['Dark Teal', [14, 86, 94]],

  // Blues
  ['Pale Blue', [190, 226, 255]],
  ['Light Blue', [124, 178, 255]],
  ['Sky Blue', [72, 168, 255]],
  ['Blue', [42, 118, 255]],
  ['Royal Blue', [44, 78, 220]],
  ['Dark Blue', [24, 52, 156]],
  ['Navy Blue', [18, 30, 96]],
  ['Slate Blue', [92, 122, 178]],
  ['Periwinkle', [152, 142, 248]],

  // Indigos, Purples & Lavenders
  ['Indigo', [84, 64, 224]],
  ['Violet', [138, 44, 240]],
  ['Purple', [155, 86, 228]],
  ['Soft Purple', [162, 112, 168]],
  ['Lavender', [202, 164, 252]],
  ['Light Purple', [186, 138, 244]],
  ['Dark Purple', [88, 34, 140]],
  ['Plum', [118, 46, 108]],

  // Magentas, Pinks & Roses
  ['Magenta', [236, 42, 186]],
  ['Hot Pink', [255, 62, 152]],
  ['Pink', [255, 124, 162]],
  ['Warm Pink', [255, 130, 142]],
  ['Light Pink', [255, 188, 214]],
  ['Pale Pink', [255, 218, 232]],
  ['Rose', [214, 78, 126]],
  ['Dark Pink', [176, 36, 96]],
];

const CHROMATIC_OKLAB: ReadonlyArray<{ name: string; lab: [number, number, number] }> =
  CHROMATIC_PALETTE.map(([name, rgb]) => ({
    name:
      name === 'Bright Red'
        ? 'Red'
        : name === 'Warm Pink'
          ? 'Pink'
          : name === 'Chartreuse Green'
            ? 'Yellow Green'
            : name,
    lab: rgbToOklab(rgb),
  }));

export function nearestColourName(rgb: RgbTuple): string {
  const c: RgbTuple = [clamp255(rgb[0]), clamp255(rgb[1]), clamp255(rgb[2])];
  const maxC = Math.max(c[0], c[1], c[2]);
  const minC = Math.min(c[0], c[1], c[2]);
  const spread = maxC - minC;
  const [L, a, b] = rgbToOklab(c);
  const chroma = Math.hypot(a, b);

  // Strict achromatic gate: ONLY truly neutral or near-pitch-black/pure-white colours
  // can be named Black, Dark Grey, Grey, Light Grey, or White.
  const isNearPitchBlack = maxC <= 22;
  const isCharcoalBlack = maxC <= 66 && chroma < 0.036 && spread <= 20;
  const isPureNeutral = chroma < 0.024 && spread <= 26;
  const isWarmCreamWhite = L >= 0.955 && chroma < 0.028 && spread <= 30;

  if (isNearPitchBlack || isCharcoalBlack) return 'Black';
  if (isWarmCreamWhite) return 'White';
  if (isPureNeutral) {
    if (L < 0.30) return 'Black';
    if (L < 0.50) return 'Dark Grey';
    if (L < 0.76) return 'Grey';
    if (L < 0.935) return 'Light Grey';
    return 'White';
  }

  // Perceptual match in OKLab space with extra weight on hue/chroma (a, b)
  // so light/dark shades always stay true to their hue family.
  let best = 'Colour';
  let bestDist = Infinity;
  for (const entry of CHROMATIC_OKLAB) {
    const dL = L - entry.lab[0];
    const da = a - entry.lab[1];
    const db = b - entry.lab[2];
    const d = dL * dL + 1.55 * (da * da + db * db);
    if (d < bestDist) {
      bestDist = d;
      best = entry.name;
    }
  }
  return best;
}

const RYB_CORNERS: Record<string, RgbTuple> = {
  '000': [255, 246, 229],
  '100': [255, 42, 54],
  '010': [255, 218, 0],
  '001': [42, 114, 255],
  '110': [255, 138, 0],
  '101': [155, 76, 232],
  '011': [46, 204, 64],
  '111': [108, 66, 38],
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

/** 16 lush painterly pigments (4×4 artist palette) */
export const PAINTS: readonly PaintPigment[] = [
  { name: 'Red', hex: '#FF2D2D', ryb: [1, 0, 0], white: 0, black: 0 },
  { name: 'Coral', hex: '#FF6B6B', ryb: [1, 0.25, 0], white: 0.26, black: 0 },
  { name: 'Orange', hex: '#FF8A00', ryb: [1, 1, 0], white: 0, black: 0 },
  { name: 'Yellow', hex: '#FFD500', ryb: [0, 1, 0], white: 0, black: 0 },
  { name: 'Lime Green', hex: '#78E620', ryb: [0, 1, 0.52], white: 0, black: 0 },
  { name: 'Green', hex: '#2ECC40', ryb: [0, 1, 1], white: 0, black: 0 },
  { name: 'Teal', hex: '#14B8A6', ryb: [0, 0.56, 1], white: 0.06, black: 0.08 },
  { name: 'Sky Blue', hex: '#4EA8FF', ryb: [0, 0.14, 1], white: 0.26, black: 0 },
  { name: 'Blue', hex: '#2D6BFF', ryb: [0, 0, 1], white: 0, black: 0 },
  { name: 'Indigo', hex: '#4F46E5', ryb: [0.42, 0, 1], white: 0, black: 0.18 },
  { name: 'Purple', hex: '#9B5DE5', ryb: [1, 0, 1], white: 0, black: 0 },
  { name: 'Magenta', hex: '#EC2ABA', ryb: [1, 0, 0.56], white: 0.08, black: 0 },
  { name: 'Pink', hex: '#FF80B2', ryb: [1, 0, 0.22], white: 0.45, black: 0 },
  { name: 'Brown', hex: '#965F32', ryb: [0.72, 0.55, 0.34], white: 0, black: 0.28 },
  { name: 'White', hex: '#FFF6E5', ryb: [0, 0, 0], white: 1, black: 0 },
  { name: 'Black', hex: '#2C2938', ryb: [0, 0, 0], white: 0, black: 1 },
];

export function mixPaints(list: readonly PaintPigment[]): RgbTuple | null {
  if (!list.length) return null;
  if (list.length === 1) return hexToRgb(list[0].hex);

  let r = 0, y = 0, b = 0, w = 0, k = 0;
  for (const p of list) {
    r += p.ryb[0]; y += p.ryb[1]; b += p.ryb[2]; w += p.white; k += p.black;
  }
  const n = list.length;
  r /= n; y /= n; b /= n; w /= n; k /= n;

  const mx = Math.max(r, y, b);
  if (mx > 0) {
    r /= mx; y /= mx; b /= mx;
  }

  let rgb = rybToRgb(r, y, b);
  if (Math.min(r, y, b) > 0.18) {
    const mud = Math.min(1, (Math.min(r, y, b) - 0.12) * 1.15);
    const brown: RgbTuple = [144, 88, 48];
    rgb = [
      rgb[0] * (1 - mud * 0.55) + brown[0] * (mud * 0.55),
      rgb[1] * (1 - mud * 0.55) + brown[1] * (mud * 0.55),
      rgb[2] * (1 - mud * 0.55) + brown[2] * (mud * 0.55),
    ];
  }

  // Tint with white (pure white lightens smoothly without washing into grey)
  if (w > 0) {
    const t = Math.min(0.82, w * 0.78);
    rgb = [
      rgb[0] + (255 - rgb[0]) * t,
      rgb[1] + (255 - rgb[1]) * t,
      rgb[2] + (255 - rgb[2]) * t,
    ];
  }
  // Shade with black (deepens richness while keeping hue vivid unless pure neutral)
  if (k > 0) {
    const t = Math.min(0.84, k * 0.78);
    rgb = [rgb[0] * (1 - t), rgb[1] * (1 - t), rgb[2] * (1 - t)];
  }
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

/** 24 Crayola-style Draw & Colour swatches (2 clean rows of 12 on tablet, swipe strip on phone) */
export const DRAW_PALETTE: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: '#FF2D2D', name: 'Red' },
  { hex: '#8C141A', name: 'Dark Red' },
  { hex: '#FF6B6B', name: 'Coral' },
  { hex: '#FF8A00', name: 'Orange' },
  { hex: '#FFC69C', name: 'Peach' },
  { hex: '#FFC424', name: 'Gold' },
  { hex: '#FFDE00', name: 'Yellow' },
  { hex: '#78E620', name: 'Lime Green' },
  { hex: '#2ECC40', name: 'Green' },
  { hex: '#208034', name: 'Forest Green' },
  { hex: '#5EDCC6', name: 'Mint' },
  { hex: '#10888C', name: 'Teal' },
  { hex: '#00D4F0', name: 'Cyan' },
  { hex: '#48A8FF', name: 'Sky Blue' },
  { hex: '#2A76FF', name: 'Blue' },
  { hex: '#121E60', name: 'Navy Blue' },
  { hex: '#9B56E4', name: 'Purple' },
  { hex: '#CAA4FC', name: 'Lavender' },
  { hex: '#EC2ABA', name: 'Magenta' },
  { hex: '#FF80B2', name: 'Pink' },
  { hex: '#8C562E', name: 'Brown' },
  { hex: '#D6B082', name: 'Tan' },
  { hex: '#FFF6E5', name: 'White' },
  { hex: '#2C2938', name: 'Black' },
];

/** 16 vibrant RGB Light Lab quick-tap presets (2 clean rows of 8) */
export const RGB_PRESETS: readonly RgbTuple[] = [
  [255, 45, 45], [255, 138, 0], [255, 196, 36], [255, 222, 0],
  [120, 230, 32], [46, 204, 64], [94, 220, 198], [0, 212, 240],
  [72, 168, 255], [42, 118, 255], [78, 42, 206], [155, 86, 228],
  [236, 42, 186], [255, 128, 178], [255, 246, 229], [44, 41, 56],
];

/** 20 diverse RGB Copy-Me targets covering primaries, secondaries, pastels & jewel tones */
export const RGB_TARGETS: readonly RgbTuple[] = [
  [255, 45, 45], [255, 107, 107], [255, 138, 0], [255, 198, 156],
  [255, 222, 0], [120, 230, 32], [46, 204, 64], [152, 236, 148],
  [32, 128, 52], [94, 220, 198], [0, 212, 240], [16, 136, 140],
  [72, 168, 255], [42, 118, 255], [78, 42, 206], [155, 86, 228],
  [202, 164, 252], [236, 42, 186], [255, 128, 178], [140, 86, 46],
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
