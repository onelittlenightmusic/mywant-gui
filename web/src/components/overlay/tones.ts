/**
 * What an overlay's actions mean and how big its pieces are: every overlay is a box of cells, icon over word, one
 * ringed; the design paints it. scripts/check-overlays.mjs fails the build on overlay styling outside components/overlay.
 */

/**
 * What an action means, deciding its colour: confirm (go ahead), cancel (leave), danger (irreversible or refusing),
 * primary (open, edit, detail), caution (reversible stop), info (go, call, a preselected choice), accent (a setting set
 * apart), special (about a person or presentation), muted (one of equal choices).
 */
export type OverlayTone =
  | 'confirm' | 'cancel' | 'danger' | 'primary' | 'caution'
  | 'info' | 'accent' | 'special' | 'muted';

export const OVERLAY_TONES: readonly OverlayTone[] = [
  'confirm', 'cancel', 'danger', 'primary', 'caution', 'info', 'accent', 'special', 'muted',
];

/**
 * Sizes of a free-standing overlay: one cell per choice, at most MAX_ROW to a
 * row, and a box tall enough for a header over one row of cells. Layout, not
 * look — every design lays out on the same grid, so a bubble sized for one
 * fits the other.
 */
export const OVERLAY_CELL_PX = 72;
export const OVERLAY_MAX_ROW = 6;
export const OVERLAY_HEIGHT_PX = 108;

/** Stagger between cells as they come in, in ms. */
export const OVERLAY_STAGGER_MS = 30;
