import { create } from 'zustand';

/**
 * A question put to me holds the keys from the moment it is asked — a want's
 * suggestion (はい / いいえ) is the one so far.
 *
 * Pushed on top of wherever the keys were (focusOwner's 'question', above
 * everything), and popped when it is answered or goes: the keys are then
 * where they were before it was asked — the board, or the panel. Only one
 * question at a time; a new one replaces the one asked before it, keeping
 * what was under that one.
 *
 * Who it is (`holder`, the asking want's id) and which answer the keys are on
 * (`pointed`): the bubbles draw their ring and their A / B from this, and the
 * one input hook that answers it (the asking page's) moves `pointed`.
 */
export interface QuestionFocusState {
  holder: string | null;
  /** The answer the lens rests on — what A says. */
  pointed: string | null;
  hold: (holder: string, pointed: string | null) => void;
  release: (holder: string) => void;
  point: (label: string) => void;
}

export const useQuestionFocusStore = create<QuestionFocusState>((set, get) => ({
  holder: null,
  pointed: null,
  hold: (holder, pointed) => {
    if (get().holder === holder) return;
    set({ holder, pointed });
  },
  release: (holder) => {
    if (get().holder !== holder) return;
    set({ holder: null, pointed: null });
  },
  point: (label) => { if (get().pointed !== label) set({ pointed: label }); },
}));

export const isQuestionHeld = (): boolean => useQuestionFocusStore.getState().holder !== null;
