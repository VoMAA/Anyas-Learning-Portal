/**
 * ArtSlot Component — renders ready optimized WebP artwork OR a clean, clearly
 * labeled Flow placeholder wired directly to the exact final file path, aspect
 * ratio, and pixel dimensions.
 *
 * When Phase 2 drops the generated WebP into `public/assets/...` and flips
 * `ready: true`, zero screen code changes are needed.
 */
import { getAsset, type AssetId } from '../data/assets';

export interface ArtSlotOptions {
  assetId: AssetId;
  alt?: string;
  className?: string;
  /** Short symbolic glyph shown inside a Phase 1 placeholder (e.g. 'Aa', '123', '★') */
  previewSymbol?: string;
}

const ACCENT_VAR: Record<string, string> = {
  sunny: 'var(--sunny)',
  mint: 'var(--mint)',
  sky: 'var(--sky)',
  coral: 'var(--coral)',
  grape: 'var(--grape)',
};

export function createArtSlot(opts: ArtSlotOptions): HTMLElement {
  const spec = getAsset(opts.assetId);
  const wrap = document.createElement('span');
  wrap.className = `art-slot${opts.className ? ` ${opts.className}` : ''}`;
  wrap.dataset.assetId = spec.id;
  wrap.dataset.assetPath = spec.path;

  if (spec.ready || spec.fallbackId) {
    const fallbackSpec = spec.fallbackId ? getAsset(spec.fallbackId as AssetId) : null;
    const img = document.createElement('img');
    img.src = spec.ready ? spec.path : (fallbackSpec?.path ?? spec.path);
    img.alt = opts.alt ?? spec.label;
    img.draggable = false;
    img.decoding = 'async';
    img.addEventListener('error', () => {
      if (fallbackSpec && !img.src.endsWith(fallbackSpec.path)) {
        img.src = fallbackSpec.path;
      } else {
        wrap.innerHTML = '';
        wrap.appendChild(buildPlaceholderCard(spec.id, spec.label, spec.width, spec.height, spec.aspectRatio, spec.accent, opts.previewSymbol));
      }
    });
    wrap.appendChild(img);
    return wrap;
  }

  wrap.appendChild(
    buildPlaceholderCard(
      spec.id,
      spec.label,
      spec.width,
      spec.height,
      spec.aspectRatio,
      spec.accent,
      opts.previewSymbol,
    ),
  );
  return wrap;
}

function buildPlaceholderCard(
  id: string,
  label: string,
  width: number,
  height: number,
  aspectRatio: string,
  accent: string,
  symbol?: string,
): HTMLElement {
  const box = document.createElement('span');
  box.className = 'art-placeholder';
  box.style.setProperty('--ph-accent', ACCENT_VAR[accent] ?? 'var(--sunny)');
  box.style.aspectRatio = aspectRatio;
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', label);

  const sym = document.createElement('span');
  sym.className = 'art-placeholder-glyph';
  sym.setAttribute('aria-hidden', 'true');
  sym.textContent = symbol ?? '★';

  const title = document.createElement('span');
  title.className = 'art-placeholder-title';
  title.textContent = label;

  const meta = document.createElement('span');
  meta.className = 'art-placeholder-meta';
  meta.textContent = `FLOW · ${id} (${width}×${height})`;

  box.append(sym, title, meta);
  return box;
}
