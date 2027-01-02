/**
 * What a direction want's heading may be: an integer grid vector, not the
 * centre, no longer than the dial's radius. Shared by the want's card (which
 * steps it by keys) and the board's dial (CanvasDirectionGuide, which snaps a
 * pointer to it).
 */

const EIGHT_DIRS: [number, number][] = [
  [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
];

/**
 * Snaps a raw (unrounded) grid-cell vector to the nearest grid intersection
 * that is actually a legal heading: an integer point, no further from the
 * centre than `maxMag`. A vector that rounds to (0,0) is pushed out to the
 * nearest of the 8 grid-aligned directions.
 *
 * Enumerated, not scaled then rounded: rounding puts a rim point back outside
 * the circle ((3.54, 3.54) → (4, 4)), and the server then scales it off the
 * lattice. The disc is 11×11; the nearest legal point wins.
 */
export function snapToGridVector(rawDx: number, rawDy: number, maxMag: number): { dx: number; dy: number } {
  const mag = Math.hypot(rawDx, rawDy);
  const dx = Math.round(rawDx);
  const dy = Math.round(rawDy);

  // Dead centre is not a heading — a direction always points somewhere.
  if (dx === 0 && dy === 0) {
    const angle = mag === 0 ? 0 : Math.atan2(rawDy, rawDx);
    const octant = (Math.round(angle / (Math.PI / 4)) % 8 + 8) % 8;
    const [ex, ey] = EIGHT_DIRS[octant];
    return { dx: ex, dy: ey };
  }
  if (Math.hypot(dx, dy) <= maxMag) return { dx, dy };

  // Outside the circle: the closest point inside it to where they aimed.
  const r = Math.floor(maxMag);
  let best = { dx: EIGHT_DIRS[0][0], dy: EIGHT_DIRS[0][1] };
  let bestDist = Infinity;
  for (let i = -r; i <= r; i++) {
    for (let j = -r; j <= r; j++) {
      if (i === 0 && j === 0) continue;
      if (Math.hypot(i, j) > maxMag) continue;
      const d = Math.hypot(i - rawDx, j - rawDy);
      if (d < bestDist) { bestDist = d; best = { dx: i, dy: j }; }
    }
  }
  return best;
}

/**
 * Whether a heading is one the server will store exactly as given.
 *
 * Same rule as snapToGridVector's, for the paths that arrive at a vector by
 * stepping rather than by pointing — see the arrow keys in
 * DirectionCardPlugin, which used to walk straight off the dial and out to
 * (10, 0), commit it, and have it come back as (5, 0).
 */
export function isLegalHeading(dx: number, dy: number, maxMag: number): boolean {
  return !(dx === 0 && dy === 0) && Math.hypot(dx, dy) <= maxMag;
}

