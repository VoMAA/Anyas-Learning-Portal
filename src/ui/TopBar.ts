/**
 * Unified Top Navigation Bar + Child-Safe Parental Gate.
 *
 * - Top-left: `← HOME` (--coral) on World Hubs, `← [WORLD]` (--sunny) in activities
 * - Top-right: Global `SOUND ON/OFF` toggle + Parental-Gated `GROWN-UPS` pill
 */
import { audio } from '../core/audio';
import { burstElement, popElement } from '../core/feedback';
import { router, type WorldId } from '../core/router';
import { randInt, shuffle } from '../core/utils';

export interface TopBarOptions {
  world: WorldId;
  backLabel?: string;
  backColor?: 'coral' | 'sunny';
  onBack?: () => void;
  hideBack?: boolean;
  hideGrownups?: boolean;
  signal: AbortSignal;
}

export function openParentalGate(onPass: () => void): void {
  const existing = document.getElementById('parental-gate');
  if (existing) existing.remove();

  const a = randInt(3, 9);
  const b = randInt(3, 8);
  const answer = a + b;
  const wrong1 = answer + randInt(1, 3);
  const wrong2 = Math.max(2, answer - randInt(1, 3));
  const choices = shuffle([answer, wrong1, wrong2]);

  const backdrop = document.createElement('div');
  backdrop.id = 'parental-gate';
  backdrop.className = 'gate-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Grown-ups check');

  const box = document.createElement('div');
  box.className = 'space-panel gate-dialog';

  const title = document.createElement('h2');
  title.className = 'gate-title';
  title.textContent = 'GROWN-UPS CHECK';

  const prompt = document.createElement('p');
  prompt.className = 'gate-prompt';
  prompt.textContent = `What is ${a} + ${b}?`;

  const row = document.createElement('div');
  row.className = 'gate-choices';

  choices.forEach((n) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toy-pill toy-pill--sunny';
    btn.textContent = String(n);
    btn.addEventListener('click', () => {
      popElement(btn);
      if (n === answer) {
        audio.happyChime();
        backdrop.remove();
        onPass();
      } else {
        audio.tryChime();
        backdrop.remove();
      }
    });
    row.appendChild(btn);
  });

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'toy-pill toy-pill--coral toy-pill--sm';
  cancel.textContent = 'BACK TO PLAY';
  cancel.addEventListener('click', () => {
    audio.happyChime();
    backdrop.remove();
  });

  box.append(title, prompt, row, cancel);
  backdrop.appendChild(box);
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) backdrop.remove();
  });
  document.body.appendChild(backdrop);
}

export function createTopBar(opts: TopBarOptions): HTMLElement {
  const bar = document.createElement('header');
  bar.className = `top-bar${opts.world === 'home' ? ' top-bar--home' : ''}`;

  const left = document.createElement('div');
  left.className = 'top-bar-left';

  if (!opts.hideBack) {
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    const color = opts.backColor ?? 'coral';
    backBtn.className = `toy-pill toy-pill--${color} top-back-btn`;
    backBtn.setAttribute('aria-label', opts.backLabel ?? 'Back to Home');
    backBtn.innerHTML = `<span aria-hidden="true">&#8592;</span><span>${opts.backLabel ?? 'HOME'}</span>`;
    backBtn.addEventListener(
      'click',
      () => {
        audio.ensureAudio();
        popElement(backBtn);
        burstElement(backBtn, 8);
        audio.happyChime();
        if (opts.onBack) opts.onBack();
        else router.goUp();
      },
      { signal: opts.signal },
    );
    left.appendChild(backBtn);
  }

  const right = document.createElement('div');
  right.className = 'top-bar-right';

  // Global SOUND ON / OFF toggle
  const soundBtn = document.createElement('button');
  soundBtn.type = 'button';
  const syncSound = (muted: boolean) => {
    soundBtn.className = `toy-pill ${muted ? 'toy-pill--navy' : 'toy-pill--sunny'} top-utility-btn`;
    soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    soundBtn.textContent = muted ? '🔇 OFF' : '🔊 ON';
  };
  syncSound(audio.isMuted());
  soundBtn.addEventListener(
    'click',
    () => {
      popElement(soundBtn);
      const nowMuted = audio.toggleMute();
      syncSound(nowMuted);
      if (!nowMuted) {
        audio.ensureAudio();
        audio.happyChime();
        audio.sayId('audio.on');
      } else {
        audio.sayId('audio.off', { silentBubbleOnly: true });
      }
    },
    { signal: opts.signal },
  );
  const unsubMute = audio.onMuteChange(syncSound);
  opts.signal.addEventListener('abort', unsubMute);
  right.appendChild(soundBtn);

  // Parental-gated GROWN-UPS button
  if (!opts.hideGrownups) {
    const guBtn = document.createElement('button');
    guBtn.type = 'button';
    guBtn.className = 'toy-pill toy-pill--grape top-utility-btn';
    guBtn.textContent = 'GROWN-UPS';
    guBtn.setAttribute('aria-label', 'Grown-ups progress and settings');
    guBtn.addEventListener(
      'click',
      () => {
        audio.ensureAudio();
        popElement(guBtn);
        audio.happyChime();
        openParentalGate(() => router.go('grownups'));
      },
      { signal: opts.signal },
    );
    right.appendChild(guBtn);
  }

  bar.append(left, right);
  return bar;
}
