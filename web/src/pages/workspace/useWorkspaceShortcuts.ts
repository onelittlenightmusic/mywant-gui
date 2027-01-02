import { useEffect, useRef } from 'react';
import { Want } from '@/types/want';

/**
 * The workspace's letters: a add · s select mode · Ctrl/Cmd+A select all · q suggestion box · x radar · l list ·
 * c canvas · g global · ? help. Off while Add Want is open or typing. Not on the `shortcuts` channel: a focus claim an
 * auto-opened panel took must not take l / c / g; x and g yield to the batch bar while it has a selection.
 */
export interface WorkspaceShortcutsApi {
  sidebar: {
    showForm: boolean;
    openBatch: () => void;
    toggleGlobal: () => void;
  };
  isSelectMode: boolean;
  /**
   * Whether the batch bar is up with something selected — i.e. whether it is
   * currently claiming x / g. Not `isSelectMode`: entering select mode
   * without picking anything leaves the bar with no actions, and withholding
   * the letters then would just make them dead.
   */
  hasBatchSelection: boolean;
  canvasMode: boolean;
  selectedWant: Want | null;
  /** The wants the grid is currently showing — what "select all" means. */
  filteredWants: Want[];
  setSelectedWantIds: (ids: Set<string>) => void;
  setRadarMode: React.Dispatch<React.SetStateAction<boolean>>;
  setCanvasMode: (on: boolean) => void;
  onCreateWant: () => void;
  onToggleSelectMode: () => void;
}

/**
 * Put the cursor in the interact bubble, optionally with its first character typed as a person would (the input is
 * controlled); deferred a frame for the phone.
 */
function focusInteractInput(prefill: string): void {
  requestAnimationFrame(() => {
    const el = document.querySelector('[data-interact-input]') as HTMLInputElement | null;
    if (!el || el.offsetParent === null) return;
    el.focus();
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (!prefill) return;
    const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    setValue?.call(el, el.value + prefill);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

export function useWorkspaceShortcuts(api: WorkspaceShortcutsApi) {
  // One listener for the life of the page: everything it needs is read at the
  // moment a key is pressed, so nothing here has to be re-bound.
  const apiRef = useRef(api);
  apiRef.current = api;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const a = apiRef.current;
      // Every shortcut is off while the Add Want form is open.
      if (a.sidebar.showForm) return;

      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

      const plain = !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey;

      // Cmd/Ctrl+A first: checked before plain 'a' so the two never collide,
      // and preventDefault before the mode check so the browser's own
      // select-all never runs even when there is nothing to select.
      if (e.key.toLowerCase() === 'a' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        if (a.isSelectMode) {
          const allWantIds = new Set(
            a.filteredWants.map(w => w.metadata?.id || w.id || '').filter(id => id !== ''),
          );
          a.setSelectedWantIds(allWantIds);
          if (allWantIds.size > 0) a.sidebar.openBatch();
        }
        return;
      }

      // x / g belong to the batch bar for as long as it has a selection to
      // act on.
      //
      // `s` is not withheld: it is how you leave the mode, and it has to keep
      // meaning that with things ticked — see the note at the top of the file.
      if (a.hasBatchSelection && plain && (e.key === 'x' || e.key === 'g')) return;

      if (e.key === 'a' && plain) {
        e.preventDefault();
        a.onCreateWant();
      } else if (e.key === 's' && plain) {
        e.preventDefault();
        a.onToggleSelectMode();
      } else if ((e.key === 'q' && plain) || e.key === '@' || (e.key === '/' && plain)) {
        e.preventDefault();
        // @ and / are q with the first character already typed.
        //
        // Both of them ARE the first character of something: @robot addresses
        // the agent, / runs a command. Typing one at the board meant nothing
        // before, so reaching the box with it costs no other gesture — and
        // arriving with the character already in the box is what the press was
        // for. Shift is allowed through for @, which is a shifted key on most
        // layouts.
        focusInteractInput(e.key === 'q' ? '' : e.key);
      } else if (e.key === 'x' && plain) {
        e.preventDefault();
        // Rotation/length guide entry moved to B/Escape/Space long-press (see
        // the rotation-guide useInputActions call on the board), so this is
        // just the plain radar-mode toggle now.
        if (!(a.canvasMode && a.selectedWant)) a.setRadarMode(prev => !prev);
      } else if (e.key === 'l' && plain) {
        e.preventDefault();
        a.setCanvasMode(false);
      } else if (e.key === 'c' && plain) {
        e.preventDefault();
        a.setCanvasMode(true);
      } else if (e.key === 'g' && plain) {
        e.preventDefault();
        a.sidebar.toggleGlobal();
      } else if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // The modal belongs to Header, which owns its state; pressing its own
        // button is how this reaches it.
        e.preventDefault();
        const helpBtn = document.querySelector('[data-header-btn-id="help"]') as HTMLButtonElement | null;
        helpBtn?.click();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
