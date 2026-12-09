import { isAnimating, onAnimatingChange, animatingSources } from './frameBudget';

/**
 * The one frame loop: everything that does something each frame — follows a
 * tile with a bubble, eases the camera, reads the pad — is a piece of work put
 * on it (onFrame), not a requestAnimationFrame loop of its own. Twelve of those
 * ran on an idle board, every frame, for ever: the phone's CPU and GPU were each
 * spending what its screen did (Power Profiler, 2026-12-05), with nothing moving.
 *
 * So how often frames come is decided here, once, for all of it:
 *
 * - Every frame, while there is something to move: the board animating
 *   (frameBudget — a zoom, a scroll, a walk), a piece of work saying it is
 *   still under way (it returns true: a glide not settled, a stick held, a
 *   bubble whose tile moved), or a moment after an input (a key, a touch, the
 *   wheel, a pad — wakeFrames).
 * - Otherwise none. Work that follows what may move on its own (kind 'follow':
 *   a tile placed by the server, someone else's character) is looked at now and
 *   then instead — IDLE_MS apart, longer on the battery — and if it finds
 *   something moved, the frames come again. Work that only answers input (kind
 *   'input') waits for it.
 *
 * On the battery (setPowerSource — the app says so; a browser's Battery API
 * where it has one) the looks between are further apart. What moves is drawn
 * every frame either way: a walk is as smooth on the battery.
 */
export type FrameWork = (now: number) => boolean | void;
export type FrameKind = 'follow' | 'input';
export type PowerSource = 'battery' | 'charging' | 'unknown';

/** How long after an input the frames keep coming, ms. */
const WAKE_MS = 600;
/** How far apart the looks are while nothing moves, ms — by power source. */
const IDLE_MS: Record<PowerSource, number> = { charging: 250, unknown: 250, battery: 1000 };

interface Entry { name: string; work: FrameWork; kind: FrameKind }
const entries = new Set<Entry>();
let raf = 0;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let wakeUntil = 0;
let power: PowerSource = 'unknown';
const powerListeners = new Set<(p: PowerSource) => void>();

/** Puts `work` on the loop (`name` says whose, in an error). Returns its removal. */
export function onFrame(name: string, work: FrameWork, kind: FrameKind = 'follow'): () => void {
  const entry = { name, work, kind };
  entries.add(entry);
  wakeFrames(WAKE_MS, `added:${name}`);
  return () => { entries.delete(entry); };
}

/** Frames now, and for a moment after: an input came, or something was set
 *  going that work on the loop will carry out. */
export function wakeFrames(ms = WAKE_MS, reason = 'input'): void {
  noteWhy(`woken:${reason}`);
  wakeUntil = Math.max(wakeUntil, performance.now() + ms);
  start();
}

/** Where the power comes from now — the app framing the page says so. */
export function setPowerSource(p: PowerSource): void {
  if (p === power) return;
  power = p;
  powerListeners.forEach(fn => fn(p));
  if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; idle(); }
}

export function powerSource(): PowerSource { return power; }

export function onPowerSource(fn: (p: PowerSource) => void): () => void {
  powerListeners.add(fn);
  return () => { powerListeners.delete(fn); };
}

function runAll(now: number, kinds: FrameKind[] | null): boolean {
  let busy = false;
  for (const e of [...entries]) {
    if (kinds && !kinds.includes(e.kind)) continue;
    try {
      if (e.work(now) === true) { busy = true; if (!kinds) noteWhy(`work:${e.name}`); }
    } catch (err) {
      console.error(`[frameLoop] ${e.name} failed`, err);
    }
  }
  return busy;
}

let frames = 0;
/** The frames run so far (lib/pageMeter). */
export function frameCount(): number { return frames; }

/** Why frames went on, since last asked (lib/pageMeter): which work said it
 *  was under way, who had the board animating, a wake after an input. */
const why = new Map<string, number>();
const noteWhy = (k: string) => why.set(k, (why.get(k) ?? 0) + 1);
export function takeFrameReasons(): Record<string, number> {
  const out = Object.fromEntries(why);
  why.clear();
  return out;
}

function frame(now: number): void {
  raf = 0;
  frames++;
  const busy = runAll(now, null);
  if (isAnimating()) for (const s of animatingSources()) noteWhy(`animating:${s}`);
  if (performance.now() < wakeUntil) noteWhy('wake');
  if (busy || isAnimating() || performance.now() < wakeUntil) {
    // One loop: work that woke the frames while it ran (wakeFrames → start)
    // has already asked for the next one. Asking again made it two loops, then
    // four — every work run many times a frame, the stick's walk with it, so a
    // character held going sped up the longer it went.
    if (!raf) raf = requestAnimationFrame(frame);
  } else if (!raf) {
    idle();
  }
}

function start(): void {
  if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
  if (!raf && typeof requestAnimationFrame !== 'undefined') raf = requestAnimationFrame(frame);
}

/** Nothing moving: a look now and then at what may move on its own. */
function idle(): void {
  if (idleTimer || raf) return;
  idleTimer = setTimeout(() => {
    idleTimer = null;
    if (raf) return;
    if (runAll(performance.now(), ['follow'])) start();
    else idle();
  }, IDLE_MS[power]);
}

if (typeof window !== 'undefined') {
  // The board set moving: frames at once.
  onAnimatingChange(on => { if (on) start(); });
  // An input: what answers it runs (the stick, the pad, the camera after it).
  const wake = (e: Event) => wakeFrames(WAKE_MS, e.type);
  for (const type of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'wheel', 'touchstart', 'gamepadconnected', 'resize'] as const) {
    window.addEventListener(type, wake, { passive: true, capture: true });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wakeFrames(WAKE_MS, 'visible'); });
  // A browser that says how it is powered.
  const nav = navigator as Navigator & { getBattery?: () => Promise<{ charging: boolean; addEventListener: (t: string, f: () => void) => void }> };
  nav.getBattery?.().then(b => {
    const read = () => setPowerSource(b.charging ? 'charging' : 'battery');
    read();
    b.addEventListener('chargingchange', read);
  }).catch(() => {});
}
