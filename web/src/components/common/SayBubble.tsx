import React from 'react';
import { classNames } from '@/utils/helpers';

/** How a bubble is said: not at all, murmured, murmured and notified, or
 *  one heard from another. */
export type BubbleTone = 'none' | 'murmur' | 'notify' | 'heard';

const SURFACE: Record<BubbleTone, string> = {
  none: 'bg-white/35 dark:bg-white/5 outline-2 outline-dashed -outline-offset-2 outline-slate-400/60',
  murmur: 'bg-white dark:bg-gray-800 shadow-sm',
  notify: 'bg-blue-600 text-white shadow-sm',
  heard: 'bg-white dark:bg-gray-800 shadow-sm',
};
const TAIL: Record<BubbleTone, string> = {
  none: 'border-r-white/35 dark:border-r-white/5',
  murmur: 'border-r-white dark:border-r-gray-800',
  notify: 'border-r-blue-600',
  heard: 'border-r-white dark:border-r-gray-800',
};

/**
 * What a want says, as the board shows it over its tile: a bubble, its tail
 * to the one who says it (on its left). A timing's row is one — the timing's
 * cube inside, what it said last — and so is a moment heard from another;
 * the tone says how it is said: dashed for not at all, white for a murmur,
 * blue for a murmur that also notifies.
 */
export const SayBubble: React.FC<{ tone: BubbleTone; children: React.ReactNode; className?: string; title?: string }> = ({
  tone, children, className, title,
}) => (
  <div title={title} className={classNames('relative flex-1 min-w-0 flex items-center gap-2 rounded-2xl pl-2 pr-1.5 py-1.5', SURFACE[tone], className)}>
    <span aria-hidden className={classNames('absolute -left-[7px] top-1/2 -mt-[6px] w-0 h-0 border-y-[6px] border-y-transparent border-r-[8px]', TAIL[tone])} />
    {children}
  </div>
);
