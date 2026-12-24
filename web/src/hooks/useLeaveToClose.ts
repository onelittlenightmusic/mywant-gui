import { useEffect, useRef } from 'react';
import type React from 'react';

/**
 * Close what is being written in when the person goes elsewhere.
 *
 * An inline form — a new parameter's key, a label being edited — stayed open,
 * its Cancel and Save still showing, after the focus had gone on to another
 * card or the pointer had pressed somewhere else in the panel; nothing ever
 * shut it but its own ×. Now leaving is the ×: `onLeave` is called when focus
 * moves to something outside `ref`, or a press lands outside it.
 *
 * Not leaving: a press on the card's own padding (focus goes to the body, the
 * card still being where the person is), the window losing focus (another
 * app), or anything in a popup the form opened — a dialog, a listbox, or an
 * element marked data-keep-form-open.
 */
const KEEP = '[role="dialog"], [role="listbox"], [role="menu"], [data-keep-form-open]';

export function useLeaveToClose<T extends HTMLElement>(
  onLeave: () => void,
  active = true,
  /** The element to stay within, when it already has a ref of its own. */
  within?: React.RefObject<T | null>,
) {
  const own = useRef<T | null>(null);
  const ref = within ?? own;
  const leaveRef = useRef(onLeave);
  leaveRef.current = onLeave;

  useEffect(() => {
    if (!active) return;
    const outside = (t: EventTarget | null) => {
      const el = t as Element | null;
      const box = ref.current;
      if (!box || !el || !(el instanceof Element)) return false;
      if (box.contains(el)) return false;
      if (el.closest(KEEP)) return false;
      return el !== document.body && el !== document.documentElement;
    };
    const onFocusIn = (e: FocusEvent) => { if (outside(e.target)) leaveRef.current(); };
    const onPointerDown = (e: PointerEvent) => {
      const el = e.target as Element | null;
      if (el instanceof Element && ref.current && !ref.current.contains(el) && !el.closest(KEEP)) leaveRef.current();
    };
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [active, ref]);

  return ref;
}
