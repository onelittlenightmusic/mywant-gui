import React, { useEffect } from 'react';
import { Achievement } from '@/types/achievement';
import { AchievementCard } from './AchievementCard';
import { CardGrid } from '@/components/common/CardGrid';
import { useStable } from '@/hooks/useStable';

interface AchievementGridProps {
  achievements: Achievement[];
  loading: boolean;
  /** Achievement currently shown in the details sidebar. */
  selectedId?: string | null;
  onView: (achievement: Achievement) => void;
  onDelete?: (id: string) => void;
  onUnlock?: (id: string) => void;
  onLock?: (id: string) => void;
  /** Reports the rendered list upward so the page can navigate it. */
  onGetFiltered?: (achievements: Achievement[]) => void;
  /** Forwarded to the grid div so the parent can detect column count. */
  gridRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * AchievementGrid — one flat wall of cards, like the thing and want grids.
 *
 * No filter row and no count footer: level, category and capability are all
 * stated on the card itself, and the page's own header carries the count.
 */
export const AchievementGrid: React.FC<AchievementGridProps> = ({
  achievements,
  loading,
  selectedId,
  onView,
  onDelete,
  onUnlock,
  onLock,
  onGetFiltered,
  gridRef,
}) => {
  useEffect(() => {
    onGetFiltered?.(achievements);
  }, [achievements, onGetFiltered]);

  // Stable, so each card keeps its memo (CardGrid deps).
  const s_onDelete = useStable(onDelete);
  const s_onLock = useStable(onLock);
  const s_onUnlock = useStable(onUnlock);
  const s_onView = useStable(onView);
  return (
    <CardGrid
      items={achievements}
      idOf={a => a.id}
      selectedId={selectedId}
      gridRef={gridRef}
      loading={loading}
      render={(a, selected) => (
        <AchievementCard achievement={a} selected={selected} onView={s_onView} onDelete={s_onDelete} onUnlock={s_onUnlock} onLock={s_onLock} />
      )}
      deps={[]}
    />
  );
};
