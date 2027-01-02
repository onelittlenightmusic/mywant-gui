import type React from 'react';
import { useEffect, useState } from 'react';

/**
 * Panels come out of the button that opened them: closed, scaled down on the origin's centre; open, in place — the
 * difference in both axes, so a top or bottom header both work.
 */

/**
 * Opening is watched, closing is not: 260/140 ms, 26 apart — last out at 5 × 14 + 170 = 240 ms, back by 180.
 */
export const REVEAL_OPEN_MS = 170;
export const REVEAL_CLOSE_MS = 110;
/** How far apart consecutive items leave. Zero for a panel that moves as one. */
export const REVEAL_STAGGER_MS = 14;
/** A little past 1 on the way out: a spring settling, not a panel sliding. */
export const REVEAL_OPEN_EASE = 'cubic-bezier(0.34, 1.4, 0.5, 1)';
export const REVEAL_CLOSE_EASE = 'cubic-bezier(0.4, 0, 1, 1)';

/**
 * Whether this viewer has asked for less movement.
 *
 * An opening animation is decoration; every one of these panels works
 * identically without it. So it is dropped rather than shortened for anyone who
 * has said so at the OS level.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(() =>
    typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduce;
}

export interface RevealState {
  /** In the tree — true through the whole of a close, so the exit can be seen. */
  mounted: boolean;
  /** What the styles are animating towards. */
  shown: boolean;
  /** Where the opening control is, in viewport pixels, as of this opening. */
  origin: { x: number; y: number } | null;
  reduceMotion: boolean;
}

/**
 * Track open/close in three states so the exit is seen: closing stays mounted until the last item finishes; opening
 * mounts a frame before `shown`. `originSelector` is read when opening.
 */
export function useOriginReveal(open: boolean, originSelector: string, items = 1): RevealState {
  const reduceMotion = usePrefersReducedMotion();
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(open);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!open) {
      setShown(false);
      const id = setTimeout(
        () => setMounted(false),
        reduceMotion ? 0 : REVEAL_CLOSE_MS + REVEAL_STAGGER_MS * items,
      );
      return () => clearTimeout(id);
    }

    const el = document.querySelector(originSelector);
    if (el) {
      const r = el.getBoundingClientRect();
      setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    } else {
      setOrigin(null);
    }
    setMounted(true);

    // A frame is the right unit for "let the closed style be painted once", and
    // a timer is the fallback, because a hidden tab freezes
    // requestAnimationFrame outright — open a panel in a background tab and the
    // frame that was going to reveal it never comes.
    let done = false;
    const reveal = () => { if (!done) { done = true; setShown(true); } };
    const frame = requestAnimationFrame(() => requestAnimationFrame(reveal));
    const timer = setTimeout(reveal, 32);
    return () => { done = true; cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [open, originSelector, items, reduceMotion]);

  return { mounted, shown, origin, reduceMotion };
}

/**
 * The style carrying one thing between origin and rest: `rect` where it sits open, `order` its stagger place, `total`
 * how many (closing reversed); `transformOrigin` faces the button.
 */
export function revealStyle(
  state: RevealState,
  rect: { left: number; top: number; width: number; height: number },
  order = 0,
  total = 1,
): React.CSSProperties {
  const { shown, origin, reduceMotion } = state;
  if (reduceMotion) return {};

  const from = origin ?? { x: rect.left + rect.width / 2, y: rect.top + rect.height + 12 };
  const dx = from.x - (rect.left + rect.width / 2);
  const dy = from.y - (rect.top + rect.height / 2);
  const step = shown ? order : Math.max(0, total - 1 - order);

  return {
    transform: shown ? 'translate(0, 0) scale(1)' : `translate(${dx}px, ${dy}px) scale(0.2)`,
    opacity: shown ? 1 : 0,
    transformOrigin: `${dx >= 0 ? '100%' : '0%'} ${dy >= 0 ? '100%' : '0%'}`,
    transition: [
      `transform ${shown ? REVEAL_OPEN_MS : REVEAL_CLOSE_MS}ms ${shown ? REVEAL_OPEN_EASE : REVEAL_CLOSE_EASE}`,
      `opacity ${(shown ? REVEAL_OPEN_MS : REVEAL_CLOSE_MS) * 0.6}ms linear`,
    ].join(', '),
    transitionDelay: `${step * REVEAL_STAGGER_MS}ms`,
  };
}

/**
 * The style for a panel already anchored to its button: it grows from the `corner` nearest it.
 */
export function anchoredRevealStyle(state: RevealState, corner: string): React.CSSProperties {
  const { shown, reduceMotion } = state;
  if (reduceMotion) return {};
  return {
    transform: shown ? 'scale(1)' : 'scale(0.72)',
    opacity: shown ? 1 : 0,
    transformOrigin: corner,
    transition: [
      `transform ${shown ? REVEAL_OPEN_MS : REVEAL_CLOSE_MS}ms ${shown ? REVEAL_OPEN_EASE : REVEAL_CLOSE_EASE}`,
      `opacity ${(shown ? REVEAL_OPEN_MS : REVEAL_CLOSE_MS) * 0.7}ms linear`,
    ].join(', '),
  };
}
