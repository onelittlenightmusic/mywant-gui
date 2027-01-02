/**
 * The dog-ear a character leaves on something it has marked as its default —
 * a rectangle with a notch cut out of its foot.
 *
 * EntityCard's `badgeShape="bookmark"` option; nothing passes it now.
 *
 * Applied as a `clip-path`, so anything that needs a shadow has to use a
 * `drop-shadow` filter — a box-shadow is drawn outside the border box and gets
 * clipped away with everything else.
 */
export const BOOKMARK_CLIP = 'polygon(0% 0%, 100% 0%, 100% 100%, 50% 76%, 0% 100%)';
