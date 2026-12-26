/**
 * The wants as last seen, kept in this browser (IndexedDB) so a page that
 * starts again draws them at once and the server's answer replaces them when
 * it comes — instead of an empty board until it does.
 *
 * A page starts again more often than it looks: iOS takes a backgrounded
 * app's web view away, and coming back loads the GUI afresh — on fly the
 * want list is ~2MB, and over a slow line the board stayed empty for seconds
 * (mywant-ios, 2026-11-02). Each server has its own origin, so its own copy.
 *
 * Only for drawing: nothing is sent from it, and the store's first real fetch
 * (fetchWants) takes over as before.
 */
import type { Want } from '@/types/want';
import { wantsFromWire } from '@/api/wantWire';

const DB = 'mywant-cache';
const STORE = 'kv';
// The shape the wants are kept in, in the key: a want kept in an older shape
// is not read (a store keeps a want whose hash has not changed, so one kept
// broken stays broken until it changes). v2: a want read from want-spec's
// document (api/wantWire.ts) — on 2026-12-05 a page that kept its wants while
// the engine's shape was changing kept them without their state, and showed
// a note empty that was not.
const KEY = 'wants-v2';
const SAVE_AFTER_MS = 4000;

function open(): Promise<IDBDatabase | null> {
  return new Promise(resolve => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => {
        // The wants kept in an older shape go.
        try { req.result.transaction(STORE, 'readwrite').objectStore(STORE).delete('wants'); } catch { /* nothing kept */ }
        resolve(req.result);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null); // no IndexedDB (a private window): nothing kept
    }
  });
}

/** The wants as last kept, or null. */
export async function loadWantSnapshot(): Promise<Want[] | null> {
  const db = await open();
  if (!db) return null;
  return new Promise(resolve => {
    try {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
      // Made the shape the board reads as they come back: a page that kept
      // wants as the server pushed them (want-spec's document, status an
      // object — wantHashCache before 2026-12-07) kept them so, and the
      // poll reads again only what changed — drawn without their state for
      // ever (an app's cards, "検索中…"). One already in that shape is left.
      // Without an id it is no want: the server's "created" answers were kept
      // among them until 2026-12-26 (wantStore's createWant).
      req.onsuccess = () => resolve(Array.isArray(req.result)
        ? wantsFromWire((req.result as Want[]).filter(w => w?.metadata?.id)) : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

let pending: Want[] | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

/** Keep these wants, a few seconds on — the latest of a burst of changes, once. */
export function saveWantSnapshot(wants: Want[]): void {
  pending = wants;
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    const wants = pending;
    pending = null;
    if (!wants) return;
    void open().then(db => {
      if (!db) return;
      try {
        db.transaction(STORE, 'readwrite').objectStore(STORE).put(wants, KEY);
      } catch {
        // too big for this browser, or a want it cannot clone: drawn from the server only
      }
    });
  }, SAVE_AFTER_MS);
}
