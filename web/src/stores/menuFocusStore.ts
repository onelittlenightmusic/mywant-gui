import { create } from 'zustand';

/**
 * The hamburger menu holds the keys while it is open — the stick too.
 *
 * It is drawn over everything (the board, the list, a panel), so it sits on top
 * of the focus stack (focusOwner's 'menu', under only a question put to me):
 * while it is up, the character does not walk, the roaming cursor does not
 * roam, and the stick's directions are the menu's, one entry at a time, as the
 * D-pad's are. The app's own menu (mywant-ios draws it natively from the
 * header message) is the same menu, so it is held the same way.
 *
 * The Header writes it; it is the only writer.
 */
interface MenuFocusState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const useMenuFocusStore = create<MenuFocusState>((set, get) => ({
  open: false,
  setOpen: (open) => { if (get().open !== open) set({ open }); },
}));

export const isMenuHeld = (): boolean => useMenuFocusStore.getState().open;
