import { create } from 'zustand';

/**
 * The parameter the board points at: a form's dot underfoot names it here and its card in the detail lights up.
 */
interface ParamSpotlight {
  wantId: string;
  param: string;
}

interface ParamSpotlightStore {
  spotlight: ParamSpotlight | null;
  /** Point at a parameter, or clear when the cursor steps off. */
  setSpotlight: (s: ParamSpotlight | null) => void;
}

export const useParamSpotlightStore = create<ParamSpotlightStore>((set) => ({
  spotlight: null,
  setSpotlight: (s) =>
    set((prev) => {
      const a = prev.spotlight, b = s;
      if (a === b || (a && b && a.wantId === b.wantId && a.param === b.param)) return prev;
      return { spotlight: b };
    }),
}));
