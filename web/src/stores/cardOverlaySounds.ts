import { useEffect, useRef } from 'react';
import { useCardOverlayStore } from './cardOverlayStore';
import { useWantStore } from './wantStore';
import { playSound } from '@/utils/sounds';

/** When an action was last chosen on an overlay (overlayChosen). */
let chosenAt = 0;
/** How long after a choice the overlay closing is still that choice's. */
const CHOSEN_CLOSE_MS = 400;

/**
 * An action chosen on an overlay: its own sound, felt too (overlayChoose's
 * feel). The overlay closing because of it stays quiet: one press, one sound.
 */
export function overlayChosen(): void {
  chosenAt = Date.now();
  playSound('overlayChoose');
}

/** What an action overlay opening and closing sounds like. One definition. */
let lastAt = { open: 0, close: 0 };
/** One opening heard once: a card and its copy in the panel each show a grid,
 *  and a store saying so as well — all within a frame or two of each other. */
const ONCE_MS = 200;
const soundOverlay = (open: boolean) => {
  const now = Date.now();
  if (!open && now - chosenAt < CHOSEN_CLOSE_MS) return;
  const key = open ? 'open' : 'close';
  if (now - lastAt[key] < ONCE_MS) return;
  lastAt = { ...lastAt, [key]: now };
  // Coming up is felt as well as heard (overlayOpen's feel); going away is not.
  playSound(open ? 'overlayOpen' : 'handoverOut');
};

/**
 * An overlay coming up, whatever holds its open/closed — said by the grid
 * itself as it appears (OverlayActionGrid), so overlays kept in neither store
 * nor a field card (a delete confirm, the board's bubbles) are heard too. The
 * same sound as the stores' within a press is played once (playSound's dedupe).
 */
export function overlayShown(): void {
  soundOverlay(true);
}

/**
 * A card's action overlay opening and closing is sounded from the fact (wantStore quickActionsWantId, cardOverlayStore),
 * not from each of its doors. Installed once in main.tsx.
 */
export function installCardOverlaySounds(): void {
  const sound = soundOverlay;

  // Only the null ↔ non-null crossing. Moving the overlay straight from one
  // card to another is still "an overlay is open" and should not re-fire; the
  // ids differ but the fact has not changed.
  let entityOpen = useCardOverlayStore.getState().openCardId !== null;
  useCardOverlayStore.subscribe((s) => {
    const open = s.openCardId !== null;
    if (open === entityOpen) return;
    entityOpen = open;
    sound(open);
  });

  let wantOpen = useWantStore.getState().quickActionsWantId !== null;
  useWantStore.subscribe((s) => {
    const open = s.quickActionsWantId !== null;
    if (open === wantOpen) return;
    wantOpen = open;
    sound(open);
  });
}

/**
 * The same for an overlay kept in component state (the sidebar's field cards): sounded on the value changing; the
 * ref starts at the current value so a card mounting open does not announce.
 */
export function useCardOverlaySound(open: boolean): void {
  const prev = useRef(open);
  useEffect(() => {
    if (open === prev.current) return;
    prev.current = open;
    soundOverlay(open);
  }, [open]);
}
