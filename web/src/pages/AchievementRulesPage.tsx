import React, { useEffect, useState } from 'react';
import { useHostPanel } from '@/lib/nativeHost';
import { useAchievementStore } from '@/stores/achievementStore';
import { useAppHeader } from '@/hooks/useAppHeader';
import { useAppSidebar } from '@/hooks/useAppSidebar';
import { useCardGridPage } from '@/hooks/useCardGridPage';
import { CardGrid, EmptyCards, AddCard } from '@/components/common/CardGrid';
import { RuleCard } from '@/components/dashboard/RuleCard';
import { RuleDetailsSidebar, NewRuleForm } from '@/components/sidebar/RuleDetailsSidebar';
import { ConfirmDeleteModal } from '@/components/modals/ConfirmDeleteModal';
import { CreateRuleRequest } from '@/types/achievement';

/**
 * The rules that award achievements on their own — a card grid like every
 * other page: a card per rule, "+ Add Rule" last, the selected one in the panel.
 */
export const AchievementRulesPage: React.FC = () => {
  const { rules, loading, error, fetchRules, createRule, deleteRule, clearError } = useAchievementStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  useEffect(() => { fetchRules(); }, [fetchRules]);
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(clearError, 5000);
    return () => clearTimeout(t);
  }, [error, clearError]);

  const selected = rules.find(r => r.id === selectedId) ?? null;
  const select = (id: string | null) => { setAdding(false); setSelectedId(id); };

  const { gridRef, cursorId } = useCardGridPage({
    items: rules,
    idOf: r => r.id,
    selectedId,
    onSelect: r => select(r.id),
    onClose: () => select(null),
    kind: 'achievement-rule',
    enabled: !adding,
  });

  useAppHeader({
    onCreateWant: () => {},
    title: 'Rules',
    hideCreateButton: true,
    itemCount: rules.length,
    itemLabel: 'rule',
  });

  const panelRoute = useHostPanel(adding ? '__add' : selected?.id, (id) => {
    if (id === '__add') { setAdding(true); return; }
    if (!rules.some(r => r.id === id)) return false;
    select(id);
  }, rules.length);

  const handleCreate = async (rule: CreateRuleRequest) => {
    await createRule(rule);
    setAdding(false);
  };

  useAppSidebar({
    hostRoute: panelRoute,
    open: adding || !!selected,
    title: adding ? 'New Rule' : selected?.award.title ?? '',
    onClose: () => select(null),
    chromeless: !!selected && !adding,
    content: adding
      ? <NewRuleForm onCreate={handleCreate} onCancel={() => setAdding(false)} />
      : selected ? <RuleDetailsSidebar rule={selected} onDelete={setPendingDeleteId} /> : null,
  });

  return (
    <>
      <main className="flex-1 overflow-y-auto bg-transparent lg:mr-[480px]">
        <div className="p-3 sm:p-6 pb-24">
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md flex items-center justify-between">
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              <button onClick={clearError} className="text-red-400 hover:text-red-600 ml-4 text-sm">✕</button>
            </div>
          )}
          <CardGrid
            items={rules}
            idOf={r => r.id}
            selectedId={cursorId}
            gridRef={gridRef}
            loading={loading}
            render={(r, isSel) => (
              <RuleCard rule={r} selected={isSel} onView={x => select(x.id)} onDelete={setPendingDeleteId} />
            )}
            after={<>
              {rules.length === 0 && !loading && (
                <EmptyCards title="No rules yet" hint="A rule awards an achievement when agents complete enough wants." />
              )}
              <AddCard label="Add Rule" focused={adding} onClick={() => { setSelectedId(null); setAdding(true); }} />
            </>}
          />
        </div>
      </main>
      <ConfirmDeleteModal
        isOpen={!!pendingDeleteId}
        onClose={() => setPendingDeleteId(null)}
        onConfirm={async () => { if (pendingDeleteId) await deleteRule(pendingDeleteId); if (pendingDeleteId === selectedId) select(null); setPendingDeleteId(null); }}
        want={null}
        loading={loading}
        title="Delete Rule"
        message="Are you sure you want to delete this rule? No more achievements will be automatically awarded by it."
      />
    </>
  );
};
