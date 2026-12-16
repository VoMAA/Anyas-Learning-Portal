import { describe, expect, it } from 'vitest';
import { ASSETS, getPendingFlowAssets } from '../src/data/assets';
import { BOFUR_LINES, POSE_ASSET_MAP, type BofurPose } from '../src/data/bofurVoice';
import {
  DEFAULT_TRACE_WORDS,
  LETTER_STROKES,
  LESSON_ORDER,
  PHONICS_LETTERS,
  PHONICS_WORDS,
} from '../src/data/phonicsData';
import { mixPaints, nearestColourName, PAINTS } from '../src/data/coloursData';
import { evaluateStrokeStats, guideCells } from '../src/worlds/phonics/Tracer';
import { parseHash, formatRoute } from '../src/core/router';
import { sanitizeTraceName } from '../src/core/storage';
import { numberToWords } from '../src/core/utils';

describe('Phonics & Tracing Data', () => {
  it('defines all 26 phonics lessons in LESSON_ORDER', () => {
    expect(LESSON_ORDER).toHaveLength(26);
    const unique = new Set(LESSON_ORDER);
    expect(unique.size).toBe(26);
    for (const ch of LESSON_ORDER) {
      expect(PHONICS_LETTERS[ch]).toBeDefined();
      expect(PHONICS_LETTERS[ch].word.length).toBeGreaterThan(0);
    }
  });

  it('defines authored stroke paths for all 52 A–Z and a–z glyphs', () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    for (const ch of alphabet) {
      const strokes = LETTER_STROKES[ch];
      expect(strokes, `missing LETTER_STROKES for '${ch}'`).toBeDefined();
      expect(strokes.length, `empty strokes for '${ch}'`).toBeGreaterThan(0);
      for (const stroke of strokes) {
        const minPts = ch === 'i' || ch === 'j' ? 1 : 2;
        expect(stroke.length, `stroke too short for '${ch}'`).toBeGreaterThanOrEqual(minPts);
        for (const [x, y] of stroke) {
          expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
          expect(x).toBeGreaterThanOrEqual(-5);
          expect(x).toBeLessThanOrEqual(105);
          expect(y).toBeGreaterThanOrEqual(-5);
          expect(y).toBeLessThanOrEqual(155);
        }
      }
    }
  });

  it('keeps privacy-safe default trace words with valid glyphs', () => {
    expect(DEFAULT_TRACE_WORDS).toEqual(['Bofur', 'Mom', 'Dad', 'Star']);
    for (const word of DEFAULT_TRACE_WORDS) {
      for (const ch of word) {
        expect(LETTER_STROKES[ch], `default word char '${ch}' missing strokes`).toBeDefined();
      }
    }
    expect(PHONICS_WORDS.length).toBeGreaterThanOrEqual(40);
  });

  it('evaluates full stroke coverage as complete and rejects partial traces', () => {
    const strokes = guideCells('A');
    const first = strokes[0];
    const span = { start: 0, count: first.length, gi: 0 };

    // Tracing directly along the full stroke passes
    const fullCovered = new Uint8Array(first.length).fill(1);
    const fullStats = evaluateStrokeStats(span, first, fullCovered);
    expect(fullStats.cov).toBe(1);
    expect(fullStats.maxGap).toBe(0);
    expect(fullStats.done).toBe(true);

    // Tracing only the top third fails coverage & done
    const partialCovered = new Uint8Array(first.length);
    for (let i = 0; i < Math.floor(first.length / 3); i++) partialCovered[i] = 1;
    const partialStats = evaluateStrokeStats(span, first, partialCovered);
    expect(partialStats.cov).toBeLessThan(0.5);
    expect(partialStats.done).toBe(false);

    // Leaving a >3-point gap in the middle rejects completion even with high overall coverage
    const gappedCovered = new Uint8Array(first.length).fill(1);
    const mid = Math.floor(first.length / 2);
    for (let i = mid - 2; i <= mid + 2 && i < first.length; i++) gappedCovered[i] = 0;
    const gapStats = evaluateStrokeStats(span, first, gappedCovered);
    expect(gapStats.maxGap).toBeGreaterThan(3);
    expect(gapStats.done).toBe(false);
  });
});

describe('RYB Paint Mixing (Gossett-Chen)', () => {
  const byName = (name: string) => {
    const p = PAINTS.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!p) throw new Error(`Missing paint ${name}`);
    return p;
  };

  it('mixes primary paints into vivid secondary colours', () => {
    const orange = mixPaints([byName('Red'), byName('Yellow')]);
    expect(orange).not.toBeNull();
    expect(nearestColourName(orange!)).toBe('Orange');

    const green = mixPaints([byName('Blue'), byName('Yellow')]);
    expect(green).not.toBeNull();
    expect(nearestColourName(green!)).toBe('Green');

    const purple = mixPaints([byName('Red'), byName('Blue')]);
    expect(purple).not.toBeNull();
    expect(nearestColourName(purple!)).toBe('Purple');

    const brown = mixPaints([byName('Red'), byName('Yellow'), byName('Blue')]);
    expect(brown).not.toBeNull();
    expect(nearestColourName(brown!)).toBe('Brown');
  });
});

describe('Router, Storage & Utilities', () => {
  it('parses and formats SPA hash routes cleanly', () => {
    expect(parseHash('')).toEqual({ world: 'home', view: 'hub' });
    expect(parseHash('#home')).toEqual({ world: 'home', view: 'hub' });
    expect(parseHash('#phonics/letter/m')).toEqual({ world: 'phonics', view: 'letter', param: 'm' });
    expect(parseHash('#unknown/foo')).toEqual({ world: 'home', view: 'foo', param: undefined });
    expect(formatRoute({ world: 'counting', view: 'hub' })).toBe('#counting');
    expect(formatRoute({ world: 'counting', view: 'hop', param: 'compare' })).toBe('#counting/hop/compare');
  });

  it('sanitizes optional custom trace names safely', () => {
    expect(sanitizeTraceName('  anya! 123 ')).toBe('Anya');
    expect(sanitizeTraceName('bofur-the-super-pup')).toBe('Bofurthesu');
    expect(sanitizeTraceName('12345')).toBe('');
  });

  it('converts numbers 0–20 to friendly words', () => {
    expect(numberToWords(0)).toBe('zero');
    expect(numberToWords(7)).toBe('seven');
    expect(numberToWords(14)).toBe('fourteen');
    expect(numberToWords(20)).toBe('twenty');
  });
});

describe('Asset Registry & Bofur Voice Catalog', () => {
  it('keeps unique paths and valid fallback references in ASSETS', () => {
    const paths = new Set<string>();
    for (const [key, spec] of Object.entries(ASSETS)) {
      expect(spec.id).toBe(key);
      expect(paths.has(spec.path), `duplicate asset path ${spec.path}`).toBe(false);
      paths.add(spec.path);
      if ('fallbackId' in spec && spec.fallbackId) {
        expect(ASSETS[spec.fallbackId as keyof typeof ASSETS]).toBeDefined();
      }
    }
    expect(getPendingFlowAssets().length).toBeGreaterThan(0);
  });

  it('maps every Bofur pose and voice line cleanly', () => {
    const poses: BofurPose[] = ['idle', 'waving', 'happy', 'listening', 'thinking', 'try-again'];
    for (const pose of poses) {
      expect(ASSETS[POSE_ASSET_MAP[pose]]).toBeDefined();
    }
    for (const [id, line] of Object.entries(BOFUR_LINES)) {
      expect(line.id).toBe(id);
      expect(line.text.trim().length).toBeGreaterThan(0);
      expect(line.audioPath).toMatch(/^assets\/audio\/bofur\/.+\.ogg$/);
    }
  });
});
