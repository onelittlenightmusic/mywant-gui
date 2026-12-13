import { onFrame } from './frameLoop';
import { addAmbientTick } from './ambientLayer';

/**
 * Every endless CSS animation on the page, moved at the ambient layer's pace
 * (lib/ambientLayer) instead of the browser's every frame.
 *
 * What keeps moving is to be on the ambient layer or the frame loop
 * (CLAUDE.md, the rule for animations): a browser runs an animation every
 * frame for as long as it is on, still parts and all, and one running anywhere
 * keeps the page drawing sixty times a second. The rule's own way — a tick
 * that writes only when something changes — is still the better one; this is
 * for all the rest, as they are: a weather card's clouds, a spinner
 * (animate-spin), a waiting bell (animate-pulse), a glowing button, whatever
 * a card or a custom brings.
 *
 * Now and then (LOOK_MS, from the frame loop's look at what may move on its
 * own) the page's animations are looked over; one that repeats for ever
 * (iterations Infinity) and runs is paused and taken: from then on its time is
 * set at the ambient pace — 30 a second on a charger, 15 on the battery, none
 * while the page is not seen — and the browser draws it only then. One that
 * plays once (an entrance, a press) is left to the browser: it is over soon.
 *
 * Paused, it stays where it is while the board zooms (data-zooming), as the
 * board pauses everything then.
 */

const LOOK_MS = 250;
/** Each taken animation and the moment its time was 0 (performance.now). */
const taken = new Map<Animation, number>();
let lastLook = -Infinity;
let offTick: (() => void) | null = null;
let started = false;

function look(now: number): boolean {
  if (now - lastLook < LOOK_MS) return false;
  lastLook = now;
  for (const a of document.getAnimations()) {
    if (taken.has(a) || a.playState !== 'running') continue;
    if (a.effect?.getComputedTiming().iterations !== Infinity) continue;
    const at = typeof a.currentTime === 'number' ? a.currentTime : 0;
    a.pause();
    taken.set(a, now - at);
  }
  for (const a of taken.keys()) {
    const target = (a.effect as KeyframeEffect | null)?.target;
    if (a.playState === 'idle' || !target?.isConnected) taken.delete(a);
  }
  if (taken.size && !offTick) offTick = addAmbientTick(tick);
  if (!taken.size && offTick) { offTick(); offTick = null; }
  return false;
}

function tick(now: number): void {
  for (const [a, origin] of taken) {
    const target = (a.effect as KeyframeEffect | null)?.target;
    if (!target?.isConnected) continue;
    if (target.closest('[data-zooming]')) continue;
    try { a.currentTime = now - origin; } catch { /* gone meanwhile */ }
  }
}

/** Taken from here on, for the page's life. */
export function startAmbientAnimations(): void {
  if (started || typeof document === 'undefined' || !document.getAnimations) return;
  // Left to the browser, to compare (localStorage mywant.ambientAnimations = off).
  try { if (localStorage.getItem('mywant.ambientAnimations') === 'off') return; } catch { /* no storage */ }
  started = true;
  onFrame('ambientAnimations', look, 'follow');
}
