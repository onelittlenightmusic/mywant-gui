/**
 * The wants as last seen, kept in IndexedDB so a restarted page (iOS drops a backgrounded web view) draws them at
 * once until the server answers. For drawing only; fetchWants takes over.
 */
import type { Want } from '@/types/want';
import { wantsFromWire } from '@/api/wantWire';

const DB = 'mywant-cache';
const STORE = 'kv';
// The shape the wants are kept in, in the key: a want kept in an older shape
// is not read (a store keeps a want whose hash has not changed, so one kept
// broken stays broken until it changes). v2: a want read from want-spec's
// document (api/wantWire.ts).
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
      // Made the shape the board reads as they come back; one already in that shape
      // is left. Without an id it is no want.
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
