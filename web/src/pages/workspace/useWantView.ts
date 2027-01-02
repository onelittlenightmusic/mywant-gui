import { useCallback, useRef } from 'react';
import { Want } from '@/types/want';
import type { WantTypeListItem } from '@/types/wantType';
import { playSound } from '@/utils/sounds';
import { CANVAS_LABEL_X, CANVAS_LABEL_Y } from '@/utils/wantPlacement';
import type { SidebarTab } from './useGuiStateSync';

/**
 * Selecting a want from any door (list card, tile, bubble child, minimap, draft); `handleViewWant` alone decides
 * opening vs toggling shut. `openCanvasDetails`, `detailsAskedFor`, `setDetailsRequestedFor` via refs filled in Dashboard.
 */
export interface WantViewApi {
  wants: Want[];
  selectedWant: Want | null;
  sidebar: { selectItem: (w: Want) => void; clearSelection: () => void };
  expandedChain: Want[];
  setExpandedChain: (chain: Want[]) => void;
  childWantsByParentId: Map<string, Want[]>;
  sidebarWantTypes: WantTypeListItem[];
  canvasMode: boolean;
  canvasPositionMapRef: React.MutableRefObject<ReadonlyMap<string, { x: number; y: number }>>;
  initCursorManPosRef: React.MutableRefObject<{ x: number; y: number } | null>;
  setCursorManPos: React.Dispatch<React.SetStateAction<{ x: number; y: number } | null>>;
  lastLocalCursorMoveRef: React.MutableRefObject<number>;
  setLastSelectedWantId: (id: string | null) => void;
  focusWantInDashboard: (wantId: string, smooth?: boolean) => void;
  setSidebarInitialTab: (t: SidebarTab) => void;
  setSidebarTabVersion: React.Dispatch<React.SetStateAction<number>>;
  drafts: Want[];
  setMinimapOpen: (open: boolean) => void;

  // — read through a ref-mirror; filled in after the detail-panel hooks run —
  detailsAskedFor: (id: string | null | undefined) => boolean;
  setDetailsRequestedFor: (id: string | null) => void;
  openCanvasDetails: (forWantId?: string) => void;
}

export function useWantView(api: WantViewApi) {
  const apiRef = useRef(api);
  apiRef.current = api;

  /**
   * @param opts.toggle  Whether selecting the already-selected want closes it: true for a click, false for a landing.
   * `selectedWant` read through a ref so fast walking never sees a stale one.
   */
  const handleViewWant = useCallback((
    want: Want | { id: string; parentId?: string },
    opts?: {
      toggle?: boolean;
      /**
       * How the want came to be shown: 'open' (default) plays the opening whoosh; 'navigate' (the highlight stepping) is
       * silent here — its handler already ticked.
       */
      via?: 'open' | 'navigate';
    },
  ) => {
    const a = apiRef.current;
    const toggle = opts?.toggle ?? true;
    const wantToView = 'metadata' in want ? want : a.wants.find(w => (w.metadata?.id === want.id) || (w.id === want.id));
    if (wantToView) {
      const wantToViewId = wantToView.metadata?.id || wantToView.id;
      const currentSelectedId = a.selectedWant?.metadata?.id || a.selectedWant?.id;

      if (toggle && currentSelectedId === wantToViewId) {
        // Clicking the card you are already on is the press. The first click
        // walks onto the card, the second looks inside — the same two beats as
        // landing on a tile and then pressing A, and the same two beats whether
        // it is a finger or a mouse.
        //
        // On the phone and the desktop alike; openCanvasDetails handles where the
        // panel comes from.
        //
        // Only until the panel has actually been asked for; after that, clicking
        // the card again means what it always did — a third click dismisses.
        if (!a.detailsAskedFor(wantToViewId)) { a.openCanvasDetails(wantToViewId); return; }
        // Otherwise: clicking the already selected want clears the selection.
        // Dismissing spends the request, exactly as the panel's own Close does
        // (see onClose) — otherwise the next visit to this same card would find
        // its old request still standing and skip straight from "selected" to
        // "dismissed", losing the look-inside beat for good.
        playSound('cardClose');
        a.setDetailsRequestedFor(null);
        a.sidebar.clearSelection();
        a.setExpandedChain([]);
        return;
      }

      // gridMove, not the opening whoosh: this is a card being selected, which
      // is the same event a click on any other card page makes. 'navigate' stays
      // silent because the handler that moved the highlight already ticked.
      if (opts?.via !== 'navigate') playSound('gridMove');
      a.sidebar.selectItem(wantToView);
      // The tab stays where the user left it. Landing on a tile selects a want,
      // which is not a request to look at its Results — and on the board the
      // panel follows the character, so forcing 'results' here meant one step
      // off a tile and back threw away the tab you had opened. The tabs that
      // don't exist on every want are handled by the panel itself.
      const wantId = wantToView.metadata?.id || wantToView.id;
      if (wantId) {
        a.setLastSelectedWantId(wantId);
        // A step of the keys is brought into view by the navigation itself
        // (useHierarchicalKeyboardNavigation, once the step is laid out), only there.
        if (opts?.via !== 'navigate') a.focusWantInDashboard(wantId);
      }
      // List mode: track canvas position so CursorMan is ready when switching to canvas,
      // and persist to backend so other tabs (canvas mode) can follow via ETag polling.
      if (!a.canvasMode) {
        const cx = parseInt(wantToView.metadata?.annotations?.[CANVAS_LABEL_X] ?? '', 10);
        const cy = parseInt(wantToView.metadata?.annotations?.[CANVAS_LABEL_Y] ?? '', 10);
        const labelPos = !isNaN(cx) && !isNaN(cy) ? { x: cx, y: cy } : null;
        const wantIdForPos = wantToView.metadata?.id || wantToView.id;
        const pos = labelPos ?? (wantIdForPos ? a.canvasPositionMapRef.current.get(wantIdForPos) ?? null : null);
        console.debug('[CursorSync] list→canvas', { wantId: wantIdForPos, labelPos, cacheSize: a.canvasPositionMapRef.current.size, pos });
        if (pos) {
          a.initCursorManPosRef.current = pos;
          a.setCursorManPos(pos);
          a.lastLocalCursorMoveRef.current = Date.now();
        }
      }
      a.setExpandedChain([]);
    }
  }, []);

  // Called from WantChildrenBubble when a child want is clicked
  const handleBubbleChildClick = useCallback((want: Want) => {
    const a = apiRef.current;
    const wantId = want.metadata?.id || want.id;
    const currentSelectedId = a.selectedWant?.metadata?.id || a.selectedWant?.id;

    // Toggle logic
    if (currentSelectedId === wantId) {
      a.sidebar.clearSelection();
      a.setExpandedChain([]);
      return;
    }

    a.sidebar.selectItem(want);
    if (wantId) a.setLastSelectedWantId(wantId);
    // Check if this child has children and extend/trim chain accordingly
    const hasChildren = a.wants.some(w =>
      w.metadata?.ownerReferences?.some(ref => ref.id === wantId)
    );
    if (hasChildren) {
      // Append to expandedChain if not already at the end
      const prev = a.expandedChain;
      const existingIdx = prev.findIndex(w => (w.metadata?.id || w.id) === wantId);
      if (existingIdx !== -1) {
        // Already in chain — trim to this point (collapse deeper)
        a.setExpandedChain(prev.slice(0, existingIdx + 1));
      } else {
        a.setExpandedChain([...prev, want]);
      }
    }
    // If no children, keep the chain as-is (parent bubble stays open)
  }, []);

  // Called from keyboard navigation when up/down should enter the open balloon
  const handleEnterBubble = useCallback(() => {
    const a = apiRef.current;
    if (a.expandedChain.length === 0) return;
    const parentWant = a.expandedChain[0];
    const parentId = parentWant?.metadata?.id || parentWant?.id || '';
    const children = a.childWantsByParentId.get(parentId) ?? [];
    if (children.length > 0) handleBubbleChildClick(children[0]);
  }, [handleBubbleChildClick]);

  /** Open a want in the right sidebar at the given tab.
   *  toggle=true (default): clicking the already-selected want collapses the sidebar.
   *  bumpVersion=true: increments sidebarTabVersion so the tab re-mounts. */
  const openWantSidebar = useCallback((
    want: Want,
    tab: SidebarTab,
    { toggle = true, bumpVersion = false }: { toggle?: boolean; bumpVersion?: boolean } = {},
  ) => {
    const a = apiRef.current;
    const wantId = want.metadata?.id || want.id;
    if (toggle && (a.selectedWant?.metadata?.id || a.selectedWant?.id) === wantId) {
      a.sidebar.clearSelection();
      a.setExpandedChain([]);
      return;
    }
    a.sidebar.selectItem(want);
    a.setSidebarInitialTab(tab);
    if (bumpVersion) a.setSidebarTabVersion(v => v + 1);
    if (wantId) { a.setLastSelectedWantId(wantId); a.focusWantInDashboard(wantId); }
  }, []);

  const handleViewAgents  = useCallback((want: Want) => openWantSidebar(want, 'history'), [openWantSidebar]);
  const handleViewResults = useCallback((want: Want) => openWantSidebar(want, 'results', { bumpVersion: true }), [openWantSidebar]);
  const handleViewChat    = useCallback((want: Want) => openWantSidebar(want, 'chat', { toggle: false, bumpVersion: true }), [openWantSidebar]);
  // Open, or closed when it is the one open (the header's chat button).
  const handleToggleChat  = useCallback((want: Want) => openWantSidebar(want, 'chat', { toggle: true, bumpVersion: true }), [openWantSidebar]);

  const handleDraftClick = useCallback((want: Want) => {
    const a = apiRef.current;
    const wantId = want.metadata?.id || want.id;
    const currentSelectedId = a.selectedWant?.metadata?.id || a.selectedWant?.id;
    if (currentSelectedId === wantId) {
      a.sidebar.clearSelection();
      return;
    }
    a.sidebar.selectItem(want);
    if (wantId) a.setLastSelectedWantId(wantId);
  }, []);

  const handleMinimapClick = useCallback((wantId: string) => {
    const a = apiRef.current;
    a.focusWantInDashboard(wantId);
    // A phone: focusWantInDashboard stands aside there (it is also what the
    // shared state sync calls, which must not scroll a phone's list under the
    // finger), so the tap that asked for this card scrolls to it and lands on
    // it itself — what pressing a card in the map is for.
    if (window.innerWidth < 640) {
      const want = a.wants.find(w => (w.metadata?.id === wantId) || (w.id === wantId));
      if (want) handleViewWant(want, { toggle: false, via: 'navigate' });
      // After landing, once the list has laid itself out for it: scrolling
      // first and selecting second let the selection's own layout move the
      // card again, and it ended up at the top or the bottom.
      requestAnimationFrame(() => requestAnimationFrame(() => centerInList(wantId)));
    }

    // Close minimap on mobile after selection
    if (window.innerWidth < 1024) {
      a.setMinimapOpen(false);
    }
  }, [handleViewWant]);

  const handleMinimapDoubleClick = useCallback((wantId: string) => {
    const a = apiRef.current;
    handleMinimapClick(wantId);
    const want = a.wants.find(w => (w.metadata?.id === wantId) || (w.id === wantId));
    if (want) handleViewWant(want);

    // Minimap "double-tap" transfers real focus to this want — the canvas's own
    // CursorMan should follow along to the same tile, same as the reverse
    // (list→canvas) sync handleViewWant already does for list mode.
    if (a.canvasMode && want) {
      const cx = parseInt(want.metadata?.annotations?.[CANVAS_LABEL_X] ?? '', 10);
      const cy = parseInt(want.metadata?.annotations?.[CANVAS_LABEL_Y] ?? '', 10);
      if (!isNaN(cx) && !isNaN(cy)) {
        a.initCursorManPosRef.current = { x: cx, y: cy };
        a.setCursorManPos({ x: cx, y: cy });
        a.lastLocalCursorMoveRef.current = Date.now();
      }
    }
  }, [handleMinimapClick, handleViewWant]);

  const handleMinimapDraftClick = useCallback((draftId: string) => {
    const a = apiRef.current;
    const element = document.querySelector(`[data-draft-id="${draftId}"]`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    // Also activate the draft (same behavior as clicking the draft card)
    const draftWant = a.drafts.find(d => (d.metadata?.id || d.id) === draftId);
    if (draftWant) handleDraftClick(draftWant);

    // Close minimap on mobile after selection
    if (window.innerWidth < 1024) {
      a.setMinimapOpen(false);
    }
  }, [handleDraftClick]);

  return {
    handleViewWant,
    handleBubbleChildClick,
    handleEnterBubble,
    openWantSidebar,
    handleViewAgents,
    handleViewResults,
    handleViewChat,
    handleToggleChat,
    handleDraftClick,
    handleMinimapClick,
    handleMinimapDoubleClick,
    handleMinimapDraftClick,
  };
}

/**
 * The list's own card for a want, put in the middle of the list's scroll box.
 * The map's mini cards carry the same data-want-id, so the search leaves the
 * map out; and the scroll is the list box's, worked out from where the card
 * is in it, rather than scrollIntoView, which on a phone could pick the page
 * or the map to scroll instead.
 */
function centerInList(wantId: string): void {
  const card = Array.from(document.querySelectorAll<HTMLElement>(`[data-want-id="${CSS.escape(wantId)}"]`))
    .find(el => !el.closest('[data-minimap-panel]'));
  if (!card) return;
  let box: HTMLElement | null = card.parentElement;
  while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) {
    box = box.parentElement;
  }
  if (!box) return;
  const c = card.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  const top = box.scrollTop + (c.top - b.top) - (box.clientHeight - c.height) / 2;
  box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}
