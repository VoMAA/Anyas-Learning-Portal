#!/usr/bin/env node
/**
 * Converts & resizes runtime artwork into lean WebP files inside public/assets/
 * so the Android AAB stays lightweight (~6-10 MB) without losing crispness.
 *
 * Usage:
 *   npm run optimize-assets              (migrates keeper legacy art -> public/assets/)
 *   npm run optimize-assets -- --inbox   (also optimizes PNG/JPG/WebP dropped into assets-inbox/)
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, 'public');

const JOBS = [
  // Space scene background
  { src: 'assets/bg-space-scene.png', dst: 'public/assets/bg/space-scene.webp', maxW: 1920, maxH: 1080, quality: 86 },
  // Home hero toys
  { src: 'assets/Bofur-Astronaut.png', dst: 'public/assets/bofur/astronaut.webp', maxW: 800, maxH: 960, quality: 88, trim: true },
  { src: 'assets/rocket-coral.png', dst: 'public/assets/home/rocket-coral.webp', maxW: 640, maxH: 640, quality: 88, trim: true },
  { src: 'assets/moon-smiling.png', dst: 'public/assets/home/moon-smiling.webp', maxW: 640, maxH: 640, quality: 88, trim: true },
  // 6 Home world planets
  { src: 'assets/planet-phonics-a.png', dst: 'public/assets/planets/phonics.webp', maxW: 720, maxH: 720, quality: 88, trim: true },
  { src: 'assets/planet-counting-3.png', dst: 'public/assets/planets/counting.webp', maxW: 780, maxH: 640, quality: 88, trim: true },
  { src: 'assets/planet-space.png', dst: 'public/assets/planets/space.webp', maxW: 780, maxH: 640, quality: 88, trim: true },
  { src: 'assets/planet-colours.png', dst: 'public/assets/planets/colours.webp', maxW: 780, maxH: 640, quality: 88, trim: true },
  { src: 'assets/planet-shapes.png', dst: 'public/assets/planets/shapes.webp', maxW: 720, maxH: 640, quality: 88, trim: true },
  { src: 'assets/planet-memory.png', dst: 'public/assets/planets/memory.webp', maxW: 780, maxH: 640, quality: 88, trim: true },
  // Phonics paw for WATCH demo
  { src: 'phonics/assets/bofur/paw-sun.png', dst: 'public/assets/phonics/bofur-paw.webp', maxW: 256, maxH: 256, quality: 88 },
  // Shapes city backdrop
  { src: 'shapes/art/city-bg.jpg', dst: 'public/assets/shapes/city-bg.webp', maxW: 1200, maxH: 800, quality: 84 },
];

const SPACE_SPRITES = [
  'sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune',
  'moon', 'asteroid', 'comet', 'constellation', 'rover', 'satellite', 'shooting-star',
];

for (const name of SPACE_SPRITES) {
  JOBS.push({
    src: `space/art/${name}.png`,
    dst: `public/assets/space/${name}.webp`,
    maxW: 512,
    maxH: 512,
    quality: 88,
  });
}

const DIRECT_COPIES = [
  { src: 'phonics/assets/fonts/Baloo2-Bold.woff2', dst: 'public/fonts/Baloo2-Bold.woff2' },
  { src: 'assets/intro-bofur-rocket.mp4', dst: 'public/assets/video/intro-bofur-rocket.mp4' },
];

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function runJob(job) {
  const srcPath = path.join(ROOT, job.src);
  const dstPath = path.join(ROOT, job.dst);
  if (!(await exists(srcPath))) return null;
  await fs.mkdir(path.dirname(dstPath), { recursive: true });
  let pipeline = sharp(srcPath);
  if (job.trim) pipeline = pipeline.trim({ threshold: 4 });
  pipeline = pipeline.resize(job.maxW, job.maxH, { fit: 'inside', withoutEnlargement: true });
  await pipeline.webp({ quality: job.quality, alphaQuality: 92, effort: 5 }).toFile(dstPath);
  const stat = await fs.stat(dstPath);
  return { dst: job.dst, kb: Math.round(stat.size / 1024) };
}

async function optimizeInbox() {
  const inboxDir = path.join(ROOT, 'assets-inbox');
  if (!(await exists(inboxDir))) return;
  async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        await walk(full);
      } else if (/\.(png|jpe?g|webp)$/i.test(ent.name)) {
        const rel = path.relative(inboxDir, full).replace(/\.(png|jpe?g|webp)$/i, '.webp');
        const dst = path.join(PUBLIC, 'assets', rel);
        await fs.mkdir(path.dirname(dst), { recursive: true });
        await sharp(full)
          .resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 88, alphaQuality: 92, effort: 5 })
          .toFile(dst);
        const stat = await fs.stat(dst);
        console.log(`  inbox -> public/assets/${rel} (${Math.round(stat.size / 1024)} KB)`);
      }
    }
  }
  await walk(inboxDir);
}

async function main() {
  let totalKb = 0;
  let count = 0;
  for (const job of JOBS) {
    const res = await runJob(job);
    if (res) {
      totalKb += res.kb;
      count++;
      console.log(`  ${res.dst} (${res.kb} KB)`);
    }
  }
  for (const cp of DIRECT_COPIES) {
    const srcPath = path.join(ROOT, cp.src);
    const dstPath = path.join(ROOT, cp.dst);
    if (await exists(srcPath)) {
      await fs.mkdir(path.dirname(dstPath), { recursive: true });
      await fs.copyFile(srcPath, dstPath);
      const stat = await fs.stat(dstPath);
      const kb = Math.round(stat.size / 1024);
      totalKb += kb;
      console.log(`  ${cp.dst} (${kb} KB copied)`);
    }
  }
  if (process.argv.includes('--inbox')) {
    await optimizeInbox();
  }
  console.log(`\nDone: ${count} WebP assets optimized + runtime files copied (~${(totalKb / 1024).toFixed(2)} MB total).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
