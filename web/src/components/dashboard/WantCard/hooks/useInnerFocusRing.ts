import { useEffect } from 'react';
import { FREE_CURSOR_ITEM_ATTR, warpFreeCursorToElement } from '@/hooks/useFreeCursorNav';
import { pickToward } from '@/hooks/useSpatialFocusNav';

/**
 * Where the caret goes when a card is operated: the card declares stops (data-inner-focus, one data-inner-focus-default)
 * and this walks them — default or first on entry, Tab wraps, arrows and D-pad by position (pickToward) unless a plugin
 * took them. Source order. Cards whose control is the keys, or that focus a moving target (ChoiceCardPlugin), declare
 * none; a card with focusable widgets must declare them.
 */

/** Marks an element as a stop in a card's inner-focus ring. */
export const INNER_FOCUS_ATTR = 'data-inner-focus';
/** Marks the stop the caret starts on. Falls back to the first stop. */
export const INNER_FOCUS_DEFAULT_ATTR = 'data-inner-focus-default';

/**
 * The frame marking the focused stop, drawn from `:focus` in the character's --mw-ring, by this hook for every plugin.
 */
export const INNER_FOCUS_RING_CLASS = 'mw-inner-focus-ring';

const ARROWS = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'];
const FORWARD = ['ArrowDown', 'ArrowRight'];

/** Whether a card declares anything to go into. */
export function declaresInnerFocus(root: HTMLElement | null): boolean {
  return stops(root).length > 0;
}

/** The ring's live members: declared, on screen, and able to take focus. */
function stops(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];
  return Array.from(root.querySelectorAll<HTMLElement>(`[${INNER_FOCUS_ATTR}]`))
    .filter(el => !el.hasAttribute('disabled') && el.offsetParent !== null);
}

export function useInnerFocusRing(
  rootRef: React.RefObject<HTMLElement | null>,
  isInnerFocused: boolean,
): void {
  // Dress the stops while operated: the ring class and the free-cursor tag (the cursor is confined to the card,
  // keyHoldingSurface); both removed on the way out.
  useEffect(() => {
    const root = rootRef.current;
    if (!isInnerFocused || !root) return;
    const marked = stops(root);
    marked.forEach(el => {
      el.classList.add(INNER_FOCUS_RING_CLASS);
      el.setAttribute(FREE_CURSOR_ITEM_ATTR, 'true');
    });
    return () => marked.forEach(el => {
      el.classList.remove(INNER_FOCUS_RING_CLASS);
      el.removeAttribute(FREE_CURSOR_ITEM_ATTR);
    });
  }, [isInnerFocused, rootRef]);

  // Arriving. Deliberately not dependent on the ring's contents: re-running
  // this on every re-render would drag the caret back to the default while the
  // user was walking the ring.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    if (!isInnerFocused) {
      // Hand the focus back rather than dropping it. A text box left focused
      // keeps swallowing keys that now belong to whatever the user stepped out
      // to; a bare blur is no better, because it leaves focus on <body> — the
      // nowhere state where neither the card nor the board answers. The ring
      // took the focus, so the ring returns it: to the sidebar's landing spot
      // when the card is the embedded copy, otherwise to the card itself.
      const ae = document.activeElement as HTMLElement | null;
      if (!ae || !root.contains(ae) || !ae.hasAttribute(INNER_FOCUS_ATTR)) return;
      const home = root.closest<HTMLElement>('[data-sidebar-primary="true"]') ?? root;
      home.focus();
      if (document.activeElement === ae) ae.blur();   // home refused it
      return;
    }

    const ring = stops(root);
    if (ring.length === 0) return;
    const target = ring.find(el => el.hasAttribute(INNER_FOCUS_DEFAULT_ATTR)) ?? ring[0];
    target.focus();
    // Bring the roaming cursor in with the caret, exactly as handing the keys to
    // a panel does (see handOverToSidebar). It is confined to this card from now
    // on, and a cursor left parked outside the boundary it now has would have to
    // be dragged back in before it did anything.
    warpFreeCursorToElement(target);
    // Caret to the end rather than a selection: coming back to a half-written
    // message should continue it, not replace it.
    if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) {
      try {
        const end = target.value.length;
        target.setSelectionRange(end, end);
      } catch {
        // Input types that refuse a selection range (number, range, …). The
        // focus is the part that matters; where the caret sits is a nicety.
      }
    }
  }, [isInnerFocused, rootRef]);

  // Walking. A plain DOM listener on the card rather than useInputActions: the
  // hooks there are arbitrated by a single exclusive capture slot, and this is
  // the opposite of exclusive — it is what handles the keys nobody claimed.
  // Bubble phase on the card means a plugin's captureInput binding, which stops
  // the event outright, is never second-guessed here.
  useEffect(() => {
    const root = rootRef.current;
    if (!isInnerFocused || !root) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const isTab = e.key === 'Tab';
      const isArrow = ARROWS.includes(e.key);
      if (!isTab && !isArrow) return;

      const ring = stops(root);
      if (ring.length < 2) return;   // nowhere to step; leave Tab to the browser

      const here = ring.indexOf(document.activeElement as HTMLElement);
      // By where they are, when there is something that way.
      const toward = isArrow && here >= 0 ? pickToward(ring[here], ring, e.key) : null;
      if (toward) {
        e.preventDefault();
        e.stopPropagation();
        toward.focus();
        return;
      }
      const forward = isTab ? !e.shiftKey : FORWARD.includes(e.key);
      const next = here < 0
        ? (forward ? 0 : ring.length - 1)
        : (here + (forward ? 1 : -1) + ring.length) % ring.length;

      e.preventDefault();
      e.stopPropagation();
      ring[next].focus();
    };

    root.addEventListener('keydown', onKeyDown);
    return () => root.removeEventListener('keydown', onKeyDown);
  }, [isInnerFocused, rootRef]);
}
