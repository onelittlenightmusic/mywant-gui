import { useWords } from '@/lib/i18n';
import { formWords } from '../forms.i18n';
import React, { useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import { WHEN_DAYS, WHEN_PARTS, composeWhenWords, formatDatetimeValue, isDatetimeValue } from '@/utils/datetimeWords';

/**
 * Under a datetime parameter being typed in: what the words will be read as
 * (→ 明日 11/30(月) 9:00, by the server's own dictionary), and presses for a
 * day and a part of the day, which put the words together for you.
 */
export const DatetimeWordsAssist: React.FC<{
  draft: string;
  onPick: (words: string) => void;
}> = ({ draft, onPick }) => {
  const tr = useWords(formWords);
  const [read, setRead] = useState<{ q: string; at: string | null } | null>(null);
  useEffect(() => {
    const q = draft.trim();
    if (!q || isDatetimeValue(q)) { setRead(null); return; }
    let live = true;
    const t = setTimeout(() => {
      apiClient.readDatetimeWords(q)
        .then(at => { if (live) setRead({ q, at }); })
        .catch(() => { if (live) setRead(null); });
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [draft]);

  const q = draft.trim();
  const shown = isDatetimeValue(q) ? formatDatetimeValue(q) : read?.q === q && read.at ? formatDatetimeValue(read.at) : null;
  const unread = !!q && !isDatetimeValue(q) && read?.q === q && !read.at;
  const chip = 'px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-amber-800/60 transition-colors';
  return (
    <div className="mt-1 space-y-1">
      {(shown || unread) && (
        <div className={unread ? 'text-[10px] text-red-600 dark:text-red-400' : 'text-[10px] text-amber-700 dark:text-amber-300'}>
          {unread ? tr.unreadableDate : `→ ${shown}`}
        </div>
      )}
      <div className="flex flex-wrap gap-1">
        {WHEN_DAYS.map(d => (
          <button key={d} type="button" className={chip}
            onMouseDown={e => { e.preventDefault(); onPick(composeWhenWords(draft, 'day', d)); }}>{d}</button>
        ))}
        {WHEN_PARTS.map(p => (
          <button key={p} type="button" className={chip}
            onMouseDown={e => { e.preventDefault(); onPick(composeWhenWords(draft, 'part', p)); }}>{p}</button>
        ))}
      </div>
    </div>
  );
};
