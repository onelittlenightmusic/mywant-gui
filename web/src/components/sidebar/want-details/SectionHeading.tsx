import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { classNames } from '@/utils/helpers';

/**
 * A section's heading in a want's panel — Params, Labels, Current, Import… —
 * as one picture in every tab: a big icon in the section's own colour, its
 * name large in the same colour, and how many it holds on a small white tag.
 *
 * Each section has its colour (its add card is drawn in it too), so the eye
 * finds a section by colour before reading it. The classes are spelled out
 * whole, one tone a line, so Tailwind sees each of them.
 */
export type SectionTone =
  | 'blue' | 'green' | 'amber' | 'teal' | 'cyan' | 'sky' | 'purple'
  | 'violet' | 'indigo' | 'pink' | 'emerald' | 'orange' | 'slate';

const TONES: Record<SectionTone, { icon: string; ink: string }> = {
  blue:    { icon: 'text-blue-600 dark:text-blue-400',       ink: 'text-blue-700 dark:text-blue-300' },
  green:   { icon: 'text-green-600 dark:text-green-400',     ink: 'text-green-700 dark:text-green-300' },
  amber:   { icon: 'text-amber-600 dark:text-amber-400',     ink: 'text-amber-700 dark:text-amber-300' },
  teal:    { icon: 'text-teal-600 dark:text-teal-400',       ink: 'text-teal-700 dark:text-teal-300' },
  cyan:    { icon: 'text-cyan-600 dark:text-cyan-400',       ink: 'text-cyan-700 dark:text-cyan-300' },
  sky:     { icon: 'text-sky-600 dark:text-sky-400',         ink: 'text-sky-700 dark:text-sky-300' },
  purple:  { icon: 'text-purple-600 dark:text-purple-400',   ink: 'text-purple-700 dark:text-purple-300' },
  violet:  { icon: 'text-violet-600 dark:text-violet-400',   ink: 'text-violet-700 dark:text-violet-300' },
  indigo:  { icon: 'text-indigo-600 dark:text-indigo-400',   ink: 'text-indigo-700 dark:text-indigo-300' },
  pink:    { icon: 'text-pink-600 dark:text-pink-400',       ink: 'text-pink-700 dark:text-pink-300' },
  emerald: { icon: 'text-emerald-600 dark:text-emerald-400', ink: 'text-emerald-700 dark:text-emerald-300' },
  orange:  { icon: 'text-orange-600 dark:text-orange-400',   ink: 'text-orange-700 dark:text-orange-300' },
  slate:   { icon: 'text-slate-600 dark:text-slate-400',     ink: 'text-slate-700 dark:text-slate-300' },
};

/** The heading's icon, name and count, laid out inline — for a heading row
 *  that brings its own wrapper (a sticky one, a button that folds it). */
export const SectionTitle: React.FC<{
  icon: React.ElementType;
  label: string;
  tone: SectionTone;
  /** How many it holds; nothing drawn for none (undefined, 0). */
  count?: number;
}> = ({ icon: Icon, label, tone, count }) => {
  const t = TONES[tone];
  return (
    <>
      <Icon className={classNames('w-[26px] h-[26px] shrink-0', t.icon)} strokeWidth={2.25} aria-hidden />
      <span className={classNames('text-[19px] font-extrabold tracking-tight leading-none', t.ink)}>{label}</span>
      {!!count && (
        <span className={classNames('inline-flex items-center h-[22px] px-2 rounded-lg bg-white/70 dark:bg-white/10 text-[13px] font-bold tabular-nums', t.ink)}>
          {count}
        </span>
      )}
    </>
  );
};

/** A section's heading row: the title, and anything it does at its end. */
export const SectionHeading: React.FC<{
  icon: LucideIcon | React.ElementType;
  label: string;
  tone: SectionTone;
  count?: number;
  /** A button at the row's end (Clear, …). */
  action?: React.ReactNode;
  className?: string;
}> = ({ icon, label, tone, count, action, className }) => (
  <div className={classNames('flex items-center gap-2.5 min-h-9 mb-2.5', className)}>
    <SectionTitle icon={icon} label={label} tone={tone} count={count} />
    {action && <div className="ml-auto flex items-center">{action}</div>}
  </div>
);
