import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { apiClient, type ToldNotice, type NoticeReadBy } from '@/api/client';
import { subscribeSSE } from '@/api/sseClient';
import { TabContent } from '@/components/sidebar/DetailsSidebar';
import { useCharacterStore } from '@/stores/characterStore';
import { classNames } from '@/utils/helpers';
import { useWords } from '@/lib/i18n';
import { words } from './CharacterNotices.i18n';

/**
 * The notices told — a want's answer shown as a device's own notification —
 * newest first, each with its 👍 / 👎, to change here: pressed, the rating is
 * this character's; pressed again, taken back. The last rating stands, and is
 * what Laya learns from (notices.go). Every character sees the same notices
 * (they go to every device but those turned off); a rating someone else gave
 * says whose. Unread ones stand out; a read one is quieter and says how it
 * was read (opened on a device, swept away, rated, on the board, here).
 * Seen here, it is read: one that has stood in view for a moment — in the app,
 * a browser or the iPhone, all one page — is told read (how: seen), and its
 * notifications go from every device (notice_read; 2026-12-25: 「アプリを開いて
 * 閲覧したら、その通知は消してよい」). Pressed, too.
 */

const readLabel = (w: ReturnType<typeof words.in>, by?: NoticeReadBy): string => {
  switch (by) {
    case 'opened': return w.readOpened;
    case 'dismissed': return w.readDismissed;
    case 'rated': return w.readRated;
    case 'near': return w.readNear;
    case 'list': return w.readList;
    case 'seen': return w.readSeen;
    default: return w.readDefault;
  }
};
/** How long a notice stays in view before it counts as read. */
const SEEN_MS = 1500;

export const CharacterNotices: React.FC<{ characterId: string }> = ({ characterId }) => {
  const w = useWords(words);
  const [notices, setNotices] = useState<ToldNotice[] | null>(null);
  const [error, setError] = useState('');
  const [onlyTheirs, setOnlyTheirs] = useState(true);
  const [busy, setBusy] = useState<string>('');
  const characters = useCharacterStore(s => s.characters);
  const nameOf = (id?: string) => characters.find(c => c.id === id)?.name ?? id ?? '';

  const load = useCallback(() => {
    apiClient.getNotices(100)
      .then(list => { setNotices(list); setError(''); })
      .catch(e => setError(e instanceof Error ? e.message : String(e)));
  }, []);
  useEffect(() => { load(); }, [load]);
  // Read somewhere else while this is open: quieter here too.
  useEffect(() => subscribeSSE<{ ids?: string[] }>('notice_read', ev => {
    const ids = new Set(ev.ids ?? []);
    if (ids.size === 0) return;
    setNotices(list => list && list.map(x => ids.has(x.id) && !x.read ? { ...x, read: true } : x));
  }), []);

  const markRead = (n: ToldNotice) => {
    if (n.read) return;
    setNotices(list => (list ?? []).map(x => x.id === n.id ? { ...x, read: true, readBy: 'list' } : x));
    apiClient.readNotice(n.id).catch(e => setError(e instanceof Error ? e.message : String(e)));
  };

  // In view for SEEN_MS, at least half of it, while the page is in front: seen.
  const seenRef = useRef(new Set<string>());
  const observer = useRef<IntersectionObserver | null>(null);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const seen = (id: string) => {
      if (seenRef.current.has(id)) return;
      seenRef.current.add(id);
      setNotices(list => (list ?? []).map(x => x.id === id && !x.read ? { ...x, read: true, readBy: 'seen' } : x));
      apiClient.readNotice(id, 'seen').catch(() => { seenRef.current.delete(id); });
    };
    observer.current = new IntersectionObserver(entries => {
      for (const e of entries) {
        const id = (e.target as HTMLElement).dataset.noticeId;
        if (!id) continue;
        const t = timers.current.get(id);
        if (e.isIntersecting && document.visibilityState === 'visible') {
          if (!t) timers.current.set(id, setTimeout(() => { timers.current.delete(id); seen(id); }, SEEN_MS));
        } else if (t) {
          clearTimeout(t);
          timers.current.delete(id);
        }
      }
    }, { threshold: 0.5 });
    const ts = timers.current;
    return () => { observer.current?.disconnect(); observer.current = null; ts.forEach(clearTimeout); ts.clear(); };
  }, []);
  const watchUnread = (n: ToldNotice) => (el: HTMLLIElement | null) => {
    if (!el || n.read || !observer.current) return;
    observer.current.observe(el);
  };

  const rate = async (n: ToldNotice, up: boolean) => {
    const want = up ? 'up' : 'down';
    const next = n.rating === want ? 'none' : want;
    setBusy(n.id);
    try {
      await apiClient.rateNotice(n.id, next, characterId);
      setNotices(list => (list ?? []).map(x => x.id === n.id
        ? { ...x, rating: next === 'none' ? undefined : next, ratedBy: next === 'none' ? undefined : characterId,
            read: true, readBy: x.readBy ?? 'rated' }
        : x));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy('');
    }
  };

  if (error && !notices) {
    return <TabContent><p className="text-sm text-red-600 dark:text-red-400">{w.cannotRead(error)}</p></TabContent>;
  }
  if (!notices) {
    return <TabContent><p className="text-sm text-gray-500 dark:text-gray-400">{w.loading}</p></TabContent>;
  }
  if (notices.length === 0) {
    return <TabContent><p className="text-sm text-gray-500 dark:text-gray-400">{w.none}</p></TabContent>;
  }
  // Theirs (from this character's timings) or every notice.
  const theirs = notices.filter(n => n.character === characterId);
  const shownList = onlyTheirs && theirs.length > 0 ? theirs : notices;
  const rated = shownList.filter(n => n.rating).length;
  const unread = shownList.filter(n => !n.read).length;
  const lookOf = (id?: string) => characters.find(c => c.id === id);

  return (
    <TabContent>
      {theirs.length > 0 && (
        <div className="flex gap-1.5 mb-2" role="tablist">
          {([true, false] as const).map(mine => (
            <button key={String(mine)} type="button" role="tab" aria-selected={onlyTheirs === mine} data-free-cursor-item
              onClick={() => setOnlyTheirs(mine)}
              className={classNames('rounded-full px-2.5 py-0.5 text-xs border transition-colors',
                onlyTheirs === mine
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300'
                  : 'border-gray-300 text-gray-600 dark:border-gray-600 dark:text-gray-300')}>
              {mine ? w.from(nameOf(characterId), theirs.length) : w.all}
            </button>
          ))}
        </div>
      )}
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
        {w.summary(shownList.length, unread, rated)}
      </p>
      {error && <p className="text-xs text-red-600 dark:text-red-400 mb-2">{error}</p>}
      <ul className="space-y-2">
        {shownList.map(n => {
          const at = new Date(n.at);
          const when = isNaN(at.getTime()) ? '' : at.toLocaleString(undefined, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
          const someoneElse = n.rating && n.ratedBy && n.ratedBy !== characterId;
          return (
            <li key={n.id} data-free-cursor-item data-notice-id={n.id} ref={watchUnread(n)}
              onClick={() => markRead(n)}
              className={classNames('rounded-lg p-3 min-w-0 transition-colors',
                n.read
                  ? 'bg-gray-50 dark:bg-gray-800/50'
                  : 'bg-white dark:bg-gray-800 ring-1 ring-indigo-200 dark:ring-indigo-800 cursor-pointer')}>
              <div className="flex items-baseline justify-between gap-2">
                <span className={classNames('flex items-baseline gap-1.5 text-sm truncate',
                  n.read ? 'font-normal text-gray-600 dark:text-gray-300' : 'font-semibold text-gray-900 dark:text-white')}>
                  {!n.read && <span aria-label={w.unread} className="shrink-0 self-center w-2 h-2 rounded-full bg-indigo-500" />}
                  {n.character
                    ? <>{lookOf(n.character)?.avatar} {nameOf(n.character)}{n.want ? <span className="font-normal text-gray-500 dark:text-gray-400"> · {n.want}</span> : null}</>
                    : n.want}
                </span>
                <span className="shrink-0 text-xs text-gray-500 dark:text-gray-400 tabular-nums">{when}</span>
              </div>
              <p className={classNames('mt-0.5 text-sm wrap-break-word',
                n.read ? 'text-gray-500 dark:text-gray-400' : 'text-gray-800 dark:text-gray-100')}>{n.text}</p>
              {n.moment && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{n.moment}</p>}
              <div className="mt-2 flex items-center gap-2">
                {([true, false] as const).map(up => {
                  const on = n.rating === (up ? 'up' : 'down');
                  const Icon = up ? ThumbsUp : ThumbsDown;
                  return (
                    <button key={String(up)} type="button" disabled={busy === n.id}
                      onClick={e => { e.stopPropagation(); rate(n, up); }}
                      aria-pressed={on}
                      title={on ? w.unrate : up ? w.good : w.bad}
                      className={classNames(
                        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors',
                        on
                          ? (up ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                : 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300')
                          : 'border-gray-300 text-gray-600 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700',
                        busy === n.id && 'opacity-50',
                      )}>
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
                {someoneElse && <span className="text-xs text-gray-500 dark:text-gray-400">{w.ratedBy(nameOf(n.ratedBy))}</span>}
                {n.read && <span className="ml-auto text-xs text-gray-400 dark:text-gray-500">{readLabel(w, n.readBy)}</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </TabContent>
  );
};
