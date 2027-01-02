import { create } from 'zustand';

/**
 * Where the bins are and what has just gone in: carrying a tile to a bin is the one destroying gesture, shared
 * between layout, drop handlers and the bin's card; looked up by cell.
 */

export type TrashedKind = 'want' | 'thing';

/** What a bin is currently swallowing — one at a time, briefly. */
export interface TrashSwallow {
  /** The bin's own want id, so only that tile animates. */
  trashId: string;
  /** What went in, for the tile to name as it disappears. */
  name: string;
  kind: TrashedKind;
  /** Distinguishes two disposals of the same thing, so the animation restarts. */
  at: number;
}

/** `${x},${y}` — the key both the publisher and the lookup agree on. */
export const trashCellKey = (x: number, y: number) => `${x},${y}`;

interface TrashStore {
  /** Cell key → the bin want's id. Republished by the canvas as it lays out. */
  cells: Map<string, string>;
  setCells: (cells: Map<string, string>) => void;
  /**
   * The bins being attended to — lid open — when a character stands on one or a drag's destination is over it, worked
   * out on the board so the lid follows the hand.
   */
  occupied: Set<string>;
  setOccupied: (ids: Set<string>) => void;
  swallow: TrashSwallow | null;
  /** Start the lid-and-suck animation on one bin. */
  beginSwallow: (s: Omit<TrashSwallow, 'at'>) => void;
  /** The animation has played out. */
  endSwallow: () => void;
}

const sameCells = (a: Map<string, string>, b: Map<string, string>) => {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) if (b.get(k) !== v) return false;
  return true;
};

export const useTrashStore = create<TrashStore>((set, get) => ({
  cells: new Map(),
  // Guarded like thingPlacementStore's: the canvas recomputes its layout on
  // every pass, and handing back an equal map would re-render every bin for
  // nothing.
  setCells: (cells) => { if (!sameCells(cells, get().cells)) set({ cells: new Map(cells) }); },
  occupied: new Set(),
  setOccupied: (ids) => {
    const cur = get().occupied;
    if (ids.size === cur.size && [...ids].every(i => cur.has(i))) return;
    set({ occupied: new Set(ids) });
  },
  swallow: null,
  beginSwallow: (s) => set({ swallow: { ...s, at: Date.now() } }),
  endSwallow: () => set({ swallow: null }),
}));

/** The bin at this cell, or null. What a drop asks before it does anything. */
export function trashAt(x: number, y: number): string | null {
  return useTrashStore.getState().cells.get(trashCellKey(x, y)) ?? null;
}
