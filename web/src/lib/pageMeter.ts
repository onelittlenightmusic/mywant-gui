import { nativeHost, postToHost } from './nativeHost';
import { frameCount, takeFrameReasons } from './frameLoop';

/**
 * What this page did in the last minute, told to the app framing it (which
 * writes it beside its battery readings — the app's PowerMeter, a line a page):
 * an app runs several of these pages at once (the board, the minimap, a panel
 * kept warm, a card kept warm), each a whole copy of the GUI, and which of them
 * spends what could not be told apart from the outside.
 *
 * - fetches: what it read (the browser's resource timings) — how many, how
 *   much, and the routes that were most of it;
 * - frames: the frames the one frame loop ran (lib/frameLoop);
 * - events: the server's events it handled (api/sseClient);
 * - busyMs: how late a one-second timer came, summed — the time the page's
 *   one thread was taken up by something else (WebKit has no long-task
 *   timings to ask instead).
 *
 * In a browser it is kept on window.__mywantPageMeter, for a console to read.
 */
const EVERY_MS = 60_000;

let events = 0;
/** One of the server's events handled (api/sseClient). */
export function notePageEvent(): void { events++; }

let started = false;

export function startPageMeter(): void {
  if (started || typeof window === 'undefined' || typeof performance === 'undefined') return;
  started = true;
  try { performance.setResourceTimingBufferSize?.(2000); } catch { /* not settable */ }

  let busy = 0;
  let expected = performance.now() + 1000;
  setInterval(() => {
    const now = performance.now();
    busy += Math.max(0, now - expected);
    expected = now + 1000;
  }, 1000);

  let since = performance.now();
  let framesThen = frameCount();
  setInterval(() => {
    const now = performance.now();
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    performance.clearResourceTimings();
    const routes = new Map<string, { n: number; kb: number }>();
    let kb = 0;
    for (const e of entries) {
      const size = (e.transferSize || e.encodedBodySize || 0) / 1024;
      kb += size;
      let route = e.name;
      try { const u = new URL(e.name); route = (u.origin === location.origin ? '' : u.host) + u.pathname; } catch { /* as it is */ }
      route = route.replace(/[0-9a-f-]{16,}/g, ':id');
      const r = routes.get(route) ?? { n: 0, kb: 0 };
      r.n++; r.kb += size;
      routes.set(route, r);
    }
    const line = {
      page: location.pathname + location.search,
      visible: document.visibilityState,
      secs: Math.round((now - since) / 1000),
      fetches: entries.length,
      fetchKB: Math.round(kb),
      top: [...routes].sort((a, b) => b[1].kb - a[1].kb).slice(0, 5)
        .map(([route, r]) => `${r.n}x ${route} ${Math.round(r.kb)}KB`),
      frames: frameCount() - framesThen,
      // Why the frames went on (lib/frameLoop): the most of them first.
      frameWhy: Object.entries(takeFrameReasons()).sort((a, b) => b[1] - a[1]).slice(0, 6)
        .map(([k, n]) => `${n} ${k}`),
      events,
      busyMs: Math.round(busy),
      // The animations the browser itself is running (CSS, Web Animations):
      // drawn every frame by it, whatever lib/frameLoop does.
      ...runningAnimations(),
    };
    since = now;
    framesThen = frameCount();
    events = 0;
    busy = 0;
    if (nativeHost) postToHost({ type: 'meter', line });
    (window as unknown as { __mywantPageMeter?: unknown }).__mywantPageMeter = line;
  }, EVERY_MS);
}

/** How many animations are running, and the most common kinds (an animation
 *  name, or the element a script animates). */
function runningAnimations(): { anims: number; animTop: string[] } {
  if (typeof document.getAnimations !== 'function') return { anims: 0, animTop: [] };
  const running = document.getAnimations().filter(a => a.playState === 'running');
  const kinds = new Map<string, number>();
  for (const a of running) {
    const target = (a.effect as KeyframeEffect | null)?.target as Element | null;
    const what = target ? `${target.tagName.toLowerCase()}${target.getAttribute('class') ? '.' + String(target.getAttribute('class')).split(' ')[0] : ''}` : '?';
    const name = (a as CSSAnimation).animationName ?? 'script';
    const k = `${name} ${what}`;
    kinds.set(k, (kinds.get(k) ?? 0) + 1);
  }
  return {
    anims: running.length,
    animTop: [...kinds].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, n]) => `${n} ${k}`),
  };
}
