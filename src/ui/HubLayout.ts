/**
 * Shared World Hub Renderer — ensures all 6 learning worlds share the exact
 * Home Page design language: floating world planet + radial glow + pill title
 * banner + BofurBuddy + asymmetric floating destinations.
 */
import { audio } from '../core/audio';
import { burstElement, popElement, prefersReducedMotion } from '../core/feedback';
import { getAsset, type AssetAccent, type AssetId } from '../data/assets';
import type { BofurLineId } from '../data/bofurVoice';
import { createArtSlot } from './ArtSlot';
import { createBofurBuddy } from './BofurBuddy';

export interface HubDestination {
  id: string;
  label: string;
  accent: AssetAccent;
  assetId?: AssetId;
  previewSymbol?: string;
  customVisual?: () => HTMLElement;
  onSelect: () => void;
}

export interface WorldHubOptions {
  planetAssetId: AssetId;
  planetGlowRgba: string;
  title: string;
  titleAccent: AssetAccent;
  greetingId: BofurLineId;
  bofurTapId: BofurLineId;
  destinations: HubDestination[];
  gridVariant?: '6' | '5' | '4';
  signal: AbortSignal;
}

export function createWorldHub(opts: WorldHubOptions): HTMLElement {
  const wrap = document.createElement('section');
  wrap.className = 'world-stage';
  wrap.setAttribute('aria-label', `${opts.title} hub`);

  const head = document.createElement('div');
  head.className = 'hub-head';

  const planetBtn = document.createElement('button');
  planetBtn.type = 'button';
  planetBtn.className = 'hub-planet-btn';
  planetBtn.setAttribute('aria-label', `${opts.title} planet`);
  const glow = document.createElement('span');
  glow.className = 'hub-planet-glow';
  glow.style.background = `radial-gradient(circle, ${opts.planetGlowRgba} 0%, transparent 72%)`;
  const planetImg = document.createElement('img');
  planetImg.src = getAsset(opts.planetAssetId).path;
  planetImg.alt = `${opts.title} planet`;
  planetImg.draggable = false;
  planetBtn.append(glow, planetImg);
  planetBtn.addEventListener(
    'click',
    () => {
      audio.ensureAudio();
      popElement(planetBtn);
      burstElement(planetBtn, 12);
      audio.happyChime();
    },
    { signal: opts.signal },
  );

  const banner = document.createElement('h1');
  banner.className = `toy-pill toy-pill--${opts.titleAccent} toy-pill--banner hub-banner`;
  banner.textContent = opts.title;

  const bofur = createBofurBuddy({
    initialText: '',
    initialPose: 'waving',
    onTap: () => audio.sayId(opts.bofurTapId),
    signal: opts.signal,
  });

  head.append(planetBtn, banner, bofur);

  const grid = document.createElement('nav');
  const variant = opts.gridVariant ?? (opts.destinations.length === 4 ? '4' : opts.destinations.length === 5 ? '5' : '6');
  grid.className = `hub-grid${variant === '4' ? ' hub-grid--4' : variant === '5' ? ' hub-grid--5' : ''}`;
  grid.setAttribute('aria-label', `${opts.title} activities`);

  opts.destinations.forEach((d) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hub-dest';
    btn.setAttribute('aria-label', d.label);

    const visual = document.createElement('span');
    visual.className = 'hub-dest-visual';
    visual.setAttribute('aria-hidden', 'true');
    if (d.customVisual) {
      visual.appendChild(d.customVisual());
    } else if (d.assetId) {
      visual.appendChild(createArtSlot({ assetId: d.assetId, previewSymbol: d.previewSymbol }));
    }

    const label = document.createElement('span');
    label.className = `toy-pill toy-pill--${d.accent} hub-dest-banner`;
    label.textContent = d.label;

    btn.append(visual, label);
    btn.addEventListener(
      'click',
      () => {
        audio.ensureAudio();
        popElement(btn);
        burstElement(btn, 12);
        audio.happyChime();
        window.setTimeout(d.onSelect, prefersReducedMotion() ? 60 : 150);
      },
      { signal: opts.signal },
    );
    grid.appendChild(btn);
  });

  wrap.append(head, grid);
  audio.sayId(opts.greetingId);
  return wrap;
}
