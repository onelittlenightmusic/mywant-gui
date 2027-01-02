import { create } from 'zustand';

/**
 * A question put to me (a want's はい / いいえ) holds the keys from when asked (focusOwner 'question', above all);
 * questions stack, and the last gone returns the keys where they were. `holder` and `pointed` draw the ring and A / B.
 */
export interface QuestionFocusState {
  holder: string | null;
  /** Under the holder, the latest last: who holds the keys when it goes. */
  waiting: { holder: string; pointed: string | null }[];
  /** The answer the lens rests on — what A says. */
  pointed: string | null;
  hold: (holder: string, pointed: string | null) => void;
  release: (holder: string) => void;
  point: (label: string) => void;
}

export const useQuestionFocusStore = create<QuestionFocusState>((set, get) => ({
  holder: null,
  pointed: null,
  waiting: [],
  hold: (holder, pointed) => {
    const { holder: was, pointed: wasPointed, waiting } = get();
    if (was === holder) return;
    const under = waiting.filter(w => w.holder !== holder);
    if (was) under.push({ holder: was, pointed: wasPointed });
    set({ holder, pointed, waiting: under });
  },
  release: (holder) => {
    const { holder: top, waiting } = get();
    if (top !== holder) {
      if (waiting.some(w => w.holder === holder)) set({ waiting: waiting.filter(w => w.holder !== holder) });
      return;
    }
    const next = waiting[waiting.length - 1];
    set(next ? { holder: next.holder, pointed: next.pointed, waiting: waiting.slice(0, -1) } : { holder: null, pointed: null });
  },
  point: (label) => { if (get().pointed !== label) set({ pointed: label }); },
}));

export const isQuestionHeld = (): boolean => useQuestionFocusStore.getState().holder !== null;
