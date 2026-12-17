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
function isChromaKey(r, g, b, keyColor, strict = false) {
  if (keyColor === 'magenta') {
    const minRB = r < b ? r : b;
    const mDom = minRB - g;
    if (strict) {
      return minRB >= 185 && mDom >= 115 && g <= 65;
    }
    return minRB >= 115 && mDom >= 48 && g <= 115;
  }
  const maxRB = r > b ? r : b;
  const gDom = g - maxRB;
  if (strict) {
    return g >= 175 && gDom >= 85 && r <= 120 && b <= 120;
  }
  return g >= 95 && gDom >= 32;
}

export async function chromaCutout(inputPath, outputPath, keyColor = 'green', { stripWhite = false } = {}) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const total = width * height;
  const rgba = new Uint8ClampedArray(data);
  const bg = new Uint8Array(total); // 1 = chroma bg, 2 = stripped white sticker border
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx) => {
    if (bg[idx]) return;
    const p = idx * 4;
    if (isChromaKey(rgba[p], rgba[p + 1], rgba[p + 2], keyColor, false)) {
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

  // Also seed interior enclosed pure-chroma holes (e.g., arm gaps or inside letters/loops)
  for (let i = 0; i < total; i++) {
    if (bg[i]) continue;
    const p = i * 4;
    if (isChromaKey(rgba[p], rgba[p + 1], rgba[p + 2], keyColor, true)) {
      bg[i] = 1;
      queue[tail++] = i;
    }
  }

  // Flood-fill connected background regions
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) trySeed(idx - 1);
    if (x < width - 1) trySeed(idx + 1);
    if (y > 0) trySeed(idx - width);
    if (y < height - 1) trySeed(idx + width);
  }

  // Optional exterior white die-cut border removal (floods ONLY exterior near-white touching bg)
  if (stripWhite) {
    const isOuterWhite = (r, g, b, allowChromaEdge) => {
      const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
      if (minC >= 205 && maxC - minC <= 38) return true;
      // Bridge the 1-2px blended green-white fringe between chroma-green and white die-cut ring
      if (allowChromaEdge && keyColor === 'green' && r >= 155 && b >= 155 && g >= 210) return true;
      if (allowChromaEdge && keyColor === 'magenta' && r >= 210 && b >= 210 && g >= 155) return true;
      return false;
    };

    let wHead = 0;
    let wTail = 0;
    const trySeedWhite = (idx, allowChromaEdge) => {
      if (bg[idx]) return;
      const p = idx * 4;
      if (isOuterWhite(rgba[p], rgba[p + 1], rgba[p + 2], allowChromaEdge)) {
        bg[idx] = 2;
        queue[wTail++] = idx;
      }
    };

    for (let i = 0; i < total; i++) {
      if (bg[i] !== 1) continue;
      const x = i % width;
      const y = (i - x) / width;
      if (x > 0) trySeedWhite(i - 1, true);
      if (x < width - 1) trySeedWhite(i + 1, true);
      if (y > 0) trySeedWhite(i - width, true);
      if (y < height - 1) trySeedWhite(i + width, true);
    }

    while (wHead < wTail) {
      const idx = queue[wHead++];
      const x = idx % width;
      const y = (idx - x) / width;
      if (x > 0) trySeedWhite(idx - 1, false);
      if (x < width - 1) trySeedWhite(idx + 1, false);
      if (y > 0) trySeedWhite(idx - width, false);
      if (y < height - 1) trySeedWhite(idx + width, false);
    }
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

  // Edge alpha recovery + chroma/white despill ONLY within 3px of transparent exterior
  for (let i = 0; i < total; i++) {
    const d = dist[i];
    if (d === 0 || d > 3) continue;
    const p = i * 4;
    const r = rgba[p];
    const g = rgba[p + 1];
    const b = rgba[p + 2];

    if (stripWhite) {
      const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
      const lum = (r + g + b) / 3;
      // Neutral light gray/white anti-alias pixel bordering the stripped white ring
      if (maxC - minC <= 34 && lum >= 95) {
        if (d === 1) {
          const t = Math.min(1, (lum - 70) / 145);
          const alpha = Math.round(255 * Math.max(0, 1 - t * 1.15));
          rgba[p + 3] = alpha;
          if (alpha > 0) {
            rgba[p] = 20;
            rgba[p + 1] = 27;
            rgba[p + 2] = 61;
          }
        } else if (d === 2 && lum >= 135) {
          const t = Math.min(1, (lum - 120) / 110);
          rgba[p + 3] = Math.round(255 * Math.max(0.35, 1 - t * 0.7));
          rgba[p] = 20;
          rgba[p + 1] = 27;
          rgba[p + 2] = 61;
        }
        continue;
      }
    }

    if (keyColor === 'magenta') {
      const minRB = r < b ? r : b;
      const excessM = minRB - g;
      if (excessM > 6) {
        if (d === 1) {
          const t = Math.min(1, excessM / 78);
          const alpha = Math.round(255 * Math.max(0, 1 - t * 1.15));
          rgba[p + 3] = alpha;
          if (g < 85 && alpha > 0) {
            rgba[p] = Math.min(r, 28);
            rgba[p + 1] = Math.min(g, 34);
            rgba[p + 2] = Math.min(b, 68);
          }
        } else if (d === 2 && excessM > 18) {
          const t = Math.min(1, (excessM - 12) / 95);
          rgba[p + 3] = Math.round(255 * Math.max(0.25, 1 - t * 0.75));
          rgba[p] = Math.max(0, r - Math.round(excessM * 0.45));
          rgba[p + 2] = Math.max(0, b - Math.round(excessM * 0.35));
        }
      }
      continue;
    }

    const maxRB = r > b ? r : b;
    const excessG = g - maxRB;

    if (excessG > 4) {
      rgba[p + 1] = Math.min(g, maxRB);

      if (d === 1) {
        const t = Math.min(1, excessG / 68);
        const alpha = Math.round(255 * Math.max(0, 1 - t * 1.15));
        rgba[p + 3] = alpha;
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
  const args = process.argv.slice(2);
  const keyColor = args.includes('--magenta') ? 'magenta' : 'green';
  const stripWhite = args.includes('--strip-white');
  const positional = args.filter((a) => !a.startsWith('--'));
  const [inp, out] = positional;
  if (!inp || !out) {
    console.error('Usage: node scripts/chroma-cutout.mjs <input> <output.png> [--magenta] [--strip-white]');
    process.exit(1);
  }
  chromaCutout(inp, out, keyColor, { stripWhite }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
