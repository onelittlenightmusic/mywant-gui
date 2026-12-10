import { classNames } from '@/utils/helpers';
import { nativeHost } from '@/lib/nativeHost';

/**
 * How a strip of tabs looks — the quiet sheet's tabs.
 *
 * Three strips (a detail sheet's own tabs, its sub-tabs, the want form's) were
 * drawn alike by hand: an underlined row of uppercase words. They now take the
 * look of the overlays' sheet design (components/overlay/design.ts): the strip
 * is a tray sunk into the panel, and the tab you are on is a card set down in
 * it — white, its shadow to the lower right, the one light from the upper
 * left — while the others lie flat in the tray. Which tab it is shows by being
 * lifted, not by a rule under it; colour is kept for the icon of the one you
 * are on.
 */

/** The tray. `isBottom`: the strip is at the panel's foot, its edge on top. */
export function tabTrayClass(isBottom: boolean): string {
  return classNames(
    'flex shrink-0 gap-1 p-1 bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700',
    'shadow-[inset_1px_2px_4px_rgba(15,23,42,0.08)]',
    isBottom ? 'border-t' : 'border-b',
  );
}

/** One tab — set down as a card when it is the one you are on. */
export function tabClass(active: boolean): string {
  return classNames(
    'flex-1 flex flex-col items-center justify-center gap-0.5 px-0.5 rounded-lg border transition-all relative min-w-0',
    active
      ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 ' +
        'shadow-[2px_3px_6px_rgba(15,23,42,0.12)]'
      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 ' +
        'hover:bg-white/60 dark:hover:bg-slate-800/50',
  );
}

/**
 * The sidebar's tabs on glass (SidebarTabBar, Liquid Glass's GlassLens): the
 * card the tab you are on is set down on is the lens's resting place — when
 * another tab is chosen it lifts off as clear glass, slides there bending the
 * tabs it passes, and settles as the card again. So the card is its own
 * element under the tab (GLASS_TAB_CARD), not the tab's background, and the
 * tab itself stays flat, its icon and word above the glass.
 */
// Its sides clipped: the lens's canvas reaches past the tab it is on (it
// swells as it travels), and past the tray at the end tabs — which made the
// sidebar scroll sideways.
export const GLASS_TAB_TRAY = 'relative isolate overflow-x-clip';

/** One tab on glass: flat, the card under it drawn apart. */
export function glassTabClass(active: boolean): string {
  return classNames(
    'flex-1 flex flex-col items-center justify-center gap-0.5 px-0.5 rounded-lg border border-transparent transition-colors relative min-w-0',
    active
      ? 'text-slate-800 dark:text-slate-100'
      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200',
  );
}

/** The card under the tab you are on — where the lens rests; hidden while it moves. */
export const GLASS_TAB_CARD =
  'absolute inset-0 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 ' +
  'shadow-[2px_3px_6px_rgba(15,23,42,0.12)] [[data-glass-moving]_&]:opacity-0';

/** What a tab on glass shows, above the glass. */
export const GLASS_TAB_FACE = 'relative z-20 flex flex-col items-center gap-0.5 min-w-0 w-full';

/** A tab's icon: coloured only on the tab you are on. */
export function tabIconClass(active: boolean): string {
  return active ? 'text-blue-600 dark:text-blue-400' : '';
}

/**
 * A tab's word: one size, not shouted. Not at all inside an app that frames
 * the page (the Mac app, the iPhone's): there a tab is its icon, as the app's
 * own strip draws it (mywant-ios TabStrip) — the word stays its title and its
 * accessible name.
 */
export const TAB_LABEL = nativeHost
  ? 'hidden'
  : 'hidden sm:block text-[11px] font-medium leading-tight truncate w-full text-center';

/**
 * Where a framing app draws the strip itself (useHostTabs): kept empty for
 * it. How big is the stylesheet's (.mw-tab-room in styles/index.css) — the
 * tray's own size by default, and a framing app that lays its strips out
 * otherwise restyles it from its own stylesheet.
 */
export const TAB_HOST_ROOM = 'shrink-0 mw-tab-room';
