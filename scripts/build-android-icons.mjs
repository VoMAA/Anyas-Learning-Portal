#!/usr/bin/env node
/**
 * Generates all Android launcher icon densities (adaptive foreground/background +
 * legacy rounded-square & circular fallbacks) and portrait/landscape splash drawables
 * directly into `android/app/src/main/res/` from `store-assets/`.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STORE = path.join(ROOT, 'store-assets');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');

const MIPMAPS = [
  { dir: 'mipmap-mdpi', fg: 108, ic: 48 },
  { dir: 'mipmap-hdpi', fg: 162, ic: 72 },
  { dir: 'mipmap-xhdpi', fg: 216, ic: 96 },
  { dir: 'mipmap-xxhdpi', fg: 324, ic: 144 },
  { dir: 'mipmap-xxxhdpi', fg: 432, ic: 192 },
];

const SPLASHES = [
  { dir: 'drawable', w: 480, h: 320 },
  { dir: 'drawable-land-mdpi', w: 480, h: 320 },
  { dir: 'drawable-land-hdpi', w: 800, h: 480 },
  { dir: 'drawable-land-xhdpi', w: 1280, h: 720 },
  { dir: 'drawable-land-xxhdpi', w: 1600, h: 960 },
  { dir: 'drawable-land-xxxhdpi', w: 1920, h: 1280 },
  { dir: 'drawable-port-mdpi', w: 320, h: 480 },
  { dir: 'drawable-port-hdpi', w: 480, h: 800 },
  { dir: 'drawable-port-xhdpi', w: 720, h: 1280 },
  { dir: 'drawable-port-xxhdpi', w: 960, h: 1600 },
  { dir: 'drawable-port-xxxhdpi', w: 1280, h: 1920 },
];

async function main() {
  const fgSrc = path.join(STORE, 'android-icon-foreground.png');
  const bgSrc = path.join(STORE, 'android-icon-background.png');
  const splashSrc = path.join(STORE, 'android-splash.png');

  // Composite full 1024x1024 adaptive icon & crop center 72/108 visible window for legacy ic_launcher*.png
  const adaptiveFull = await sharp(bgSrc)
    .composite([{ input: fgSrc }])
    .png()
    .toBuffer();

  const legacyWindow = await sharp(adaptiveFull)
    .extract({ left: 171, top: 171, width: 682, height: 682 })
    .png()
    .toBuffer();

  for (const m of MIPMAPS) {
    const outDir = path.join(RES, m.dir);
    await fs.mkdir(outDir, { recursive: true });

    await sharp(fgSrc)
      .resize(m.fg, m.fg, { fit: 'cover' })
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toFile(path.join(outDir, 'ic_launcher_foreground.png'));

    await sharp(bgSrc)
      .resize(m.fg, m.fg, { fit: 'cover' })
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toFile(path.join(outDir, 'ic_launcher_background.png'));

    // Legacy rounded-square icon
    const r = Math.round(m.ic * 0.22);
    const sqMask = Buffer.from(
      `<svg width="${m.ic}" height="${m.ic}"><rect x="0" y="0" width="${m.ic}" height="${m.ic}" rx="${r}" fill="#fff"/></svg>`,
    );
    await sharp(legacyWindow)
      .resize(m.ic, m.ic)
      .ensureAlpha()
      .composite([{ input: sqMask, blend: 'dest-in' }])
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toFile(path.join(outDir, 'ic_launcher.png'));

    // Legacy circular icon
    const cMask = Buffer.from(
      `<svg width="${m.ic}" height="${m.ic}"><circle cx="${m.ic / 2}" cy="${m.ic / 2}" r="${m.ic / 2}" fill="#fff"/></svg>`,
    );
    await sharp(legacyWindow)
      .resize(m.ic, m.ic)
      .ensureAlpha()
      .composite([{ input: cMask, blend: 'dest-in' }])
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toFile(path.join(outDir, 'ic_launcher_round.png'));

    console.log(`  OK  ${m.dir} (adaptive ${m.fg}px, legacy ${m.ic}px)`);
  }

  for (const s of SPLASHES) {
    const outDir = path.join(RES, s.dir);
    await fs.mkdir(outDir, { recursive: true });
    await sharp(splashSrc)
      .resize(s.w, s.h, { fit: 'cover', position: 'centre' })
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toFile(path.join(outDir, 'splash.png'));
    console.log(`  OK  ${s.dir}/splash.png (${s.w}x${s.h})`);
  }

  console.log('\nAll Android adaptive icons, legacy icons, and splash screens wired into android/app/src/main/res/!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
