import { onPage } from '@/utils/pagePath';
import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useInputHandedOver } from '@/stores/focusOwner';
import { nativePanelPage, nativeCardPage } from '@/lib/nativeHost';

/** Marks the card a grid currently has selected. Set by every card grid. */
const SELECTED_CARD_SELECTOR = '[data-keyboard-nav-selected="true"]';

/**
 * The grey saying the keys are in the panel, mounted once at the root from the same fact as the panel's frame; the
 * selected card (data-keyboard-nav-selected) is raised through it; pointer-events off. The board keeps its own scrim
 * inside the canvas layer and opts out here.
 */
export const HandoverScrim: React.FC = () => {
  const handedOver = useInputHandedOver();
  const onCanvas = onPage(useLocation().pathname, '/canvas');
  // Not on a page that is one panel or one card inside an app: there is no
  // grid behind it to dim — the panel is all there is.
  const show = handedOver && !onCanvas && !nativePanelPage && !nativeCardPage;

  useEffect(() => {
    if (!show) return;
    // Queried once on the way in, not watched. The selection cannot change
    // while the grid is not the one listening — that is the whole point of the
    // state this draws — and re-finding it on a timer would cost a DOM sweep
    // per frame for something that does not move.
    const el = document.querySelector<HTMLElement>(SELECTED_CARD_SELECTOR);
    if (!el) return;
    el.classList.add('mw-focus-lift');
    return () => el.classList.remove('mw-focus-lift');
  }, [show]);

  if (!show) return null;
  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none"
      style={{ background: 'rgba(30, 34, 42, 0.55)' }}
    />
  );
};
