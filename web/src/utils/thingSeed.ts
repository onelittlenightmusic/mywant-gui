import { useThingStore } from '@/stores/thingStore';
import { useThingTileStore } from '@/stores/thingTileStore';
import type { SeedThing } from '@/stores/wantSeedStore';

/**
 * The things behind a set of ids as a want form's seed, for a ticked batch and the pair Y put together (the record,
 * or the tile standing in). Order matters: the first claims the type's `seed-param`; no value or subtype, dropped.
 */
export function seedThingsFromIds(ids: string[]): SeedThing[] {
  const records = useThingStore.getState().records;
  const tiles = useThingTileStore.getState().tiles;
  return ids.map(id => {
    const r = records.find(x => x.id === id);
    const t = tiles.find(x => x.id === id);
    return {
      catalogKey: r?.catalogKey ?? '',
      subtype: r?.typeName ?? t?.subtype ?? '',
      value: r?.value ?? t?.value ?? '',
      sourceMemoId: id,
      icon: r?.icon ?? t?.icon ?? '',
      color: r?.color ?? t?.color ?? '',
    };
  }).filter(x => x.value && x.subtype);
}
