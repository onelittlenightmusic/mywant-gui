import { useLeaveToClose } from '@/hooks/useLeaveToClose';
import { useWords } from '@/lib/i18n';
import { formWords } from './forms.i18n';
/**
 * Shared card UI primitives used by ParameterGridSection, LabelsSection,
 * DependenciesSection, ExposeSection, SchedulingSection.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Plus, X, Check, LucideIcon } from 'lucide-react';
import { classNames } from '@/utils/helpers';
import { useMyCursorColor } from '@/hooks/useMyCursorColor';
import { useDarkMode } from '@/hooks/useDarkMode';
import { cardInkVars } from '@/components/dashboard/WantCardFace';
import { CARD_HOVER_RING, hoverRingVars } from '@/components/dashboard/WantCard/hooks/cardStyles';
import { FIELD_CARD_SURFACE, FIELD_CARD_HOVER } from '@/design/cards';

// ── Color scheme ──────────────────────────────────────────────────────────────

export interface CardScheme {
  /** The card's face — the same white card for every kind (design/cards.ts); the kind's colour is in its icon. */
  cardBg: string;
  cardHover: string;
  bgIconColor: string;
  /** Hex color for circle-badge BgIcon rendering */
  color: string;
  iconColor: string;
  formBorder: string;
  formBg: string;
  saveColor: string;
  addBorder: string;
  addIcon: string;
}

export const BLUE_SCHEME: CardScheme = {
  cardBg:      FIELD_CARD_SURFACE,
  cardHover:   FIELD_CARD_HOVER,
  bgIconColor: 'text-blue-400 dark:text-blue-300',
  color:       '#60a5fa',
  iconColor:   'text-blue-500 dark:text-blue-400',
  formBorder:  'border-blue-300 dark:border-blue-600',
  formBg:      'bg-blue-50/30 dark:bg-blue-900/10',
  saveColor:   'bg-blue-600/80 text-white hover:bg-blue-700/90',
  addBorder:   'border-blue-200 dark:border-blue-800/50 hover:border-blue-400 dark:hover:border-blue-600',
  addIcon:     'text-blue-300 dark:text-blue-700 group-hover:text-blue-500 dark:group-hover:text-blue-400',
};

export const GREEN_SCHEME: CardScheme = {
  cardBg:      FIELD_CARD_SURFACE,
  cardHover:   FIELD_CARD_HOVER,
  bgIconColor: 'text-green-400 dark:text-green-300',
  color:       '#4ade80',
  iconColor:   'text-green-500 dark:text-green-400',
  formBorder:  'border-green-300 dark:border-green-600',
  formBg:      'bg-green-50/30 dark:bg-green-900/10',
  saveColor:   'bg-green-600/80 text-white hover:bg-green-700/90',
  addBorder:   'border-green-200 dark:border-green-800/50 hover:border-green-400 dark:hover:border-green-600',
  addIcon:     'text-green-300 dark:text-green-700 group-hover:text-green-500 dark:group-hover:text-green-400',
};

export const TEAL_SCHEME: CardScheme = {
  cardBg:      FIELD_CARD_SURFACE,
  cardHover:   FIELD_CARD_HOVER,
  bgIconColor: 'text-teal-400 dark:text-teal-300',
  color:       '#2dd4bf',
  iconColor:   'text-teal-500 dark:text-teal-400',
  formBorder:  'border-teal-300 dark:border-teal-600',
  formBg:      'bg-teal-50/30 dark:bg-teal-900/10',
  saveColor:   'bg-teal-600/80 text-white hover:bg-teal-700/90',
  addBorder:   'border-teal-200 dark:border-teal-800/50 hover:border-teal-400 dark:hover:border-teal-600',
  addIcon:     'text-teal-300 dark:text-teal-700 group-hover:text-teal-500 dark:group-hover:text-teal-400',
};

export const PURPLE_SCHEME: CardScheme = {
  cardBg:      FIELD_CARD_SURFACE,
  cardHover:   FIELD_CARD_HOVER,
  bgIconColor: 'text-purple-400 dark:text-purple-300',
  color:       '#c084fc',
  iconColor:   'text-purple-500 dark:text-purple-400',
  formBorder:  'border-purple-300 dark:border-purple-600',
  formBg:      'bg-purple-50/30 dark:bg-purple-900/10',
  saveColor:   'bg-purple-600/80 text-white hover:bg-purple-700/90',
  addBorder:   'border-purple-200 dark:border-purple-800/50 hover:border-purple-400 dark:hover:border-purple-600',
  addIcon:     'text-purple-300 dark:text-purple-700 group-hover:text-purple-500 dark:group-hover:text-purple-400',
};

export const AMBER_SCHEME: CardScheme = {
  cardBg:      FIELD_CARD_SURFACE,
  cardHover:   FIELD_CARD_HOVER,
  bgIconColor: 'text-amber-400 dark:text-amber-300',
  color:       '#fbbf24',
  iconColor:   'text-amber-500 dark:text-amber-400',
  formBorder:  'border-amber-300 dark:border-amber-600',
  formBg:      'bg-amber-50/30 dark:bg-amber-900/10',
  saveColor:   'bg-amber-500/80 text-white hover:bg-amber-600/90',
  addBorder:   'border-amber-200 dark:border-amber-800/50 hover:border-amber-400 dark:hover:border-amber-600',
  addIcon:     'text-amber-300 dark:text-amber-700 group-hover:text-amber-500 dark:group-hover:text-amber-400',
};

export const CYAN_SCHEME: CardScheme = {
  cardBg:      FIELD_CARD_SURFACE,
  cardHover:   FIELD_CARD_HOVER,
  bgIconColor: 'text-cyan-400 dark:text-cyan-600',
  color:       '#22d3ee',
  iconColor:   'text-cyan-500 dark:text-cyan-400',
  formBorder:  'border-cyan-300 dark:border-cyan-600',
  formBg:      'bg-cyan-50/30 dark:bg-cyan-900/10',
  saveColor:   'bg-cyan-600/80 text-white hover:bg-cyan-700/90',
  addBorder:   'border-cyan-200 dark:border-cyan-800/50 hover:border-cyan-400 dark:hover:border-cyan-600',
  addIcon:     'text-cyan-300 dark:text-cyan-700 group-hover:text-cyan-500 dark:group-hover:text-cyan-400',
};

export const INDIGO_SCHEME: CardScheme = {
  cardBg:      FIELD_CARD_SURFACE,
  cardHover:   FIELD_CARD_HOVER,
  bgIconColor: 'text-indigo-400 dark:text-indigo-600',
  color:       '#818cf8',
  iconColor:   'text-indigo-500 dark:text-indigo-400',
  formBorder:  'border-indigo-300 dark:border-indigo-600',
  formBg:      'bg-indigo-50/30 dark:bg-indigo-900/10',
  saveColor:   'bg-indigo-600/80 text-white hover:bg-indigo-700/90',
  addBorder:   'border-indigo-200 dark:border-indigo-800/50 hover:border-indigo-400 dark:hover:border-indigo-600',
  addIcon:     'text-indigo-300 dark:text-indigo-700 group-hover:text-indigo-500 dark:group-hover:text-indigo-400',
};

export const ORANGE_SCHEME: CardScheme = {
  cardBg:      FIELD_CARD_SURFACE,
  cardHover:   FIELD_CARD_HOVER,
  bgIconColor: 'text-orange-400 dark:text-orange-600',
  color:       '#fb923c',
  iconColor:   'text-orange-500 dark:text-orange-400',
  formBorder:  'border-orange-300 dark:border-orange-600',
  formBg:      'bg-orange-50/30 dark:bg-orange-900/10',
  saveColor:   'bg-orange-600/80 text-white hover:bg-orange-700/90',
  addBorder:   'border-orange-200 dark:border-orange-800/50 hover:border-orange-400 dark:hover:border-orange-600',
  addIcon:     'text-orange-300 dark:text-orange-700 group-hover:text-orange-500 dark:group-hover:text-orange-400',
};

// ── Confirm / Cancel icon buttons ────────────────────────────────────────

export const CardFormButtons: React.FC<{
  onSave: () => void;
  onCancel: () => void;
  saveDisabled?: boolean;
  saveColorClass?: string;
}> = ({ onSave, onCancel, saveDisabled, saveColorClass = BLUE_SCHEME.saveColor }) => (
  <div className="grid grid-cols-2 border-t border-gray-200/60 dark:border-gray-700/40">
    <button
      type="button"
      onClick={onCancel}
      title="Cancel"
      className="flex items-center justify-center gap-1 py-1.5 rounded-bl-xl bg-gray-600/70 dark:bg-gray-700/80 text-white hover:bg-gray-700/90 transition-colors"
    >
      <X className="w-3 h-3" />
      <span className="text-[9px] font-bold uppercase tracking-tight">Cancel</span>
    </button>
    <button
      type="button"
      onClick={onSave}
      disabled={saveDisabled}
      title="Save"
      className={classNames(
        'flex items-center justify-center gap-1 py-1.5 rounded-br-xl transition-colors',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        saveColorClass,
      )}
    >
      <Check className="w-3 h-3" />
      <span className="text-[9px] font-bold uppercase tracking-tight">Save</span>
    </button>
  </div>
);

// ── Display Card ──────────────────────────────────────────────────────────────

interface DisplayCardProps {
  /** Full outer className — caller computes state-based classes (focused, modified, etc.) */
  className: string;
  BgIcon?: LucideIcon;
  bgIconColor?: string;
  /** Inline style for BgIcon — use to apply hex color from data type catalog */
  bgIconStyle?: React.CSSProperties;
  /** Set false to suppress the bg icon (e.g. when focused) */
  showBgIcon?: boolean;
  /** The kind icon large and faint across the card's corner — the card's
   *  kind read at a glance (a parameter's type) — instead of small. */
  bgIconLarge?: boolean;
  /** Renders a thin glow bar at the bottom */
  showFocusBar?: boolean;
  onClick?: () => void;
  /** Right-click on the card. Parameter cards use it to open their action
   *  overlay, the way the state field cards do. */
  onContextMenu?: (e: React.MouseEvent) => void;
  /** Left slot: type icon + name */
  headerLeft: React.ReactNode;
  /** Right slot: badges, toggles, copy/delete buttons */
  headerRight?: React.ReactNode;
  children?: React.ReactNode;
  /**
   * Action overlay covering the whole card (header included) — rendered as a
   * direct child of the root so `absolute inset-0` spans the full card rather
   * than just the children area. Used for Shift+Enter action grids.
   */
  overlay?: React.ReactNode;
  /** Extra data-* attributes forwarded to the root div (e.g. data-robot-target) */
  dataAttrs?: Record<string, string>;
  /** The card's base colour (hex). Sets --card-ink so `.card-ink` labels inside
   *  take the card's own colour instead of a flat grey. */
  inkColor?: string;
  /** A picture of what the card stands for (a parameter's backgroundImage),
   *  drawn under its header, whole and never enlarged past itself. */
  backgroundImage?: string;
}

export const DisplayCard: React.FC<DisplayCardProps> = ({
  className,
  BgIcon,
  bgIconColor = '',
  bgIconStyle,
  showBgIcon = true,
  bgIconLarge,
  showFocusBar,
  onClick,
  onContextMenu,
  headerLeft,
  headerRight,
  children,
  overlay,
  dataAttrs,
  inkColor,
  backgroundImage,
}) => {
  // Parameter / field cards get the same hover frame the want and entity cards
  // carry, so pointing at any card in the app reads the same way.
  const hoverRingColor = useMyCursorColor();
  const isDark = useDarkMode();
  return (
  <div
    onClick={onClick}
    onContextMenu={onContextMenu}
    className={classNames('flex flex-col', CARD_HOVER_RING, className)}
    style={{ ...hoverRingVars(hoverRingColor, isDark), ...cardInkVars(inkColor, isDark) }}
    data-free-cursor-item
    {...dataAttrs}
  >
    {BgIcon && showBgIcon && (
      <div className="absolute inset-0 overflow-hidden rounded-xl pointer-events-none">
        {/* One presentation only: the card's small kind icon, in the kind's
            colour — the one colour on the card. A value with a data subtype
            swaps it for the subtype's icon and repaints it in the subtype's
            colour; it is never boxed into a badge. */}
        <BgIcon
          className={classNames(
            bgIconLarge ? 'absolute -bottom-2 -left-1.5 w-12 h-12 opacity-[.13]' : 'absolute bottom-1.5 left-1.5 w-4 h-4 opacity-80',
            bgIconColor,
          )}
          style={bgIconStyle}
        />
      </div>
    )}
    {/* Only a path, a web URL or an image data: URL — the value goes into a
        CSS url(), and nothing else belongs there. */}
    {backgroundImage && /^(\/|https?:\/\/|data:image\/)/.test(backgroundImage) && (
      <div
        className="absolute left-1.5 right-1.5 top-5 bottom-1 bg-contain bg-no-repeat bg-center pointer-events-none"
        style={{ backgroundImage: `url(${JSON.stringify(backgroundImage)})` }}
      />
    )}
    <div className={classNames('flex items-center justify-between mb-1 shrink-0', backgroundImage && 'relative')}>
      <div className="flex items-center gap-1 min-w-0 flex-1">{headerLeft}</div>
      {headerRight && (
        <div className="flex items-center gap-0.5 ml-1 shrink-0">{headerRight}</div>
      )}
    </div>
    {children && <div className={classNames('flex-1 min-h-0', backgroundImage && 'relative')}>{children}</div>}
    {showFocusBar && (
      <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 rounded-full bg-blue-400 dark:bg-blue-500" />
    )}
    {overlay}
  </div>
  );
};

// ── Add Card (dashed placeholder button) ─────────────────────────────────────

export const AddCard: React.FC<{
  borderClass: string;
  iconClass: string;
  label: string;
  onClick: () => void;
  isFocused?: boolean;
}> = ({ borderClass, iconClass, label, onClick, isFocused }) => (
  <button
    type="button"
    onClick={onClick}
    data-free-cursor-item
    className={classNames(
      'flex flex-col items-center justify-center gap-0.5 sm:gap-1 rounded-lg sm:rounded-xl border-2 border-dashed',
      'w-full h-full transition-colors group min-h-12 sm:min-h-20 bg-transparent',
      borderClass,
      isFocused ? 'mw-card-focus' : '',
    )}
  >
    <Plus className={classNames('w-4 h-4 transition-colors', iconClass)} />
    <span className={classNames('text-[9px] transition-colors', iconClass)}>{label}</span>
  </button>
);

// ── A card that opens across its grid ───────────────────────────────────────

/** How long a card takes to open across its grid, and to go back. */
const EXPAND_MS = 220;

/**
 * One cell of a card grid whose card, while it is being written in, opens to
 * the grid's whole width — from where it stands, as tall as what it holds —
 * over the cards beside and below it, and goes back into its cell after. The
 * card keeps its own look (a parameter's sticky note, a label's hang tag);
 * only its width and place change, eased both ways. The cell keeps its place
 * in the grid meanwhile, so nothing else moves.
 */
export const ExpandableCell: React.FC<{
  expanded: boolean;
  /** The cell's height while the card is closed (its card's own). */
  heightClass?: string;
  children: React.ReactNode;
}> = ({ expanded, heightClass = 'h-14', children }) => {
  const cellRef = useRef<HTMLDivElement>(null);
  // Where the grid is from this cell: how far left it starts, how wide it
  // is — and the cell's own width, to go back to.
  const [span, setSpan] = useState<{ left: number; width: number; cell: number } | null>(null);
  const measureRef = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const cell = cellRef.current;
    const parent = cell?.parentElement ?? null;
    // Its grid: the parent, when the cell is the grid's own item; else the
    // card grid it stands in (a field card keeps a frame of its own between).
    const grid = parent && getComputedStyle(parent).display === 'grid'
      ? parent
      : (cell?.closest('[data-card-grid]') as HTMLElement | null) ?? parent;
    if (!cell || !grid) return;
    // By layout, not by what is drawn: a card lifted as it is focused, or a
    // grid sliding in, is drawn somewhere its box is not, and measured on
    // screen the opened card came out shifted and too wide.
    const offsetX = (el: HTMLElement) => {
      let x = 0;
      for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) x += e.offsetLeft;
      return x;
    };
    const measure = () => {
      setSpan({ left: offsetX(grid) - offsetX(cell), width: grid.clientWidth, cell: cell.offsetWidth });
    };
    measureRef.current = measure;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(grid);
    return () => ro.disconnect();
  }, []);
  // Over the others while it opens, while open, and while it goes back.
  const [raised, setRaised] = useState(false);
  // Opened a frame after it is asked to: drawn first at its own size, so
  // there is something to grow from.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!expanded) { setShown(false); return; }
    // Measured again as it opens: the grid may have moved since (its cards
    // slide in as a panel opens, and were mid-way when first measured).
    measureRef.current();
    setRaised(true);
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, [expanded]);
  const open = shown && !!span;
  return (
    <div ref={cellRef} className={classNames('relative min-w-0', heightClass)}>
      <div
        // Open, it lies over other cards: a ground under a see-through face
        // (a dark mode's tints are).
        className={classNames('absolute top-0', !open && 'h-full', open && 'mw-card-opened shadow-xl rounded-xl dark:bg-gray-900')}
        style={{
          left: open ? span!.left : 0,
          width: open ? span!.width : (span?.cell ?? '100%'),
          zIndex: raised ? 30 : undefined,
          transition: `left ${EXPAND_MS}ms cubic-bezier(.2,.8,.2,1), width ${EXPAND_MS}ms cubic-bezier(.2,.8,.2,1), box-shadow ${EXPAND_MS}ms`,
        }}
        onTransitionEnd={e => { if (e.target === e.currentTarget && !expanded) setRaised(false); }}
      >
        {children}
      </div>
    </div>
  );
};

/**
 * An opened card's two buttons, at the end of its head: keep (✓) and close
 * (×). Nothing else — what it is and what it holds say the rest.
 */
export const ExpandedCardActions: React.FC<{
  /** None for a card only read (a field): × alone. */
  onSave?: () => void;
  onClose: () => void;
  saveDisabled?: boolean;
  /** The keep button's colours (the card's kind's). */
  saveColorClass?: string;
}> = ({ onSave, onClose, saveDisabled, saveColorClass = BLUE_SCHEME.saveColor }) => {
  const tr = useWords(formWords);
  return (
  <span className="flex items-center gap-1">
    {onSave && <button
      type="button"
      // Keep the field's focus: a blur would end the edit before the click.
      onMouseDown={e => e.preventDefault()}
      onClick={e => { e.stopPropagation(); onSave(); }}
      disabled={saveDisabled}
      aria-label={tr.save}
      title={tr.saveEnter}
      className={classNames('w-7 h-7 rounded-full flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed', saveColorClass)}
    >
      <Check className="w-3.5 h-3.5" />
    </button>}
    <button
      type="button"
      onMouseDown={e => e.preventDefault()}
      onClick={e => { e.stopPropagation(); onClose(); }}
      aria-label={tr.close}
      title={tr.closeEsc}
      className="w-7 h-7 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
    >
      <X className="w-3.5 h-3.5" />
    </button>
  </span>
  );
};

// ── Form Card (dashed, inline add / edit form) ────────────────────────────────

export const FormCard: React.FC<{
  borderClass: string;
  bgClass: string;
  header: React.ReactNode;
  onSave: () => void;
  onCancel: () => void;
  saveDisabled?: boolean;
  saveColorClass?: string;
  colSpan2?: boolean;
  children: React.ReactNode;
  BgIcon?: LucideIcon;
  bgIconColor?: string;
  bgIconStyle?: React.CSSProperties;
}> = ({ borderClass, bgClass, header, onSave, onCancel, saveDisabled, saveColorClass, colSpan2, children, BgIcon, bgIconColor = '', bgIconStyle }) => (
  // Left — focus gone to another card, a press elsewhere — it closes, as its ×
  // would (useLeaveToClose).
  <LeaveToClose onLeave={onCancel} className={classNames('relative rounded-lg sm:rounded-xl border-2 border-dashed overflow-hidden', borderClass, bgClass, colSpan2 ? 'col-span-2' : '')}>
    {BgIcon && (
      <div className="absolute inset-0 pointer-events-none">
        <BgIcon
          className={classNames('absolute bottom-1 right-1.5 w-7 h-7 sm:w-10 sm:h-10 opacity-[0.22] dark:opacity-[0.18]', bgIconColor)}
          style={bgIconStyle}
        />
      </div>
    )}
    <div className="p-1.5 sm:p-2.5">
      <div className="flex items-center gap-1 mb-1 sm:mb-1.5">{header}</div>
      {children}
    </div>
    <CardFormButtons
      onSave={onSave}
      onCancel={onCancel}
      saveDisabled={saveDisabled}
      saveColorClass={saveColorClass}
    />
  </LeaveToClose>
);

/** A div that calls onLeave when the person goes elsewhere (useLeaveToClose). */
export const LeaveToClose: React.FC<React.HTMLAttributes<HTMLDivElement> & { onLeave: () => void }> = ({ onLeave, children, ...rest }) => {
  const ref = useLeaveToClose<HTMLDivElement>(onLeave);
  return <div ref={ref} {...rest}>{children}</div>;
};

// ── Card Grid Shell ───────────────────────────────────────────────────────────
// Shared outer shell for label / dep / expose / schedule card grids.
// Handles: 2-col grid, display cards with hover-delete, add card, inline form card.

export interface CardGridShellProps {
  /** Which way its cards come in as a panel opens (useCardsEnter): up from
   *  below (the default) or in from the right. */
  enterFrom?: 'below' | 'right';
  scheme: CardScheme;
  BgIcon: LucideIcon;
  /** Total number of existing items */
  count: number;
  /**
   * Which item is being edited.
   * - null  → not editing
   * - 0..count-1 → editing existing item at that index
   * - count → adding a new item
   */
  editingIndex: number | null;
  addLabel: string;
  onAdd: () => void;
  /** Called when the user clicks an existing item card (optional — if absent, cards are not clickable) */
  onClickItem?: (i: number) => void;
  onDeleteItem: (i: number) => void;
  onSave: () => void;
  onCancel: () => void;
  saveDisabled?: boolean;
  /** Keyboard/gamepad nav: index of the currently focused card (-1 = none) */
  navFocusedIndex?: number;
  /** Keyboard/gamepad nav: props to spread onto the grid div */
  navGridProps?: { ref: React.RefObject<HTMLDivElement>; tabIndex: number; onKeyDown: (e: React.KeyboardEvent) => void };
  /** Header left content for each display card (icon + name) */
  renderItemHeaderLeft: (i: number) => React.ReactNode;
  /** Body content for each display card */
  renderItemBody?: (i: number) => React.ReactNode;
  /** Icon + title text inside the FormCard header */
  renderFormHeader: (isNew: boolean) => React.ReactNode;
  /** The actual form inputs */
  renderFormContent: () => React.ReactNode;
  /** Optional extra element shown when list is empty and not editing */
  emptyState?: React.ReactNode;
  /** Footer note below the grid */
  footerNote?: string;
  /** When true, all items without a getItemBgIcon override render BgIcon as a circle badge using scheme.color */
  /** Per-item background icon override — returns { BgIcon, bgIconStyle } or null to use scheme default */
  getItemBgIcon?: (i: number) => { BgIcon: LucideIcon; bgIconStyle?: React.CSSProperties } | null;
  /** Per-item colour scheme — return null to keep the section's own `scheme`.
   *  Expose/import cards use it so each card is tinted by the type of the field
   *  it points at, the way the parameter and state field cards are. */
  getItemScheme?: (i: number) => CardScheme | null;
  /**
   * A card's own look in place of the field card's: its shape and face
   * (classes, standing in for the scheme's surface and corners), something
   * drawn over it (ornament), and no kind icon when it says so — a label's
   * hang tag (design/labelTags).
   */
  getItemLook?: (i: number) => { className: string; ornament?: React.ReactNode; hideBgIcon?: boolean } | null;
}

export const CardGridShell: React.FC<CardGridShellProps> = ({
  enterFrom,
  scheme,
  BgIcon,
  count,
  editingIndex,
  addLabel,
  onAdd,
  onClickItem,
  onDeleteItem,
  onSave,
  onCancel,
  saveDisabled,
  renderItemHeaderLeft,
  renderItemBody,
  renderFormHeader,
  renderFormContent,
  emptyState,
  footerNote,
  getItemBgIcon,
  getItemScheme,
  getItemLook,
  navFocusedIndex,
  navGridProps,
}) => {
  const isAdding = editingIndex === count;

  // The card being written in, opened across the grid in its own look (a
  // label's hang tag, the scheme's card): its head, the ✓ and ×, then the
  // form. A new one opens from the add card's place.
  const openCard = (i: number | null) => {
    const look = i !== null ? getItemLook?.(i) ?? null : null;
    const itemScheme = (i !== null ? getItemScheme?.(i) : null) ?? scheme;
    return (
      <LeaveToClose
        onLeave={onCancel}
        className={classNames(
          'relative p-2 sm:p-2.5 flex flex-col gap-2',
          look ? look.className : classNames('rounded-lg sm:rounded-xl', itemScheme.cardBg),
        )}
        style={cardInkVars(itemScheme.color, false)}
        onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onCancel(); } }}
      >
        {look?.ornament}
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 min-w-0">{renderFormHeader(i === null)}</div>
          <ExpandedCardActions onSave={onSave} onClose={onCancel} saveDisabled={saveDisabled} saveColorClass={itemScheme.saveColor} />
        </div>
        {renderFormContent()}
      </LeaveToClose>
    );
  };

  return (
    <div className="space-y-2 sm:space-y-3">
      {emptyState && count === 0 && editingIndex === null && emptyState}

      <div data-card-grid={enterFrom ?? ''} className="grid grid-cols-3 gap-1 sm:gap-2 outline-hidden" {...(navGridProps ?? {})}>
        {Array.from({ length: count }, (_, i) => {
          const bgOverride = getItemBgIcon?.(i) ?? null;
          const itemScheme = getItemScheme?.(i) ?? scheme;
          const isFocused = navFocusedIndex === i;
          const look = getItemLook?.(i) ?? null;
          return (
            <ExpandableCell key={i} expanded={editingIndex === i}>
            {editingIndex === i ? openCard(i) : (
            <DisplayCard
              showBgIcon={!look?.hideBgIcon}
              overlay={look?.ornament}
              className={classNames(
                'relative p-1.5 h-14 transition-all duration-150 group',
                look ? look.className : classNames('rounded-lg sm:rounded-xl shadow-xs', itemScheme.cardBg, itemScheme.cardHover),
                onClickItem ? 'cursor-pointer' : '',
                isFocused ? 'mw-card-focus' : '',
              )}
              showFocusBar={isFocused}
              BgIcon={bgOverride?.BgIcon ?? BgIcon}
              bgIconColor={bgOverride ? '' : itemScheme.bgIconColor}
              bgIconStyle={bgOverride?.bgIconStyle}
              inkColor={itemScheme.color}
              onClick={onClickItem ? () => onClickItem(i) : undefined}
              headerLeft={renderItemHeaderLeft(i)}
              headerRight={
                <button
                  type="button"
                  onClick={e => { e.stopPropagation(); onDeleteItem(i); }}
                  className="opacity-0 group-hover:opacity-100 w-4 h-4 flex items-center justify-center text-gray-300 dark:text-gray-600 hover:text-red-400 dark:hover:text-red-500 transition-all"
                  title="Delete"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              }
            >
              {renderItemBody && (
                <div className="h-full flex items-end justify-end overflow-hidden">
                  {renderItemBody(i)}
                </div>
              )}
            </DisplayCard>
            )}
            </ExpandableCell>
          );
        })}

        <ExpandableCell expanded={isAdding} heightClass="h-12 sm:h-20">
          {isAdding ? openCard(null) : (
            <AddCard
              borderClass={scheme.addBorder}
              iconClass={scheme.addIcon}
              label={addLabel}
              onClick={onAdd}
              isFocused={navFocusedIndex === count}
            />
          )}
        </ExpandableCell>
      </div>

      {footerNote && (
        <p className="text-[10px] text-gray-400 dark:text-gray-500 pt-1">{footerNote}</p>
      )}
    </div>
  );
};
