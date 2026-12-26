import { useState } from 'react';
import { useDashboardNav } from './useDashboardNav';

interface UseGridFocusOptions {
  /** Total number of navigable items */
  count: number;
  /** Live column count from useGridCols */
  cols: number;
  /** Disable all input handling */
  enabled?: boolean;
  /** Called when Enter/A is pressed on a focused card */
  onConfirm?: (idx: number) => void;
  /** Called on Escape/B. Defaults to clearing focus (idx → -1). */
  onCancel?: (idx: number) => void;
  /**
   * Called on Shift+Enter / gamepad Start with the focused index.
   * Pages use it to open the focused card's action overlay, matching the
   * want dashboard (see useDashboardNav's option of the same name).
   */
  onContextMenu?: (idx: number) => void;
}

interface UseGridFocusResult {
  focusedIdx: number;
  setFocusedIdx: (idx: number) => void;
}

/**
 * Card-grid focus for the pages that count it by index (Characters, Devices,
 * Web wants, Servers): the index kept here, every key the same as on every
 * other card page (useDashboardNav — arrows, Home/End, Enter into the panel,
 * Escape, Shift+Enter for the card's overlay, the selection scrolled to).
 */
export function useGridFocus({
  count,
  cols,
  enabled = true,
  onConfirm,
  onCancel,
  onContextMenu,
}: UseGridFocusOptions): UseGridFocusResult {
  const [focusedIdx, setFocusedIdx] = useState(-1);
  useDashboardNav({
    itemCount: count,
    currentIndex: focusedIdx,
    cols,
    enabled,
    onNavigate: setFocusedIdx,
    onConfirm,
    onClose: () => { if (onCancel) onCancel(focusedIdx); else setFocusedIdx(-1); },
    onContextMenu: onContextMenu ? () => { if (focusedIdx >= 0) onContextMenu(focusedIdx); } : undefined,
  });
  return { focusedIdx, setFocusedIdx };
}
