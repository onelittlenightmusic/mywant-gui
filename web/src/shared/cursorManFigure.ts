// Plain, framework-agnostic markup for the CursorMan indicator — the single
// source of truth for both web/src/components/dashboard/CursorManIcon.tsx
// (React, via dangerouslySetInnerHTML) and webext/cursorOverlayCore.ts
// (the extension's and the bookmarklet's CursorMan, via build-time source
// embedding — see webext/build-cursor-overlay-src.js). Only the shape/content is shared; each
// consumer's own outer wrapper (size, glow/drop-shadow style, etc.) stays
// where it is.

/** Inner shapes of the default (no character bound) stick-figure SVG. */
export function cursorManStickFigureInnerSvgMarkup(color: string): string {
  return `
    <circle cx="12" cy="5" r="3.5" fill="${color}" />
    <rect x="8.5" y="9.5" width="7" height="7" rx="1" fill="${color}" />
    <line x1="8.5" y1="11" x2="5" y2="15" stroke="${color}" stroke-width="2.5" stroke-linecap="round" />
    <line x1="15.5" y1="11" x2="19" y2="15" stroke="${color}" stroke-width="2.5" stroke-linecap="round" />
    <line x1="10" y1="16.5" x2="8" y2="22" stroke="${color}" stroke-width="2.5" stroke-linecap="round" />
    <line x1="14" y1="16.5" x2="16" y2="22" stroke="${color}" stroke-width="2.5" stroke-linecap="round" />
    <ellipse cx="12" cy="23.5" rx="4" ry="1.5" fill="rgba(0,0,0,0.25)" />
  `;
}

/**
 * Full standalone markup for the character-emoji-in-colored-circle variant
 * (used when a character is bound to the cursor instead of the default
 * stick figure). Self-contained (no outer wrapper needed from callers).
 *
 * A circle, always. The app itself draws a character in the shape that
 * character chose (CharacterBadge, shared/characterShapes.ts); the overlays
 * this markup serves are given an avatar, a colour and a size by their
 * config and have no character record to read a shape from. Keeping the shape
 * catalogue out of here is also what keeps this function spliceable: it is
 * embedded in the extension as its own source text and cannot call into
 * another module (see webext/build-shared-visuals.js).
 */
/**
 * A character as the board draws them (the canvas's figure look,
 * characterLooks/figure.tsx), standing still and facing you: a round face,
 * its upper 60% their colour with their icon on it like a hat — their emoji,
 * or their picture — and the shape they chose (a star, a plane…) behind it;
 * two eyes in the white below, two round feet under it. For the overlays
 * (the extension's CursorMan, the page guide, the app's browser), which have
 * no React to draw it with; self-contained, so it can be spliced into them
 * as its own source text (webext/build-shared-visuals.js).
 */
export function cursorManBadgeMarkup(avatar: string, color: string, size: number, shapePath: string, image?: string): string {
  const okImage = !!image && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(image);
  const circle = 'M4 50 A46 46 0 1 0 96 50 A46 46 0 1 0 4 50 Z';
  const mark = /^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$/.test(shapePath) && shapePath !== circle ? shapePath : '';
  const id = 'mwf' + Math.random().toString(36).slice(2, 10);
  const stroke = (2.5 * 100) / size;
  const BROW = 60;
  const MARK = 'translate(22 2) scale(0.56)';
  const icon = okImage
    ? (mark
      ? `<clipPath id="${id}m"><path d="${mark}" transform="${MARK}"/></clipPath><image href="${image}" x="22" y="2" width="56" height="56" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}m)"/>`
      : `<image href="${image}" x="0" y="0" width="100" height="${BROW}" preserveAspectRatio="xMidYMid slice"/>`)
    : (mark ? `<path d="${mark}" transform="${MARK}" fill="#fff" fill-opacity="0.45"/>` : '')
      + `<text x="50" y="${BROW * 0.56}" text-anchor="middle" dominant-baseline="central" font-size="58">${avatar}</text>`;
  return `<div style="position:relative;width:${size}px;height:${size}px;filter:drop-shadow(0 0 6px ${color}99)">`
    + `<svg width="${size}" height="${size * 0.3}" viewBox="0 0 100 30" style="position:absolute;left:0;top:${size * 0.8}px;overflow:visible;pointer-events:none" aria-hidden="true">`
    + `<ellipse cx="32" cy="15" rx="14" ry="9" fill="${color}" stroke="#fff" stroke-width="3"/><ellipse cx="68" cy="15" rx="14" ry="9" fill="${color}" stroke="#fff" stroke-width="3"/></svg>`
    + `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="position:absolute;inset:0;overflow:visible;pointer-events:none" aria-hidden="true">`
    + `<defs><clipPath id="${id}f"><path d="${circle}"/></clipPath><clipPath id="${id}b"><rect x="-10" y="-10" width="120" height="${BROW + 10}"/></clipPath></defs>`
    + `<path d="${circle}" fill="#fff"/>`
    + `<g clip-path="url(#${id}f)"><g clip-path="url(#${id}b)"><rect x="0" y="0" width="100" height="${BROW}" fill="${color}"/>${icon}</g>`
    + `<line x1="0" y1="${BROW}" x2="100" y2="${BROW}" stroke="#1f2937" stroke-opacity="0.22" stroke-width="2"/></g>`
    + `<ellipse cx="39" cy="78" rx="6" ry="8.5" fill="#1f2937"/><ellipse cx="61" cy="78" rx="6" ry="8.5" fill="#1f2937"/>`
    + `<path d="${circle}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linejoin="round"/>`
    + `</svg></div>`;
}

export function cursorManAvatarCircleMarkup(avatar: string, color: string, size: number, image?: string): string {
  // The person's picture (Character.avatarImage), when they have one, in place
  // of the emoji: filling the circle inside its rim of their colour.
  if (image && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(image)) {
    return `<div style="width:${size}px;height:${size}px;border-radius:50%;box-sizing:border-box;background-color:${color};border:2px solid ${color};overflow:hidden;filter:drop-shadow(0 0 6px ${color}99)"><img src="${image}" alt="" draggable="false" style="display:block;width:100%;height:100%;border-radius:50%;object-fit:cover"></div>`;
  }
  const fontSize = Math.round(size * 0.58);
  return `<div style="width:${size}px;height:${size}px;border-radius:50%;background-color:${color}33;border:2px solid ${color};display:flex;align-items:center;justify-content:center;font-size:${fontSize}px;line-height:1;filter:drop-shadow(0 0 6px ${color}99)">${avatar}</div>`;
}
