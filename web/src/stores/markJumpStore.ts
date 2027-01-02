import { create } from 'zustand';

/**
 * Where a mark leads: a thing or want is stood on, a global key opens the Global panel. `route`: the drawn line a Z
 * hop walks (a road's corner, a line straight); absent, the default shape.
 */
export type MarkJumpRoute = 'road' | 'line';

/** `then: 'y'` — once there, press Y on it (Y mode; see yModeStore). */
export type MarkJump =
  | { kind: 'thing'; id: string; name: string; route?: MarkJumpRoute; then?: 'y' }
  | { kind: 'want'; id: string; name: string; route?: MarkJumpRoute; then?: 'y' }
  | { kind: 'global'; key: string };

/**
 * "Take me to that": a card's mark (MarkButton) leaves the ask here and Dashboard answers it, surviving the
 * navigation the press may start.
 */
interface MarkJumpStore {
  /** What was asked for, or null when nothing is pending. */
  request: MarkJump | null;
  requestJump: (target: MarkJump) => void;
  /** Answered (or given up on) — clears the ask so it is not repeated. */
  consume: () => void;
}

export const useMarkJumpStore = create<MarkJumpStore>((set) => ({
  request: null,
  requestJump: (target) => set({ request: target }),
  consume: () => set({ request: null }),
}));
