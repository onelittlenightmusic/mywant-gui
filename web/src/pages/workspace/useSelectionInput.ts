import { useRef } from 'react';
import { Want } from '@/types/want';
import { atCell } from '@/utils/cellOf';
import { CANVAS_ACTIONS, runCanvasAction } from '@/stores/canvasActorStack';
import { useCanvasActor } from '@/hooks/useCanvasActor';
import { useInputActions } from '@/hooks/useInputActions';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useWantStore } from '@/stores/wantStore';
import type { BoardHandle } from './boardLink';
import type { WantFormHandle } from '@/components/forms/WantForm';

export type FormSituation = 'closed' | 'type-selection' | 'fields' | 'select-mode' | 'batch-action';

/**
 * Confirm, cancel and Start act on the subject: the type picker, the ticked wants, the tile underfoot, else the
 * selected card. Escape unwinds one layer a press: rotation guide, carried tile, maximised card, confirmation, batch bar,
 * balloon, select mode, selection, form.
 */
export interface SelectionInputApi {
  canvasMode: boolean;
  isCanvasDragging: boolean;
  isSelectMode: boolean;
  setIsSelectMode: (on: boolean) => void;
  formSituation: FormSituation;
  setFormSituation: (s: FormSituation) => void;
  selectedWant: Want | null;
  selectedWantIds: Set<string>;
  setSelectedWantIds: (ids: Set<string>) => void;
  setLastSelectedWantId: (id: string | null) => void;
  maximizedWantId: string | null;
  /** The open balloon's ancestry; Escape shuts it before the selection. */
  expandedChain: Want[];
  setExpandedChain: (chain: Want[]) => void;
  showBatchConfirmation: boolean;
  setShowBatchConfirmation: (v: boolean) => void;
  batchFocusIdx: number;
  setBatchFocusIdx: React.Dispatch<React.SetStateAction<number>>;
  setBatchAction: (a: 'start' | 'stop' | 'delete' | null) => void;

  sidebar: { showForm: boolean; closeForm: () => void; clearSelection: () => void };
  wantFormRef: React.RefObject<WantFormHandle>;
  wantCanvasRef: React.RefObject<BoardHandle>;
  isCanvasDraggingRef: React.MutableRefObject<boolean>;
  setIsCanvasDragging: (on: boolean) => void;
  cursorManPosRef: React.MutableRefObject<{ x: number; y: number } | null>;
  cursorManFocusedWantIdRef: React.MutableRefObject<string | null>;

  /** Surfaces that bind Start for themselves and must not be talked over. */
  characterBubbleOpen: boolean;
  arrangeReviewOpen: boolean;
  inputHandedOver: boolean;
  openCharacterBubble: () => void;

  onCloseModals: () => void;
  onSelectWant: (id: string) => void;
  /** The same tick, on the other kind of tile. */
  onSelectThing?: (id: string) => void;
  onMaximizeChange: (id: string | null) => void;
}

const BATCH_ACTIONS = ['start', 'stop', 'delete'] as const;

export function useSelectionInput(api: SelectionInputApi) {
  const {
    canvasMode, isCanvasDragging, isSelectMode, formSituation, selectedWant,
    maximizedWantId, expandedChain, characterBubbleOpen, arrangeReviewOpen,
    inputHandedOver, sidebar,
  } = api;

  const apiRef = useRef(api);
  apiRef.current = api;

  // Input priority: captureInput (type selection, header menu, card overlays, canvas drag) over the default broadcast
  // (keyboard blocked in a focused sidebar; gamepad to all, guards applying). In 'type-selection' this owns all directions.

  // Type-selection: capture arrow keys from any focus state (including INPUT)
  // and route directly to the inventory picker via WantForm's imperative handle.
  useInputActions({
    enabled: formSituation === 'type-selection',
    captureInput: true,
    ignoreWhenInputFocused: false,
    ignoreWhenInSidebar: false,
    onNavigate:    (dir) => { if (dir === 'up' || dir === 'down' || dir === 'left' || dir === 'right') apiRef.current.wantFormRef.current?.navigateInventory(dir); },
    onConfirm:     ()    => { apiRef.current.wantFormRef.current?.confirmInventory(); },
    onCancel:      ()    => { apiRef.current.onCloseModals(); },
    onContextMenu: ()    => { apiRef.current.wantFormRef.current?.showInventoryContextMenu(); },
  });

  // Select mode: Enter / Space / A toggles the tile underfoot, a want before a thing. As a 'mode' actor through
  // useCanvasActor with its own binding, since the shared dispatcher (useBoardNavigation) is off outside 'closed';
  // it still ranks against Z, aim and throw. List mode uses useHierarchicalKeyboardNavigation; Escape / B useEscapeKey.
  useCanvasActor(
    'selectMode',
    formSituation === 'select-mode' && canvasMode ? 'mode' : null,
    { [CANVAS_ACTIONS.CONFIRM]: () => { tickUnderfoot(); return true; } },
    { enabled: formSituation === 'select-mode' && canvasMode },
  );

  function tickUnderfoot() {
      const a = apiRef.current;
      const wantId = a.cursorManFocusedWantIdRef.current;
      if (wantId) { a.onSelectWant(wantId); return; }
      // Asked of the board at press time — "what thing is on my cell?" —
      // rather than read off the focus bookkeeping. That bookkeeping is
      // recomputed when the character MOVES, so a thing that arrived under a
      // standing character (slid there, or was placed there) was not in it,
      // and Enter had nothing to tick. The cell is the question; the board can
      // answer it whenever it is asked.
      const me = a.cursorManPosRef.current;
      if (!me) return;
      const things = a.wantCanvasRef.current?.getThingPositions?.();
      if (!things) return;
      for (const [id, p] of things) {
        if (atCell(p, me.x, me.y)) { a.onSelectThing?.(id); return; }
      }
  }

  const handleEscapeKey = () => {
    const a = apiRef.current;
    if (a.wantCanvasRef.current?.isRotationGuideActive()) {
      a.wantCanvasRef.current.exitRotationGuide();
      return;
    }
    if (a.isCanvasDraggingRef.current) {
      a.isCanvasDraggingRef.current = false;
      a.setIsCanvasDragging(false);
      a.wantCanvasRef.current?.cancelKeyboardDrag();
      return;
    }
    // If a card is maximized/expanded, collapse it first before deselecting.
    if (a.maximizedWantId) { a.onMaximizeChange(null); return; }
    if (a.showBatchConfirmation) a.setShowBatchConfirmation(false);
    else if (a.formSituation === 'batch-action') { a.setFormSituation('select-mode'); }
    else if (a.expandedChain.length > 0) a.setExpandedChain([]);
    // Select mode: Escape always exits immediately (before clearing selectedWant)
    else if (a.isSelectMode) { a.setSelectedWantIds(new Set()); a.setIsSelectMode(false); a.setFormSituation('closed'); }
    else if (a.selectedWant) {
      a.setLastSelectedWantId(a.selectedWant.metadata?.id || a.selectedWant.id || null);
      a.sidebar.clearSelection();
    }
    // The same close B makes (onCancel above), not a bare closeForm.
    //
    // Closing the panel and leaving formSituation where it was is a trap with
    // no way out: the board's Confirm dispatcher and the detail panel's own
    // offer are both gated on it being 'closed', so an Add Want dismissed with
    // Escape left every tile on the board unable to answer Enter — for the
    // rest of the session, with nothing on screen to say why.
    else if (a.sidebar.showForm) a.onCloseModals();
  };
  useEscapeKey({
    onEscape: handleEscapeKey,
    enabled: !!selectedWant || sidebar.showForm || isSelectMode
      || formSituation === 'batch-action' || expandedChain.length > 0
      || isCanvasDragging || !!maximizedWantId,
  });

  // Context menu (Shift+Enter / Gamepad Start)
  // In select-mode with selections → batch-action overlay; on a want tile →
  // that card's QuickActions; on empty canvas ground → the character bubble.
  useInputActions({
    // Not while the detail panel has the keys. This is the page's answer to
    // Shift+Enter and it names the *selected want* — so with focus down in the
    // panel's field cards it opened the want card's actions over the top of
    // the field whose actions were being asked for. Every other page-level
    // binding already stands down here (see useDashboardNav, useGridFocus);
    // this one was written before that was a rule and never joined it.
    enabled: !characterBubbleOpen && !arrangeReviewOpen && !inputHandedOver, // the bubble binds its own Start-to-close
    onContextMenu: () => {
      // Whoever the press is really about answers first — an open detail panel
      // outranks the tile underfoot (CANVAS_ACTIONS.CONTEXT_MENU). Everything
      // below is the BOARD's reading of Start, which is what is left when the
      // stack has nothing to show.
      if (runCanvasAction(CANVAS_ACTIONS.CONTEXT_MENU)) return;
      const a = apiRef.current;
      if (a.isSelectMode && a.selectedWantIds.size > 0) {
        a.setBatchFocusIdx(0);
        a.setFormSituation('batch-action');
        return;
      }
      const id = a.selectedWant?.metadata?.id || a.selectedWant?.id;
      if (!id) {
        a.openCharacterBubble();
        return;
      }
      // selectedWant is sidebar selection, not canvas focus: it survives on
      // empty ground when the selection came from a click/grid/minimap, or in
      // select mode. cursorManFocusedWantIdRef is the actual tile underfoot.
      if (a.canvasMode && a.cursorManPosRef.current && a.cursorManFocusedWantIdRef.current === null) {
        a.openCharacterBubble();
        return;
      }
      const { quickActionsWantId, setQuickActionsWantId } = useWantStore.getState();
      setQuickActionsWantId(quickActionsWantId === id ? null : id);
    },
  });

  // Batch-action mode: Left/Right navigate Start/Stop/Delete; Enter confirms; Escape/Select returns
  useInputActions({
    enabled: formSituation === 'batch-action',
    captureInput: true,
    onNavigate: (dir) => {
      const a = apiRef.current;
      if (dir === 'left')  a.setBatchFocusIdx(i => (i + 2) % 3);
      if (dir === 'right') a.setBatchFocusIdx(i => (i + 1) % 3);
    },
    onTabForward: () => {
      apiRef.current.setBatchFocusIdx(i => (i + 1) % 3);
    },
    onTabBackward: () => {
      apiRef.current.setBatchFocusIdx(i => (i + 2) % 3);
    },
    onConfirm: () => {
      const a = apiRef.current;
      const action = BATCH_ACTIONS[a.batchFocusIdx];
      if (!action || a.selectedWantIds.size === 0) return;
      a.setBatchAction(action);
      a.setShowBatchConfirmation(true);
      a.setFormSituation('select-mode');
    },
    onCancel: () => { apiRef.current.setFormSituation('select-mode'); },
    onMenuToggle: () => { apiRef.current.setFormSituation('select-mode'); },
  });
}
