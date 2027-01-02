import * as LucideIcons from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/**
 * Resolves a Lucide icon name (e.g. "Building2", from datatypes.yaml) off the namespace to its component, or null.
 * Lucide icons are forwardRef objects; both object and function are accepted.
 */
export function resolveLucideIcon(name: string | undefined): LucideIcon | null {
  if (!name) return null;
  const icon = (LucideIcons as Record<string, unknown>)[name];
  if (!icon) return null;
  if (typeof icon === 'function' || typeof icon === 'object') return icon as LucideIcon;
  return null;
}
