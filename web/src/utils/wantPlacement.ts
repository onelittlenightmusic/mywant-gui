/**
 * Where a want stands on the board, as far as the want itself says — the
 * labels its position is kept in, and which wants have no place at all.
 *
 * The board (the canvas) reads these to lay itself out; the list and the
 * forms write them when they create a want, so a new want lands where it was
 * made. Kept apart from the board's geometry for that reason.
 */

// ── System wants ─────────────────────────────────────────────────────────────

/**
 * True for wants the server manages (IsSystemWant, already filtered by alwaysVisibleSystemWantTypes in
 * handlers_wants.go): no tile, depth face or minimap square, though they still occupy a cell. A character's mouth
 * (its chat, or a robot's want) and motion wants get nothing: the character is drawn from the cursor.
 */
export function isSystemWant(want: { metadata?: { type?: string; isSystemWant?: boolean } }): boolean {
  return Boolean(want.metadata?.isSystemWant);
}

/**
 * True for a want that takes up no room of its own.
 *
 * A character's chat want stands on its character's cell so that walking onto
 * them opens it, and it is drawn by nothing — the character is already drawn
 * from their cursor. So it must share whatever cell it is on rather than claim
 * it: the layout gives a cell to the first want that asks and spirals the rest
 * away near the origin, which meant stepping onto the robot put a chat want on
 * its cell and shot the robot off to a fixed spot nobody asked for.
 */
export function isOverlayWant(want: { metadata?: { type?: string } }): boolean {
  return want.metadata?.type === 'character_chat' || want.metadata?.type === 'robot';
}

/** The character a mouth (isOverlayWant) speaks for: chat-<id>'s, the robot's
 *  own want the robot's. */
export function mouthCharacterOf(want: { id?: string; metadata?: { id?: string; type?: string } }): string {
  const id = want.metadata?.id || want.id || '';
  if (id.startsWith('chat-')) return id.slice('chat-'.length);
  return want.metadata?.type === 'robot' ? 'robot' : '';
}

/**
 * True for a system want with no presence on the board at all — character_motion, which mirrors a character's cell
 * for the engine's bookkeeping. Position builders (WantCanvas, WantMinimap, useWorldThumbnail) skip it first; the robot
 * and the mouths keep theirs (isOverlayWant).
 */
export function isUnplacedSystemWant(want: { metadata?: { type?: string; isSystemWant?: boolean } }): boolean {
  return isSystemWant(want) && !isOverlayWant(want);
}

// ── Canvas label keys ─────────────────────────────────────────────────────────

export const CANVAS_LABEL_X        = 'mywant.io/canvas-x';
export const CANVAS_LABEL_Y        = 'mywant.io/canvas-y';
export const CANVAS_LABEL_ROTATION = 'mywant.io/canvas-rotation';
export const CANVAS_LABEL_LENGTH   = 'mywant.io/canvas-length';

