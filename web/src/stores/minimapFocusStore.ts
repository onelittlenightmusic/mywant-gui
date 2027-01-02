import { create } from 'zustand';
import { setMinimapCursorActive } from '@/hooks/useInputActions';

/**
 * Whether input is handed to the minimap: the keys are here (useInputHandedOver) while the stick stays with the
 * board to move the camera; the character does not move. The one writer of setMinimapCursorActive.
 */
interface MinimapFocusStore {
  focused: boolean;
  /** Take the keys. Deliberate acts only — see handOverToMinimap. */
  enter: () => void;
  /** Hand them back to the board. */
  exit: () => void;
}

export const useMinimapFocusStore = create<MinimapFocusStore>((set) => ({
  focused: false,
  enter: () => { setMinimapCursorActive(true);  set({ focused: true }); },
  exit:  () => { setMinimapCursorActive(false); set({ focused: false }); },
}));

/** The non-React read, for the rAF poll loops that must see it the same frame. */
export function isMinimapFocused(): boolean {
  return useMinimapFocusStore.getState().focused;
}

/*
 * The two named moves live in stores/focusOwner.ts, with the sidebar's.
 * Handing the keys here has to take them off whoever had them, and only
 * something that knows all four owners can do that — which is how the panel
 * and this could both be focused at once before.
 */
