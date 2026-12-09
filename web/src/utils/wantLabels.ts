import type { Want } from '@/types/want';
import { useWantTypeStore } from '@/stores/wantTypeStore';

/**
 * A want's labels, its type's under its own. What a type says of every want
 * of it (type-icon, user-control, form-type, child-role, …) is the type's,
 * read there — not copied onto each want — and a want's own label of the same
 * key says otherwise for that want alone.
 */

/** The labels a want type carries, from the types the board has loaded. */
export function typeLabelsOf(type?: string): Record<string, string> {
  if (!type) return {};
  return useWantTypeStore.getState().wantTypes.find(t => t.name === type)?.labels ?? {};
}

/** A want's labels with its type's beneath them. */
export function wantLabels(want?: Want | null): Record<string, string> {
  const own = want?.metadata?.labels ?? {};
  const typeLabels = typeLabelsOf(want?.metadata?.type);
  return Object.keys(typeLabels).length ? { ...typeLabels, ...own } : own;
}

/** One label of a want, or of its type when the want has none of its own. */
export function wantLabel(want: Want | null | undefined, key: string): string | undefined {
  return want?.metadata?.labels?.[key] ?? typeLabelsOf(want?.metadata?.type)[key];
}

/** wantLabels in a component, drawn again when the types come in. */
export function useWantLabels(want?: Want | null): Record<string, string> {
  useWantTypeStore(s => s.wantTypes);
  return wantLabels(want);
}
