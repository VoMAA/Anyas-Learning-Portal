#!/usr/bin/env node
/**
 * Precision Chroma-Key Cutout + Dark-Navy Edge De-Fringe Tool.
 *
 * Designed specifically for stickers generated on a flat solid chroma-key green (#00FF00)
 * backdrop with chunky dark space-navy (#141B3D) outer outlines:
 *   1. Exterior BFS flood-fill removes all connected chroma-green background pixels
 *      (and enclosed pure-green holes like arm-loop gaps) without ever touching white suits
 *      or mint-teal accents inside the outline.
 *   2. 3-pixel boundary de-fringe computes clean anti-aliased alpha for JPEG-blended
 *      edge pixels and despills green back toward dark space-navy (#141B3D) so stickers
 *      sit with zero halo on deep-space backdrops.
 *
 * Usage:
 *   node scripts/chroma-cutout.mjs <input-image> <output.png>
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

/**
 * Determine whether pixel (r,g,b) is clearly part of the solid chroma-key green screen.
 * Safe against mint-teal (#4ECDC4 -> R:78, G:205, B:196 -> G-B = 9) because
 * chroma-key green has huge G dominance over BOTH R and B.
 */
function isChromaGreen(r, g, b, strict = false) {
  const maxRB = r > b ? r : b;
  const gDom = g - maxRB;
  if (strict) {
    return g >= 165 && gDom >= 75 && r <= 140 && b <= 140;
  }
  // Slightly looser for flood-filled connected exterior & anti-aliased fringes
  return g >= 95 && gDom >= 32;
}

export async function chromaCutout(inputPath, outputPath) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const total = width * height;
  const rgba = new Uint8ClampedArray(data);
  const bg = new Uint8Array(total); // 1 = background transparent
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx) => {
    if (bg[idx]) return;
    const p = idx * 4;
    if (isChromaGreen(rgba[p], rgba[p + 1], rgba[p + 2], false)) {
      bg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed all 4 border edges
  for (let x = 0; x < width; x++) {
    trySeed(x);
    trySeed((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    trySeed(y * width);
    trySeed(y * width + (width - 1));
  }

  // Also seed interior enclosed pure-green holes (e.g., gap between arm & torso or inside letter 'O'/'A')
  for (let i = 0; i < total; i++) {
    if (bg[i]) continue;
    const p = i * 4;
    if (isChromaGreen(rgba[p], rgba[p + 1], rgba[p + 2], true)) {
      bg[i] = 1;
      queue[tail++] = i;
    }
  }

  // Flood-fill connected green regions
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) trySeed(idx - 1);
    if (x < width - 1) trySeed(idx + 1);
    if (y > 0) trySeed(idx - width);
    if (y < height - 1) trySeed(idx + width);
  }

  // Zero alpha on background pixels
  for (let i = 0; i < total; i++) {
    if (bg[i]) {
      const p = i * 4;
      rgba[p] = 0;
      rgba[p + 1] = 0;
      rgba[p + 2] = 0;
      rgba[p + 3] = 0;
    }
  }

  // Compute distance (1..3 px) from transparent background for precise edge de-fringing
  const dist = new Uint8Array(total);
  dist.fill(255);
  let fHead = 0;
  let fTail = 0;
  for (let i = 0; i < total; i++) {
    if (bg[i]) {
      dist[i] = 0;
      queue[fTail++] = i;
    }
  }
  while (fHead < fTail) {
    const idx = queue[fHead++];
    const d = dist[idx];
    if (d >= 3) continue;
    const x = idx % width;
    const y = (idx - x) / width;
    const nd = d + 1;
    const visit = (n) => {
      if (dist[n] > nd) {
        dist[n] = nd;
        queue[fTail++] = n;
      }
    };
    if (x > 0) visit(idx - 1);
    if (x < width - 1) visit(idx + 1);
    if (y > 0) visit(idx - width);
    if (y < height - 1) visit(idx + width);
  }

  // Edge alpha recovery + green despill ONLY within 3px of transparent exterior
  for (let i = 0; i < total; i++) {
    const d = dist[i];
    if (d === 0 || d > 3) continue;
    const p = i * 4;
    const r = rgba[p];
    const g = rgba[p + 1];
    const b = rgba[p + 2];
    const maxRB = r > b ? r : b;
    const excessG = g - maxRB;

    if (excessG > 4) {
      // Despill green back to clean neutral/dark-navy contour tone
      rgba[p + 1] = Math.min(g, maxRB);

      // Soften alpha on 1-2px outer anti-aliased fringe where JPEG blended green & navy
      if (d === 1) {
        const t = Math.min(1, excessG / 68);
        const alpha = Math.round(255 * Math.max(0, 1 - t * 1.15));
        rgba[p + 3] = alpha;
        // Nudge dark fringe pixel cleanly toward #141B3D navy outline
        if (maxRB < 90 && alpha > 0) {
          rgba[p] = Math.min(r, 24);
          rgba[p + 1] = Math.min(rgba[p + 1], 32);
          rgba[p + 2] = Math.max(b, Math.min(68, b + 12));
        }
      } else if (d === 2 && excessG > 14) {
        const t = Math.min(1, (excessG - 10) / 85);
        rgba[p + 3] = Math.round(255 * Math.max(0.25, 1 - t * 0.75));
      }
    }
  }

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await sharp(Buffer.from(rgba.buffer), { raw: { width, height, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(outputPath);
}

// CLI entrypoint
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const [, , inp, out] = process.argv;
  if (!inp || !out) {
    console.error('Usage: node scripts/chroma-cutout.mjs <input> <output.png>');
    process.exit(1);
  }
  chromaCutout(inp, out).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
