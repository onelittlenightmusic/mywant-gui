import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { apiClient } from '@/api/client';
import type { ResultHistoryEntry } from '@/types/want';
import { outputEntryKey } from '@/stores/outputFocusStore';

/**
 * A want's past answers, whole.
 *
 * The board is sent a want's answers as the engine shapes them for it
 * (handlers_wants.go answerHeadings): the newest and the current whole, the
 * older ones whole only while small — the rest are headings (`partial`), with
 * their id, times and a hash of their result, and no body. A golf check that
 * kept twenty 60KB answers made every read of it 1.2MB, again on each
 * re-check (2026-12-24). So the bodies are read here, all of one want's at
 * once (GET /wants/{id}/results), the first time something needs one: a card
 * turned back, a constellation naming an answer.
 *
 * An answer is the same answer for as long as its key and its timestamp are;
 * one edited (PUT) or deleted is read again when the heading no longer
 * matches.
 */
interface AnswerBodyState {
  bodies: Record<string, Record<string, ResultHistoryEntry>>;
}

const useAnswerBodyStore = create<AnswerBodyState>(() => ({ bodies: {} }));
const reading = new Map<string, Promise<void>>();

const matches = (heading: ResultHistoryEntry, body: ResultHistoryEntry | undefined) =>
  !!body && body.timestamp === heading.timestamp;

/** Read a want's answers whole, unless a read of them is already out. */
export function readAnswerBodies(wantId: string): Promise<void> {
  const out = reading.get(wantId);
  if (out) return out;
  const read = apiClient.listResultHistory(wantId)
    .then(list => {
      const byKey: Record<string, ResultHistoryEntry> = {};
      for (const e of list) byKey[outputEntryKey(e)] = e;
      useAnswerBodyStore.setState(s => ({ bodies: { ...s.bodies, [wantId]: byKey } }));
    })
    .catch(() => { /* the headings stay; asked again next time */ })
    .finally(() => { reading.delete(wantId); });
  reading.set(wantId, read);
  return read;
}

/** The headings lacking a body this store has. */
function missing(wantId: string, entries: ResultHistoryEntry[] | undefined): boolean {
  const have = useAnswerBodyStore.getState().bodies[wantId];
  return !!entries?.some(e => e.partial && !matches(e, have?.[outputEntryKey(e)]));
}

/**
 * The entries with each heading filled from its body where it has been read;
 * when `wanted`, the bodies still lacking are read. A body comes with the
 * heading's own flags (current) and hash, as the board was told them.
 */
export function useAnswerBodies(
  wantId: string,
  entries: ResultHistoryEntry[] | undefined,
  wanted: boolean,
): ResultHistoryEntry[] | undefined {
  const have = useAnswerBodyStore(s => (wantId ? s.bodies[wantId] : undefined));
  const lacking = !!wantId && wanted && missing(wantId, entries);
  useEffect(() => {
    if (lacking) void readAnswerBodies(wantId);
  }, [lacking, wantId, entries]);
  return useMemo(() => {
    if (!entries || !have || !entries.some(e => e.partial)) return entries;
    return entries.map(e => {
      if (!e.partial) return e;
      const body = have[outputEntryKey(e)];
      return matches(e, body) ? { ...body, current: e.current, resultHash: e.resultHash } : e;
    });
  }, [entries, have]);
}

/** Every want's answers read whole so far — for a reader of many wants' answers. */
export const useAnswerBodyMap = () => useAnswerBodyStore(s => s.bodies);

/** The entry whole where its body has been read, else as it came. */
export function wholeAnswer(
  bodies: AnswerBodyState['bodies'],
  wantId: string,
  e: ResultHistoryEntry,
): ResultHistoryEntry {
  if (!e.partial) return e;
  const body = bodies[wantId]?.[outputEntryKey(e)];
  return matches(e, body) ? { ...body!, current: e.current, resultHash: e.resultHash } : e;
}
