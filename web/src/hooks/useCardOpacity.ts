import { useDisplaySettings, DISPLAY_DEFAULTS } from './useDisplaySettings';

/**
 * The card surface opacity, one person's choice (useDisplaySettings); 1.0 default, since the opaque base is in this layer.
 */
export const CARD_OPACITY_DEFAULT = DISPLAY_DEFAULTS.card_opacity;

/**
 * Opacity for a card's whole painted surface — base tint, category gradient or
 * image, and any screenshot/thumbnail on top.
 *
 * Cards render all of that in one absolutely-positioned layer, so this value
 * never touches icons, names or badges: turning it down makes the card
 * see-through without hurting readability.
 */
export function useCardOpacity(): number {
  return useDisplaySettings().card_opacity;
}
