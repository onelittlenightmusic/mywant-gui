import { useInputActions, NavigationDirection } from './useInputActions';
import { handOverToSidebar, useInputHandedOver } from '@/stores/focusOwner';
import { playSound } from '@/utils/sounds';

interface UseDashboardNavOptions {
  /** Total number of items in the filtered list. */
  itemCount: number;
  /**
   * Index of the currently selected (sidebar-open) item.
   * Pass -1 when nothing is selected.
   */
  currentIndex: number;
  /**
   * Called when navigation selects a new index.
   * The page should open/focus the item at this index and open the sidebar.
   */
  onNavigate: (index: number) => void;
  /**
   * Called on Escape key or Gamepad B button.
   * Should close the sidebar / deselect the current item.
   */
  onClose?: () => void;
  /**
   * Called on Shift+Enter or Gamepad Start button.
   * Intended for opening a context menu on the focused card.
   */
  onContextMenu?: () => void;
  /** Called on Enter / A with the index, before the keys go to the detail panel. */
  onConfirm?: (index: number) => void;
  /** Set false to disable all input handling. Default: true */
  enabled?: boolean;
  /**
   * Grid column count for 2-D navigation.
   * When > 1, Up/Down move by `cols` positions (card directly above/below).
   * Left/Right always move by 1 (linear, wrapping across rows).
   * Use `useGridCols(gridRef)` to detect the live column count.
   * Default: 1 (flat-list behaviour, Up/Down = Left/Right = ±1).
   */
  cols?: number;
}

/**
 * Keyboard and gamepad navigation for card dashboards (WantTypePage, RecipePage …). Arrows / Home / End or D-pad move,
 * Enter / A open, Escape / B close, Shift+Enter / Start the context menu; sounds gridMove, handoverIn, handoverOut,
 * cardClose. The free cursor is app-wide (useGlobalFreeCursor, cards carry `data-free-cursor-item`). A / Enter hands the
 * keys to the panel and this goes quiet until B / Escape; the panel uses the ordinary app-wide input.
 */
export function useDashboardNav({
  itemCount,
  currentIndex,
  onNavigate,
  onClose,
  onContextMenu,
  onConfirm,
  enabled = true,
  cols = 1,
}: UseDashboardNavOptions): void {
  // The grid stops listening while the panel has the keys. Without this the two
  // both answered the same press: a direction would walk the panel AND move the
  // selection behind it, which also swapped the panel's contents out from under
  // the user. The grey the page draws over the cards is this same fact, seen.
  const inputHandedOver = useInputHandedOver();

  useInputActions({
    enabled: enabled && itemCount > 0 && !inputHandedOver,
    ignoreWhenInSidebar: false,

    onNavigate: (dir: NavigationDirection) => {
      let newIndex = currentIndex;
      const gridMode = cols > 1;

      // When nothing is selected, any direction jumps to first item.
      if (currentIndex === -1) {
        newIndex = 0;
        // fall through to navigate + scroll below
      } else {
        switch (dir) {
          case 'down':
            if (gridMode) {
              if (currentIndex + cols < itemCount) newIndex = currentIndex + cols;
              else return;
            } else {
              newIndex = Math.min(currentIndex + 1, itemCount - 1);
            }
            break;
          case 'up':
            if (gridMode) {
              if (currentIndex - cols >= 0) newIndex = currentIndex - cols;
              else return;
            } else {
              if (currentIndex > 0) newIndex = currentIndex - 1;
              else return;
            }
            break;
          case 'right':
            newIndex = Math.min(currentIndex + 1, itemCount - 1);
            break;
          case 'left':
            if (currentIndex > 0) newIndex = currentIndex - 1;
            else return;
            break;
          case 'home':
            newIndex = 0;
            break;
          case 'end':
            newIndex = itemCount - 1;
            break;
          default:
            return;
        }
      }

      playSound('gridMove');
      onNavigate(newIndex);

      // Scroll the newly selected card into the center of the viewport.
      requestAnimationFrame(() => {
        setTimeout(() => {
          const el = document.querySelector('[data-keyboard-nav-selected="true"]');
          if (el instanceof HTMLElement) {
            el.focus();
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 0);
      });
    },

    onConfirm: () => {
      if (currentIndex < 0 || currentIndex >= itemCount) return;
      // No sound here: handOverToSidebar below is the one that knows whether a
      // panel was actually entered, and it says so (handoverIn). Sounding the
      // press from both places meant two noises for one move.
      // Make sure the panel is showing this card before handing it the keys —
      // on the pages where selecting IS opening, this is a no-op re-select, and
      // it is what opens the panel on the ones where the press is the first ask.
      onNavigate(currentIndex);
      onConfirm?.(currentIndex);
      // Then go in. Deferred so a panel that this very press opened exists to
      // be entered; focusSidebarPanel retries for the same reason, but the flag
      // has to see a panel on screen to be set at all.
      requestAnimationFrame(() => handOverToSidebar());
    },

    onCancel: onClose
      ? () => {
          playSound('cardClose');
          onClose();
        }
      : undefined,

    /**
     * Shift+Enter / Start on the selected card opens its action overlay, falling back to a real contextmenu at the card
     * (as RightSidebar) when the page passed no onContextMenu; the overlay sounds itself (stores/cardOverlaySounds).
     */
    onContextMenu: onContextMenu ?? (() => {
      const marked = Array.from(document.querySelectorAll<HTMLElement>('[data-keyboard-nav-selected="true"]'))
        .find(el => !el.closest('[data-sidebar="true"]'));
      if (!marked) return;
      // The marker is not always the card. Some grids put it on the card itself
      // and some on a wrapper around it (ThingGrid wraps for drag and FLIP), and
      // events dispatched at a wrapper travel UP, away from the card inside it —
      // so aiming at the marker worked on half the pages and silently did
      // nothing on the other half. Aim at the card, wherever it sits.
      const CARD = '[data-keyboard-nav-id], [data-want-id]';
      const card = marked.matches(CARD) ? marked : marked.querySelector<HTMLElement>(CARD);
      card?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, view: window }));
    }),
  });
}
