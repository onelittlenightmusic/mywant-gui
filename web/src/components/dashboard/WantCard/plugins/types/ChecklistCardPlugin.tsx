import { useWords } from '@/lib/i18n';
import { cardWords } from '../cards.i18n';
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, X, GripVertical, ChevronDown } from 'lucide-react';
import { WantCardPluginProps, registerWantCardPlugin } from '../registry';
import { WantCardLayout } from '../../WantCardLayout';
import { classNames } from '@/utils/helpers';
import { writeWantState } from '@/api/wantState';
import { reorderIds } from '@/utils/thingOrder';
import { useReorderableGroup } from '@/components/reorderable/useReorderableGroup';
import { ReorderableGhost } from '@/components/reorderable/ReorderableGhost';
import { useCharacterStore, getDefaultCursorColor } from '@/stores/characterStore';
import { useDarkMode } from '@/hooks/useDarkMode';

interface Item { id: string; text: string; done: boolean }

const uid = () => Math.random().toString(36).slice(2, 9);

/** Server stores [{id,text,done}]; a fresh want (or the deploy form) may hand
 *  plain strings instead. Read both, always hand the card whole items. */
function normalize(raw: unknown): Item[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((it) => {
    if (typeof it === 'string') return { id: uid(), text: it, done: false };
    const o = (it ?? {}) as Record<string, unknown>;
    return { id: String(o.id ?? uid()), text: String(o.text ?? ''), done: !!o.done };
  });
}

const ROW = 'group relative flex gap-2 rounded-lg p-2 shadow-xs bg-gray-50/80 dark:bg-gray-800/50';

/**
 * An item's text, as one line — and, when that line cannot hold it, a chevron
 * that opens it to the whole of it, wrapped and still editable. The chevron is
 * there only for a line that is cut off (or open): a short item carries none.
 */
const ItemText: React.FC<{
  value: string;
  done: boolean;
  open: boolean;
  onToggle: () => void;
  onChange: (text: string) => void;
  onFocus: () => void;
  onCommit: () => void;
  onCancel: () => void;
}> = ({ value, done, open, onToggle, onChange, onFocus, onCommit, onCancel }) => {
  const tr = useWords(cardWords);
  const inputRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const [cut, setCut] = useState(false);
  // Whether the one line cuts it off — again whenever its width or text moves.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    const check = () => setCut(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value, open]);
  // Open, as tall as what it holds.
  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value, open]);
  const keys = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); onCommit(); e.currentTarget.blur(); }
    if (e.key === 'Escape') { e.preventDefault(); onCancel(); e.currentTarget.blur(); }
  };
  const textClass = classNames(
    'flex-1 min-w-0 bg-transparent outline-hidden text-sm border-b border-transparent focus:border-gray-300 dark:focus:border-gray-600',
    done && 'line-through text-gray-400',
  );
  return (
    <>
      {open ? (
        <textarea
          ref={areaRef}
          data-inner-focus
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={onCommit}
          onMouseDown={(e) => e.stopPropagation()}
          onKeyDown={keys}
          placeholder={tr.itemPlaceholder}
          className={classNames(textClass, 'resize-none overflow-hidden leading-snug wrap-break-word')}
        />
      ) : (
        <input
          ref={inputRef}
          data-inner-focus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={onCommit}
          onMouseDown={(e) => e.stopPropagation()}
          onKeyDown={keys}
          placeholder={tr.itemPlaceholder}
          className={textClass}
        />
      )}
      {(cut || open) && (
        <button
          data-inner-focus
          type="button"
          aria-expanded={open}
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          onMouseDown={(e) => e.stopPropagation()}
          className="w-4 h-5 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 shrink-0"
          title={open ? tr.collapse : tr.showAll}
        >
          <ChevronDown className={classNames('w-3.5 h-3.5 transition-transform', open && 'rotate-180')} />
        </button>
      )}
    </>
  );
};

/**
 * A checklist: a set of tasks to work through, each on its own card in the
 * same field-card idiom as a LogCard — a checkbox, its text, and (while the
 * card is being operated) a grip to drag it and an × to drop it. The whole
 * list lives in `state.current.items`; every edit rewrites the array through
 * writeWantState, so it shows at once and the outbox owes it to the server.
 */
const ChecklistContentSection: React.FC<WantCardPluginProps> = ({
  want, isFocused, isExpanded, isInnerFocused,
}) => {
  const tr = useWords(cardWords);
  const id = want.metadata?.id;
  const items = useMemo(
    () => normalize((want.state?.current?.items as unknown) ?? (want.spec?.params?.items as unknown)),
    [want.state?.current?.items, want.spec?.params?.items],
  );
  const editing = isFocused || isExpanded || isInnerFocused;

  const isDark = useDarkMode();
  const getMyCharacter = useCharacterStore((s) => s.getMyCharacter);
  const myDefaultCursorColor = useCharacterStore((s) => s.myDefaultCursorColor);
  const cursorColor = getMyCharacter()?.color ?? myDefaultCursorColor ?? getDefaultCursorColor(isDark);

  // The row whose text is being typed — a local buffer so an arriving poll
  // does not type over an unfinished line. Everything else (tick, add, drop,
  // reorder) writes straight through.
  const [draft, setDraft] = useState<{ id: string; text: string } | null>(null);
  // The items opened to their whole text (ItemText's chevron).
  const [opened, setOpened] = useState<Set<string>>(() => new Set());
  const toggleOpen = (itemId: string) => setOpened((prev) => {
    const next = new Set(prev);
    if (next.has(itemId)) next.delete(itemId); else next.add(itemId);
    return next;
  });

  const write = (next: Item[]) => { if (id) writeWantState(id, { items: next }); };

  const toggle = (itemId: string) =>
    write(items.map((i) => (i.id === itemId ? { ...i, done: !i.done } : i)));
  const remove = (itemId: string) => {
    if (draft?.id === itemId) setDraft(null);
    write(items.filter((i) => i.id !== itemId));
  };
  const commitDraft = () => {
    if (!draft) return;
    write(items.map((i) => (i.id === draft.id ? { ...i, text: draft.text } : i)));
    setDraft(null);
  };
  const add = () => {
    const it: Item = { id: uid(), text: '', done: false };
    write([it, ...items]);
    setDraft({ id: it.id, text: '' });
  };

  const gridRef = useRef<HTMLDivElement>(null);
  const reorderGroup = useReorderableGroup<Item>({
    items,
    getId: (i) => i.id,
    containerRef: gridRef,
    selectedId: null,
    enabled: editing && !draft,
    onCommit: (dragId, previousId, nextId) => {
      const order = reorderIds(items.map((i) => i.id), dragId, previousId, nextId);
      const byId = new Map(items.map((i) => [i.id, i]));
      write(order.map((x) => byId.get(x)!).filter(Boolean));
    },
  });
  const ghostItem = reorderGroup.ghost ? items.find((i) => i.id === reorderGroup.ghost?.id) : undefined;

  const doneCount = items.filter((i) => i.done).length;

  const checkbox = (it: Item) => (
    <button
      data-inner-focus
      type="button"
      role="checkbox"
      aria-checked={it.done}
      onClick={(e) => { e.stopPropagation(); toggle(it.id); }}
      onMouseDown={(e) => e.stopPropagation()}
      className={classNames(
        'w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 transition-colors',
        it.done
          ? 'bg-emerald-500 border-emerald-500 text-white'
          : 'border-gray-300 dark:border-gray-600 hover:border-emerald-400',
      )}
      title={it.done ? tr.markUndone : tr.markDone}
    >
      {it.done && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
    </button>
  );

  // ── Compact: a glance at how far through it is, then the lines ──────────
  if (!editing) {
    return (
      <WantCardLayout content={
        <div
          className="h-full flex flex-col gap-1.5 p-2 overflow-hidden cursor-pointer"
          onClick={() => { /* selection/expansion handled by the card */ }}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 shrink-0">
            <Check className="w-3.5 h-3.5 text-emerald-500" strokeWidth={3} />
            {doneCount} / {items.length}
          </div>
          <div className="flex-1 min-h-0 overflow-hidden space-y-1">
            {items.length === 0 ? (
              <span className="text-xs italic text-gray-400">{tr.emptyChecklist}</span>
            ) : items.slice(0, 5).map((it) => (
              <div key={it.id} className="flex items-center gap-1.5 text-xs">
                <span className={classNames(
                  'w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0',
                  it.done ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-gray-300 dark:border-gray-600',
                )}>
                  {it.done && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                </span>
                <span className={classNames('truncate', it.done && 'line-through text-gray-400')}>
                  {it.text || tr.emptyItem}
                </span>
              </div>
            ))}
            {items.length > 5 && (
              <span className="text-[10px] text-gray-400">{tr.moreItems(items.length - 5)}</span>
            )}
          </div>
        </div>
      } />
    );
  }

  // ── Operated: the full editor ─────────────────────────────────────────
  return (
    <WantCardLayout content={
      <div className="h-full flex flex-col min-h-0 p-2 gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 shrink-0">
          <Check className="w-3.5 h-3.5 text-emerald-500" strokeWidth={3} />
          {doneCount} / {items.length}
        </div>

        <button
          data-inner-focus
          type="button"
          onClick={(e) => { e.stopPropagation(); add(); }}
          onMouseDown={(e) => e.stopPropagation()}
          // On the items' own light ground, in dark ink: a grey (or the card's
          // ink) straight on a navy checklist's cover all but vanished.
          className="flex items-center justify-center gap-1 shrink-0 py-1.5 rounded-lg border-2 border-dashed border-gray-400 dark:border-gray-500 bg-white/90 dark:bg-gray-800/80 text-sm font-semibold text-gray-800 dark:text-gray-100 shadow-xs hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} /> {tr.add}
        </button>

        <div
          ref={gridRef}
          className="relative flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5"
          onDragOver={reorderGroup.containerProps.onDragOver}
          onDragLeave={reorderGroup.containerProps.onDragLeave}
        >
          {reorderGroup.indicator && (
            <div
              className="absolute left-0 right-0 h-0.5 rounded-full pointer-events-none z-40"
              style={{ top: reorderGroup.indicator.top, backgroundColor: `${reorderGroup.indicator.color}99` }}
            />
          )}

          {items.length === 0 && (
            <p className="text-xs italic text-gray-400 px-1 py-2">{tr.noItems}</p>
          )}

          {items.map((it, i) => {
            const dragProps = editing && !draft ? reorderGroup.getItemProps(it, i) : null;
            const isDragSrc = !!dragProps?.isDragSource || reorderGroup.isKbDragSource(it.id);
            return (
              <div
                key={it.id}
                data-reorder-id={it.id}
                className={classNames(ROW, opened.has(it.id) ? 'items-start' : 'items-center', isDragSrc && 'opacity-40')}
                draggable={dragProps?.draggable ?? false}
                onDragStart={dragProps?.onDragStart}
                onDragOver={dragProps?.onDragOver}
                onDrop={dragProps?.onDrop}
                onDragEnd={dragProps?.onDragEnd}
              >
                {checkbox(it)}
                <ItemText
                  value={draft?.id === it.id ? draft.text : it.text}
                  done={it.done}
                  open={opened.has(it.id)}
                  onToggle={() => toggleOpen(it.id)}
                  onChange={(text) => setDraft({ id: it.id, text })}
                  onFocus={() => setDraft({ id: it.id, text: it.text })}
                  onCommit={commitDraft}
                  onCancel={() => setDraft(null)}
                />
                <span
                  className="opacity-0 group-hover:opacity-60 hover:opacity-100! cursor-grab active:cursor-grabbing text-gray-400 shrink-0"
                  title={tr.dragToReorder}
                >
                  <GripVertical className="w-3.5 h-3.5" />
                </span>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); remove(it.id); }}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="opacity-0 group-hover:opacity-70 hover:opacity-100! w-4 h-4 flex items-center justify-center text-gray-400 hover:text-rose-500 shrink-0"
                  title={tr.remove}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}

          {ghostItem && (
            <ReorderableGhost
              state={reorderGroup.ghost}
              color={cursorColor}
              renderContent={() => (
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{ghostItem.text || tr.emptyItem}</span>
              )}
            />
          )}
        </div>
      </div>
    } />
  );
};

registerWantCardPlugin({
  types: ['checklist'],
  ContentSection: ChecklistContentSection,
  hideFinalResult: true,
});
