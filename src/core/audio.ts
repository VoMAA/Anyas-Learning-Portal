/**
 * Persistent Offline Audio & Bofur Voice Engine.
 *
 * - Single shared WebAudio context unlocked once across the entire SPA
 * - Pre-recorded audio hook (`assets/audio/bofur/<id>.ogg`) checked cleanly
 * - Automatic offline TTS fallback: Capacitor native TTS on Android, Web Speech API on Linux/desktop
 * - Global SOUND ON/OFF state persisted via storage
 * - Subscribers notified whenever Bofur speaks (so BofurBuddy updates speech bubble & pose automatically)
 */
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import {
  BOFUR_LINES,
  makeDynamicLine,
  type BofurLine,
  type BofurLineId,
  type BofurPose,
} from '../data/bofurVoice';
import { storage } from './storage';

type SpeechListener = (line: BofurLine) => void;
type MuteListener = (muted: boolean) => void;

const CHIME_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const COLOUR_SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 1046.5];

/**
 * Normalize text for offline Canadian/US TTS:
 * - Pronounce standalone letter Z/z as "zee" (never "zed" under en-CA)
 * - Pronounce "+1", "+10", "+100" as "plus 1", "plus 10", "plus 100"
 */
export function normalizeSpokenText(text: string): string {
  return text
    .replace(/\bLetter\s+z\b/gi, 'Letter zee')
    .replace(/(^|[\s,!.?'"’])z(?=[\s,!.?'"’]|$)/gi, '$1zee')
    .replace(/\+(\d+)/g, 'plus $1');
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private noteIdx = 0;
  private muted = false;
  private lastLine: BofurLine = BOFUR_LINES['home.hello'];
  private speechListeners = new Set<SpeechListener>();
  private muteListeners = new Set<MuteListener>();
  private activeAudio: HTMLAudioElement | null = null;
  private missingClips = new Set<string>();
  private speakSeq = 0;

  constructor() {
    this.muted = storage.getMuted();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    storage.setMuted(muted);
    if (muted) {
      this.stopSpeech();
    }
    this.muteListeners.forEach((fn) => fn(this.muted));
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public onMuteChange(fn: MuteListener): () => void {
    this.muteListeners.add(fn);
    return () => this.muteListeners.delete(fn);
  }

  public onSpeech(fn: SpeechListener): () => void {
    this.speechListeners.add(fn);
    return () => this.speechListeners.delete(fn);
  }

  public getLastLine(): BofurLine {
    return this.lastLine;
  }

  public ensureAudio(): AudioContext | null {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      if (!this.ctx) this.ctx = new Ctx();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public playNote(
    freq: number,
    dur = 0.24,
    delay = 0,
    type: OscillatorType = 'triangle',
    vol = 0.13,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    } catch {
      // Ignore WebAudio playback errors on locked devices
    }
  }

  public happyChime(): void {
    const f = CHIME_SCALE[this.noteIdx % CHIME_SCALE.length];
    this.noteIdx += 1;
    this.playNote(f, 0.2, 0, 'triangle', 0.12);
    this.playNote(f * 1.25, 0.24, 0.06, 'sine', 0.1);
  }

  public celebrateChime(): void {
    this.playNote(523.25, 0.18, 0, 'triangle', 0.13);
    this.playNote(659.25, 0.2, 0.06, 'triangle', 0.13);
    this.playNote(783.99, 0.28, 0.12, 'triangle', 0.14);
    this.playNote(1046.5, 0.34, 0.18, 'sine', 0.14);
  }

  public tryChime(): void {
    // Gentle non-punitive two-note chime (never a harsh buzzer)
    this.playNote(349.23, 0.18, 0, 'sine', 0.1);
    this.playNote(329.63, 0.22, 0.08, 'sine', 0.09);
  }

  public puppyChirp(): void {
    this.playNote(523.25, 0.14, 0, 'triangle', 0.13);
    this.playNote(783.99, 0.22, 0.08, 'sine', 0.13);
  }

  public rocketLaunch(): void {
    this.playNote(392.0, 0.14, 0, 'triangle', 0.12);
    this.playNote(523.25, 0.16, 0.07, 'triangle', 0.12);
    this.playNote(783.99, 0.26, 0.14, 'sine', 0.13);
  }

  public moonChime(): void {
    this.playNote(880.0, 0.24, 0, 'sine', 0.1);
    this.playNote(1046.5, 0.34, 0.09, 'sine', 0.11);
  }

  public birdChirp(): void {
    this.playNote(1568, 0.1, 0, 'sine', 0.09);
    this.playNote(2093, 0.12, 0.09, 'sine', 0.09);
    this.playNote(1568, 0.1, 0.2, 'sine', 0.09);
  }

  public colourNote(idx: number): void {
    const f = COLOUR_SCALE[((idx % COLOUR_SCALE.length) + COLOUR_SCALE.length) % COLOUR_SCALE.length];
    this.playNote(f, 0.32, 0, 'triangle', 0.13);
    this.playNote(f * 2, 0.18, 0.05, 'sine', 0.08);
  }

  public stopSpeech(): void {
    this.speakSeq += 1;
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeAudio = null;
    }
    if (Capacitor.isNativePlatform()) {
      void TextToSpeech.stop().catch(() => {});
    }
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }

  public sayId(id: BofurLineId, opts?: { silentBubbleOnly?: boolean }): void {
    this.sayLine(BOFUR_LINES[id], opts);
  }

  public sayText(
    text: string,
    pose: BofurPose = 'idle',
    opts?: { id?: string; spoken?: string; silentBubbleOnly?: boolean },
  ): void {
    this.sayLine(makeDynamicLine(opts?.id ?? 'dynamic', text, pose, opts?.spoken), opts);
  }

  public gentleTry(text: string, spoken?: string): void {
    this.tryChime();
    this.sayText(text, 'try-again', { id: 'gentle-try', spoken });
  }

  public repeatLast(): void {
    this.sayLine(this.lastLine);
  }

  public sayLine(line: BofurLine, opts?: { silentBubbleOnly?: boolean }): void {
    this.lastLine = line;
    this.speechListeners.forEach((fn) => fn(line));
    if (this.muted || opts?.silentBubbleOnly) return;

    const seq = ++this.speakSeq;
    const spokenText = (line.spoken ?? line.text)
      .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!spokenText) return;

    // 1. Try pre-recorded Bofur clip only when flagged ready in bofurVoice.ts
    if (line.audioReady && line.audioPath && !this.missingClips.has(line.audioPath)) {
      this.tryPlayClip(line.audioPath, seq).then((played) => {
        if (!played && seq === this.speakSeq && !this.muted) {
          this.speakTTS(spokenText);
        }
      });
      return;
    }

    // 2. Fallback to offline TTS (Android native or browser Web Speech)
    this.speakTTS(spokenText);
  }

  private tryPlayClip(path: string, seq: number): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        const audio = new Audio(path);
        let settled = false;
        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          if (!ok) this.missingClips.add(path);
          resolve(ok);
        };
        audio.addEventListener('canplaythrough', () => {
          if (seq !== this.speakSeq || this.muted) {
            finish(true);
            return;
          }
          this.activeAudio = audio;
          audio.play().then(() => finish(true)).catch(() => finish(false));
        }, { once: true });
        audio.addEventListener('error', () => finish(false), { once: true });
        audio.load();
      } catch {
        this.missingClips.add(path);
        resolve(false);
      }
    });
  }

  private getSpeechRate(): number {
    return storage.getVoiceSpeed() === 'normal' ? 1.0 : 0.9;
  }

  private speakTTS(rawText: string): void {
    const text = normalizeSpokenText(rawText);
    const rate = this.getSpeechRate();

    if (Capacitor.isNativePlatform()) {
      void TextToSpeech.stop()
        .catch(() => {})
        .finally(() => {
          void TextToSpeech.speak({
            text,
            lang: 'en-CA',
            rate,
            pitch: 1.12,
            volume: 1.0,
            category: 'ambient',
          }).catch(() => {
            void TextToSpeech.speak({
              text,
              lang: 'en-US',
              rate,
              pitch: 1.12,
              volume: 1.0,
              category: 'ambient',
            }).catch(() => {});
          });
        });
      return;
    }

    try {
      if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices?.() ?? [];
      const caVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en-ca'));
      const usVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en-us'));
      if (caVoice) {
        u.voice = caVoice;
        u.lang = caVoice.lang;
      } else if (usVoice) {
        u.voice = usVoice;
        u.lang = usVoice.lang;
      } else {
        u.lang = 'en-CA';
      }
      u.rate = rate;
      u.pitch = 1.12;
      window.speechSynthesis.speak(u);
    } catch {
      // Speech synthesis unavailable; speech bubble remains visible
    }
  }
}

export const audio = new AudioEngine();
