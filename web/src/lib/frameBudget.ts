import { useLayoutEffect, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

/**
 * What may be given up while something is animating — decided in one place.
 *
 * Work that can wait or be skipped without anything being lost — an overlay
 * redrawn every frame, the board's news from the server, a re-measure of what
 * is in view — is marked as such where it is done (`droppable`, for a call;
 * `useDroppable`, for a drawing; `subscribeSSE(…, { droppable: true })`, for
 * an event) and says nothing more. Whether it runs now is decided here:
 *
 *   - nothing animating: it runs, and what it cost is measured;
 *   - something animating (`setAnimating` — the board moving, a character
 *     walking): it runs only if it cost no more than FRAME_BUDGET_MS last
 *     time — the call and the render it sets off, which is done at once
 *     (flushSync) so that it is measured; a transition inside it is not; dearer than that, it is given up for now and done once the
 *     animation is over (the latest of it, or every one in order — `mode`).
 *
 * So cheap work keeps going through a walk, and only what would drop frames
 * waits — measured, not guessed, and nothing in the animations or in the work
 * knows the rule.
 */

/** Dearer than this, work is given up while something animates. A frame is
 *  16ms; this leaves the animation the other half. */
export const FRAME_BUDGET_MS = 8;

const animatingBy = new Set<string>();
const listeners = new Set<() => void>();
const costs = new Map<string, number>();
/** Given up, 'latest': only the newest of each kind is kept. */
const waitingLatest = new Map<string, () => void>();
/** Given up, 'queue': every one, in order. */
const waitingQueue: Array<[string, () => void]> = [];

const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

/** Whether anything is animating now. */
/** Who says the board is animating now (lib/pageMeter's account of frames). */
export function animatingSources(): string[] { return [...animatingBy]; }

export function isAnimating(): boolean {
  return animatingBy.size > 0;
}

/**
 * An animation starting (on) or over (off), by a name of its own. When the
 * last is over, what was given up is done.
 */
/** Told when the board starts or stops animating (frameLoop starts its frames). */
export function onAnimatingChange(fn: (on: boolean) => void): () => void {
  const l = () => fn(isAnimating());
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function setAnimating(source: string, on: boolean): void {
  const was = isAnimating();
  if (on) animatingBy.add(source); else animatingBy.delete(source);
  if (isAnimating() === was) return;
  listeners.forEach(fn => fn());
  if (!isAnimating()) catchUp();
}

function noteCost(key: string, ms: number): void {
  const prev = costs.get(key);
  costs.set(key, prev === undefined ? ms : prev * 0.5 + ms * 0.5);
}

/** Whether work of this kind would be given up now. */
export function wouldGiveUp(key: string): boolean {
  return isAnimating() && (costs.get(key) ?? 0) > FRAME_BUDGET_MS;
}

function run(key: string, fn: () => void): void {
  const t0 = performance.now();
  try {
    // Rendered here, not later: the render it sets off is most of what it
    // costs, and a render left to React's own time (a transition, a timer's
    // update) would be measured as nothing — and never given up.
    flushSync(fn);
  } finally {
    noteCost(key, performance.now() - t0);
  }
}

function catchUp(): void {
  const queued = waitingQueue.splice(0);
  const latest = [...waitingLatest];
  waitingLatest.clear();
  for (const [key, fn] of queued) run(key, fn);
  for (const [key, fn] of latest) run(key, fn);
}

/**
 * Work that may be given up while something animates: done now, or — if it
 * is dear and something is animating — once the animation is over.
 * 'latest': only the newest given-up call of this key is done then.
 * 'queue': every one, in order (one of a key already waiting makes the next
 * wait behind it).
 */
export function droppable(key: string, fn: () => void, mode: 'latest' | 'queue' = 'latest'): void {
  if (mode === 'queue' && waitingQueue.some(([k]) => k === key)) { waitingQueue.push([key, fn]); return; }
  if (wouldGiveUp(key)) {
    if (mode === 'queue') waitingQueue.push([key, fn]);
    else waitingLatest.set(key, fn);
    return;
  }
  run(key, fn);
}

/**
 * A drawing that may be given up while something animates: whether to draw
 * it now. What drawing it costs (its render and commit) is measured each time
 * it is drawn; given up, it draws again once the animation is over.
 */
export function useDroppable(key: string): boolean {
  const animating = useSyncExternalStore(subscribe, isAnimating, isAnimating);
  const draw = !(animating && (costs.get(key) ?? 0) > FRAME_BUDGET_MS);
  const t0 = performance.now();
  useLayoutEffect(() => {
    if (draw) noteCost(key, performance.now() - t0);
  });
  return draw;
}
