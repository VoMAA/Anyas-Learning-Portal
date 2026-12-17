#!/usr/bin/env node
/**
 * Bofur's Learniverse — Automated Flow Asset Ingest & Mobile Optimizer
 *
 * Reads exported images/videos from `flow-inbox/` named `<asset-id>.{png,webp,jpg,jpeg,mp4}`,
 * resizes them to exact mobile-efficient dimensions, checks transparency on cutout stickers,
 * writes optimized WebPs to `public/assets/...` (and PNGs to `store-assets/...` for Google Play),
 * and optionally flips `ready: true` inside `src/data/assets.ts` when `--flip-ready` is passed.
 *
 * Usage:
 *   npm run ingest-assets                 # Optimize & validate any files in flow-inbox/
 *   npm run ingest-assets -- --flip-ready # Also mark ingested in-app assets ready: true
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const INBOX = path.join(ROOT, 'flow-inbox');
const PUBLIC_DIR = path.join(ROOT, 'public');
const STORE_DIR = path.join(ROOT, 'store-assets');
const ASSETS_TS = path.join(ROOT, 'src', 'data', 'assets.ts');

const args = new Set(process.argv.slice(2));
const FLIP_READY = args.has('--flip-ready');
const ALLOW_OPAQUE = args.has('--allow-opaque');

const STORE_SPECS = [
  { id: 'play-store-icon', outFile: 'play-store-icon.png', width: 512, height: 512, transparent: false, format: 'png' },
  { id: 'android-icon-foreground', outFile: 'android-icon-foreground.png', width: 1024, height: 1024, transparent: true, format: 'png', safeZoneRatio: 0.66 },
  { id: 'android-icon-background', outFile: 'android-icon-background.png', width: 1024, height: 1024, transparent: false, format: 'png' },
  { id: 'play-store-feature', outFile: 'play-store-feature-graphic.png', width: 1024, height: 500, transparent: false, format: 'png' },
  { id: 'android-splash', outFile: 'android-splash.png', width: 2732, height: 2732, transparent: false, format: 'png' },
];

/**
 * Parse asset entries cleanly from `src/data/assets.ts` so there is one source of truth.
 */
async function loadAppSpecs() {
  const src = await fs.readFile(ASSETS_TS, 'utf8');
  const specs = [];
  const blockRe = /'([a-z0-9-]+)':\s*\{([\s\S]*?)\},/g;
  let m;
  while ((m = blockRe.exec(src)) !== null) {
    const id = m[1];
    const body = m[2];
    const str = (k) => body.match(new RegExp(`${k}:\\s*'([^']+)'`))?.[1];
    const num = (k) => Number(body.match(new RegExp(`${k}:\\s*(\\d+)`))?.[1] ?? 0);
    const bool = (k) => body.match(new RegExp(`${k}:\\s*(true|false)`))?.[1] === 'true';
    const relPath = str('path');
    if (!relPath) continue;
    specs.push({
      id,
      path: relPath,
      width: num('width'),
      height: num('height'),
      transparent: bool('transparent'),
      ready: bool('ready'),
      isVideo: relPath.endsWith('.mp4'),
    });
  }
  return { specs, rawSource: src };
}

async function listInboxFiles() {
  try {
    const names = await fs.readdir(INBOX);
    const map = new Map();
    for (const name of names) {
      if (name.startsWith('.') || name.toLowerCase() === 'readme.md') continue;
      const ext = path.extname(name).toLowerCase();
      if (!['.png', '.webp', '.jpg', '.jpeg', '.mp4'].includes(ext)) continue;
      const base = path.basename(name, ext).toLowerCase();
      map.set(base, path.join(INBOX, name));
    }
    return map;
  } catch {
    return new Map();
  }
}

async function hasRealTransparency(filePath) {
  const meta = await sharp(filePath).metadata();
  if (!meta.hasAlpha) return false;
  const stats = await sharp(filePath).stats();
  const alphaChannel = stats.channels[3];
  return Boolean(alphaChannel && alphaChannel.min < 250);
}

async function processImage({ inputPath, outputPath, width, height, transparent, format, safeZoneRatio }) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  let pipeline = sharp(inputPath, { failOn: 'none' }).rotate();

  if (transparent) {
    // Trim dead transparent padding first so every sticker sits cleanly centered at uniform scale
    const trimmedBuf = await pipeline.ensureAlpha().trim({ threshold: 8 }).toBuffer();
    const padRatio = safeZoneRatio ?? 0.92;
    const innerW = Math.max(16, Math.round(width * padRatio));
    const innerH = Math.max(16, Math.round(height * padRatio));

    const fittedBuf = await sharp(trimmedBuf)
      .resize(innerW, innerH, { fit: 'inside', withoutEnlargement: false })
      .toBuffer();

    const fittedMeta = await sharp(fittedBuf).metadata();
    const padLeft = Math.max(0, Math.floor((width - (fittedMeta.width ?? innerW)) / 2));
    const padRight = Math.max(0, width - (fittedMeta.width ?? innerW) - padLeft);
    const padTop = Math.max(0, Math.floor((height - (fittedMeta.height ?? innerH)) / 2));
    const padBottom = Math.max(0, height - (fittedMeta.height ?? innerH) - padTop);

    pipeline = sharp(fittedBuf).extend({
      top: padTop,
      bottom: padBottom,
      left: padLeft,
      right: padRight,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
  } else {
    pipeline = pipeline.resize(width, height, { fit: 'cover', position: 'centre' });
  }

  if (format === 'png') {
    await pipeline.png({ compressionLevel: 9, adaptiveFiltering: true }).toFile(outputPath);
  } else {
    await pipeline.webp({ quality: 86, alphaQuality: 92, effort: 5 }).toFile(outputPath);
  }

  const stat = await fs.stat(outputPath);
  return stat.size;
}

function flipReadyInSource(source, readyIds) {
  let updated = source;
  for (const id of readyIds) {
    const entryRe = new RegExp(`('${id}':\\s*\\{[\\s\\S]*?ready:\\s*)false([\\s\\S]*?\\},)`);
    updated = updated.replace(entryRe, '$1true$2');
  }
  return updated;
}

async function main() {
  const { specs, rawSource } = await loadAppSpecs();
  const inbox = await listInboxFiles();

  const ingestedAppIds = [];
  const ingestedStoreIds = [];
  const warnings = [];
  const stillPendingApp = [];
  const stillPendingStore = [];

  console.log(`\nChecking flow-inbox/ (${inbox.size} file(s) staged)...\n`);

  // 1. Process In-App Assets
  for (const spec of specs) {
    if (spec.ready && !inbox.has(spec.id)) continue;

    const staged = inbox.get(spec.id);
    if (!staged) {
      if (!spec.ready) stillPendingApp.push(spec.id);
      continue;
    }

    const outPath = path.join(PUBLIC_DIR, spec.path);

    if (spec.isVideo) {
      if (!staged.endsWith('.mp4')) {
        warnings.push(`${spec.id}: expected .mp4 video file, got ${path.basename(staged)}`);
        continue;
      }
      await fs.mkdir(path.dirname(outPath), { recursive: true });
      await fs.copyFile(staged, outPath);
      const stat = await fs.stat(outPath);
      console.log(`  OK  ${spec.id.padEnd(28)} -> public/${spec.path} (${(stat.size / 1024).toFixed(0)} KB)`);
      ingestedAppIds.push(spec.id);
      continue;
    }

    if (spec.transparent && !ALLOW_OPAQUE) {
      const hasAlpha = await hasRealTransparency(staged);
      if (!hasAlpha) {
        warnings.push(
          `${spec.id}: missing transparent background! Remove background first (e.g. Adobe Express Free Background Remover) and save transparent PNG into flow-inbox/${spec.id}.png`,
        );
        stillPendingApp.push(spec.id);
        continue;
      }
    }

    const bytes = await processImage({
      inputPath: staged,
      outputPath: outPath,
      width: spec.width,
      height: spec.height,
      transparent: spec.transparent,
      format: 'webp',
    });
    console.log(`  OK  ${spec.id.padEnd(28)} -> public/${spec.path} (${spec.width}x${spec.height}, ${(bytes / 1024).toFixed(1)} KB)`);
    ingestedAppIds.push(spec.id);
  }

  // 2. Process Google Play Store & Android Launch Assets
  for (const s of STORE_SPECS) {
    const outPath = path.join(STORE_DIR, s.outFile);
    const staged = inbox.get(s.id);
    if (!staged) {
      try {
        await fs.access(outPath);
      } catch {
        stillPendingStore.push(s.id);
      }
      continue;
    }

    if (s.transparent && !ALLOW_OPAQUE) {
      const hasAlpha = await hasRealTransparency(staged);
      if (!hasAlpha) {
        warnings.push(`${s.id}: missing transparent background! Remove background and re-save as transparent PNG.`);
        stillPendingStore.push(s.id);
        continue;
      }
    }

    const bytes = await processImage({
      inputPath: staged,
      outputPath: outPath,
      width: s.width,
      height: s.height,
      transparent: s.transparent,
      format: 'png',
      safeZoneRatio: s.safeZoneRatio,
    });
    console.log(`  OK  ${s.id.padEnd(28)} -> store-assets/${s.outFile} (${s.width}x${s.height}, ${(bytes / 1024).toFixed(1)} KB)`);
    ingestedStoreIds.push(s.id);
  }

  // 3. Optionally flip ready: true in src/data/assets.ts
  if (FLIP_READY && ingestedAppIds.length > 0) {
    const nextSrc = flipReadyInSource(rawSource, ingestedAppIds);
    await fs.writeFile(ASSETS_TS, nextSrc, 'utf8');
    console.log(`\nUpdated src/data/assets.ts: marked ${ingestedAppIds.length} asset(s) ready: true.`);
  }

  // 4. Warn about any unrecognized filenames in flow-inbox/
  const validIds = new Set([...specs.map((s) => s.id), ...STORE_SPECS.map((s) => s.id)]);
  for (const [base, full] of inbox.entries()) {
    if (!validIds.has(base)) {
      warnings.push(`Unrecognized file in flow-inbox/: ${path.basename(full)} (check exact Asset ID spelling in docs/ASSET_MANIFEST.md)`);
    }
  }

  console.log('\n--- Summary ---');
  console.log(`  In-app ingested now : ${ingestedAppIds.length}`);
  console.log(`  Play Store ingested : ${ingestedStoreIds.length}`);
  console.log(`  In-app still pending: ${stillPendingApp.length}`);
  console.log(`  Play Store pending  : ${stillPendingStore.length}`);

  if (warnings.length > 0) {
    console.log('\nWarnings:');
    for (const w of warnings) console.log(`  ! ${w}`);
  }
  console.log('');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
