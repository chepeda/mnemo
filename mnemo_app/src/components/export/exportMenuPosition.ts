type Bounds = Pick<DOMRect, "left" | "right" | "top" | "bottom">;
type Viewport = { left: number; top: number; width: number; height: number };

const margin = 8;
const gap = 4;
const menuWidth = 240;
const preferredHeight = 208;

export function getExportMenuPosition(anchor: Bounds, viewport: Viewport) {
  const right = viewport.left + viewport.width;
  const bottom = viewport.top + viewport.height;
  if (anchor.right <= viewport.left || anchor.left >= right ||
      anchor.bottom <= viewport.top || anchor.top >= bottom) return null;

  const width = Math.min(menuWidth, viewport.width - 2 * margin);
  const belowTop = Math.max(anchor.bottom + gap, viewport.top + margin);
  const aboveBottom = Math.min(anchor.top - gap, bottom - margin);
  const below = bottom - margin - belowTop;
  const above = aboveBottom - viewport.top - margin;
  const opensAbove = below < preferredHeight && above > below;
  const maxHeight = opensAbove ? above : below;
  if (width <= 0 || maxHeight <= 0) return null;

  return {
    left: Math.max(viewport.left + margin, Math.min(anchor.right - width, right - margin - width)),
    top: opensAbove ? aboveBottom : belowTop,
    width,
    maxHeight,
    transform: opensAbove ? "translateY(-100%)" : undefined,
  };
}
