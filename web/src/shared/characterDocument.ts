import type { Character } from '@/types/character';

/**
 * A character as the API gives it — want-spec's Character document
 * (apiVersion, kind, metadata, spec, status), or the flat form from before it —
 * as the screens hold it (types/character's Character).
 *
 * All in one function, referring to nothing outside it: the browser extension
 * and the bookmarklet carry its source as it stands (webext/build-*.js).
 */
export function characterOf(given: unknown): Character {
  const doc = given as any;
  if (!doc || !doc.metadata || !doc.spec) return doc;
  const { metadata, spec } = doc;
  const status = doc.status || {};
  const labels = metadata.labels || {};
  // The display's fields are header_position, … here; ext is an extension's
  // own, as it wrote it.
  const display: Record<string, unknown> = {};
  for (const key of Object.keys(spec.display || {})) {
    display[key.replace(/[A-Z]/g, (c: string) => '_' + c.toLowerCase())] = spec.display[key];
  }
  return {
    id: metadata.id,
    name: metadata.name,
    labels: metadata.labels,
    avatar: spec.avatar || '',
    avatarImage: spec.avatarImage,
    about: spec.about,
    color: spec.color || '',
    shape: spec.shape,
    ride: spec.ride,
    mind: spec.mind,
    move_speed: spec.moveSpeed,
    speed: spec.speed,
    display,
    auraDefaults: spec.auraDefaults,
    tile_design: labels['tile-design'],
    aura_design: labels['aura-design'],
    createdAt: Date.parse(status.createdAt || '') || 0,
    assignedDeviceIds: status.assignedDeviceIds || [],
    auraCardWantId: status.auraCardWantId,
  } as Character;
}

/** The characters of a list the API gives, in either form. */
export function charactersOf(given: unknown): Character[] {
  const list = given as { items?: unknown[]; characters?: unknown[] } | null;
  return ((list && (list.items || list.characters)) || []).map(c => characterOf(c));
}
