import React, { useMemo, useRef } from 'react';
import { useGridMotion } from '@/hooks/useGridMotion';
import { CARD_GRID_CLASS, CARD_GRID_STYLE } from '@/design/cards';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { classNames } from '@/utils/helpers';
import { Inbox, Plus, SearchX } from 'lucide-react';

export interface CardGridProps<T> {
  items: T[];
  /** Each item's id: its key, its place in the enter animation, what `selectedId` names. */
  idOf: (item: T) => string;
  /** The card for an item; `selected` is whether it is the one shown in the detail panel. */
  render: (item: T, selected: boolean, index: number) => React.ReactNode;
  /**
   * Opt in to drawing a card again only when its item, its being selected,
   * its place or one of these values changes — a step of the selection then
   * re-draws two cards, not all of them. List here everything `render` reads
   * besides the item (an "opening" name…), and hand cards stable handlers
   * (useStable). Leave out to draw every card on every render.
   */
  deps?: readonly unknown[];
  selectedId?: string | null;
  /** The grid's element, for the page to count its columns (useGridCols). */
  gridRef?: React.RefObject<HTMLDivElement | null>;
  /** Shown instead of the grid while the first load is on its way. */
  loading?: boolean;
  loadingText?: string;
  /** Shown instead of the grid when there is nothing to show. */
  empty?: React.ReactNode;
  /** Extra attributes on an item's wrapper (data-* a page finds a card by). */
  itemProps?: (item: T, index: number) => Record<string, string | number | boolean | undefined>;
  /** Cards before and after the items (a default card, an add card): inside the grid, outside the list. */
  before?: React.ReactNode;
  after?: React.ReactNode;
  className?: string;
}

/**
 * The grid every card page lays its cards in — the want list's columns, the
 * cards popping in as they arrive (useGridMotion), the one in the detail panel
 * marked for the keys (data-keyboard-nav-selected). A page gives the items and
 * how to draw one; what selecting does is the page's (useCardGridPage).
 */
export function CardGrid<T>({
  items, idOf, render, deps, selectedId, gridRef, loading, loadingText, empty, itemProps, before, after, className,
}: CardGridProps<T>) {
  const renderRef = useRef(render);
  renderRef.current = render;
  const localRef = useRef<HTMLDivElement>(null);
  const ref = gridRef ?? localRef;
  const signature = useMemo(() => items.map(idOf).join('|'), [items, idOf]);
  // The cards pop in when the page opens, as they do when one is added.
  useGridMotion(ref, signature, 24);

  if (loading && items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <LoadingSpinner />
        {loadingText && <p className="text-gray-600 dark:text-gray-400">{loadingText}</p>}
      </div>
    );
  }
  if (items.length === 0 && empty !== undefined && !before && !after) return <>{empty}</>;

  return (
    <div ref={ref} className={classNames(CARD_GRID_CLASS, className)} style={CARD_GRID_STYLE}>
      {before}
      {items.map((item, i) => {
        const id = idOf(item);
        const selected = selectedId != null && selectedId === id;
        return (
          <div key={id} data-flip-key={id} data-keyboard-nav-selected={selected} {...itemProps?.(item, i)}>
            {deps
              ? <Cell item={item} selected={selected} index={i} deps={deps} renderRef={renderRef as React.RefObject<CellRender>} />
              : render(item, selected, i)}
          </div>
        );
      })}
      {after}
    </div>
  );
}

type CellRender = (item: unknown, selected: boolean, index: number) => React.ReactNode;
interface CellProps { item: unknown; selected: boolean; index: number; deps: readonly unknown[]; renderRef: React.RefObject<CellRender> }

/** One card, drawn again only when what it shows changed (CardGrid's `deps`). */
const Cell = React.memo(
  ({ item, selected, index, renderRef }: CellProps) => <>{renderRef.current(item, selected, index)}</>,
  (a, b) => a.item === b.item && a.selected === b.selected && a.index === b.index
    && a.deps.length === b.deps.length && a.deps.every((d, i) => Object.is(d, b.deps[i])),
);

/**
 * What a card page says when it has no cards: nothing yet (`kind: 'none'`),
 * or none that the search and filters let through (`'nomatch'`).
 */
export const EmptyCards: React.FC<{ title: string; hint?: React.ReactNode; kind?: 'none' | 'nomatch' }> = ({
  title, hint, kind = 'none',
}) => (
  <div className="flex flex-col items-center justify-center text-center py-16 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700">
    {kind === 'nomatch'
      ? <SearchX className="w-10 h-10 text-gray-400 dark:text-gray-500 mb-3" />
      : <Inbox className="w-10 h-10 text-gray-400 dark:text-gray-500 mb-3" />}
    <p className="text-lg font-semibold text-gray-900 dark:text-white">{title}</p>
    {hint && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{hint}</p>}
  </div>
);

/** The dashed "+ Add …" card at the end of a grid. */
export const AddCard: React.FC<{ label: string; focused?: boolean; onClick: () => void; icon?: React.ReactNode }> = ({
  label, focused, onClick, icon,
}) => (
  <div className="relative h-full" style={{ isolation: 'isolate' }} data-keyboard-nav-selected={focused}>
    <button
      onClick={onClick}
      data-free-cursor-item
      className={classNames(
        'w-full h-full min-h-32 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 transition-all duration-200',
        focused
          ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 ring-2 ring-cyan-400/60'
          : 'border-gray-300 dark:border-gray-600 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/10',
        'text-gray-400 dark:text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400',
      )}
    >
      {icon ?? <Plus className="w-6 h-6" />}
      <span className="text-sm font-semibold">{label}</span>
    </button>
  </div>
);
