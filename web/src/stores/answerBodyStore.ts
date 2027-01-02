import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { apiClient } from '@/api/client';
import type { ResultHistoryEntry } from '@/types/want';
import { outputEntryKey } from '@/stores/outputFocusStore';

/**
 * A want's past answers whole: the board gets headings for older ones (handlers_wants.go answerHeadings: `partial`,
 * id, times, a hash), so bodies are fetched once (GET /wants/{id}/results) when first needed; re-read when a heading's
 * key or timestamp no longer matches.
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
