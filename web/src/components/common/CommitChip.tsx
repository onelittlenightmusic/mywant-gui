import React from 'react';
import { CornerDownLeft } from 'lucide-react';
import { useWords } from '@/lib/i18n';
import { commonWords } from './common.i18n';
import { classNames } from '@/utils/helpers';

/**
 * What sets a value being changed: the keys that do it (Enter, the pad's A)
 * shown as a press that does it too.
 */
export const CommitChip: React.FC<{ onCommit: () => void; className?: string }> = ({ onCommit, className }) => {
  const tr = useWords(commonWords);
  return (
    <button
      type="button"
      title={tr.commitHint}
      aria-label={tr.commitHint}
      // Keep the field being written in: a blur would end it under the press.
      onMouseDown={e => e.preventDefault()}
      onClick={e => { e.stopPropagation(); onCommit(); }}
      className={classNames(
        'inline-flex items-center gap-1 h-7 pl-1.5 pr-1 rounded-lg text-[12px] font-bold whitespace-nowrap',
        'bg-amber-500 text-white shadow-md hover:bg-amber-600 active:scale-95 transition',
        className,
      )}
    >
      <CornerDownLeft className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
      <span>Enter</span>
      <span className="opacity-70">/</span>
      <span className="w-[18px] h-[18px] rounded-full bg-white text-amber-600 text-[11px] font-extrabold flex items-center justify-center">A</span>
      <span className="pl-0.5 pr-0.5">{tr.commit}</span>
    </button>
  );
};
