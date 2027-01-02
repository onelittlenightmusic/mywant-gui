import { create } from 'zustand';

/**
 * Which entity card shows its action overlay, shared by every grid but the want dashboard (wantStore
 * quickActionsWantId), so Shift+Enter / Start work alike. IDs are namespaced (`entityCardId`).
 */
interface CardOverlayStore {
  openCardId: string | null;
  setOpenCardId: (id: string | null) => void;
  /** Opens `id`, or closes the overlay if `id` is already the open one. */
  toggleCardOverlay: (id: string | null) => void;
}

export const useCardOverlayStore = create<CardOverlayStore>((set, get) => ({
  openCardId: null,
  setOpenCardId: (id) => set({ openCardId: id }),
  toggleCardOverlay: (id) =>
    set({ openCardId: id !== null && get().openCardId === id ? null : id }),
}));

/** Builds the namespaced card id used as EntityCard's `navId`. */
export function entityCardId(scope: string, name: string): string {
  return `${scope}:${name}`;
}
