/**
 * Bofur's Learniverse — Unified SPA Entry Point.
 *
 * Mounts shared design tokens/components, twinkle/burst layers, offline audio/storage,
 * Capacitor native status bar polish, and clean per-route AbortController teardown
 * across Home, Grown-Ups, and all 6 learning worlds.
 */
import './ui/styles/tokens.css';
import './ui/styles/balloon-title.css';
import './ui/styles/components.css';

import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

import { audio } from './core/audio';
import { populateTwinkleLayer } from './core/feedback';
import { router, type Route, type WorldId } from './core/router';
import { storage, type LearniverseData, type SkillUpdatePayload } from './core/storage';

import { mountGrownUps } from './ui/GrownUpsView';
import { mountHome } from './worlds/home/HomeView';
import { mountPhonics } from './worlds/phonics/PhonicsWorld';
import { mountCounting } from './worlds/counting/CountingWorld';
import { mountSpace } from './worlds/space/SpaceWorld';
import { mountColours } from './worlds/colours/ColoursWorld';
import { mountShapes } from './worlds/shapes/ShapesWorld';
import { mountMemory } from './worlds/memory/MemoryWorld';

interface BofurLearniverseGlobal {
  getProgress: () => LearniverseData;
  subscribeSkills: (fn: (p: SkillUpdatePayload) => void) => () => void;
  go: (world: WorldId, view?: string, param?: string) => void;
  audio: typeof audio;
}

declare global {
  interface Window {
    BofurLearniverse?: BofurLearniverseGlobal;
  }
}

let activeController: AbortController | null = null;

function mountRoute(root: HTMLElement, route: Route): void {
  // Tear down previous screen's listeners, timers, drag handlers, and speech cleanly
  if (activeController) {
    activeController.abort();
    activeController = null;
  }
  audio.stopSpeech();

  // Remove any stale parental gate overlay if open across a hash change
  document.getElementById('parental-gate')?.remove();

  const controller = new AbortController();
  activeController = controller;
  const { signal } = controller;

  root.innerHTML = '';
  root.dataset.world = route.world;
  root.dataset.view = route.view;

  switch (route.world) {
    case 'home':
      mountHome(root, signal);
      break;
    case 'grownups':
      mountGrownUps(root, signal);
      break;
    case 'phonics':
      mountPhonics(root, route.view, route.param, signal);
      break;
    case 'counting':
      mountCounting(root, route.view, route.param, signal);
      break;
    case 'space':
      mountSpace(root, route.view, route.param, signal);
      break;
    case 'colours':
      mountColours(root, route.view, signal);
      break;
    case 'shapes':
      mountShapes(root, route.view, route.param, signal);
      break;
    case 'memory':
      mountMemory(root, route.view, signal);
      break;
    default:
      mountHome(root, signal);
      break;
  }
}

function configureNativeShell(): void {
  if (!Capacitor.isNativePlatform()) return;
  void StatusBar.setBackgroundColor({ color: '#141B3D' }).catch(() => {});
  void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  void StatusBar.hide().catch(() => {});
}

function unlockAudioOnFirstGesture(): void {
  const unlock = () => {
    audio.ensureAudio();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

function bootstrap(): void {
  const root = document.getElementById('app-root');
  if (!root) return;

  const twinkleLayer = document.getElementById('twinkle-layer');
  if (twinkleLayer) {
    populateTwinkleLayer(twinkleLayer);
  }

  configureNativeShell();
  unlockAudioOnFirstGesture();

  window.BofurLearniverse = {
    getProgress: () => storage.getSnapshot(),
    subscribeSkills: (fn) => storage.subscribeSkills(fn),
    go: (world, view = 'hub', param) => router.go(world, view, param),
    audio,
  };

  router.init();
  router.onChange((route) => mountRoute(root, route));
  mountRoute(root, router.getRoute());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
