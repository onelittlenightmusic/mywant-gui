/**
 * wantHashCache — module-level ETag cache for smart polling.
 *
 * Maintains:
 *   collectionETag  — the collection-level hash from GET /api/v1/wants/hashes
 *   wantETags       — per-want hash, used as If-None-Match on GET /api/v1/wants/{id}
 *                     as the board asks for it (answers only, ?history=results)
 *   detailETags     — the same hash for the whole want the details panel holds.
 *                     One hash names both bodies, so each keeps its own: a 304
 *                     against the board's copy would leave the panel without
 *                     the histories it opened for.
 *
 * smartPollWants() executes the 3-phase polling strategy:
 *   1. GET /api/v1/wants/hashes  (If-None-Match: collectionETag)
 *      → 304  → nothing changed, return early
 *      → 200  → diff against cached hashes
 *   2. Identify changed IDs and removed IDs
 *   3. GET /api/v1/wants/{id} in parallel for changed IDs (If-None-Match per want)
 *      → 304  → skip
 *      → 200  → call patchWant()
 *      removed IDs → call removeWantById()
 */

import { apiClient } from '@/api/client';
import { subscribeSSE } from '@/api/sseClient';
import type { Want } from '@/types/want';
import { useReflectingStore } from '@/stores/reflectingStore';
import { wantsFromWire } from '@/api/wantWire';

// Actions are registered by wantStore after creation to avoid circular imports
type PatchWantFn = (updated: Want) => void;
type PatchWantsFn = (updatedList: Want[]) => void;
type RemoveWantByIdFn = (id: string) => void;

let _patchWant: PatchWantFn | null = null;
let _removeWantById: RemoveWantByIdFn | null = null;
let _patchWants: PatchWantsFn | null = null;
let _fetchWhole: (() => Promise<void>) | null = null;

/** Called from wantStore once the store is created. */
export function registerWantCacheActions(
  patchWant: PatchWantFn,
  removeWantById: RemoveWantByIdFn,
  patchWants: PatchWantsFn,
  fetchWhole?: () => Promise<void>,
) {
  _fetchWhole = fetchWhole ?? null;
  _patchWant = patchWant;
  _removeWantById = removeWantById;
  _patchWants = patchWants;
  // The changed wants, as the server sends them with its board_changed.
  // Made the shape the board reads first (wantsFromWire): taken as they came
  // — want-spec's document, status an object — a page with no board beside
  // it to make them so (an app's panel, its cards) gave its cards a want
  // with no state: no results, "検索中…" (2026-12-07).
  subscribeSSE<{ data?: Want[]; hashes?: Record<string, string> }>('board_changed', (d) => {
    if (d?.data?.length && d.hashes) applyPushedWants(wantsFromWire(d.data), d.hashes);
  }, { droppable: true });
}

/**
 * The changed wants the server sent with `board_changed` (engine
 * board_changed.go: each as the board reads it, ?history=results, with its
 * hash): kept as they come — the board changes when the event does, not two
 * round trips later (the hashes, then the want). Kept by `hashes`, the hash
 * the hashes list gives each (a body's own hash folds in its correlations, so
 * is not the one a poll compares): the poll the event also sets off then finds
 * them as they are and reads nothing more.
 *
 * Not while a mutation is in flight (suspendWantPolling): what was sent may
 * predate it; the poll after it reads them then.
 */
export function applyPushedWants(pushed: Want[], hashes: Record<string, string>) {
  if (!_patchWants || suspendDepth > 0) return;
  const changed = pushed.filter(w => {
    const id = w.metadata?.id;
    return !!id && !!hashes[id] && wantETags.get(id) !== hashes[id];
  });
  if (changed.length === 0) return;
  _patchWants(changed);
  changed.forEach(w => wantETags.set(w.metadata!.id!, hashes[w.metadata!.id!]));
}

// Module-level ETag state
let collectionETag: string | undefined = undefined;
const wantETags = new Map<string, string>(); // id → hash
const detailETags = new Map<string, string>(); // id → hash of the whole want held

/**
 * Seed the ETag cache from the initial full fetchWants() response.
 * Call this right after the first successful want list load.
 */
export function seedWantETags(wants: Array<{ metadata?: { id?: string }; hash?: string; poll_hash?: string }>) {
  // By the hash the hashes list gives (poll_hash): a body's own `hash` folds
  // in its correlations and never matches it — seeded with that, the first
  // poll after every list read took every want as changed and read them all
  // again (all 92 on this board, 2026-12-24).
  wants.forEach(w => {
    const id = w.metadata?.id;
    const h = w.poll_hash || w.hash;
    if (id && h) wantETags.set(id, h);
  });
}

/** Read the cached ETag for a single want (used by fetchWantDetails). */
export function getWantETag(id: string): string | undefined {
  return wantETags.get(id);
}

/** Update the cached ETag for a single want after a successful detail fetch. */
export function setWantETag(id: string, hash: string) {
  wantETags.set(id, hash);
}

/** The ETag of the whole want the details panel holds (see detailETags). */
export function getDetailETag(id: string): string | undefined {
  return detailETags.get(id);
}

export function setDetailETag(id: string, hash: string) {
  detailETags.set(id, hash);
}

/**
 * Invalidate the collection ETag (e.g. after create/delete/update mutation)
 * so the next smartPollWants() forces a full re-check.
 */
export function invalidateCollectionETag() {
  collectionETag = undefined;
}

/**
 * Guard for mutations that rewrite data the poller also owns — reordering, for
 * one, which rewrites the order key of every affected want and then re-lists.
 *
 * The `polling` flag alone only prevents two polls from overlapping each other;
 * it does nothing about a poll that overlaps a *mutation*. A poll that read the
 * hashes before a reorder and landed after it would patch the pre-reorder order
 * keys back over the fresh ones, and since the grid sorts by order key the
 * cards visibly snapped back to where they started — the reorder looked like it
 * had failed.
 *
 * Suspending covers both directions: no new poll starts while a mutation is in
 * flight, and any poll already running has its results discarded, because the
 * epoch it captured at entry no longer matches.
 */
let suspendDepth = 0;
let mutationEpoch = 0;

export function suspendWantPolling(): () => void {
  suspendDepth++;
  mutationEpoch++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    suspendDepth--;
  };
}

/**
 * 3-phase smart polling for wants.
 * An in-flight guard prevents concurrent executions.
 */
let polling = false;
/** The poll under way, for a caller that has to see what is there after it. */
let running: Promise<boolean> | null = null;
let again: Promise<boolean> | null = null;

/**
 * Past this many changed wants a poll reads the whole list once instead of
 * each want on its own — a board left for days, or another server's snapshot.
 */
const WHOLE_PAST = 24;

/**
 * The wants as they are now, read as a poll reads them — the hashes, then
 * only the wants that changed — instead of the whole list again. A poll
 * already under way started before what the caller did, so it is waited for
 * and one more run. False when it could not be read so (a mutation holds the
 * poll, nothing registered yet, an error): the caller reads the whole list.
 *
 * fetchWants() was the whole list (5MB on fly, 2026-12-24) after every create,
 * drop and form save — twenty-odd callers — where a poll reads a few hundred
 * bytes and the wants that changed.
 */
export function refreshWants(): Promise<boolean> {
  if (!running) return smartPollWants();
  if (!again) {
    again = running.then(() => { again = null; return smartPollWants(); });
  }
  return again;
}

export function smartPollWants(): Promise<boolean> {
  if (running) return running.then(() => false);
  running = pollOnce().finally(() => { running = null; });
  return running;
}

async function pollOnce(): Promise<boolean> {
  if (polling) return false;
  if (suspendDepth > 0) return false;
  if (!_patchWant || !_removeWantById || !_patchWants) return false; // not yet registered

  const epoch = mutationEpoch;
  /** True once a mutation has started since this poll read its snapshot. */
  const isStale = () => suspendDepth > 0 || epoch !== mutationEpoch;

  polling = true;
  const startedAt = Date.now();
  try {
    // Phase 1: lightweight hash check
    const hashesResponse = await apiClient.listWantHashes(collectionETag);

    // 304 → collection unchanged, nothing to do
    if (hashesResponse === null) {
      useReflectingStore.getState().synced('wants', startedAt);
      return true;
    }

    collectionETag = hashesResponse.collection_hash;

    // Phase 2: diff
    const incomingIds = new Set(hashesResponse.wants.map(e => e.id));
    const removedIds = [...wantETags.keys()].filter(id => !incomingIds.has(id));
    const changedEntries = hashesResponse.wants.filter(
      e => wantETags.get(e.id) !== e.hash
    );
    if (changedEntries.length > WHOLE_PAST && _fetchWhole) {
      await _fetchWhole();
      // Kept by the hashes just read, which are what the next poll compares,
      // whatever the bodies carried (a server without poll_hash).
      if (!isStale()) {
        hashesResponse.wants.forEach(e => wantETags.set(e.id, e.hash));
        collectionETag = hashesResponse.collection_hash;
      }
      return true;
    }

    // Phase 3: parallel fetch of only the changed wants. Results are applied
    // to the store in one batched patchWants() call after they've ALL
    // resolved, rather than one patchWant() call per want as each network
    // request happens to land — several wants' hashes commonly change
    // together (e.g. every sibling's orderKey shifting after a reorder),
    // and applying those one at a time caused WantGrid's sibling FLIP
    // animation to replay once per want, with the list order visibly
    // wobbling through partially-updated intermediate states.
    if (changedEntries.length > 0) {
      console.log(`[TIMING] smartPollWants: ${changedEntries.length} changed want(s) detected`);
    }
    const updatedWants: Want[] = [];
    await Promise.all(
      changedEntries.map(async ({ id, hash }) => {
        try {
          const result = await apiClient.getWantConditional(id, wantETags.get(id), true);
          if (result.data !== null) {
            const hasPending = !!(result.data as any).state?.current?.pending_device_action;
            if (hasPending) console.log(`[TIMING] smartPollWants: pending_device_action found on ${id}`);
            updatedWants.push(result.data);
          }
          wantETags.set(id, hash);
        } catch (err: any) {
          // ハッシュ一覧を取ってから個別取得するまでの間に削除されると 404 になる。
          // 想定内のレースなので、消えたものとして扱いポーリング全体は止めない。
          if (err?.status === 404) {
            _removeWantById!(id);
            wantETags.delete(id);
            return;
          }
          throw err;
        }
      })
    );
    // A mutation started while those requests were in flight, so this snapshot
    // predates it. Applying it would resurrect the pre-mutation state; drop it
    // and let the collection ETag invalidation force a clean re-check.
    if (isStale()) {
      collectionETag = undefined;
      // These were marked as seen while the responses came back. Forget them
      // too, or the next poll would treat wants it never applied as up to date.
      changedEntries.forEach(({ id }) => wantETags.delete(id));
      return false;
    }

    if (updatedWants.length > 0) _patchWants!(updatedWants);

    removedIds.forEach(id => {
      _removeWantById!(id);
      wantETags.delete(id);
    });
    useReflectingStore.getState().synced('wants', startedAt);
    return true;
  } catch (err) {
    console.error('[smartPollWants] error:', err);
    return false;
  } finally {
    polling = false;
  }
}
