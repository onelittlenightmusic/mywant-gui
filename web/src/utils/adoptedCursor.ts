/**
 * Where this page's own character was last put from elsewhere — the server's
 * word for where they are (another device walking them, the live sync of the
 * saved state) — rather than a cell this page moved them to.
 *
 * Such a position is not this page's to publish. Published, it went out under
 * this page's own cursor seq, which could rank above the walker's: the server
 * took the follower's echo, a moment behind the walk, over the walker's next
 * steps, and the walker, hearing a seq it had not sent, was put back where the
 * follower had last heard they were — on a phone mashing the pad, well back
 * (see the extension's usePresence).
 *
 * By cell, not by object: the board hands a position on as a copy of its own.
 * The mark goes as soon as the character is seen anywhere else — a step of
 * this page's own is its to publish, wherever it leads.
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
