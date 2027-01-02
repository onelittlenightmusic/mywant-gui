import { create } from 'zustand';

/**
 * Which card is being operated (its slider, its agent box): one claim read by the input layer (every key but Escape
 * dropped) and the scrims behind; released on unmount, guarded by ownership.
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
 * L1 / R1 (Shift+Tab / Tab) inside the card holding the keys turn its own pages or slides and go nowhere else; a card
 * with nothing to turn does nothing.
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
