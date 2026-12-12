import React, { useEffect, useState } from 'react';
import { apiClient, type CharacterStoryStats as Stats } from '@/api/client';
import { TabContent, TabSection } from '@/components/sidebar/DetailsSidebar';
import { classNames } from '@/utils/helpers';
import { useWords } from '@/lib/i18n';
import { words } from './CharacterStoryStats.i18n';

/**
 * A character's story in figures: when it is about (the parts of the day,
 * and where it goes in each — its ask ledger), what it looks at most (wants
 * opened, tiles stood on), and what it did. What the widget's "wants worth a
 * look" and the robot's suggestions lean on (want_looked_at.go).
 */

export const CharacterStoryStats: React.FC<{ characterId: string }> = ({ characterId }) => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  const t = useWords(words);

  useEffect(() => {
    let live = true;
    setStats(null);
    setError('');
    apiClient.getCharacterStoryStats(characterId)
      .then(s => { if (live) setStats(s); })
      .catch(e => { if (live) setError(e instanceof Error ? e.message : String(e)); });
    return () => { live = false; };
  }, [characterId]);

  if (error) {
    return <TabContent><p className="text-sm text-red-600 dark:text-red-400">{t.cannotRead(error)}</p></TabContent>;
  }
  if (!stats) {
    return <TabContent><p className="text-sm text-gray-500 dark:text-gray-400">{t.loading}</p></TabContent>;
  }
  const top = stats.wants[0]?.score || 1;
  const kinds = Object.entries(stats.kinds).sort((a, b) => b[1] - a[1]);

  return (
    <TabContent>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
        {t.summary(stats.days, stats.events.toLocaleString())}
      </p>

      <TabSection title={t.parts} className="mb-3">
        <ul className="space-y-1.5">
          {stats.parts.map(p => (
            <li key={p.part}
              className={classNames('flex items-baseline gap-3 rounded-md px-2 py-1',
                p.part === stats.now && 'bg-indigo-50 dark:bg-indigo-900/30')}>
              <span className="w-10 shrink-0 text-sm font-medium text-gray-800 dark:text-gray-100">{p.part}</span>
              <span className="w-16 shrink-0 text-xs text-gray-500 dark:text-gray-400 tabular-nums">{t.events(p.events.toLocaleString())}</span>
              <span className="min-w-0 text-sm text-gray-700 dark:text-gray-200 truncate">
                {p.home
                  ? t.home(p.home, p.asks, p.of)
                  : <span className="text-xs text-gray-400 dark:text-gray-500">{t.noHome}</span>}
              </span>
            </li>
          ))}
        </ul>
      </TabSection>

      <TabSection title={t.topWants} className="mb-3">
        {stats.wants.length === 0
          ? <p className="text-xs text-gray-500 dark:text-gray-400">{t.none}</p>
          : (
            <ol className="space-y-2">
              {stats.wants.map(w => (
                <li key={w.id} className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm text-gray-800 dark:text-gray-100 truncate">{w.name}</span>
                    <span className="shrink-0 text-xs text-gray-500 dark:text-gray-400 tabular-nums">
                      {t.opensArrives(w.opens, w.arrives)}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                    <div className="h-full rounded-full bg-indigo-500 dark:bg-indigo-400" style={{ width: `${Math.max(4, (w.score / top) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
      </TabSection>

      <TabSection title={t.kindsTitle}>
        <div className="flex flex-wrap gap-1.5">
          {kinds.map(([k, n]) => (
            <span key={k} className="inline-flex items-baseline gap-1 rounded-full border border-gray-200 dark:border-gray-700 px-2 py-0.5 text-xs text-gray-700 dark:text-gray-200">
              {t.kinds[k] ?? k} <span className="tabular-nums text-gray-500 dark:text-gray-400">{n.toLocaleString()}</span>
            </span>
          ))}
        </div>
      </TabSection>
    </TabContent>
  );
};
