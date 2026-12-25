import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import type { ErrorHistoryEntry } from '@/types/api';

const KEY = ['error-history'] as const;

/** The server's error history, read again every 30 s while it is shown. */
export function useErrorHistory() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => (await apiClient.listErrorHistory()).errors,
    refetchInterval: 30_000,
    staleTime: 10_000, // the page's count and the tab opened after it share one read
  });
}

/** Marking an entry resolved, noting it, or deleting it — the list is updated in place. */
export function useErrorHistoryActions() {
  const qc = useQueryClient();
  const update = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: { resolved?: boolean; notes?: string } }) =>
      apiClient.updateErrorHistoryEntry(id, updates),
    onSuccess: (entry: ErrorHistoryEntry) =>
      qc.setQueryData<ErrorHistoryEntry[]>(KEY, list => list?.map(e => (e.id === entry.id ? entry : e))),
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiClient.deleteErrorHistoryEntry(id),
    onSuccess: (_: unknown, id: string) =>
      qc.setQueryData<ErrorHistoryEntry[]>(KEY, list => list?.filter(e => e.id !== id)),
  });
  return {
    markAsResolved: (id: string) => update.mutateAsync({ id, updates: { resolved: true } }),
    addNotes: (id: string, notes: string) => update.mutateAsync({ id, updates: { notes } }),
    deleteErrorEntry: (id: string) => remove.mutateAsync(id),
    error: update.error ?? remove.error,
    reset: () => { update.reset(); remove.reset(); },
  };
}
