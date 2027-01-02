import { useConstellationStore } from '@/stores/constellationStore';
import { useConstellationPromptStore, type PromptAction } from '@/stores/constellationPromptStore';

/**
 * The one menu two tiles put together are asked in: a first half (join a constellation, or name one) and a second
 * by the pair (`actions`) — thing → thing a want made of them, want → want a connection, want ↔ thing a parameter.
 * Resolves whether it opened; with nothing to offer it stays shut; groups all are already in are left out.
 */
export async function openConnectionMenu(opts: {
  /** The one put down (or the wire ended on) — what joins. */
  joiningId: string;
  /** What it was put beside — whose group the menu offers first. */
  anchorId: string;
  /** Everyone the question is about, in the order they were put together. */
  members?: string[];
  kind: 'thing' | 'want' | 'mixed';
  /** What the name field starts with. */
  suggested: string;
  /** Where members stand, when they are not things (see ConstellationPrompt.cells). */
  cells?: Record<string, { x: number; y: number }>;
  actions?: PromptAction[];
}): Promise<boolean> {
  const { joiningId, anchorId, kind, suggested, cells, actions } = opts;
  if (!joiningId || !anchorId || joiningId === anchorId) return false;
  const store = useConstellationStore.getState();
  // Read before deciding: the board may have been open a while, and joining
  // the wrong group is worse than one extra request.
  await store.fetchConstellations();
  const groups = useConstellationStore.getState().constellations;

  const all = opts.members?.length ? opts.members : [joiningId, anchorId];
  const holdsAll = (g: (typeof groups)[number]) => all.every(id => g.members.includes(id));
  const alreadyOne = groups.some(holdsAll);
  if (alreadyOne && kind !== 'thing' && !actions?.length) return false;

  // The groups on offer: the ones of this kind, and any a member is already
  // in (a mixed group is of no single kind) — less the ones that already hold
  // them all. The anchor's own group comes pre-selected — the board has an
  // opinion, and the user is confirming it.
  const offered = groups.filter(g => !holdsAll(g)
    && (g.kind === kind || g.kind === 'mixed' || all.some(id => g.members.includes(id))));
  const theirs = offered.find(g => g.members.includes(anchorId));
  useConstellationPromptStore.getState().ask({
    thingId: joiningId,
    anchorId,
    members: all,
    kind,
    cells,
    actions,
    suggested: suggested.replace(/\//g, '-'), // a group name may not contain '/'
    existingGroups: [...new Set(offered.map(g => g.name))],
    preselected: theirs?.name,
  });
  return true;
}
