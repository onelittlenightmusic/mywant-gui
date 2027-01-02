import type { Want } from '@/types/want';
import { wantsFromWire } from './wantWire';
import { useEffect, useRef } from 'react';
import { subscribeSSE, onSSEReconnect } from './sseClient';

/**
 * What changed on the board, heard once here: `board_changed` (board_changed.go) with the wants and things, a burst as
 * one; a reconnected stream is told `all`. An older server's `want_changed` and `thing_changed` are told the same way.
 */
export interface BoardChange {
  wants: string[];
  things: string[];
  /** Everything may have changed: a world opened, the stream came back. */
  all: boolean;
  /** The changed wants the server sent with the change (engine
   *  board_changed.go), as they are now: what is here needs no reading. */
  pushed?: Want[];
}

type Listener = (change: BoardChange) => void;

const listeners = new Set<Listener>();
let attached = false;

/**
 * At most one telling every TELL_EVERY_MS: after quiet at once, those following gathered into one.
 */
const TELL_EVERY_MS = 500;
let lastTold = 0;
let gathered: BoardChange | null = null;
let gatherTimer: ReturnType<typeof setTimeout> | null = null;

function tellNow(change: BoardChange) {
  lastTold = Date.now();
  listeners.forEach((fn) => {
    try { fn(change); } catch (e) { console.error('[boardSync]', e); }
  });
}

function gather(a: BoardChange | null, b: BoardChange): BoardChange {
  if (!a) return b;
  // A want pushed again: its newer self.
  const pushed = new Map<string, Want>();
  for (const w of [...(a.pushed ?? []), ...(b.pushed ?? [])]) {
    const id = w.metadata?.id;
    if (id) pushed.set(id, w);
  }
  return {
    wants: [...new Set([...a.wants, ...b.wants])],
    things: [...new Set([...a.things, ...b.things])],
    all: a.all || b.all,
    pushed: [...pushed.values()],
  };
}

/**
 * A page not seen (a panel kept warm behind the board, the app's minimap
 * while it is away, a browser tab in the background) is told nothing: what
 * changed is gathered, and told once — as everything, so whoever reads reads
 * it all — when the page is seen again (an app runs several pages at once).
 */
let unseen: BoardChange | null = null;
const pageHidden = () => typeof document !== 'undefined' && document.hidden;

function tell(change: BoardChange) {
  if (pageHidden()) { unseen = gather(unseen, change); return; }
  const since = Date.now() - lastTold;
  if (!gatherTimer && since >= TELL_EVERY_MS) { tellNow(change); return; }
  gathered = gather(gathered, change);
  if (!gatherTimer) {
    gatherTimer = setTimeout(() => {
      gatherTimer = null;
      const c = gathered;
      gathered = null;
      if (c) tellNow(c);
    }, Math.max(0, TELL_EVERY_MS - since));
  }
}

function attach() {
  if (attached) return;
  attached = true;
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (pageHidden() || !unseen) return;
      unseen = null;
      tell({ wants: [], things: [], all: true });
    });
  }
  subscribeSSE<{ wants?: string[]; things?: string[]; all?: boolean; data?: Want[] }>('board_changed', (d) => {
    tell({ wants: d?.wants ?? [], things: d?.things ?? [], all: !!d?.all, pushed: d?.data ? wantsFromWire(d.data) : undefined });
  }, { droppable: true });
  // An older server.
  subscribeSSE<string[] | string>('want_changed', (ids) => {
    tell({ wants: Array.isArray(ids) ? ids : ids ? [ids] : [], things: [], all: false });
  }, { droppable: true });
  subscribeSSE<string>('thing_changed', (id) => {
    tell({ wants: [], things: id ? [String(id)] : [], all: false });
  }, { droppable: true });
  onSSEReconnect(() => tell({ wants: [], things: [], all: true }));
}

/** Hear what changed on the board. Returns the way to stop. */
export function onBoardChanged(fn: Listener): () => void {
  attach();
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** onBoardChanged for a component, always calling its latest handler. */
export function useBoardChanged(fn: Listener): void {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => onBoardChanged((c) => ref.current(c)), []);
}

/** Whether a change touches any of these wants (or everything). */
export function touchesWants(c: BoardChange): boolean {
  return c.all || c.wants.length > 0;
}

/** Whether a change touches any thing (or everything). */
export function touchesThings(c: BoardChange): boolean {
  return c.all || c.things.length > 0;
}
