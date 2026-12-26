import { useWords } from '@/lib/i18n';
import { appWords } from '@/lib/app.i18n';
import { useHostPanel } from '@/lib/nativeHost';
import React, { useCallback, useEffect, useState } from 'react';
import { EmptyCards } from '@/components/common/CardGrid';
import { useAchievementStore } from '@/stores/achievementStore';
import { useAppHeader } from '@/hooks/useAppHeader';
import { useAppSidebar } from '@/hooks/useAppSidebar';
import { AchievementGrid } from '@/components/dashboard/AchievementGrid';
import { ConfirmDeleteModal } from '@/components/modals/ConfirmDeleteModal';
import { Achievement } from '@/types/achievement';
import { AchievementDetailsSidebar } from '@/components/sidebar/AchievementDetailsSidebar';
import { useCardGridPage } from '@/hooks/useCardGridPage';
import { useCardOverlayStore } from '@/stores/cardOverlayStore';

export const AchievementsPage: React.FC = () => {
  const tr = useWords(appWords);
  const {
    achievements, loading, error,
    fetchAchievements,
    createAchievement: _createAchievement,
    lockAchievement,
    unlockAchievement,
    deleteAchievement,
    clearError,
  } = useAchievementStore();

  const toggleCardOverlay = useCardOverlayStore(s => s.toggleCardOverlay);
  // Grid focus drives the details sidebar, matching every other card page.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filtered, setFiltered] = useState<Achievement[]>([]);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  useEffect(() => {
    fetchAchievements();
  }, [fetchAchievements]);

  useEffect(() => {
    if (error) {
      const t = setTimeout(clearError, 5000);
      return () => clearTimeout(t);
    }
  }, [error, clearError]);

  const handleLockAchievement = async (id: string) => {
    await lockAchievement(id);
  };

  const handleUnlockAchievement = async (id: string) => {
    await unlockAchievement(id);
  };

  const handleDeleteAchievement = async () => {
    if (!pendingDeleteId) return;
    await deleteAchievement(pendingDeleteId);
    setPendingDeleteId(null);
  };


  // Stats
  const gold = achievements.filter((a) => a.level === 3).length;
  const silver = achievements.filter((a) => a.level === 2).length;
  const bronze = achievements.filter((a) => a.level === 1).length;
  const withUnlocks = achievements.filter((a) => a.unlocksCapability).length;

  const [summaryOpen, setSummaryOpen] = useState(true);
  const selected = achievements.find(a => a.id === selectedId) ?? null;

  const handleGetFiltered = useCallback((list: Achievement[]) => setFiltered(list), []);

  const { gridRef, cursorId } = useCardGridPage({
    items: filtered,
    idOf: a => a.id,
    selectedId,
    onSelect: a => setSelectedId(a.id),
    onClose: () => setSelectedId(null),
    kind: 'achievement',
  });

  useAppHeader({
    onCreateWant: () => {},
    title: 'Achievements',
    hideCreateButton: true,
    itemCount: achievements.length,
    itemLabel: 'achievement',
  });

  const panelRoute = useHostPanel(selected ? selected.id : summaryOpen ? '__summary' : null, (id) => {
    if (id === '__summary') { setSummaryOpen(true); return; }
    if (!achievements.some(a => a.id === id)) return false;
    setSelectedId(id);
  }, achievements.length);

  useAppSidebar({
    // In an app on a phone, the app's own sheet (lib/nativeHost, useHostPanel).
    hostRoute: panelRoute,
    open: summaryOpen || !!selected,
    title: selected ? selected.title : 'Summary',
    onClose: () => {
      if (selected) setSelectedId(null);
      else setSummaryOpen(false);
    },
    // A detail panel opens on its subject's card and takes the host's
    // identity row — one name, one close, in the same place on every page.
    // The Summary half keeps the header: it has no card to say it with.
    chromeless: !!selected,
    content: selected ? (
      <AchievementDetailsSidebar
        achievement={selected}
        onUnlock={handleUnlockAchievement}
        onLock={handleLockAchievement}
        onDelete={(id) => setPendingDeleteId(id)}
      />
    ) : (
      <div className="p-4">
        <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-3 uppercase tracking-wide">Statistics</h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: '🥇 Gold', value: gold, color: 'text-yellow-600 dark:text-yellow-400' },
            { label: '🥈 Silver', value: silver, color: 'text-gray-500 dark:text-gray-400' },
            { label: '🥉 Bronze', value: bronze, color: 'text-amber-600 dark:text-amber-400' },
            { label: '🔓 Unlocks', value: withUnlocks, color: 'text-emerald-600 dark:text-emerald-400' },
          ].map((s) => (
            <div key={s.label} className="bg-white/70 dark:bg-gray-800/70 rounded-lg border border-gray-200 dark:border-gray-700 p-3 text-center">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    ),
  });

  return (
    <>
      {!summaryOpen && !selected && (
        <button
          onClick={() => setSummaryOpen(true)}
          className="fixed z-40 right-3 bottom-3 px-3 py-2 rounded-full bg-indigo-600 text-white text-xs font-semibold shadow-lg hover:bg-indigo-500"
        >
          📊 Summary
        </button>
      )}
      <main className="flex-1 overflow-y-auto bg-transparent lg:mr-[480px]">
        <div className="p-3 sm:p-6 pb-24">
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md flex items-center justify-between">
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              <button onClick={clearError} className="text-red-400 hover:text-red-600 ml-4 text-sm">✕</button>
            </div>
          )}

          {achievements.length === 0 && !loading ? (
            <EmptyCards title="No achievements yet" hint="Achievements are earned when agents successfully complete wants." />
          ) : (
            <AchievementGrid
              achievements={achievements}
              loading={loading}
              selectedId={cursorId}
              onView={(a) => setSelectedId(a.id)}
              onDelete={(id) => setPendingDeleteId(id)}
              onUnlock={handleUnlockAchievement}
              onLock={handleLockAchievement}
              onGetFiltered={handleGetFiltered}
              gridRef={gridRef}
            />
          )}
        </div>
      </main>

      <ConfirmDeleteModal isOpen={!!pendingDeleteId} onClose={() => setPendingDeleteId(null)} onConfirm={handleDeleteAchievement} want={null} loading={loading} title="Delete Achievement" message="Are you sure you want to delete this achievement?" />
    </>
  );
};

