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
  el: Element;
  pad?: number;
  id?: string;
}

export interface GhostDragOptions {
  /** Element the user presses to begin dragging */
  handle: HTMLElement | SVGElement;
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
  /** Called during active drag (clientY already accounts for gentle touch lift) */
  onMove?: (clientX: number, clientY: number, hit: DropTarget | null) => void;
  /** Called on drop (pointerup after drag started) */
  onDrop: (clientX: number, clientY: number, hit: DropTarget | null) => void;
  /** Called when an active drag is cancelled or interrupted by the OS */
  onCancel?: () => void;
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

/**
 * Nearest-center hit-test across padded drop targets.
 * Strict inside-rect hits always beat padded edge hits so adjacent slots never steal drops.
 */
export function hitTestTargets(
  clientX: number,
  clientY: number,
  targets: DropTarget[],
  extraPad = 0,
): DropTarget | null {
  let bestStrict: DropTarget | null = null;
  let bestStrictDist2 = Infinity;
  let bestPadded: DropTarget | null = null;
  let bestPaddedDist2 = Infinity;

  for (const t of targets) {
    const pad = (t.pad ?? 16) + extraPad;
    const r = t.el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;

    const cx = (r.left + r.right) / 2;
    const cy = (r.top + r.bottom) / 2;
    const d2 = (clientX - cx) * (clientX - cx) + (clientY - cy) * (clientY - cy);

    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      if (d2 < bestStrictDist2) {
        bestStrictDist2 = d2;
        bestStrict = t;
      }
      continue;
    }

    if (
      clientX >= r.left - pad &&
      clientX <= r.right + pad &&
      clientY >= r.top - pad &&
      clientY <= r.bottom + pad
    ) {
      if (d2 < bestPaddedDist2) {
        bestPaddedDist2 = d2;
        bestPadded = t;
      }
    }
  }
  return bestStrict ?? bestPadded;
}

export function attachGhostDrag(opts: GhostDragOptions): () => void {
  const threshold = opts.threshold ?? 10;
  const overClass = opts.overClass ?? 'is-over';
  const controller = new AbortController();
  const signal = opts.signal
    ? AbortSignal.any([controller.signal, opts.signal])
    : controller.signal;

  let activePointerId: number | null = null;
  let activePointerType = 'mouse';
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

  const liftedPoint = (ev: PointerEvent) => {
    const isTouch = activePointerType === 'touch';
    return {
      visualX: ev.clientX,
      visualY: Math.max(0, ev.clientY - (isTouch ? 24 : 0)),
      hitX: ev.clientX,
      hitY: Math.max(0, ev.clientY - (isTouch ? 12 : 0)),
      extraPad: isTouch ? 8 : 0,
    };
  };

  opts.handle.addEventListener(
    'dragstart',
    (ev: Event) => {
      ev.preventDefault();
    },
    { signal },
  );

  opts.handle.addEventListener(
    'pointerdown',
    (ev: Event) => {
      const pe = ev as PointerEvent;
      if (pe.button !== 0 && pe.pointerType === 'mouse') return;
      if (activePointerId !== null) return;
      if (opts.canDrag && !opts.canDrag()) return;

      // Prevent desktop browsers (notably Firefox) from placing a text caret or starting
      // native drag/selection while keeping click events intact for tap-to-place fallbacks.
      if (pe.pointerType === 'mouse') pe.preventDefault();

      activePointerId = pe.pointerId;
      activePointerType = pe.pointerType;
      startX = pe.clientX;
      startY = pe.clientY;
      try {
        opts.handle.setPointerCapture(pe.pointerId);
      } catch {
        // ignore synthetic events
      }
    },
    { signal },
  );

  opts.handle.addEventListener(
    'pointermove',
    (ev: Event) => {
      const pe = ev as PointerEvent;
      if (pe.pointerId !== activePointerId) return;
      const dist = Math.hypot(pe.clientX - startX, pe.clientY - startY);
      if (!ghost && dist > threshold) {
        window.getSelection?.()?.removeAllRanges();
        ghost = opts.createGhost();
        ghost.classList.add('drag-ghost');
        document.body.appendChild(ghost);
        opts.handle.style.opacity = '0.35';
      }
      if (!ghost) return;
      pe.preventDefault();
      const pt = liftedPoint(pe);
      ghost.style.left = `${pt.visualX}px`;
      ghost.style.top = `${pt.visualY}px`;

      clearHighlights();
      const targets = opts.getDropTargets ? opts.getDropTargets() : [];
      lastTargets = targets;
      const hit = hitTestTargets(pt.hitX, pt.hitY, targets, pt.extraPad);
      if (hit) hit.el.classList.add(overClass);
      opts.onMove?.(pt.hitX, pt.hitY, hit);
    },
    { signal },
  );

  const finish = (pe: PointerEvent, cancelled: boolean) => {
    if (pe.pointerId !== activePointerId) return;
    try {
      if (opts.handle.hasPointerCapture(pe.pointerId)) {
        opts.handle.releasePointerCapture(pe.pointerId);
      }
    } catch {
      // ignore
    }
    const wasDragging = ghost !== null;
    const pt = liftedPoint(pe);
    const targets = opts.getDropTargets ? opts.getDropTargets() : [];
    const hit = wasDragging && !cancelled ? hitTestTargets(pt.hitX, pt.hitY, targets, pt.extraPad) : null;
    cleanup();

    if (wasDragging) {
      window.getSelection?.()?.removeAllRanges();
      suppressClicksFor(280);
      if (cancelled) {
        opts.onCancel?.();
      } else {
        opts.onDrop(pt.hitX, pt.hitY, hit);
      }
    }
  };

  opts.handle.addEventListener('pointerup', (ev) => finish(ev as PointerEvent, false), { signal });
  opts.handle.addEventListener('pointercancel', (ev) => finish(ev as PointerEvent, true), { signal });
  opts.handle.addEventListener(
    'lostpointercapture',
    (ev) => {
      const pe = ev as PointerEvent;
      if (pe.pointerId !== activePointerId) return;
      const wasDragging = ghost !== null;
      cleanup();
      if (wasDragging) {
        suppressClicksFor(220);
        opts.onCancel?.();
      }
    },
    { signal },
  );

  return () => controller.abort();
}
