import { useSSEEvent } from '@/hooks/useSSEEvent';
import { useTrashStore } from '@/stores/trashStore';
import { useThingStore } from '@/stores/thingStore';
import { useWantStore } from '@/stores/wantStore';
import { useThingTileStore } from '@/stores/thingTileStore';

/**
 * What an intersection looks like: the server decides what a shared cell means (intersection.go) and announces it;
 * this one listener plays it. Not occupancy (no animation) nor a drag into a bin (animated from the gesture).
 */

interface IntersectionEvent {
  rule: string;
  phase: 'enter' | 'leave';
  wantId: string;
  wantType: string;
  moverKind: 'character' | 'thing';
  moverId: string;
}

/** What went in, for the bin to name as it disappears. */
function moverName(e: IntersectionEvent): string {
  if (e.moverKind === 'thing') {
    const r = useThingStore.getState().records.find(t => t.id === e.moverId);
    if (r?.value) return r.value;
  }
  const w = useWantStore.getState().wants.find(w => (w.metadata?.id || w.id) === e.moverId);
  return w?.metadata?.name || e.moverId;
}

export function useIntersectionEffects(): void {
  useSSEEvent<IntersectionEvent>('intersection', (e) => {
    if (!e || e.phase !== 'enter') return;
    switch (e.rule) {
      case 'trash': {
        // The same animation the drag path starts, from the same store — a bin
        // has one way of swallowing something and it should not matter how the
        // thing got there.
        const already = useTrashStore.getState().swallow;
        if (already && already.trashId === e.wantId) return; // the drag got there first
        useTrashStore.getState().beginSwallow({
          trashId: e.wantId,
          name: moverName(e),
          kind: e.moverKind === 'thing' ? 'thing' : 'want',
        });
        // And it is in the archive, now rather than whenever something else
        // happens to refetch. The server has already archived it; the tile
        // lingering beside the bin it just went into is only this side not
        // having been told.
        if (e.moverKind === 'thing') useThingTileStore.getState().markArchived(e.moverId);
        break;
      }
      default:
        break;
    }
  });
}
