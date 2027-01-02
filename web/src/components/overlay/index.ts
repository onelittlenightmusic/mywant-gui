/**
 * The overlay library: OverlayActionGrid (cells with keys / pad selection), OverlayCell, OverlayBubble (box and tail),
 * OverlayTextStage (a few words, back / submit), tones (meaning, sizes), design (`sheet`, `grid`, extensions). An overlay
 * says what its actions mean, never how they are painted (scripts/check-overlays.mjs).
 */
export { OverlayActionGrid, type OverlayItem } from './OverlayActionGrid';
export { OverlayCell, type OverlayCellProps } from './OverlayCell';
export { OverlayBubble, BUBBLE_LIFT_PX, type OverlayBubbleProps } from './OverlayBubble';
export { OverlayTextStage, type OverlayTextStageProps } from './OverlayTextStage';
export {
  type OverlayTone, OVERLAY_TONES,
  OVERLAY_CELL_PX, OVERLAY_MAX_ROW, OVERLAY_HEIGHT_PX, OVERLAY_STAGGER_MS,
} from './tones';
export {
  type OverlayDesign, type OverlayPortableStyle, GRID_OVERLAY_DESIGN, SHEET_OVERLAY_DESIGN, DEFAULT_OVERLAY_DESIGN,
  registerOverlayDesign, listOverlayDesigns, onOverlayDesignRegistered,
  overlayDesignOf, withOverlayDesign, portableOverlayStyleOf, overlayDesign, useOverlayDesign,
  currentOverlayDesignId, setLocalOverlayDesign,
} from './design';
export { useOverlayDesignChoice, type OverlayDesignChoice } from './useOverlayDesignChoice';
