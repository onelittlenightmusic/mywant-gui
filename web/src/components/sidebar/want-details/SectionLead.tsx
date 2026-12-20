import { detailWords } from './wantDetails.i18n';
import React, { useEffect, useRef, useState } from 'react';
import { Ear, MessageCircleOff } from 'lucide-react';
import type { Want } from '@/types/want';
import { WantCube } from '@/components/common/WantCube';
import { TimingCube } from '@/components/common/TimingCube';
import { classNames } from '@/utils/helpers';
import { SwipePill } from './TimingsSection';
import { useCardGridNavigation } from '@/hooks/useCardGridNavigation';
import { useInputActions } from '@/hooks/useInputActions';
import { playSound } from '@/utils/sounds';

/**
 * The settings of what a want says, answers and hears, laid out alike: the
 * want itself on the left (SectionLead) — what it does with them on its
 * corner — and each setting a card beside it, a bubble whose tail says who is
 * talking: back to the want for what it says (話す), out to whoever asks for
 * what it is asked (答える), out to the speaker for what it hears (聞く).
 * Each card's icon is a switch: pressed, it steps to the next way (TapTile),
 * the way it is set on a badge on its corner.
 */

/** The board's talking green (the canvas's CONVERSE_INK.talk). */
const CONVERSE_TALK_INK = '#22c55e';

export type LeadRole = 'talk' | 'answer' | 'hear';

const roleLabel = (role: LeadRole): string => detailWords.now()[role];

/** A question asked: a bubble with ？ in it. */
const AskedIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z" />
    <path d="M9.6 9.4a2.5 2.5 0 1 1 3.3 2.4c-.6.2-.9.7-.9 1.3" />
    <path d="M12 16.5h.01" />
  </svg>
);

/**
 * The want talking, as the board draws it (CanvasConverseOverlay): ringed,
 * and three short strokes fanned up and out from it, close and further. Still
 * here: the board flashes them on its ambient layer, and a flashing of the
 * sidebar's own (an infinite CSS animation) kept the browser drawing every
 * frame while the tab was open (CLAUDE.md, the rule for animations).
 */
const Talking: React.FC<{ size: number }> = ({ size }) => {
  // The strokes, on a 200-box with the want at its centre: the board's fan
  // (a quarter turn, three strokes, tipped up toward the upper right), its
  // gaps (0.26 / 0.37 of the tile) and length (0.29, a quarter longer far).
  const box = size * 1.72;
  return (
    <>
      <span aria-hidden className="absolute -inset-[5px] rounded-[18px] border-[3px] opacity-85"
        style={{ borderColor: CONVERSE_TALK_INK, boxShadow: `0 0 6px ${CONVERSE_TALK_INK}` }} />
      <svg aria-hidden viewBox="0 0 200 200" width={box} height={box} fill="none" stroke={CONVERSE_TALK_INK} strokeWidth={7.5} strokeLinecap="round"
        className="absolute pointer-events-none overflow-visible"
        style={{ left: size / 2 - box / 2, top: size / 2 - box / 2, filter: `drop-shadow(0 0 4px ${CONVERSE_TALK_INK})` }}>
        <g><path d="M119.6 52.7L126.7 35.5M143.6 56.4L156.7 43.3M147.3 80.4L164.5 73.3" /></g>
        <g opacity={0.55}><path d="M122.3 46.1L131.2 24.7M148.6 51.4L165 35M153.9 77.7L175.3 68.8" /></g>
      </svg>
    </>
  );
};

/** The want, leading its settings: what it does with them, on it and under it. */
export const SectionLead: React.FC<{
  role: LeadRole;
  want?: Want;
  typeName?: string;
  category?: string;
  /** Under the name: a line on how to use the cards (once, on the first). */
  hint?: React.ReactNode;
}> = ({ role, want, typeName, category, hint }) => {
  const size = 64;
  const badge = role === 'answer'
    ? <span className="w-7 h-7 rounded-full bg-sky-600 text-white shadow flex items-center justify-center"><AskedIcon className="w-4 h-4" /></span>
    : role === 'hear'
      ? <span className="w-7 h-7 rounded-full bg-violet-600 text-white shadow flex items-center justify-center"><Ear className="w-4 h-4" /></span>
      : undefined;
  return (
    <div className="flex flex-col items-center gap-1 w-16">
      <span className="relative" style={{ width: size }}>
        {role === 'talk' && <Talking size={size} />}
        <WantCube type={typeName ?? want?.metadata?.type ?? ''} category={category ?? ''} size={size} title={want?.metadata?.name} badge={badge} />
      </span>
      <span className="text-[13px] font-extrabold text-gray-900 dark:text-white">{roleLabel(role)}</span>
      {hint && <span className="text-[9px] leading-tight text-center text-gray-500 dark:text-gray-300">{hint}</span>}
    </div>
  );
};

/** The settings beside the want: two columns of cards, the want spanning them. */
export const SectionGrid: React.FC<{ lead: React.ReactNode; children: React.ReactNode; rows: number; gridProps?: Record<string, unknown> }> = ({ lead, children, rows, gridProps }) => (
  <div {...gridProps} className="grid gap-x-3 gap-y-2 items-start outline-hidden" style={{ gridTemplateColumns: '64px repeat(2, minmax(0, 1fr))' }}>
    <div style={{ gridRow: `span ${Math.max(1, rows)}` }}>{lead}</div>
    {children}
  </div>
);

export type CardTone = 'none' | 'dark' | 'blue' | 'sky' | 'light';

const SURFACE: Record<CardTone, string> = {
  none: 'bg-white/35 dark:bg-white/5 outline-2 outline-dashed -outline-offset-2 outline-slate-400/60',
  dark: 'bg-white dark:bg-gray-800 shadow-xs',
  blue: 'bg-blue-600 text-white shadow-xs',
  sky: 'bg-sky-600 text-white shadow-xs',
  light: 'bg-white text-gray-900 shadow-xs',
};
const TAIL_LEFT: Record<CardTone, string> = {
  none: 'border-r-slate-400/60', dark: 'border-r-white dark:border-r-gray-800', blue: 'border-r-blue-600', sky: 'border-r-sky-600', light: 'border-r-white',
};
const TAIL_RIGHT: Record<CardTone, string> = {
  none: 'border-l-slate-400/60', dark: 'border-l-white dark:border-l-gray-800', blue: 'border-l-blue-600', sky: 'border-l-sky-600', light: 'border-l-white',
};
const TAIL_UP: Record<CardTone, string> = {
  none: 'border-b-slate-400/60', dark: 'border-b-white dark:border-b-gray-800', blue: 'border-b-blue-600', sky: 'border-b-sky-600', light: 'border-b-white',
};
const TAIL_DOWN: Record<CardTone, string> = {
  none: 'border-t-slate-400/60', dark: 'border-t-white dark:border-t-gray-800', blue: 'border-t-blue-600', sky: 'border-t-sky-600', light: 'border-t-white',
};

/** A setting: a bubble, its tail toward whoever is talking. */
export const SettingCard: React.FC<{
  tone: CardTone;
  /** Where the tail points: the want (left) or the other party (right) — or
   *  up and down, to one standing above or below (a character's mind and
   *  memories, CharacterConfigTab); none, no tail. */
  tail: 'left' | 'right' | 'up' | 'down' | 'none';
  title?: string;
  children: React.ReactNode;
  className?: string;
  /** The pad's (or the keys') card: ringed. */
  focused?: boolean;
}> = ({ tone, tail, title, children, className, focused }) => (
  <div title={title} className={classNames('relative flex items-center gap-1.5 rounded-2xl py-1 pl-1 pr-1.5 min-w-0',
    tail === 'right' ? 'mr-2.5' : tail === 'left' ? 'ml-0.5' : '', SURFACE[tone], focused && 'ring-2 ring-sky-400 ring-offset-1 ring-offset-transparent', className)}>
    {(tail === 'left' || tail === 'right') && (
      <span aria-hidden className={classNames('absolute top-[23px] w-0 h-0 border-y-[7px] border-y-transparent',
        tail === 'left' ? 'left-[-9px] border-r-[10px]' : 'right-[-9px] border-l-[10px]',
        tail === 'left' ? TAIL_LEFT[tone] : TAIL_RIGHT[tone])} />
    )}
    {(tail === 'up' || tail === 'down') && (
      <span aria-hidden className={classNames('absolute left-1/2 -translate-x-1/2 w-0 h-0 border-x-[8px] border-x-transparent',
        tail === 'up' ? 'top-[-9px] border-b-[10px]' : 'bottom-[-9px] border-t-[10px]',
        tail === 'up' ? TAIL_UP[tone] : TAIL_DOWN[tone])} />
    )}
    {children}
  </div>
);

/**
 * A card's icon, its way on a badge at its corner, and the pill they open:
 * the icon or its badge pressed, the pill grows out of the badge (the ways it can be, the one
 * it is lit); a way chosen there is set, and the pill shrinks back into it. A press
 * anywhere else, or Escape, puts it back as it was.
 */
export function PillTile<T extends string>({ icon, color, dim, badge, label, choices, at, onChoose, onDark, groupLabel, open: openOuter, pick, onOpenChange, sparks }: {
  icon?: string;
  /** The strokes off the icon's corner (TimingCube); on unless false. */
  sparks?: boolean;
  color: string;
  dim?: boolean;
  /** The way it is set, drawn on its corner. */
  badge: React.ReactNode;
  label: string;
  choices: Array<{ telling: T; label: string; Icon: React.ElementType }>;
  at: T;
  onChoose: (t: T) => void;
  /** The pill over a coloured card: its lit choice on white. */
  onDark?: boolean;
  groupLabel?: string;
  /** Held open from outside (the pad): its lit choice is `pick` meanwhile. */
  open?: boolean;
  pick?: T;
  onOpenChange?: (open: boolean) => void;
}) {
  const [openInner, setOpenInner] = useState(false);
  const [closingInner, setClosingInner] = useState(false);
  // The pad closes it by letting go of `open`: it shrinks for a moment first.
  const [shrinking, setShrinking] = useState(false);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (openOuter === undefined) return;
    if (wasOpen.current && !openOuter) {
      setShrinking(true);
      const t = window.setTimeout(() => setShrinking(false), 180);
      wasOpen.current = false;
      return () => window.clearTimeout(t);
    }
    wasOpen.current = !!openOuter;
  }, [openOuter]);
  const open = (openOuter ?? openInner) || shrinking;
  const closing = closingInner || shrinking;
  const setOpen = (v: boolean) => { if (onOpenChange) onOpenChange(v); else setOpenInner(v); };
  const host = useRef<HTMLSpanElement>(null);
  const shut = () => {
    if (onOpenChange) { onOpenChange(false); return; }
    setClosingInner(true);
    window.setTimeout(() => { setOpenInner(false); setClosingInner(false); }, 180);
  };
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!host.current?.contains(e.target as Node)) shut(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } };
    document.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', esc, true); };
  }, [open]);
  return (
    <span ref={host} className="relative flex-none">
      {/* The icon itself opens it too, as its badge does. */}
      <button type="button" onClick={() => (open ? shut() : setOpen(true))} aria-label={label} title={label} aria-expanded={open}
        className={classNames('block rounded-xl focus:outline-hidden focus-visible:ring-2 focus-visible:ring-sky-400 active:scale-95 transition-transform', dim && 'opacity-50')}>
        <TimingCube icon={icon} color={color} size={48} sparks={sparks} />
      </button>
      {/* The way it is set, on the icon's corner — pressed, its pill grows out of it. */}
      <button type="button" onClick={() => (open ? shut() : setOpen(true))} aria-label={label} title={label} aria-expanded={open}
        className="absolute -right-2.5 -bottom-2.5 p-1 rounded-full focus:outline-hidden focus-visible:ring-2 focus-visible:ring-sky-400 active:scale-90 transition-transform">
        {badge}
      </button>
      {open && (
        // Out of the badge: from where it sits, over the card's words.
        // The card's own colour behind it, so the words under it do not show through.
        <span className={classNames('absolute -bottom-[5px] z-20 rounded-full',
          onDark ? 'bg-blue-600' : 'bg-white dark:bg-gray-800', closing ? 'mw-pill-shrink' : 'mw-pill-grow')}
          style={{ left: 32 }}>
          <SwipePill choices={choices} at={openOuter && pick !== undefined ? pick : at} onDark={onDark} label={groupLabel}
            onChoose={t => { if (t !== at) onChoose(t); shut(); }} />
        </span>
      )}
    </span>
  );
}

/** The way a setting is, on a tile's corner. */
export const WayBadge: React.FC<{ Icon: React.ElementType; tone: 'off' | 'dark' | 'light' | 'blue' | 'sky' }> = ({ Icon, tone }) => (
  <span className={classNames('w-[22px] h-[22px] rounded-full border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center',
    tone === 'off' ? 'bg-slate-500 text-slate-100'
      : tone === 'dark' ? 'bg-gray-800 text-white'
      : tone === 'blue' ? 'bg-white text-blue-600'
      : tone === 'sky' ? 'bg-white text-sky-600'
      : 'bg-white text-gray-800')}>
    <Icon className="w-3 h-3" strokeWidth={2.6} />
  </span>
);

export const OffBadge = () => <WayBadge Icon={MessageCircleOff} tone="off" />;

/**
 * A setting heard from someone else: a thought cloud, as a murmur is drawn in
 * the chat (ConversationView's ThoughtCloud) — a soft body with rounds along
 * its edges, and its trail of little rounds out toward whoever thought it.
 */
const LUMPS = [
  'top-[-5px] left-4 w-4 h-4',
  'top-[-7px] left-1/2 -ml-2.5 w-5 h-5',
  'top-[-5px] right-5 w-4 h-4',
  'bottom-[-5px] left-1/3 w-4 h-4',
  'bottom-[-5px] right-1/4 w-3.5 h-3.5',
];
export const CloudCard: React.FC<{ title?: string; children: React.ReactNode; className?: string; focused?: boolean }> = ({ title, children, className, focused }) => (
  <div title={title} className={classNames('relative mr-4 my-1 min-w-0 rounded-[1.25rem]', focused && 'ring-2 ring-sky-400 ring-offset-2 ring-offset-transparent', className)}>
    {LUMPS.map(l => <span key={l} aria-hidden className={classNames('absolute rounded-full bg-white dark:bg-slate-100 ring-1 ring-slate-200', l)} />)}
    <div className="relative flex items-center gap-1.5 rounded-[1.25rem] bg-white dark:bg-slate-100 ring-1 ring-slate-200 py-1 pl-1 pr-1.5 text-gray-900">
      {/* The lumps' inner edges covered, so the body reads as one cloud. */}
      {LUMPS.map(l => <span key={l} aria-hidden className={classNames('absolute rounded-full bg-white dark:bg-slate-100 scale-[0.8]', l)} />)}
      <div className="relative flex items-center gap-1.5 min-w-0 flex-1">{children}</div>
    </div>
    {/* The trail, out to the thinker on the right. */}
    <span aria-hidden className="absolute top-1/2 -right-3 w-2.5 h-2.5 rounded-full bg-white dark:bg-slate-100 ring-1 ring-slate-200" />
    <span aria-hidden className="absolute top-1/2 mt-2 -right-[18px] w-1.5 h-1.5 rounded-full bg-white dark:bg-slate-100 ring-1 ring-slate-200" />
  </div>
);

/**
 * A section's cards on the pad, as every grid of the panel is
 * (useCardGridNavigation): the D-pad between them, out of the top and the
 * bottom to the sections around it, B back out. A on a card with a pill opens
 * it (its way lit); left and right then light the others, A takes the lit one
 * — the pill shrinking back — and B leaves it as it was. A on any other card
 * does what it says (onConfirm); X, what the card's X does (onX).
 */
export function useSettingsPad<T extends string>({ count, isActive, focusRequest, onExitTop, onExitBottom, choicesOf, atOf, onChoose, onConfirm, onX, xHint }: {
  count: number;
  isActive: boolean;
  focusRequest?: number;
  onExitTop?: () => void;
  onExitBottom?: () => void;
  /** The ways a card's pill offers; none — the card has no pill. */
  choicesOf: (i: number) => T[] | null;
  atOf: (i: number) => T | undefined;
  onChoose: (i: number, t: T) => void;
  onConfirm?: (i: number) => void;
  onX?: (i: number) => void;
  xHint?: string;
}) {
  const [focused, setFocused] = useState(-1);
  const [pillAt, setPillAt] = useState<number | null>(null);
  const [pick, setPick] = useState<T | undefined>(undefined);
  const { gridProps } = useCardGridNavigation({
    count, cols: 2, isActive: isActive && pillAt === null, focusedIndex: focused, setFocusedIndex: setFocused,
    focusRequest, onExitTop, onExitBottom, entry: 'top',
    onConfirm: (i) => {
      if (i < 0) return;
      if (choicesOf(i)) { setPick(atOf(i)); setPillAt(i); playSound('gridMove'); return; }
      onConfirm?.(i);
    },
    onButtonX: onX ? (i) => { if (i >= 0) onX(i); } : undefined,
    padHints: xHint ? { x: xHint } : undefined,
  });
  useEffect(() => { if (!isActive) { setFocused(-1); setPillAt(null); } }, [isActive]);
  // The pill open: its own keys until it is closed.
  useInputActions({
    enabled: isActive && pillAt !== null,
    captureInput: true,
    ignoreWhenInSidebar: false,
    onNavigate: (dir) => {
      if (pillAt === null || (dir !== 'left' && dir !== 'right')) return;
      const ways = choicesOf(pillAt) ?? [];
      const k = Math.max(0, ways.indexOf(pick as T));
      const n = dir === 'left' ? Math.max(0, k - 1) : Math.min(ways.length - 1, k + 1);
      if (n !== k) { setPick(ways[n]); playSound('gridMove'); }
    },
    onConfirm: () => {
      if (pillAt === null) return;
      if (pick !== undefined && pick !== atOf(pillAt)) onChoose(pillAt, pick);
      setPillAt(null);
      playSound('gridMove');
    },
    onCancel: () => setPillAt(null),
  });
  return {
    gridProps: gridProps as unknown as Record<string, unknown>,
    focused: isActive ? focused : -1,
    /** A card's pill, held by the pad: open, its lit choice, and closing it by hand. */
    pillOf: (i: number) => ({ open: pillAt === i, pick: pillAt === i ? pick : undefined, onOpenChange: (v: boolean) => { if (v) { setPick(atOf(i)); setPillAt(i); } else if (pillAt === i) setPillAt(null); } }),
  };
}
