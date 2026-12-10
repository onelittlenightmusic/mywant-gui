import React from 'react';
import { Link } from 'react-router-dom';
import { classNames } from '@/utils/helpers';
import { FIELD_CARD_SURFACE, FIELD_CARD_HOVER } from '@/design/cards';

/**
 * One hamburger-menu destination, as a card.
 *
 * The same principle the want cards were just put on (see WantCard/CardFrame):
 * an eyecatch on the left at a size you can actually aim at, and the words
 * beside it. Here it buys something extra — as a row, each entry needed the
 * full menu width for a single short word, so the menu was a tall column that
 * ran off small screens. As cards they tile three across and the whole map of
 * the app is visible without scrolling.
 *
 * The label is fitted to the space rather than set: `--fit` is the size at
 * which this particular label stops fitting, in cqw against the card's own
 * width, so a narrow menu shrinks "Achievements" without touching "Thing".
 * See .nav-card in styles/index.css.
 */

/**
 * How many characters have to fit on one line.
 *
 * The longest WORD, not the whole label — a label with a space in it ("Want
 * Types") wraps to the second line for free, so sizing it by its total length
 * would shrink it for a constraint it doesn't have.
 */
function longestWord(label: string): number {
  return label.split(/\s+/).reduce((n, w) => Math.max(n, w.length), 1);
}

export interface NavCardProps {
  /** Matches NAV_ENTRIES: a plain component, not necessarily a Lucide icon. */
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  label: string;
  /** The entry's accent — the icon takes it, and so does the badge dot. */
  color?: string;
  /** Route to navigate to. Omit for entries that open a modal instead. */
  to?: string;
  onClick?: () => void;
  active?: boolean;
  /** Keyboard/gamepad cursor is on this one. */
  focused?: boolean;
  /** Show the unread marker. */
  badge?: boolean;
  onMouseEnter?: () => void;
  /** Index the menu's keyboard navigation scrolls to. */
  menuIdx?: number;
  /** The menu's glass lens is on it (Header's GlassLens): the one pointed at. */
  lensed?: boolean;
}

export const NavCard: React.FC<NavCardProps> = ({
  icon: Icon, label, color, to, onClick, active, focused, badge, onMouseEnter, menuIdx, lensed,
}) => {
  const className = classNames(
    'nav-card relative flex items-center gap-1.5 px-2 py-2 rounded-xl font-medium transition-[color,box-shadow] text-left',
    // A field card, as the panels' are; where you are is said by the words
    // and a blue edge, not by a tinted ground.
    FIELD_CARD_SURFACE, FIELD_CARD_HOVER,
    active
      ? 'text-primary-700 dark:text-primary-300 border-primary-400! dark:border-primary-500!'
      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100',
    // The one pointed at is under the menu's glass lens (lensed); without it,
    // a ring says so.
    focused && !active && !lensed && 'ring-2 ring-inset ring-sky-400 dark:ring-sky-400',
  );

  // The one number the CSS needs: how many characters must survive on a line.
  const style = { '--fit-chars': longestWord(label) } as React.CSSProperties;

  const inner = (
    <>
      {/* Where the menu's glass lens rests — hidden while it moves. */}
      {lensed && (
        <span
          data-glass-highlight
          aria-hidden
          className="absolute inset-0 rounded-xl bg-sky-100 dark:bg-sky-900 [[data-glass-moving]_&]:opacity-0"
        />
      )}
      <Icon className="nav-card-icon shrink-0 relative z-20" style={{ color }} />
      <span className="nav-card-label relative z-20 min-w-0 flex-1 leading-tight wrap-break-word line-clamp-2">
        {label}
      </span>
      {badge && (
        <span
          aria-hidden
          className="absolute z-20 top-1 right-1 block w-2 h-2 rounded-full ring-2 ring-white dark:ring-slate-800"
          style={{ background: color ?? '#ef4444' }}
        />
      )}
    </>
  );

  const shared = {
    className,
    style,
    onMouseEnter,
    // A radio for the glass lens to find (GlassLens reads radios and tabs):
    // checked is the one pointed at.
    role: 'radio' as const,
    'aria-checked': !!lensed,
    'data-menu-idx': menuIdx,
  };

  if (to) {
    return (
      <Link {...shared} to={to} onClick={onClick} onMouseDown={(e) => e.preventDefault()}>
        {inner}
      </Link>
    );
  }
  return (
    <button {...shared} onClick={onClick} type="button">
      {inner}
    </button>
  );
};
