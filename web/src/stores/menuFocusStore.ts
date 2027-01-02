import { create } from 'zustand';

/**
 * The hamburger menu holds the keys and the stick while open (focusOwner 'menu', under only a question): no walking,
 * the stick steps its entries. The app's native menu is held the same way. Written only by the Header.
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
