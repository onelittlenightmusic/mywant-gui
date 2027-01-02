import { apiClient } from './client';
import { send } from './outbox';
import { useWantStore } from '@/stores/wantStore';

/**
 * Writing to a want's state, one way for every card: the value goes into the store at once, the write is owed through
 * the outbox, the engine's answer (`want_changed`) replaces it. Keyed per field, as PUT /api/v1/states/{id}/{key} takes.
 */

/** Show a change on the card now, before anyone has been told about it. */
function applyLocally(wantId: string, updates: Record<string, unknown>): void {
  const store = useWantStore.getState();
  const want = store.wants.find(w => (w.metadata?.id || w.id) === wantId);
  if (!want) return;
  store.patchWant({
    ...want,
    state: { ...want.state, current: { ...want.state?.current, ...updates } },
  });
}

/** Set one or more state fields on a want. Returns as soon as it is shown. */
export function writeWantState(wantId: string, updates: Record<string, unknown>): void {
  if (!wantId) return;
  applyLocally(wantId, updates);
  for (const [key, value] of Object.entries(updates)) {
    send(`want:${wantId}:state:${key}`, `${key}`, async () => {
      const res = await fetch(`/api/v1/states/${wantId}/${key}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(value),
      });
      // fetch only rejects on a network failure; a refusal comes back as a
      // response, and the outbox reads the code off what is thrown.
      if (!res.ok) throw Object.assign(new Error(`state write failed: ${key}`), { status: res.status });
    });
  }
}

/** Remove a state field. Same key as writing it, so the two cannot cross. */
export function removeWantStateKey(wantId: string, key: string): void {
  if (!wantId) return;
  applyLocally(wantId, { [key]: undefined });
  send(`want:${wantId}:state:${key}`, `remove ${key}`, () => apiClient.deleteWantStateKey(wantId, key));
}
