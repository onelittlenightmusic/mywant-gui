/**
 * Where this page's character was last put from elsewhere (another device, the sync), by cell: not this page's to
 * publish (its seq could outrank the walker's); the mark goes once the character is seen anywhere else.
 */
let adopted: { x: number; y: number } | null = null;

export function adoptCursor<T extends { x: number; y: number }>(pos: T): T {
  adopted = { x: pos.x, y: pos.y };
  return pos;
}

export function isAdoptedCursor(pos: { x: number; y: number } | null | undefined): boolean {
  if (!pos || !adopted) return false;
  if (pos.x === adopted.x && pos.y === adopted.y) return true;
  adopted = null;
  return false;
}
