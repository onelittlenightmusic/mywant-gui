/**
 * Who the left stick belongs to: handed over, not recomputed — giveStickToPanel() (Enter/A, a form, a press inside a
 * panel), giveStickToBoard() (Escape/B, closing, walking to another tile, a press on the board); an auto-opened panel
 * owns nothing. A module value, read by the rAF polls the same frame.
 */
export type StickOwner = 'board' | 'panel';

let _owner: StickOwner = 'board';

/** Hand the stick to the panel in front of the board. Deliberate acts only. */
export function giveStickToPanel(): void {
  _owner = 'panel';
}

/** Hand the stick back to the board. */
export function giveStickToBoard(): void {
  _owner = 'board';
}

/** Does a panel hold the stick right now? */
export function isStickWithPanel(): boolean {
  return _owner === 'panel';
}
