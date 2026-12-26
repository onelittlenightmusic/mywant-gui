import { useEffect, useRef, useState } from 'react';
import { useDashboardNav } from './useDashboardNav';
import { useGridCols } from './useGridCols';
import { useCardOverlayStore, entityCardId } from '@/stores/cardOverlayStore';

/**
 * How long the selection must rest before an open panel turns to it — each
 * step re-made the panel (and asked the server for its details) for every card
 * passed over (the want list, 3dc5e0d).
 */
const SETTLE_MS = 220;

export interface UseCardGridPageOptions<T> {
  /** The cards in the order they are shown (filtered, sorted). */
  items: T[];
  /** An item's id — what its card's overlay is named by (entityCardId(kind, id)). */
  idOf: (item: T) => string;
  /** The item shown in the detail panel, by id; null for none. */
  selectedId: string | null | undefined;
  /** Show this item in the detail panel. */
  onSelect: (item: T) => void;
  /** Close the detail panel (Escape / B). */
  onClose?: () => void;
  /** The card kind, for Shift+Enter / Start to open the selected card's overlay. */
  kind?: string;
  /** Enter / A on a card, besides going into its panel. */
  onConfirm?: (item: T) => void;
  enabled?: boolean;
}

/**
 * What every card page does with its grid, once: count its columns, move the
 * selection with the arrows and the pad (useDashboardNav), close the panel on
 * Escape, open the selected card's overlay on Shift+Enter. The page keeps what
 * selecting means (its own state, a sidebar store) and passes `gridRef` and
 * `cursorId` to CardGrid.
 *
 * The cursor moves at once; an open panel follows once it rests (SETTLE_MS).
 * Opening (nothing selected yet), Enter and a click are not held back.
 */
export function useCardGridPage<T>({
  items, idOf, selectedId, onSelect, onClose, kind, onConfirm, enabled = true,
}: UseCardGridPageOptions<T>) {
  const gridRef = useRef<HTMLDivElement>(null);
  const cols = useGridCols(gridRef);
  const toggleCardOverlay = useCardOverlayStore(s => s.toggleCardOverlay);

  const [cursorId, setCursorId] = useState<string | null>(selectedId ?? null);
  // A selection made elsewhere (a click, the panel, ?focus=) moves the cursor too.
  useEffect(() => { setCursorId(selectedId ?? null); }, [selectedId]);

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  useEffect(() => cancel, []);

  const index = cursorId ? items.findIndex(item => idOf(item) === cursorId) : -1;
  useDashboardNav({
    itemCount: items.length,
    currentIndex: index,
    cols,
    enabled: enabled && items.length > 0,
    onNavigate: (i) => {
      const item = items[i];
      if (!item) return;
      setCursorId(idOf(item));
      cancel();
      if (!selectedId) { onSelectRef.current(item); return; }
      timer.current = setTimeout(() => { timer.current = null; onSelectRef.current(item); }, SETTLE_MS);
    },
    // Into the panel: it has to show this card first, not the one it rested on.
    onConfirm: (i) => {
      cancel();
      const item = items[i];
      if (!item) return;
      if (idOf(item) !== selectedId) onSelectRef.current(item);
      onConfirm?.(item);
    },
    onClose: selectedId ? () => { cancel(); onClose?.(); } : undefined,
    onContextMenu: kind && cursorId ? () => toggleCardOverlay(entityCardId(kind, cursorId)) : undefined,
  });
  return { gridRef, cols, index, cursorId };
}
