import React from 'react';
import { WorldSummary } from '@/types/world';
import { WorldCard } from './WorldCard';
import { CardGrid, EmptyCards } from '@/components/common/CardGrid';
import { useStable } from '@/hooks/useStable';

interface WorldGridProps {
  worlds: WorldSummary[];
  /** World currently shown in the details sidebar. */
  selectedWorld?: WorldSummary | null;
  onViewWorld: (world: WorldSummary) => void;
  onOpenWorld: (world: WorldSummary) => void;
  /** Re-fetches the world list — a card overlay action. */
  onRefresh?: () => void;
  /** Downloads a world's snapshot YAML — a card overlay action. */
  onExportWorld?: (world: WorldSummary) => void;
  loading?: boolean;
  openingName?: string | null;
  /** Name of the world currently being exported. */
  exportingName?: string | null;
  /** Forwarded to the grid div so the parent can detect column count via useGridCols. */
  gridRef?: React.RefObject<HTMLDivElement | null>;
}

export const WorldGrid: React.FC<WorldGridProps> = ({
  worlds,
  selectedWorld,
  onViewWorld,
  onOpenWorld,
  onRefresh,
  onExportWorld,
  loading = false,
  openingName = null,
  exportingName = null,
  gridRef,
}) => {
  // Stable, so each card keeps its memo (CardGrid deps).
  const s_onExportWorld = useStable(onExportWorld);
  const s_onOpenWorld = useStable(onOpenWorld);
  const s_onRefresh = useStable(onRefresh);
  const s_onViewWorld = useStable(onViewWorld);
  return (
    <CardGrid
      items={worlds}
      idOf={w => w.name}
      selectedId={selectedWorld?.name ?? null}
      gridRef={gridRef}
      loading={loading}
      loadingText="Loading worlds..."
      empty={<EmptyCards title="No worlds yet" hint={<>Place a <code>world</code> want on the canvas to create one.</>} />}
      itemProps={w => ({ 'data-world-name': w.name })}
      render={(world, selected) => (
        <WorldCard
          world={world}
          selected={selected}
          onView={s_onViewWorld}
          onOpen={s_onOpenWorld}
          onRefresh={s_onRefresh}
          onExport={s_onExportWorld}
          opening={openingName === world.name}
          busy={openingName !== null}
          exporting={exportingName === world.name}
        />
      )}
      deps={[openingName, exportingName]}
    />
  );
};
