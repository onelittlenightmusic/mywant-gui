import { create } from 'zustand';

/**
 * The bubble over a panel's card — what its want is saying, and a question
 * it asks with its choices — as a stop of the panel's walk: ↑ from the card
 * reaches it, and there ← → pick among its choices and A answers, ↓ or B go
 * back to the card (2026-12-24: "サイドバーの中の吹き出しもフォーカス可能に").
 *
 * The panel (WantDetailsSidebar) owns the walk and says when the bubble is
 * stood on; the bubble (an extension's panelIdentitySpeech) says whether it is
 * there, answers the keys while stood on, and asks to leave.
 */
interface PanelSpeechFocusState {
  /** A bubble is showing over the panel's card. */
  present: boolean;
  /** The keys are on it. */
  focused: boolean;
  /** Bumped when the bubble hands the keys back to the card. */
  leaveRequest: number;
  setPresent: (present: boolean) => void;
  setFocused: (focused: boolean) => void;
  leave: () => void;
}

export const usePanelSpeechFocus = create<PanelSpeechFocusState>((set, get) => ({
  present: false,
  focused: false,
  leaveRequest: 0,
  setPresent: (present) => { if (get().present !== present) set({ present }); },
  setFocused: (focused) => { if (get().focused !== focused) set({ focused }); },
  leave: () => set(s => ({ focused: false, leaveRequest: s.leaveRequest + 1 })),
}));
