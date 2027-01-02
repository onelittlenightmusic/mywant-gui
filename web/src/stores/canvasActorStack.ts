/**
 * Who answers an input on the canvas: one pool of actors, each naming its kind and the inputs it answers now, so
 * who wins Confirm, pick-up and the rest fall out of one ranking (not captureInput, which mutes every other
 * registration for as long as it is enabled).
 * Usage: setCanvasActor('relationMark', activeMark && { kind: 'relationRoad', actions: { confirm: () => openRelationMarkAtCursor() } });
 * then the Confirm binding calls runCanvasAction('confirm').
 */

import { record as recordInput } from '@/utils/inputTap';

/**
 * Every actor kind, strongest first: 'lock' (the character mid-journey; answers by doing nothing, pushed and pulled
 * with the flight), 'prompt' (a modal question on screen, ConstellationNamePrompt), 'mode' (a held board state such
 * as aim), then a want over a thing (as commitCursorManTo), then a road or line's mark.
 */
export const CANVAS_ACTOR_KIND_ORDER = [
  'lock',
  'prompt',
  'mode',
  // A crowded cell the character stands on, its tiles fanned out around them
  // (guiex's stackFanStore): a direction toward one of them picks it, before
  // the board reads the direction as a move. Below a held mode — Z's cluster
  // owns its directions while it is up — and above everything underfoot.
  'stack',
  'want',
  'thing',
  'relationRoad',
  'constellationLine',
] as const;
export type CanvasActorKind = typeof CANVAS_ACTOR_KIND_ORDER[number];

/**
 * The inputs actors can be asked to answer, named once rather than typed out
 * fresh (and possibly misspelled) at every call site. Not exhaustive — any
 * string works as an action name — but a caller reaching for one of these
 * should use the constant.
 */
export const CANVAS_ACTIONS = {
  /** Enter / gamepad A. */
  CONFIRM: 'confirm',
  /** Shift going down, or A held on a gamepad / the software pad. */
  PICK_UP: 'pickUp',
  /** Gamepad Y (or keyboard y) — the general "Y action". */
  Y_BUTTON: 'yButton',
  /** Gamepad R1 on the board (or keyboard z) — Z mode's jump-cluster overlay. */
  Z_BUTTON: 'zButton',
  /**
   * Gamepad X / keyboard x on a want's own button: the want underfoot is offered it first, then the board-wide
   * claimants (useWantInputDispatcher); lock and prompt still take it.
   */
  BUTTON_X: 'buttonX',
  /**
   * Shift+Enter or Start — what can be done with this: an open detail panel answers first; false lets the board have it.
   */
  CONTEXT_MENU: 'contextMenu',
  /**
   * A direction (arrow, D-pad, software pad), carrying its argument; offered by a mode that reads directions (Z's
   * cluster) so the board asks before walking.
   */
  NAVIGATE: 'navigate',
} as const;

/** What one actor offers, per input name. A handler returning explicit
 *  `false` means "asked, but there was nothing to actually do" — same as not
 *  offering the action at all, so the next-ranked actor gets a turn.
 *  Anything else (true, or nothing returned) counts as handled. */
export type CanvasActorActions = Partial<Record<string, (arg?: unknown) => boolean | void>>;

export interface CanvasActor {
  kind: CanvasActorKind;
  actions: CanvasActorActions;
}

/** Lower is stronger. A kind absent from the list (should not happen — every
 *  caller uses the shared union type) ranks weakest rather than throwing. */
function kindRank(kind: CanvasActorKind): number {
  const i = CANVAS_ACTOR_KIND_ORDER.indexOf(kind);
  return i === -1 ? CANVAS_ACTOR_KIND_ORDER.length : i;
}

const actors = new Map<string, CanvasActor>();

/**
 * Report what a feature is right now — null clears it. Call every render;
 * cheap enough (a handful of actors, at most) that recomputing beats trying
 * to diff.
 */
export function setCanvasActor(id: string, actor: CanvasActor | null): void {
  if (actor) actors.set(id, actor);
  else actors.delete(id);
}

/** Every live actor, strongest kind first. Ties (two actors of the same
 *  kind, which should not happen in practice) keep Map insertion order. */
function rankedActors(): CanvasActor[] {
  return rankedEntries().map(([, actor]) => actor);
}

/** The same order, with the ids kept — the input tap wants to name a winner. */
function rankedEntries(): Array<[string, CanvasActor]> {
  return Array.from(actors.entries())
    .sort(([, a], [, b]) => kindRank(a.kind) - kindRank(b.kind));
}

/**
 * Is a held mode answering this input? Asked for the pad, whose presses carry no target, so a mode's directions are
 * its own wherever focus sits (the auto-opened panel would otherwise drop them).
 */
export function heldModeAnswers(action: string): boolean {
  for (const actor of rankedActors()) {
    // Deliberately not 'lock'. This question is "should the pad's direction
    // skip the focus guards and reach the board", and a lock's answer is that
    // the BOARD must not move — not that a panel with the keys should stop
    // scrolling. A lock still wins the moment the board is actually asked
    // (runCanvasAction), which is where its job is.
    // A fan underfoot ('stack') too: the detail panel opens by itself on
    // landing and takes focus, which would drop the pad's pick of the very
    // tile beside it. Its handler declines a direction with nothing to pick,
    // so a press that is a move still moves.
    if (actor.kind !== 'mode' && actor.kind !== 'prompt' && actor.kind !== 'stack') continue;
    if (actor.actions[action]) return true;
  }
  return false;
}

/**
 * The id of the actor that would currently answer `action`, or null if none
 * of them do. What a feature's own UI (a prompt bubble, say) checks before
 * showing itself, so it never promises an input it has actually been
 * out-ranked for.
 */
export function topCanvasActorFor(action: string): string | null {
  for (const [id, actor] of Array.from(actors.entries()).sort(
    (a, b) => kindRank(a[1].kind) - kindRank(b[1].kind),
  )) {
    if (actor.actions[action]) return id;
  }
  return null;
}

/** Whether `id` is the actor that would currently answer `action`. */
export function isTopCanvasActor(action: string, id: string): boolean {
  return topCanvasActorFor(action) === id;
}

/**
 * Ask the ranked actors for `action` in turn; the first one that both
 * offers it and actually does something (does not return `false`) wins.
 * What that action's one keyboard/gamepad binding calls.
 */
export function runCanvasAction(action: string, arg?: unknown): boolean {
  for (const [id, actor] of rankedEntries()) {
    const handler = actor.actions[action];
    if (!handler) continue;
    const result = handler(arg);
    if (result !== false) {
      // Which actor actually took it, and who was ahead of it in the queue.
      // The whole class of bug this registry exists to prevent looks like
      // "the wrong thing answered", and that is invisible without this.
      recordInput('canvas-action', action, `→ ${id} (${actor.kind})`);
      return true;
    }
  }
  recordInput('canvas-action', action, 'unanswered');
  return false;
}
