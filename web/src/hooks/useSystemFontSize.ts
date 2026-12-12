import { useDisplaySettings, DISPLAY_DEFAULTS } from './useDisplaySettings';

export type SystemFontSize = 'small' | 'medium' | 'large';

/** Default matches the current look so nothing shrinks until the user chooses. */
export const SYSTEM_FONT_SIZE_DEFAULT: SystemFontSize = DISPLAY_DEFAULTS.system_font_size;

/** Tailwind size classes per element, per level. 'large' = current sizes,
 *  'medium' = the sizes before the recent enlargements, 'small' = smaller. */
export const CARD_FACE_NAME_SIZE: Record<SystemFontSize, string> = {
  small:  'text-[9px] sm:text-[12px]',
  medium: 'text-[11px] sm:text-sm',
  large:  'text-[26px] sm:text-[34px]',
};

// Base (mobile / iPhone) sizes are ~75% of the sm+ (tablet/desktop) sizes.
export const MENU_FONT_SIZE: Record<SystemFontSize, string> = {
  small:  'text-[9px] sm:text-xs',
  medium: 'text-[10.5px] sm:text-sm',
  large:  'text-lg sm:text-2xl',
};

/**
 * The hamburger menu's labels (see .nav-card-label): one size for every entry,
 * under its icon — the icon is what an entry is found by, the name says it.
 * Set as a CSS length, since the menu's main row adds to it.
 */
export const NAV_LABEL_SIZE: Record<SystemFontSize, string> = {
  small:  '9.5px',
  medium: '10.5px',
  large:  '12.5px',
};

/** Body text inside want-type card content (plugins + built-in type renderers).
 *
 *  This picks the *scale*; the actual size also steps up with the card's own
 *  size via container queries on .wc-body (see styles/index.css). A viewport
 *  breakpoint would be wrong here — maximizing a card does not change the
 *  viewport, so the text would stay put exactly when it should grow.
 *
 *  Applied once on the .wc-body wrapper in WantCardContent so every plugin
 *  inherits it — plugins must not set their own text size. Emoji and icons keep
 *  their explicit sizes; SVG <text> uses viewBox units and is unaffected. */
export const CARD_CONTENT_SIZE: Record<SystemFontSize, string> = {
  small:  'wc-font-small',
  medium: 'wc-font-medium',
  large:  'wc-font-large',
};

export function useSystemFontSize(): SystemFontSize {
  return useDisplaySettings().system_font_size;
}
