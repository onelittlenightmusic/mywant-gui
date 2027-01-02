import { useWantStore } from '@/stores/wantStore';
import { useWantTypeStore } from '@/stores/wantTypeStore';

/**
 * Whether a want may show an unread badge: scenery (a wall) can opt out, as `highlightable` and `list-visible` do —
 * only the mark; the server still raises and counts it.
 */

/** The label a want — or its type — sets to stop drawing its badge. */
export const NOTIFICATION_LABEL = 'notification';

/**
 * The rule: `notification: "false"` on the want or its type means no badge; the want's own label wins either way
 * (one wall can say "true").
 */
export function labelsAllowNotification(
  wantLabel: string | undefined,
  typeLabel: string | undefined,
): boolean {
  if (wantLabel !== undefined) return wantLabel !== 'false';
  return typeLabel !== 'false';
}

/**
 * One want's answer, for a component that draws one badge (WantNotifyBadge).
 *
 * Selectors return the label STRINGS rather than the labels object: the want
 * list is rebuilt on every poll, so an object selector would re-render every
 * badge on the board every few seconds, while a string only changes when the
 * answer does.
 */
export function useWantAllowsNotification(wantId: string): boolean {
  const wantLabel = useWantStore(s =>
    s.wants.find(w => (w.metadata?.id || w.id) === wantId)?.metadata?.labels?.[NOTIFICATION_LABEL],
  );
  const typeName = useWantStore(s =>
    s.wants.find(w => (w.metadata?.id || w.id) === wantId)?.metadata?.type,
  );
  const typeLabel = useWantTypeStore(s =>
    s.wantTypes.find(t => t.name === typeName)?.labels?.[NOTIFICATION_LABEL],
  );
  return labelsAllowNotification(wantLabel, typeLabel);
}

/**
 * The same answer for every want at once, for a caller drawing marks in a loop
 * where a hook per item is not available (the minimap's own dots).
 *
 * Only the silenced ids are collected, because that is the short list: scenery
 * opts out, everything else is quiet about being quiet.
 */
export function useNotificationSilencedIds(): ReadonlySet<string> {
  const wants = useWantStore(s => s.wants);
  const wantTypes = useWantTypeStore(s => s.wantTypes);
  const silencedTypes = new Set(
    wantTypes.filter(t => t.labels?.[NOTIFICATION_LABEL] === 'false').map(t => t.name),
  );
  const ids = new Set<string>();
  for (const w of wants) {
    const id = w.metadata?.id || w.id;
    if (!id) continue;
    const own = w.metadata?.labels?.[NOTIFICATION_LABEL];
    const type = w.metadata?.type ?? '';
    if (!labelsAllowNotification(own, silencedTypes.has(type) ? 'false' : undefined)) ids.add(id);
  }
  return ids;
}
