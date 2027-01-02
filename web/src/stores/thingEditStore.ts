import { create } from 'zustand';
import { ThingRecord } from '@/types/thing';

/**
 * "Open the editor for this thing": the card asks by name and the page owning a sidebar answers (as wantSeedStore);
 * cleared on arrival.
 */
interface ThingEditStore {
  /** The thing whose editor should open, or null. */
  record: ThingRecord | null;
  requestEdit: (record: ThingRecord) => void;
  consume: () => void;
}

export const useThingEditStore = create<ThingEditStore>((set) => ({
  record: null,
  requestEdit: (record) => set({ record }),
  consume: () => set({ record: null }),
}));

/** Ask from outside React — the card's overlay handler runs as a plain callback. */
export function requestThingEdit(record: ThingRecord): void {
  useThingEditStore.getState().requestEdit(record);
}
