/**
 * A want as the engine sends it is want-spec's document: {apiVersion, kind,
 * metadata, spec, status}, everything the engine says of it in its status —
 * its phase, what it keeps (state, with stateLabels saying which fields are
 * goal, plan or internal), finalResult, hash, stateTimestamps, hiddenState,
 * history, historyScope, connectivity, exposableFields, importableFields.
 *
 * The board reads a want in the shape the engine once wrote (types/want.ts):
 * status its phase, a string; state {final_result, current, goal, plan,
 * internal}; state_timestamps, hidden_state, history, … at its top. It is
 * made so here, where wants come in: every API answer (client.ts's response
 * interceptor, the app's store answers too) and the wants a board change
 * carries (boardSync). A want already in that shape — an older engine's — is
 * left as it is. (The engine's own tools read it the same way:
 * engine/server/want_document.go's legacyWant.)
 */

type Obj = Record<string, unknown>;

const TOP: Record<string, string> = {
  stateTimestamps: 'state_timestamps',
  hiddenState: 'hidden_state',
  history: 'history',
  historyScope: 'history_scope',
  connectivity: 'connectivity_metadata',
  hash: 'hash',
  pollHash: 'poll_hash',
  exposableFields: 'exposable_fields',
  importableFields: 'importable_fields',
  importsRead: 'imports_read',
};

function asWas(w: unknown): void {
  if (!w || typeof w !== 'object') return;
  const want = w as Obj;
  const st = want.status;
  if (!want.metadata || !st || typeof st !== 'object' || Array.isArray(st)) return;
  const status = st as Obj;
  want.status = status.phase;
  const labels = (status.stateLabels ?? {}) as Record<string, string>;
  const state: Obj = {};
  for (const [k, v] of Object.entries((status.state ?? {}) as Obj)) {
    const label = labels[k] || 'current';
    ((state[label] ??= {}) as Obj)[k] = v;
  }
  if ('finalResult' in status) state.final_result = status.finalResult;
  want.state = state;
  for (const [from, to] of Object.entries(TOP)) {
    if (from in status) want[to] = status[from];
  }
}

/** The wants in an answer, in the shape the board reads (in place). */
export function wantsFromWire<T>(data: T): T {
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data)) {
    data.forEach(asWas);
    return data;
  }
  const d = data as Obj;
  asWas(d);
  for (const key of ['wants', 'items', 'data']) {
    const list = d[key];
    if (Array.isArray(list)) list.forEach(asWas);
  }
  asWas(d.want);
  return data;
}
