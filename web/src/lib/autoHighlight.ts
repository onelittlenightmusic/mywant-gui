import { create } from 'zustand';

/**
 * An item of a want's answer lit on its card: the one a character told of and
 * now uses a capability on for the person (the engine's ride_flow.go,
 * capability auto.highlight). A card that lists items reads it for its want
 * and lights the item whose fields match — set by the board, let go after a
 * while.
 */
export interface AutoHighlight {
  wantId: string;
  key: string;
  item?: Record<string, unknown>;
}

export const useAutoHighlightStore = create<{ lit: AutoHighlight | null }>(() => ({ lit: null }));

let timer: ReturnType<typeof setTimeout> | undefined;
/** Lights it for `ms` (null: nothing lit). */
export function setAutoHighlight(lit: AutoHighlight | null, ms = 30_000): void {
  if (timer) clearTimeout(timer);
  useAutoHighlightStore.setState({ lit });
  if (lit) timer = setTimeout(() => useAutoHighlightStore.setState({ lit: null }), ms);
}

/** What is lit on want's card, if anything. */
export function useAutoHighlight(wantId: string | undefined): AutoHighlight | null {
  return useAutoHighlightStore(s => (s.lit && s.lit.wantId === wantId ? s.lit : null));
}

/** Whether item is the one lit: every field the lit item names that it has, the same. */
export function isLitItem(lit: AutoHighlight | null, item: Record<string, unknown>): boolean {
  if (!lit?.item) return false;
  const keys = ['room', 'date', 'time', 'store', 'id', 'url'].filter(k => lit.item![k] != null && item[k] != null);
  return keys.length > 0 && keys.every(k => String(lit.item![k]) === String(item[k]));
}
