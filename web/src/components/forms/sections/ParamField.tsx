import React, { useEffect, useState } from 'react';
import { ChevronDown, Minus, Plus, NotebookPen, Link2, type LucideIcon } from 'lucide-react';
import { useWords } from '@/lib/i18n';
import { formWords } from '../forms.i18n';
import { apiClient } from '@/api/client';
import { classNames } from '@/utils/helpers';
import {
  WHEN_DAYS, WHEN_PARTS, composeWhenWords, composeWhenClock, formatDatetimeValue,
  isDatetimeValue, stepClock,
} from '@/utils/datetimeWords';

/**
 * A parameter as a control: one row, its kind's icon on a round tint of its
 * colour, its name small over the value, the field's own presses at the end.
 * What can be put in it opens under it (the tray) when its chevron is pressed.
 * Light or dark as the display is (dark: classes).
 */
export interface ParamFieldProps {
  icon: LucideIcon;
  /** The kind's colour (hex): the icon, and its round tint. */
  color: string;
  name: React.ReactNode;
  required?: boolean;
  /** What kind of value it is, after the name (station, Text, …). */
  kind?: string;
  modified?: boolean;
  focused?: boolean;
  spotlit?: boolean;
  /** Being written in: the field's frame in blue. */
  active?: boolean;
  trayOpen?: boolean;
  dataAttrs?: Record<string, string>;
  onClick?: (e: React.MouseEvent) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  /** The value, or the control that changes it. */
  children: React.ReactNode;
  /** Presses at the end of the field (pick, clear, …), before the chevron. */
  actions?: React.ReactNode;
  /** Whether there is anything to open under the field. */
  hasTray?: boolean;
  onToggleTray?: () => void;
  tray?: React.ReactNode;
  /** Under everything: what the parameter is, while it is written in. */
  below?: React.ReactNode;
  /** Over the field: the action grid, the naming editor, its marks. */
  overlay?: React.ReactNode;
}

export const ParamField: React.FC<ParamFieldProps> = ({
  icon: Icon, color, name, required, kind, modified, focused, spotlit, active, trayOpen,
  dataAttrs, onClick, onContextMenu, children, actions, hasTray, onToggleTray, tray, below, overlay,
}) => {
  const tr = useWords(formWords);
  const open = !!(hasTray && trayOpen && tray);
  return (
    <div className="relative" {...dataAttrs}>
      <div
        data-free-cursor-item
        onClick={onClick}
        onContextMenu={onContextMenu}
        className={classNames(
          'relative flex items-center gap-1.5 min-h-[50px] pl-2 pr-1.5 py-1 cursor-pointer transition-shadow',
          'bg-white dark:bg-slate-800 border',
          open ? 'rounded-t-xl' : 'rounded-xl',
          active
            ? 'border-blue-500 dark:border-blue-400'
            : open ? 'border-amber-500 dark:border-amber-400' : 'border-slate-300 dark:border-slate-600',
          open && 'border-b-slate-200 dark:border-b-slate-700',
          'shadow-[0_1px_2px_rgba(15,23,42,0.08)]',
          focused && 'ring-2 ring-blue-500/70 dark:ring-blue-400/70',
          spotlit && 'outline-solid outline-2 outline-offset-2 outline-sky-400',
        )}
      >
        <span
          aria-hidden="true"
          className="shrink-0 w-[30px] h-[30px] rounded-full flex items-center justify-center"
          style={{ background: `${color}24` }}
        >
          <Icon className="w-4 h-4" style={{ color }} strokeWidth={2.25} />
        </span>
        <span className="flex-1 min-w-0 flex flex-col gap-px">
          <span className="flex items-center gap-1 text-[10px] font-bold leading-tight text-slate-500 dark:text-slate-400 min-w-0">
            <span className="truncate">{name}</span>
            {required && <span className="text-red-600 dark:text-red-400" aria-label="required">*</span>}
            {kind && <span className="shrink-0 font-semibold opacity-80">{"\u30fb"}{kind}</span>}
            {modified && <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-amber-400" title="Modified" />}
          </span>
          <span className="min-w-0">{children}</span>
        </span>
        {actions}
        {hasTray && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? tr.hideCandidates : tr.showCandidates}
            title={open ? tr.hideCandidates : tr.showCandidates}
            // Keep a field being written in: a blur would end it under the press.
            onMouseDown={e => e.preventDefault()}
            onClick={e => { e.stopPropagation(); onToggleTray?.(); }}
            className={classNames(
              'shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors',
              open
                ? (active ? 'bg-blue-600 text-white' : 'bg-amber-600 text-white')
                : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600',
            )}
          >
            <ChevronDown className={classNames('w-[18px] h-[18px] transition-transform', open && 'rotate-180')} />
          </button>
        )}
        {overlay}
      </div>
      {open && (
        <div
          onClick={e => e.stopPropagation()}
          className={classNames(
            'rounded-b-xl border border-t-0 p-2.5 shadow-[0_6px_14px_rgba(15,23,42,0.12)]',
            active
              ? 'border-blue-500 dark:border-blue-400 bg-blue-50/80 dark:bg-slate-900'
              : 'border-amber-500 dark:border-amber-400 bg-amber-50 dark:bg-slate-900',
          )}
        >
          {tray}
        </div>
      )}
      {below}
    </div>
  );
};

/** The part of a candidate that matches what is typed, in bold. */
const Highlighted: React.FC<{ text: string; query?: string }> = ({ text, query }) => {
  const q = query?.trim();
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (!q || at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<b className="font-extrabold">{text.slice(at, at + q.length)}</b>{text.slice(at + q.length)}</>;
};

export interface Candidate {
  key: string;
  value: string;
  /** A want's value (followed when it changes): its icon. Else a remembered value. */
  wantIcon?: React.ReactNode;
  title?: string;
  onPick: () => void;
}

/** What can be put in: a pill for each, pressed to put it in. */
export const CandidatePills: React.FC<{ items: Candidate[]; query?: string }> = ({ items, query }) => (
  <div role="listbox" className="flex flex-wrap gap-1.5">
    {items.map((c, i) => (
      <button
        key={c.key}
        type="button"
        role="option"
        aria-selected={false}
        title={c.title}
        onMouseDown={e => e.preventDefault()}
        onClick={e => { e.stopPropagation(); c.onPick(); }}
        className={classNames(
          'animate-card-enter inline-flex items-center gap-1 h-8 pl-2 pr-3 rounded-full text-sm font-semibold max-w-full',
          'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-[1.5px] transition-colors',
          c.wantIcon
            ? 'border-orange-300 dark:border-orange-500/70 hover:bg-orange-50 dark:hover:bg-orange-950/40'
            : 'border-blue-300 dark:border-blue-500/70 hover:bg-blue-50 dark:hover:bg-blue-950/40',
        )}
        style={{ animationDelay: `${i * 35}ms` }}
      >
        {c.wantIcon ?? <NotebookPen className="w-3.5 h-3.5 shrink-0 text-blue-700 dark:text-blue-300" />}
        <span className="truncate"><Highlighted text={c.value} query={query} /></span>
        {c.wantIcon && <Link2 className="w-3 h-3 shrink-0 text-orange-700 dark:text-orange-300" />}
      </button>
    ))}
  </div>
);

const pad = (n: number) => String(n).padStart(2, '0');

const chip = (on: boolean) => classNames(
  'h-8 px-3.5 rounded-full text-sm font-bold transition-colors',
  on
    ? 'bg-amber-600 text-white shadow-sm'
    : 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-amber-800/60',
);

/** −, the clock, +, 今: the time moved a quarter at a time, or set to now. */
const ClockStepper: React.FC<{
  h: number | null; m: number | null;
  onSet: (h: number, m: number) => void;
  /** Enter in the hour or the minute: set what is waiting. */
  onEnter?: () => void;
}> = ({ h, m, onSet, onEnter }) => {
  const tr = useWords(formWords);
  const STEP = 15;
  const base = () => {
    if (h !== null && m !== null) return { h, m };
    const now = new Date();
    return { h: now.getHours(), m: now.getMinutes() - (now.getMinutes() % STEP) };
  };
  const step = (by: number) => { const b = base(); const t = stepClock(b.h, b.m, by); onSet(t.h, t.m); };
  const btn = 'shrink-0 w-10 h-10 rounded-lg flex items-center justify-center bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-slate-700';
  const num = 'px-1 rounded-md bg-amber-100 dark:bg-amber-900/40 text-[21px] font-bold font-mono tabular-nums text-amber-700 dark:text-amber-300 w-12 text-center outline-hidden focus:ring-2 focus:ring-amber-500';
  const typed = (which: 'h' | 'm', raw: string) => {
    const n = parseInt(raw, 10);
    if (isNaN(n)) return;
    const b = base();
    if (which === 'h' && n >= 0 && n < 24) onSet(n, b.m);
    if (which === 'm' && n >= 0 && n < 60) onSet(b.h, n);
  };
  return (
    <div role="group" className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
      <button type="button" aria-label={tr.minutesEarlier(STEP)} title={tr.minutesEarlier(STEP)} onMouseDown={e => e.preventDefault()} onClick={() => step(-STEP)} className={btn}>
        <Minus className="w-4 h-4" />
      </button>
      <div className="flex-1 h-10 flex items-center justify-center gap-0.5 rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700">
        <input aria-label={tr.hours} inputMode="numeric" className={num}
          value={h === null ? '--' : pad(h)} onChange={e => typed('h', e.target.value)} onFocus={e => e.currentTarget.select()}
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); onEnter?.(); } }} />
        <span className="text-[21px] font-bold font-mono text-amber-700 dark:text-amber-300">:</span>
        <input aria-label={tr.minutes} inputMode="numeric" className={num}
          value={m === null ? '--' : pad(m)} onChange={e => typed('m', e.target.value)} onFocus={e => e.currentTarget.select()}
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); onEnter?.(); } }} />
      </div>
      <button type="button" aria-label={tr.minutesLater(STEP)} title={tr.minutesLater(STEP)} onMouseDown={e => e.preventDefault()} onClick={() => step(STEP)} className={btn}>
        <Plus className="w-4 h-4" />
      </button>
      <button type="button" onMouseDown={e => e.preventDefault()}
        onClick={() => { const now = new Date(); onSet(now.getHours(), now.getMinutes()); }}
        className="shrink-0 w-11 h-10 rounded-lg bg-amber-600 text-white text-sm font-extrabold hover:bg-amber-700">
        {tr.clockNow}
      </button>
    </div>
  );
};

/**
 * A datetime's tray: what the words are read as (by the server's own
 * dictionary), the day and the part of the day as pills, and the clock.
 */
export const WhenTray: React.FC<{ words: string; onWords: (words: string) => void; onEnter?: () => void }> = ({ words, onWords, onEnter }) => {
  const tr = useWords(formWords);
  const [read, setRead] = useState<{ q: string; at: string | null } | null>(null);
  const q = words.trim();
  useEffect(() => {
    if (!q || isDatetimeValue(q)) { setRead(null); return; }
    let live = true;
    const t = setTimeout(() => {
      apiClient.readDatetimeWords(q)
        .then(at => { if (live) setRead({ q, at }); })
        .catch(() => { if (live) setRead(null); });
    }, 200);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  const at = isDatetimeValue(q) ? q : read?.q === q ? read.at : null;
  const shown = at ? formatDatetimeValue(at) : null;
  const unread = !!q && !isDatetimeValue(q) && read?.q === q && !read.at;
  const when = at ? new Date(at) : null;
  return (
    <div className="flex flex-col gap-2">
      {(shown || unread) && (
        <div className={classNames('text-[15px] font-extrabold', unread ? 'text-red-600 dark:text-red-400 text-xs font-semibold' : 'text-amber-700 dark:text-amber-300')}>
          {unread ? tr.unreadableDate : `→ ${shown}`}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {WHEN_DAYS.map(d => (
          <button key={d} type="button" aria-pressed={q.includes(d)} className={chip(q.includes(d))}
            onMouseDown={e => e.preventDefault()} onClick={e => { e.stopPropagation(); onWords(composeWhenWords(words, 'day', d)); }}>{d}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {WHEN_PARTS.map(p => (
          <button key={p} type="button" aria-pressed={q.includes(p)} className={chip(q.includes(p))}
            onMouseDown={e => e.preventDefault()} onClick={e => { e.stopPropagation(); onWords(composeWhenWords(words, 'part', p)); }}>{p}</button>
        ))}
      </div>
      <div className="h-px bg-amber-200 dark:bg-slate-700 my-0.5" />
      <ClockStepper
        h={when ? when.getHours() : null}
        m={when ? when.getMinutes() : null}
        onSet={(h, m) => onWords(composeWhenClock(words, `${h}:${pad(m)}`))}
        onEnter={onEnter}
      />
    </div>
  );
};

/** A clock reading's tray (subType time, HH:MM): the clock alone. */
export const TimeTray: React.FC<{ value: string; onValue: (v: string) => void; onEnter?: () => void }> = ({ value, onValue, onEnter }) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  return (
    <ClockStepper
      h={m ? Number(m[1]) : null}
      m={m ? Number(m[2]) : null}
      onSet={(h, mm) => onValue(`${pad(h)}:${pad(mm)}`)}
      onEnter={onEnter}
    />
  );
};
