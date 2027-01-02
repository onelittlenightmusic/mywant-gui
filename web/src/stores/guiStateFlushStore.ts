import { create } from 'zustand';

interface GuiStateFlushStore {
  /** Set by Dashboard while it is mounted; null when nothing owns a cursor. */
  flush: (() => Promise<void>) | null;
  setFlush: (fn: (() => Promise<void>) | null) => void;
}

/**
 * Write the character's position to the server now, before switching worlds (gui_state writes are debounced 800ms
 * and the server snapshots the world being left). Awaited by every world switch; a small store as worldSpawnStore.
 */
export const useGuiStateFlushStore = create<GuiStateFlushStore>((set) => ({
  flush: null,
  setFlush: (fn) => set({ flush: fn }),
}));
