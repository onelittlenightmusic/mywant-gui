import React, { useLayoutEffect, useRef } from 'react';

/**
 * Enter animation for grid children with `data-flip-key`: a new key pops in (not on the first commit), on the first
 * element child, not the wrapper, whose position useReorderableGroup's FLIP measures (`data-reorder-id`).
 * @param childrenSignature changes exactly when the set of `data-flip-key` children changes.
 * @param firstCount how many of the first cards pop in when the grid first shows (0: none); capped.
 */
export function useGridMotion(containerRef: React.RefObject<HTMLElement | null>, childrenSignature: string, firstCount = 0) {
  const prevKeysRef = useRef<Set<string>>(new Set());
  const firstRunRef = useRef(true);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const els = Array.from(container.querySelectorAll<HTMLElement>('[data-flip-key]'));
    const nextKeys = new Set<string>();
    let index = 0;
    for (const el of els) {
      const key = el.dataset.flipKey as string;
      nextKeys.add(key);
      const i = index++;
      if (firstRunRef.current ? i >= firstCount : prevKeysRef.current.has(key)) continue;
      const target = (el.firstElementChild as HTMLElement | null) ?? el;
      target.classList.remove('animate-card-enter');
      void target.offsetWidth;
      target.classList.add('animate-card-enter');
    }
    firstRunRef.current = false;
    prevKeysRef.current = nextKeys;
  }, [containerRef, childrenSignature, firstCount]);
}

/*
 * Deliberately no exit animation counterpart. Keeping a deleted card mounted
 * for a fade means splicing a phantom entry back into the list the grid maps
 * over, and that list's indexes are the same ones WantCard/ThingCard hand to
 * the reorder engine — a ghost shifts every following card's reorder index.
 * A stale ghost also holds an empty grid slot open. Removal stays instant.
 */
