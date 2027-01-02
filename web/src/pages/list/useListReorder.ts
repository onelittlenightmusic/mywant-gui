import { useListOrderStore } from '@/stores/listOrderStore';
import { useCallback, useEffect, useRef } from 'react';
import { Want } from '@/types/want';
import { useReorderableGroup } from '@/components/reorderable/useReorderableGroup';

/**
 * Reordering the list via useReorderableGroup, plus Cmd+Shift+arrow "as far as it goes" for both pages: the card to
 * the end in the list, the carried tile flung to its neighbour on the board.
 */
export interface ListReorderApi {
  canvasMode: boolean;
  /** Read from the keydown handler, which must not be re-bound per render. */
  canvasModeRef: React.MutableRefObject<boolean>;
  /** The wants the grid is showing, in the order it is showing them. */
  filteredWants: Want[];
  selectedWant: Want | null;
  containerRef: React.RefObject<HTMLDivElement>;
  /** Persist the new order. */
  onCommit: Parameters<typeof useReorderableGroup<Want>>[0]['onCommit'];
}

export function useListReorder(api: ListReorderApi) {
  const { canvasMode, filteredWants, selectedWant, containerRef, onCommit } = api;
  const listOrder = useListOrderStore(s => s.order.want);

  const apiRef = useRef(api);
  apiRef.current = api;

  // Stable getId so useReorderableGroup's internal effects (e.g. the
  // destination indicator) aren't recreated every render.
  const getWantId = useCallback((w: Want) => w.metadata?.id || w.id || '', []);
  const selectedWantIdForReorder = selectedWant ? (selectedWant.metadata?.id || selectedWant.id || null) : null;

  // List-mode drag/reorder — mouse DnD, Shift+Arrow keyboard, A+D-pad /
  // A+left-stick gamepad (continuous), ghost overlay, destination
  // indicator, and sibling FLIP animation. See
  // web/src/components/reorderable/useReorderableGroup.ts.
  const reorder = useReorderableGroup<Want>({
    items: filteredWants,
    getId: getWantId,
    containerRef,
    selectedId: canvasMode ? null : selectedWantIdForReorder,
    // Only in お気に入り: a move is a change to that order, and 最近 is not it.
    enabled: !canvasMode && !!selectedWant && listOrder === 'favorite',
    onCommit,
  });

  // Keyboard warp: Cmd+Shift+Arrow → jump to the edge of the list. On the board
  // it is Shift+Arrow's one step, as A+D-pad is (useInputActions' onMove).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const a = apiRef.current;
      if (!e.metaKey || !e.shiftKey || e.altKey || e.ctrlKey) return;
      const dir = e.key === 'ArrowUp'    ? 'up'    as const
                : e.key === 'ArrowDown'  ? 'down'  as const
                : e.key === 'ArrowLeft'  ? 'left'  as const
                : e.key === 'ArrowRight' ? 'right' as const
                : null;
      if (!dir) return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
      if (target.closest?.('[data-sidebar="true"][data-sidebar-open="true"]')) return;
      if (a.canvasModeRef.current) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      reorder.warpToEdge(dir);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [reorder.warpToEdge]); // reorder.warpToEdge is a stable useCallback; other reads go via refs

  return reorder;
}
