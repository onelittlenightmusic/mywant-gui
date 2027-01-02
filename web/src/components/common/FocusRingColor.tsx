import { useEffect } from 'react';
import { useMyCursorColor } from '@/hooks/useMyCursorColor';
import { useDarkMode } from '@/hooks/useDarkMode';
import { ringColor } from '@/components/dashboard/WantCardFace';

/**
 * Publishes the current character's ringColor() as a root CSS variable (and `--mw-ring` for .mw-inner-focus-ring),
 * for rings drawn anywhere, portals too. Renders nothing.
 */
export function FocusRingColor() {
  const color = useMyCursorColor();
  const isDark = useDarkMode();
  useEffect(() => {
    const ring = ringColor(color, isDark);
    const root = document.documentElement.style;
    root.setProperty('--mw-focus-ring', ring);
    root.setProperty('--mw-ring', ring);
    root.setProperty('--mw-ring-soft', `${ring}99`);
    root.setProperty('--mw-ring-faint', `${ring}55`);
  }, [color, isDark]);
  return null;
}
