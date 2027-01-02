import { useInputActions } from './useInputActions';
import { handBackToGrid } from '@/stores/focusOwner';

interface ScrollKeysOptions {
  /** The scrolling element, read at press time — it is often mounted later. */
  target: () => HTMLElement | null;
  /** Only while this surface has the keys. */
  enabled: boolean;
  /**
   * Where the focus has to be for this to be live.
   *
   * A claim scoped to real focus (see useInputActions' focusScope), so a panel
   * that is merely open does not take the arrows off the board.
   */
  scope?: () => HTMLElement | null;
}

/**
 * Up and down scroll a reading tab with nothing to walk, by a fraction of the view (no smooth behaviour, for pad
 * repeats). It holds the exclusive slot, so it also answers Escape / B by handing the keys back to the board.
 */
export function useScrollKeys({ target, enabled, scope }: ScrollKeysOptions): void {
  useInputActions({
    enabled,
    captureInput: true,
    ignoreWhenInSidebar: false,
    focusScope: scope,
    onNavigate: (dir) => {
      if (dir !== 'up' && dir !== 'down') return;
      const el = target();
      if (!el) return;
      const step = Math.max(64, el.clientHeight * 0.25);
      el.scrollBy({ top: dir === 'up' ? -step : step });
    },
    onCancel: () => handBackToGrid(),
  });
}
