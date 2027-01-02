import { create } from 'zustand';

/** A face button of the pad. */
export type PadButtonId = 'A' | 'B' | 'X' | 'Y';
/** What each button is captioned with, for those that have something to say. */
export type PadLabels = Partial<Record<PadButtonId, string>>;

/**
 * Face-button labels from the focused control, over the canvas ones (canvasPadActions): a focused grid writes its
 * hint, usePadLabels merges it. One slot, last writer wins, cleared on leaving.
 */
interface PadActionStore {
  override: PadLabels;
  /** Pass null (or {}) to clear. */
  setPadOverride: (labels: PadLabels | null) => void;
}

export const usePadActionStore = create<PadActionStore>((set) => ({
  override: {},
  setPadOverride: (labels) => set({ override: labels ?? {} }),
}));
