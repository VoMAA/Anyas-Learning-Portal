/**
 * Unified Touch-First Drag-and-Drop Engine.
 *
 * Fixes every legacy mobile/tablet touch defect:
 * - Locks to a single active `pointerId` (resting palm / 2nd finger on tablet cannot corrupt drags)
 * - Always cleans up on `pointerup`, `pointercancel`, `lostpointercapture`, AND AbortSignal (view exit)
 * - Uses `setPointerCapture` so fast swipes never lose tracking
 * - Enforces a clean post-drag click-suppression window so tap-to-place fallbacks coexist seamlessly
 */

export interface DropTarget {
  el: HTMLElement;
  pad?: number;
  id?: string;
}

export interface GhostDragOptions {
  /** Element the user presses to begin dragging */
  handle: HTMLElement;
  /** Optional guard returning false to disallow dragging right now */
  canDrag?: () => boolean;
  /** Build the floating ghost element once drag threshold is exceeded */
  createGhost: () => HTMLElement;
  /** Candidate drop targets evaluated on move and drop */
  getDropTargets?: () => DropTarget[];
  /** Movement threshold in px before promoting from tap to drag (default 10) */
  threshold?: number;
  /** CSS class toggled on hovered drop targets (default 'is-over') */
  overClass?: string;
  /** Called during active drag */
  onMove?: (clientX: number, clientY: number, hit: DropTarget | null) => void;
  /** Called on drop (pointerup after drag started) */
  onDrop: (clientX: number, clientY: number, hit: DropTarget | null) => void;
  /** Optional AbortSignal to detach listeners cleanly when a screen unmounts */
  signal?: AbortSignal;
}

let globalSuppressClickUntil = 0;

export function isClickSuppressed(): boolean {
  return Date.now() < globalSuppressClickUntil;
}

export function suppressClicksFor(ms = 260): void {
  globalSuppressClickUntil = Math.max(globalSuppressClickUntil, Date.now() + ms);
}

export function hitTestTargets(
  clientX: number,
  clientY: number,
  targets: DropTarget[],
): DropTarget | null {
  for (const t of targets) {
    const pad = t.pad ?? 16;
    const r = t.el.getBoundingClientRect();
    if (
      clientX >= r.left - pad &&
      clientX <= r.right + pad &&
      clientY >= r.top - pad &&
      clientY <= r.bottom + pad
    ) {
      return t;
    }
  }
  return null;
}

export function attachGhostDrag(opts: GhostDragOptions): () => void {
  const threshold = opts.threshold ?? 10;
  const overClass = opts.overClass ?? 'is-over';
  const controller = new AbortController();
  const signal = opts.signal
    ? AbortSignal.any([controller.signal, opts.signal])
    : controller.signal;

  let activePointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let ghost: HTMLElement | null = null;
  let lastTargets: DropTarget[] = [];

  const clearHighlights = () => {
    for (const t of lastTargets) t.el.classList.remove(overClass);
    lastTargets = [];
  };

  const cleanup = () => {
    clearHighlights();
    if (ghost) {
      ghost.remove();
      ghost = null;
    }
    opts.handle.style.opacity = '';
    activePointerId = null;
  };

  signal.addEventListener('abort', cleanup);

  opts.handle.addEventListener(
    'pointerdown',
    (ev: PointerEvent) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      if (activePointerId !== null) return;
      if (opts.canDrag && !opts.canDrag()) return;

      activePointerId = ev.pointerId;
      startX = ev.clientX;
      startY = ev.clientY;
      try {
        opts.handle.setPointerCapture(ev.pointerId);
      } catch {
        // ignore synthetic events
      }
    },
    { signal },
  );

  opts.handle.addEventListener(
    'pointermove',
    (ev: PointerEvent) => {
      if (ev.pointerId !== activePointerId) return;
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!ghost && dist > threshold) {
        ghost = opts.createGhost();
        ghost.classList.add('drag-ghost');
        document.body.appendChild(ghost);
        opts.handle.style.opacity = '0.35';
      }
      if (!ghost) return;
      ev.preventDefault();
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;

      clearHighlights();
      const targets = opts.getDropTargets ? opts.getDropTargets() : [];
      lastTargets = targets;
      const hit = hitTestTargets(ev.clientX, ev.clientY, targets);
      if (hit) hit.el.classList.add(overClass);
      opts.onMove?.(ev.clientX, ev.clientY, hit);
    },
    { signal },
  );

  const finish = (ev: PointerEvent, cancelled: boolean) => {
    if (ev.pointerId !== activePointerId) return;
    try {
      if (opts.handle.hasPointerCapture(ev.pointerId)) {
        opts.handle.releasePointerCapture(ev.pointerId);
      }
    } catch {
      // ignore
    }
    const wasDragging = ghost !== null;
    const targets = opts.getDropTargets ? opts.getDropTargets() : [];
    const hit = wasDragging && !cancelled ? hitTestTargets(ev.clientX, ev.clientY, targets) : null;
    cleanup();

    if (wasDragging) {
      suppressClicksFor(280);
      if (!cancelled) {
        opts.onDrop(ev.clientX, ev.clientY, hit);
      }
    }
  };

  opts.handle.addEventListener('pointerup', (ev) => finish(ev, false), { signal });
  opts.handle.addEventListener('pointercancel', (ev) => finish(ev, true), { signal });
  opts.handle.addEventListener(
    'lostpointercapture',
    (ev) => {
      if (ev.pointerId === activePointerId && ghost !== null) {
        cleanup();
      }
    },
    { signal },
  );

  return () => controller.abort();
}
