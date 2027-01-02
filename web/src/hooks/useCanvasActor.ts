import { useInputActions, type UseInputActionsOptions } from './useInputActions';
import {
  setCanvasActor, isTopCanvasActor, CANVAS_ACTIONS,
  type CanvasActorKind, type CanvasActorActions,
} from '@/stores/canvasActorStack';

/**
 * useInputActions for a canvas actor: registers `{ kind, actions }` on canvasActorStack each render and binds each
 * action, the callback a no-op unless isTopCanvasActor — a wrapper, not a change to useInputActions. `id` stable;
 * `kind: null` steps out. Returns the underlying result (isButtonXHeld / isButtonYHeld).
 */
export function useCanvasActor(
  id: string,
  kind: CanvasActorKind | null,
  actions: CanvasActorActions,
  options?: Omit<UseInputActionsOptions, 'onConfirm' | 'onPickUp' | 'onYButton' | 'onZButton'>,
): ReturnType<typeof useInputActions> {
  // Plain assignment, not an effect: cheap enough (a handful of actors, at
  // most) to just recompute every render, the same way the refs elsewhere in
  // this file's sibling hooks stay current without their own effects.
  setCanvasActor(id, kind ? { kind, actions } : null);

  const guarded = (action: string, fn: (() => boolean | void) | undefined) =>
    fn ? () => { if (isTopCanvasActor(action, id)) fn(); } : undefined;

  return useInputActions({
    ...options,
    onConfirm: guarded(CANVAS_ACTIONS.CONFIRM, actions[CANVAS_ACTIONS.CONFIRM]),
    onPickUp: guarded(CANVAS_ACTIONS.PICK_UP, actions[CANVAS_ACTIONS.PICK_UP]),
    onYButton: guarded(CANVAS_ACTIONS.Y_BUTTON, actions[CANVAS_ACTIONS.Y_BUTTON]),
    onZButton: guarded(CANVAS_ACTIONS.Z_BUTTON, actions[CANVAS_ACTIONS.Z_BUTTON]),
  });
}
