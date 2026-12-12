import { useWords } from '@/lib/i18n';
import { formWords } from '../forms.i18n';
import React, { useState, useCallback, useEffect, forwardRef, useRef } from 'react';
import { labelTone } from '@/design/labelTags';
import { useCardGridNavigation } from '@/hooks/useCardGridNavigation';
import { Tag } from 'lucide-react';
import { SectionNavigationCallbacks } from '@/types/formSection';
import { CommitInputHandle } from '@/components/common/CommitInput';
import { LabelAutocomplete } from '@/components/forms/LabelAutocomplete';
import { CardGridShell, GREEN_SCHEME } from '@/components/forms/CardPrimitives';
import { classNames } from '@/utils/helpers';

interface LabelsSectionProps {
  labels: Record<string, string>;
  onChange: (labels: Record<string, string>) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  navigationCallbacks: SectionNavigationCallbacks;
  hideHeader?: boolean;
  isActive?: boolean;
  /** Up off the top row / down off the last: to the section above or below. */
  onExitTop?: () => void;
  onExitBottom?: () => void;
  /** Where a card is chosen as it becomes active (useCardGridNavigation's entry). */
  entry?: 'top' | 'bottom';
}

interface EditState {
  /** null = not editing; '__new__' = adding; key string = editing existing */
  key: string | null;
  draftKey: string;
  draftValue: string;
}

export const LabelsSection = forwardRef<HTMLButtonElement, LabelsSectionProps>(({
  labels,
  onChange,
  isActive = true,
  onExitTop,
  onExitBottom,
  entry,
}, ref) => {
  const tr = useWords(formWords);
  const [edit, setEdit] = useState<EditState>({ key: null, draftKey: '', draftValue: '' });
  const [navFocused, setNavFocused] = useState(-1);
  const autocompleteRef = useRef<CommitInputHandle>(null);

  const entries = Object.entries(labels);

  const editingIndex: number | null = (() => {
    if (edit.key === null) return null;
    if (edit.key === '__new__') return entries.length;
    const i = entries.findIndex(([k]) => k === edit.key);
    return i >= 0 ? i : null;
  })();

  const startAdd = useCallback(() =>
    setEdit({ key: '__new__', draftKey: '', draftValue: '' }), []);

  const startEdit = useCallback((i: number) => {
    const [key, value] = entries[i];
    setEdit({ key, draftKey: key, draftValue: value ?? '' });
  }, [entries]); // eslint-disable-line react-hooks/exhaustive-deps

  const navCount = entries.length + (editingIndex !== null ? 0 : 1);

  const { gridProps: navGridProps } = useCardGridNavigation({
    count: navCount,
    cols: 3,
    isActive,
    onExitTop,
    onExitBottom,
    entry,
    focusedIndex: navFocused,
    setFocusedIndex: setNavFocused,
    onConfirm: (i) => { if (i === entries.length) startAdd(); else startEdit(i); },
    copyValue: (i) => entries[i]?.[1],
  });

  useEffect(() => {
    // Chosen where it was entered (entry); with none said, the first.
    if (isActive && navFocused < 0 && navCount > 0 && !entry) setNavFocused(0);
    if (!isActive) setNavFocused(-1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  const handleSave = useCallback(() => {
    const latest = (autocompleteRef.current as any)?.getValues?.() ?? { key: edit.draftKey, value: edit.draftValue };
    const k = (latest.key ?? '').trim();
    if (!k) return;
    const next = { ...labels };
    if (edit.key && edit.key !== '__new__' && edit.key !== k) delete next[edit.key];
    next[k] = latest.value ?? '';
    onChange(next);
    setEdit({ key: null, draftKey: '', draftValue: '' });
  }, [edit, labels, onChange]);

  const handleCancel = useCallback(() =>
    setEdit({ key: null, draftKey: '', draftValue: '' }), []);

  const handleDelete = useCallback((i: number) => {
    const [key] = entries[i];
    const next = { ...labels };
    delete next[key];
    onChange(next);
    if (edit.key === key) setEdit({ key: null, draftKey: '', draftValue: '' });
  }, [entries, labels, onChange, edit.key]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={ref as any}>
      <CardGridShell
        // Hang tags, slid in from the side they hang from.
        enterFrom="right"
        scheme={GREEN_SCHEME}
        BgIcon={Tag}
        count={entries.length}
        editingIndex={editingIndex}
        navFocusedIndex={navFocused}
        navGridProps={navGridProps}
        addLabel="Add label"
        onAdd={startAdd}
        onClickItem={startEdit}
        onDeleteItem={handleDelete}
        // Each label a hang tag in its key's colour (design/labelTags): the
        // hole and its string at the narrow end.
        getItemLook={(i) => {
          const tone = labelTone(entries[i][0]);
          return {
            className: classNames('rounded-l-md rounded-r-2xl pl-6', tone.face, tone.edge),
            hideBgIcon: true,
            ornament: (
              <span aria-hidden="true" className="pointer-events-none">
                <span className="absolute left-[-10px] top-1/2 -mt-px w-[22px] h-0.5 rounded-xs bg-[#c9a77c]" />
                <span className="absolute left-2 top-1/2 -mt-1 w-2 h-2 rounded-full bg-white dark:bg-gray-900 shadow-[inset_0_1px_2px_rgba(0,0,0,.2)]" />
              </span>
            ),
          };
        }}
        onSave={handleSave}
        onCancel={handleCancel}
        renderItemHeaderLeft={(i) => {
          const [key] = entries[i];
          return (
            <span className={classNames('text-[10px] font-extrabold tracking-wide truncate leading-none opacity-75', labelTone(key).ink)}>{key}</span>
          );
        }}
        renderItemBody={(i) => {
          const [key, value] = entries[i];
          const shownText = value || '—';
          const bigFont = shownText.length <= 8;
          return (
            <div className={classNames(
              'text-right font-extrabold leading-tight',
              labelTone(key).ink,
              bigFont ? 'text-xl' : 'text-[10px] truncate',
            )}>
              {shownText}
            </div>
          );
        }}
        // Opened, it is still the tag it was: its key, in its key's ink.
        renderFormHeader={(isNew) => (
          <span className={classNames('text-[10px] font-extrabold tracking-wide truncate leading-none opacity-75', isNew ? 'text-gray-500 dark:text-gray-400' : labelTone(edit.key ?? '').ink)}>
            {isNew ? tr.newLabel : edit.key}
          </span>
        )}
        renderFormContent={() => (
          <LabelAutocomplete
            ref={autocompleteRef}
            keyValue={edit.draftKey}
            valueValue={edit.draftValue}
            onKeyChange={k => setEdit(s => ({ ...s, draftKey: k }))}
            onValueChange={v => setEdit(s => ({ ...s, draftValue: v }))}
            onRemove={handleCancel}
            onLeftKey={handleCancel}
          />
        )}
        footerNote="Click a card to edit · hover to delete"
      />
    </div>
  );
});

LabelsSection.displayName = 'LabelsSection';
