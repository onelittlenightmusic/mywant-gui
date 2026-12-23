import { create } from 'zustand';

/**
 * Which card is being operated right now — its slider taking the arrows, its
 * agent box taking the typing.
 *
 * One fact, two readers that must never disagree: the input layer drops every
 * key but Escape while it is set (see useInputActions), and the surfaces behind
 * the card grey themselves out. They used to be two separate flags written by
 * two separate effects in WantCard, and only one of them let go on unmount — so
 * Escape, which both leaves inner focus AND closes the detail sidebar, took the
 * card away before its "I am no longer being operated" could run. Input came
 * back to the board; the grey stayed. Anything that can be true in one place and
 * false in the other eventually will be, so there is now exactly one.
 *
 * A *claim*, not a setter. The card claims while it is mounted and inner
 * focused, and releases on the way out — including the way out that is being
 * unmounted mid-edit. Release is guarded by ownership, so a card leaving the
 * screen cannot clear a claim another card has since taken.
 *
 * The state lives here rather than inside the card because the grey is drawn far
 * away from it: the board's scrim is in WantCanvas, the list's in Dashboard. The
 * codebase already bridges this kind of gap with a store (see worldSpawnStore).
 */

/**
 * Which copy of a card is claiming. The same want is on screen twice on the
 * dashboard — the grid's card and the one embedded in the detail sidebar — and
 * only one of them is ever the one being operated.
 */
export type InnerFocusScope = 'grid' | 'sidebar';

interface CardInnerFocusStore {
  /** The want whose card is being operated, or null. */
  activeWantId: string | null;
  activeScope: InnerFocusScope;
  claim: (wantId: string | null, scope: InnerFocusScope) => void;
  /** Give it up — but only if this claimant still holds it. */
  release: (wantId: string | null, scope: InnerFocusScope) => void;
}

export const useCardInnerFocusStore = create<CardInnerFocusStore>((set, get) => ({
  activeWantId: null,
  activeScope: 'grid',
  claim: (wantId, scope) => set({ activeWantId: wantId, activeScope: scope }),
  release: (wantId, scope) => {
    const s = get();
    if (s.activeWantId !== wantId || s.activeScope !== scope) return;
    set({ activeWantId: null });
  },
}));

/** Is any card being operated? The non-React read, for the input layer. */
export function isAnyCardInnerFocused(): boolean {
  return useCardInnerFocusStore.getState().activeWantId !== null;
}

/**
 * What L1 / R1 (Shift+Tab / Tab) do inside the card that holds the keys.
 *
 * The bumpers are "the one before, the one after" of the innermost thing that
 * holds the keys (focusOwner's inside-out order): the panel's tabs while the
 * panel has them, and — once a card is being operated, the 'card' level — that
 * card's own pages or slides. While the card holds them, they go nowhere else:
 * not to the panel's tabs behind it, which B (out of the card) gets back to.
 *
 * A card with something to turn hands its turner over while it is operated; a
 * card with nothing to turn hands nothing, and the bumpers do nothing in it.
 */
type PageTurner = (delta: 1 | -1) => void;
let pageTurner: PageTurner | null = null;

/** Lend the turner for as long as the card is operated; returns the release. */
export function lendCardPageTurner(turn: PageTurner): () => void {
  pageTurner = turn;
  return () => { if (pageTurner === turn) pageTurner = null; };
}

/**
 * L1 / R1, asked of the card first: true when a card holds the keys (whether
 * or not it had anything to turn), so the press goes no further.
 */
export function cardTakesTab(delta: 1 | -1): boolean {
  if (!isAnyCardInnerFocused()) return false;
  pageTurner?.(delta);
  return true;
}

/**
 * Keyboard Tab, which a card without pages keeps for walking what it marks to
 * pick (useInnerFocusRing): taken only when there is something to turn.
 */
export function cardTakesTabKey(delta: 1 | -1): boolean {
  if (!isAnyCardInnerFocused() || !pageTurner) return false;
  pageTurner(delta);
  return true;
}
