import React, { useRef } from 'react';
import type { ResultPages } from './useResultPages';

/**
 * Swiping a card's answers: left advances (as the right control), right goes back; read as a decision, not followed,
 * with a generous threshold. A hold's 150ms overlay is cancelled by >10px movement; once up the face ignores pointers.
 */

/** How far across the card counts as a swipe rather than a slip of the thumb. */
const SWIPE_PX = 44;
/** How much more horizontal than vertical, so a scroll is never a deal. */
const SWIPE_RATIO = 1.4;

export function useSwipePages(pages: ResultPages): React.HTMLAttributes<HTMLElement> {
  const from = useRef<{ x: number; y: number; id: number } | null>(null);
  // A swipe ends in a click on the card, and the card opens the detail panel.
  // The one that follows the gesture is swallowed rather than the pointer
  // events stopped, because the click is what the board listens for.
  const swallowClick = useRef(false);

  if (pages.pages.length < 2) return {};

  return {
    // Vertical scrolling stays the browser's; horizontal comes here. Only set
    // on a card that has a deck, so an ordinary card's touch behaviour is
    // untouched.
    style: { touchAction: 'pan-y' },

    onPointerDown: (e) => {
      if (!e.isPrimary) return;
      from.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    },

    onPointerMove: (e) => {
      const start = from.current;
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * SWIPE_RATIO) return;
      // Decided. Cleared first, so the rest of this gesture is inert rather
      // than dealing a second card as the finger keeps going.
      from.current = null;
      swallowClick.current = true;
      // Pushing the card left is the deal, so it does what the right-hand
      // control does: advance. Same physical action, same result.
      pages.turn(dx < 0 ? -1 : 1);
    },

    onPointerUp: () => { from.current = null; },
    onPointerCancel: () => { from.current = null; },

    onClickCapture: (e) => {
      if (!swallowClick.current) return;
      swallowClick.current = false;
      e.stopPropagation();
      e.preventDefault();
    },
  };
}
