/**
 * Where my character stands, for placing a new want: published by the dashboard, read by apiClient.createWant for a
 * want naming no cell. Module state (the client must not import the stores).
 */
export type Cell = { x: number; y: number };

let known: Cell | null = null;

/** The dashboard's CursorMan cell (or its canvas centre while it has none). */
export function publishCursorManCell(cell: Cell | null | undefined): void {
  if (!cell || !Number.isFinite(cell.x) || !Number.isFinite(cell.y)) return;
  known = { x: Math.round(cell.x), y: Math.round(cell.y) };
}

/** The last cell the dashboard published, or null if it has not been open. */
export function knownCursorManCell(): Cell | null {
  return known;
}
