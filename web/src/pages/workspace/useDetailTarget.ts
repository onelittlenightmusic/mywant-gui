import { useCallback, useRef } from 'react';
import { usePickStore } from '@/stores/pickStore';
import { Want } from '@/types/want';
import type { ThingRecord } from '@/types/thing';
import { useInputActions } from '@/hooks/useInputActions';
import { handOverToSidebar, handBackFromMinimap } from '@/stores/focusOwner';
import { setCanvasActor, runCanvasAction, CANVAS_ACTIONS, type CanvasActorKind } from '@/stores/canvasActorStack';
import type { BoardHandle } from './boardLink';

/**
 * Who the detail panel is for (where attention is) and whether it is up (the panel) — they disagree for a moment after
 * landing; Enter follows the second. On a phone the sheet waits to be asked for (`isMobileLayout`).
 */
export interface DetailTargetApi {
  canvasMode: boolean;
  isSelectMode: boolean;
  isMobileLayout: boolean;
  isCanvasDragging: boolean;
  formSituation: string;
  selectedWant: Want | null;
  /** Wants that can hold a tile, including canvas-expanded children. */
  regularWants: Want[];
  sidebar: { showGlobal: boolean };

  /** What the character is standing on. */
  cursorFocusedWantId: string | null;
  cursorFocusedThingId: string | null;
  /** The folded group the character is standing at, when a form stands on it. */
  cursorGroupName: string | null;
  thingRecords: ThingRecord[];
  /** True only while a request names the very thing on screen. */
  detailsAskedFor: (id: string | null | undefined) => boolean;
  detailsDismissed: boolean;
  setDetailsRequestedFor: (id: string | null) => void;
  setDetailsDismissed: (v: boolean) => void;

  /** Surfaces that are already holding the keys. */
  inputHandedOver: boolean;
  characterBubbleOpen: boolean;
  arrangeReviewOpen: boolean;
  minimapFocused: boolean;
  /** A board being looked at pushes the phone's sheet aside for the duration. */
  canvasUnderReview: boolean;
  /** The sidebar is showing a thing form rather than a want. */
  addingThing: boolean;
  editingThing: ThingRecord | null;

  wantCanvasRef: React.RefObject<BoardHandle>;
  onViewWant: (want: Want, opts: { toggle: boolean }) => void;
}

export function useDetailTarget(api: DetailTargetApi) {
  const {
    canvasMode, isSelectMode, isMobileLayout, isCanvasDragging, formSituation,
    selectedWant, regularWants, sidebar,
    cursorFocusedWantId, cursorFocusedThingId, cursorGroupName, thingRecords,
    detailsAskedFor, detailsDismissed,
    inputHandedOver, characterBubbleOpen, arrangeReviewOpen, minimapFocused,
    canvasUnderReview, addingThing, editingThing,
  } = api;

  const apiRef = useRef(api);
  apiRef.current = api;

  // Picking a parameter's value (pickStore), the thing underfoot is an answer
  // to choose, not a panel to show over the card that asked.
  const picking = usePickStore(s => s.request !== null);
  const cursorThingRecord = (!picking && !selectedWant && !sidebar.showGlobal && cursorFocusedThingId
                             && !detailsDismissed
                             && (!isMobileLayout || detailsAskedFor(cursorFocusedThingId)))
    ? thingRecords.find(r => r.id === cursorFocusedThingId) ?? null
    : null;

  /**
   * The group the panel is showing, when the character is standing at one.
   *
   * Ahead of the want and the thing: standing at a folded group puts you on
   * or beside its members, and what you walked up to is the group. Asked for on
   * a phone, dismissed by closing — exactly as a thing is. The request is
   * named `group:<name>` so it cannot match a want or thing id.
   */
  const cursorGroupShown = (canvasMode && !isSelectMode && !!cursorGroupName && !sidebar.showGlobal
                            && !detailsDismissed
                            && (!isMobileLayout || detailsAskedFor(`group:${cursorGroupName}`)))
    ? cursorGroupName
    : null;

  // ── Taking the "open details" offer ───────────────────────────────────────
  // Whether there is anything to offer it for. Select mode is excluded: there
  // A already means "tick this one", and the board is being used to choose
  // rather than to read.
  const hasCanvasDetailTarget = canvasMode && !isSelectMode
    && (!!cursorFocusedWantId || !!cursorFocusedThingId || !!cursorGroupName);

  /**
   * The want the list has focused.
   *
   * On this page focusing IS selecting: useHierarchicalKeyboardNavigation's
   * onNavigate calls handleViewWant for a real want (and only sets
   * focusedSlotId for the virtual add/archive tiles), so the sidebar is already
   * open by the time a card is focused. That makes selectedWant the right
   * source here — focusedSlotId is null for every actual want.
   */
  const listFocusedWantId = (!canvasMode && selectedWant)
    ? (selectedWant.metadata?.id || selectedWant.id || null)
    : null;
  const hasListDetailTarget = !canvasMode && !isSelectMode && !!listFocusedWantId
    && formSituation === 'closed';

  // Dimming the list and lifting the card is HandoverScrim's.

  /**
   * Look inside — the second beat. `forWantId` names the want when the caller knows it (a click); otherwise inferred
   * from where the character stands (a key, the button beside the tile).
   */
  const openCanvasDetails = useCallback((forWantId?: string) => {
    const a = apiRef.current;
    // A group underfoot is what the panel is about (see cursorGroupShown).
    if (!forWantId && a.canvasMode && a.cursorGroupName) {
      a.setDetailsRequestedFor(`group:${a.cursorGroupName}`);
      a.setDetailsDismissed(false);
      requestAnimationFrame(() => handOverToSidebar());
      return;
    }
    const targetWantId = forWantId ?? a.cursorFocusedWantId ?? listFocusedWantId;
    a.setDetailsRequestedFor(targetWantId ?? a.cursorFocusedThingId ?? null);
    a.setDetailsDismissed(false);
    if (targetWantId) {
      const want = a.regularWants.find(w => (w.metadata?.id || w.id) === targetWantId);
      const openId = a.selectedWant?.metadata?.id || a.selectedWant?.id;
      // Already open on roomier layouts, where the sidebar follows the
      // character; on a phone this press is what opens it. handleViewWant
      // toggles, so calling it on the want already shown would close it.
      if (want && openId !== targetWantId) a.onViewWant(want, { toggle: false });
    }
    // No sound here either — see useDashboardNav. handleViewWant still sounds
    // the panel *opening* when this press is what opened it (the phone), which
    // is a different event from the keys moving into it.
    // The same handover every other page's card grid does. Deferred
    // to be handed to.
    requestAnimationFrame(() => handOverToSidebar());
  }, [listFocusedWantId]);

  /**
   * Hand the keys to the detail sidebar (Enter / A on the board and the list); the second Enter on the embedded card
   * reaches the want's controls (StateSectionCard). Below: whether a detail sidebar is on screen, which decides Enter.
   */
  const detailSidebarOnScreen = !!selectedWant || !!cursorThingRecord || !!cursorGroupShown;

  const canOpenDetails = !isSelectMode && !inputHandedOver && !characterBubbleOpen && !arrangeReviewOpen
    && formSituation === 'closed' && !isCanvasDragging
    && ((canvasMode && (detailSidebarOnScreen || hasCanvasDetailTarget))
        || hasListDetailTarget);

  /**
   * Registered on canvasActorStack with its real action, the stack deciding the one winner (runCanvasAction). Kind
   * 'thing' only with a thing and no want underfoot (as commitCursorManTo).
   */
  const detailKind: CanvasActorKind = (canvasMode && !cursorFocusedWantId && cursorFocusedThingId) ? 'thing' : 'want';
  setCanvasActor('detailPanel', canOpenDetails ? {
    kind: detailKind,
    actions: { [CANVAS_ACTIONS.CONFIRM]: () => { openCanvasDetails(); return true; } },
  } : null);
  /**
   * On the board, useBoardNavigation's runCanvasAction(CANVAS_ACTIONS.CONFIRM) reaches the action above; this listener
   * is for the list only (`enabled` excludes canvasMode).
   */
  useInputActions({
    enabled: canOpenDetails && !canvasMode,
    onConfirm: () => { runCanvasAction(CANVAS_ACTIONS.CONFIRM); },
    // The sidebar guard would suppress this whenever DOM focus happens to sit
    // inside the open panel — which on the roomier layouts it often does, since
    // the panel opens by itself when you land on a tile — and then Enter, whose
    // whole job is to hand that panel the keys, would have been dropped before
    // reaching this handler.
    //
    // `inputHandedOver` is the authority on who owns input here — the same one
    // the greying-out reads, and derived rather than announced. So gate on that
    // and not on where focus physically is. ignoreWhenInputFocused stays on, so
    // Enter in a text field still belongs to the field.
    ignoreWhenInSidebar: false,
  });

  /**
   * The minimap holding the keys: arrows drive the camera (held in WantCanvas), B / Escape hands back; no onConfirm,
   * which would claim the exclusive slot and swallow every A.
   */
  useInputActions({
    enabled: minimapFocused,
    captureInput: true,
    onNavigate: (dir) => {
      if (dir === 'up' || dir === 'down' || dir === 'left' || dir === 'right') {
        apiRef.current.wantCanvasRef.current?.panCamera(dir);
      }
    },
    /**
     * Done panning. On a phone that also means the map has finished its job and
     * is in the way of what it was used to find: it closes, and the board — with
     * the destination marked on it and the question about it — is what is left.
     * See handleMinimapMapClick, which is the same ending reached by tapping.
     */
    onCancel: handBackFromMinimap,
  });

  // Whether the detail sheet/panel is on screen. Named because two things read
  // it: the panel itself, and the phone's corner card, which exists only for as
  // long as this is false — see CanvasFocusFloatCard.
  const detailPanelOpen = (sidebar.showGlobal
    || addingThing
    || !!editingThing
    || !!cursorGroupShown
    || ((!!selectedWant || !!cursorThingRecord)
        && (!isMobileLayout
            || detailsAskedFor(selectedWant?.metadata?.id || selectedWant?.id)
            || detailsAskedFor(cursorThingRecord?.id))))
    // A board under review is a question about the board, and on a phone this
    // sheet IS the screen — leaving it up would ask the user to approve
    // something they cannot see. It stands aside for the length of the review
    // and comes back on its own, which is why this reads a state rather than
    // being closed and reopened by hand. Wide enough to show both and it simply
    // stays, greyed, behind the question. See canvasReviewStore.
    && !(isMobileLayout && canvasUnderReview);

  return {
    cursorThingRecord,
    cursorGroupShown,
    hasCanvasDetailTarget,
    listFocusedWantId,
    hasListDetailTarget,
    openCanvasDetails,
    detailSidebarOnScreen,
    detailPanelOpen,
  };
}
