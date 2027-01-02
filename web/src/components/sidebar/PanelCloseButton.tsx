import React from 'react';
import { X } from 'lucide-react';
import { classNames } from '@/utils/helpers';
import { CONTROL, CONTROL_ICON_CLASS } from '@/design/controls';
import { HostFramedPanel } from '@/lib/nativeHost';

/**
 * The way out of a panel, one button wherever drawn: `md`, never flush with the edge (iOS's back-swipe owns it).
 */
export const PanelCloseButton: React.FC<{
  onClick: () => void;
  /** Skipped in the keyboard order where the frame already handles that. */
  tabIndex?: number;
  className?: string;
}> = ({ onClick, tabIndex, className }) => {
  // In a sheet an app frames, the close is the app's (its bar, drawn
  // natively) — one way out, wherever the panel would have put its own.
  if (React.useContext(HostFramedPanel)) return null;
  return (
  <button
    onClick={onClick}
    tabIndex={tabIndex}
    aria-label="Close"
    title="Close"
    className={classNames(
      CONTROL.md,
      'min-w-[44px] flex items-center justify-center rounded-lg shrink-0',
      'text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors focus:outline-hidden',
      className,
    )}
  >
    <X className={CONTROL_ICON_CLASS.md} />
  </button>
  );
};
