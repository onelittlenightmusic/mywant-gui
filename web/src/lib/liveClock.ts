import { useEffect, useRef } from 'react';
import { useAmbientTick } from '@/lib/ambientLayer';

/**
 * A live clock's time, kept on the page: what a date_and_time want with
 * `now` on shows, ticking a second at a time.
 *
 * The server says the want's time only when the minute changes (its second
 * is volatile: sent each second it made every page redraw — mywant 3cfe95e),
 * so the page counts on from the last time it was told. One way for every
 * surface that shows it (the board's clock tile, the want's card), so the
 * two never disagree.
 */

/** h, m, s now in a time zone (the browser's own when none, or unknown). */
export function nowIn(timeZone?: string): { h: number; m: number; s: number; ms: number } {
  const d = new Date();
  const ms = d.getMilliseconds();
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
      }).formatToParts(d);
      const get = (t: string) => Number(parts.find(p => p.type === t)?.value ?? 0);
      return { h: get('hour'), m: get('minute'), s: get('second'), ms };
    } catch { /* an unknown zone: the browser's own */ }
  }
  return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds(), ms };
}

/**
 * Seconds since 0:00 as a live clock has it at `now` (performance.now()):
 * counted on from `stateT` (the want's own time, seconds since 0:00) from
 * the moment it last changed; the browser's clock in `timeZone` until the
 * want has said one. Call every render with the want's current time.
 */
export function useLiveClockTime(stateT: number | undefined, timeZone?: string): (now: number) => number {
  const base = useRef<{ t: number; at: number } | null>(null);
  if (stateT === undefined) base.current = null;
  else if (base.current?.t !== stateT) base.current = { t: stateT, at: performance.now() };
  const zone = useRef(timeZone);
  zone.current = timeZone;
  return (now: number) => {
    if (base.current) return base.current.t + (now - base.current.at) / 1000;
    const n = nowIn(zone.current);
    return n.h * 3600 + n.m * 60 + n.s + n.ms / 1000;
  };
}

/**
 * Calls `onSecond(sec)` (whole seconds since 0:00, past 24h wrapping is the
 * caller's) at the ambient layer's pace, only when the second changes and
 * only while `el` is on screen — a card scrolled out of view writes nothing
 * (CLAUDE.md: what is not seen does not move). Off when `live` is false.
 */
export function useLiveSecond(
  live: boolean,
  timeAt: (now: number) => number,
  onSecond: (sec: number) => void,
  el?: React.RefObject<Element | null>,
): void {
  const seen = useRef(true);
  const shown = useRef(-1);
  useEffect(() => {
    const node = el?.current;
    if (!live || !node || typeof IntersectionObserver === 'undefined') { seen.current = true; return; }
    const io = new IntersectionObserver(entries => {
      seen.current = entries.some(e => e.isIntersecting);
      // Back in view: write the time at once rather than keep the stale one.
      if (seen.current) shown.current = -1;
    });
    io.observe(node);
    return () => io.disconnect();
  }, [live, el]);
  useAmbientTick(live ? (now) => {
    if (!seen.current) return;
    const sec = Math.floor(timeAt(now));
    if (sec === shown.current) return;
    shown.current = sec;
    onSecond(sec);
  } : null);
}
