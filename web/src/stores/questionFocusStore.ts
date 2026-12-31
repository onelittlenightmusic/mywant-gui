import { create } from 'zustand';

/**
 * A question put to me holds the keys from the moment it is asked — a want's
 * suggestion (はい / いいえ) is the one so far.
 *
 * Pushed on top of wherever the keys were (focusOwner's 'question', above
 * everything), and popped when it is answered or goes. Questions stack: one
 * asked while another is up holds the keys over it, and when it goes the one
 * under it holds them again (where its lens was); when the last goes, the
 * keys are where they were before the first was asked — the board, or the
 * panel. One that goes while under another is only taken out.
 *
 * Who it is (`holder`, the asking want's id) and which answer the keys are on
 * (`pointed`): the bubbles draw their ring and their A / B from this, and the
 * one input hook that answers it (the asking page's) moves `pointed`.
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
