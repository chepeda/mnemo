/**
 * H5: Pure placement calculation for a help card in WINDOW coordinates.
 * The anchoring HelpSpot obtains its rectangle via measureInWindow().
 * Keeping this function independent of React Native makes small/mobile
 * viewport edge cases testable without mounting the app.
 */
export type HelpRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type HelpCardPlacement = {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  bodyMaxHeight: number;
  side: "above" | "below";
};

const EDGE = 12;
const GAP = 10;
const MAX_WIDTH = 312;
const FALLBACK_HEIGHT = 190;
// Card padding + heading: preserve space for the close control.
const FIXED_CARD_CONTENT_HEIGHT = 80;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export function getHelpCardPlacement({
  anchor,
  viewportWidth,
  viewportHeight,
  safeTop = 0,
  safeBottom = 0,
  measuredHeight,
}: {
  anchor: HelpRect;
  viewportWidth: number;
  viewportHeight: number;
  safeTop?: number;
  safeBottom?: number;
  measuredHeight?: number;
}): HelpCardPlacement {
  const screenWidth = Math.max(0, viewportWidth);
  const screenHeight = Math.max(0, viewportHeight);
  const topLimit = Math.max(0, safeTop) + EDGE;
  const bottomLimit = Math.max(topLimit, screenHeight - Math.max(0, safeBottom) - EDGE);
  const maxHeight = Math.max(0, bottomLimit - topLimit);
  const width = Math.min(MAX_WIDTH, Math.max(0, screenWidth - 2 * EDGE));
  const left = clamp(
    anchor.x + anchor.width / 2 - width / 2,
    EDGE,
    screenWidth - width - EDGE,
  );

  // Start with an estimate, then recompute using the measured onLayout height.
  // maxHeight ensures long text never escapes safe-area boundaries.
  const requestedHeight = measuredHeight && measuredHeight > 0 ? measuredHeight : FALLBACK_HEIGHT;
  const cardHeight = Math.min(requestedHeight, maxHeight);
  const belowY = anchor.y + anchor.height + GAP;
  const aboveY = anchor.y - GAP - cardHeight;
  const roomBelow = bottomLimit - belowY;
  const roomAbove = anchor.y - GAP - topLimit;
  const side: "above" | "below" =
    roomBelow >= cardHeight || roomBelow >= roomAbove ? "below" : "above";

  const top = clamp(
    side === "below" ? belowY : aboveY,
    topLimit,
    bottomLimit - cardHeight,
  );

  return {
    left,
    top,
    width,
    maxHeight,
    bodyMaxHeight: Math.max(0, maxHeight - FIXED_CARD_CONTENT_HEIGHT),
    side,
  };
}
