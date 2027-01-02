/**
 * How big a touchable thing is: three sizes. Anything pressable is at least MIN_TAP_PX tall on every screen — a
 * floor; when a row will not fit, fewer controls, never smaller ones.
 */

/**
 * The floor, in CSS pixels.
 *
 * 44 is Apple's, and the smaller of the two conventions — Material asks for
 * 48dp. Taking the smaller one means the rule can be applied everywhere without
 * argument; anything that wants to be bigger already has `lg`.
 */
export const MIN_TAP_PX = 44;

export type ControlSize = 'sm' | 'md' | 'lg';

/** Height in CSS pixels, by size. */
export const CONTROL_H: Record<ControlSize, number> = {
  // Below the floor on purpose, and the only size that is: a control that is
  // not on the way to anything — a copy button beside a value, a dismiss on a
  // chip — sits inside something already big enough to hit. Reach for `md`
  // unless the thing is genuinely incidental.
  sm: 36,
  md: MIN_TAP_PX,
  lg: 56,
};

/** Icon edge in CSS pixels, by size. */
export const CONTROL_ICON: Record<ControlSize, number> = { sm: 16, md: 20, lg: 24 };

/** Label size in CSS pixels, by size. */
export const CONTROL_TEXT: Record<ControlSize, number> = { sm: 11, md: 13, lg: 15 };

/**
 * The classes for each size, written out (Tailwind reads the source; a runtime-built class is never emitted), checked
 * against the numbers by the test; `min-h` so two lines may grow; the same at every width.
 */
export const CONTROL: Record<ControlSize, string> = {
  sm: 'min-h-[36px] px-2',
  md: 'min-h-[44px] px-3',
  lg: 'min-h-[56px] px-4',
};

/**
 * The height alone, for a control whose width comes from the layout it is in.
 *
 * A tab in a `flex-1` row and a cell in a grid are already told how wide to be;
 * giving them the padding as well would fight the layout for the same pixels.
 * The floor is the part that is not the layout's business.
 */
export const CONTROL_MIN_H: Record<ControlSize, string> = {
  sm: 'min-h-[36px]',
  md: 'min-h-[44px]',
  lg: 'min-h-[56px]',
};

/** The icon class for a control of this size. */
export const CONTROL_ICON_CLASS: Record<ControlSize, string> = {
  sm: 'h-[16px] w-[16px]',
  md: 'h-[20px] w-[20px]',
  lg: 'h-[24px] w-[24px]',
};

/** The label class for a control of this size. */
export const CONTROL_TEXT_CLASS: Record<ControlSize, string> = {
  sm: 'text-[11px]',
  md: 'text-[13px]',
  lg: 'text-[15px]',
};

/**
 * A tab in a strip: a fixed 52px for every strip (a 20px icon, a 10px label, the space between).
 */
export const CONTROL_TAB = 'h-[52px]';
