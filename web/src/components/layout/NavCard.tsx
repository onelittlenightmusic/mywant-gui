import React from 'react';
import { Link } from 'react-router-dom';
import { classNames } from '@/utils/helpers';

/**
 * One hamburger-menu destination: its icon on a tile of its own colour, its
 * name under it, no card frame — the colour says where one entry ends, so the
 * entries sit close and the icons can be large (the main row's larger still).
 * Every name is the same size (--nav-label, from the system font size); the
 * tile is sized to the entry's width (.nav-card-tile), so a narrow menu
 * shrinks the tiles rather than the words.
 *
 * The menu's glass lens (GlassLens) rests behind the whole entry, tile and
 * name, on the one pointed at; where you are is a blue ring round the tile.
 * See .nav-card in styles/index.css.
 */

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
  /** One of the main row's (Wants, Canvas, Thing): drawn larger. */
  main?: boolean;
}

export const NavCard: React.FC<NavCardProps> = ({
  icon: Icon, label, color, to, onClick, active, focused, badge, onMouseEnter, menuIdx, lensed, main,
}) => {
  const className = classNames(
    'nav-card relative flex flex-col items-center gap-[3px] pt-[3px] pb-1 rounded-[20px] font-medium',
    active
      ? 'text-primary-700 dark:text-primary-300 font-semibold'
      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100',
    // The one pointed at is under the menu's glass lens (lensed); without it,
    // a ring says so.
    focused && !lensed && 'ring-2 ring-inset ring-sky-400 dark:ring-sky-400',
  );

  const inner = (
    <>
      {/* Where the menu's glass lens rests — hidden while it moves. Its corners
          are the lens's corners. */}
      {lensed && (
        <span
          data-glass-highlight
          aria-hidden
          className="absolute inset-0 rounded-[20px] bg-sky-100 dark:bg-sky-900 [[data-glass-moving]_&]:opacity-0"
        />
      )}
      <span
        className={classNames(
          'nav-card-tile relative z-20 flex items-center justify-center',
          active && 'ring-2 ring-primary-500 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-900',
        )}
        // The entry's own colour, faint, under its icon.
        style={{ background: `color-mix(in srgb, ${color ?? '#64748b'} 14%, transparent)` }}
      >
        <Icon className="nav-card-icon" style={{ color }} />
        {badge && (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 block w-2.5 h-2.5 rounded-full ring-2 ring-slate-50 dark:ring-slate-900"
            style={{ background: color ?? '#ef4444' }}
          />
        )}
      </span>
      <span className="nav-card-label relative z-20 max-w-full leading-tight whitespace-nowrap">
        {label}
      </span>
    </>
  );

  const shared = {
    className,
    'data-main': main ? '' : undefined,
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
