import { useCallback, useRef } from 'react';

/**
 * The same function on every render, calling the latest `fn` — so a card in a
 * memo keeps its memo while the page makes its handlers afresh each render.
 * Absent stays absent: a card tells by it whether it may (an action greyed).
 * (2026-12-25, the want list: 1,887 card renders over 4 steps → 6.)
 */
export function useStable<A extends unknown[], R>(fn: ((...a: A) => R) | undefined): ((...a: A) => R) | undefined {
  const ref = useRef(fn);
  ref.current = fn;
  const stable = useCallback((...a: A) => ref.current!(...a), []);
  return fn ? stable : undefined;
}
