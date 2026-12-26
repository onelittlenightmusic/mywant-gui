import React, { useEffect } from 'react';
import { WantTypeCard } from './WantTypeCard';
import { WantTypeListItem } from '@/types/wantType';
import { CardGrid, EmptyCards } from '@/components/common/CardGrid';
import { useStable } from '@/hooks/useStable';

interface WantTypeGridProps {
  wantTypes: WantTypeListItem[];
  selectedWantType: WantTypeListItem | null;
  onViewDetails: (wantType: WantTypeListItem) => void;
  /** Card overlay actions. */
  onDeploy?: (wantType: WantTypeListItem) => void;
  onDownload?: (wantType: WantTypeListItem) => void;
  loading?: boolean;
  onGetFilteredWantTypes?: (wantTypes: WantTypeListItem[]) => void;
  onSelectWantType?: (wantType: WantTypeListItem) => void;
  /** Forwarded to the grid div so the parent can detect column count via useGridCols. */
  gridRef?: React.RefObject<HTMLDivElement | null>;
}

export const WantTypeGrid: React.FC<WantTypeGridProps> = ({
  wantTypes,
  selectedWantType,
  onSelectWantType,
  onViewDetails,
  onDeploy,
  onDownload,
  loading = false,
  onGetFilteredWantTypes,
  gridRef,
}) => {
  // Notify parent of filtered want types for keyboard navigation
  useEffect(() => {
    onGetFilteredWantTypes?.(wantTypes);
  }, [wantTypes, onGetFilteredWantTypes]);
  // Stable, so each card keeps its memo (CardGrid deps).
  const s_onDeploy = useStable(onDeploy);
  const s_onDownload = useStable(onDownload);
  const s_onViewDetails = useStable(onViewDetails);
  return (
    <CardGrid
      items={wantTypes}
      idOf={t => t.name}
      selectedId={selectedWantType?.name ?? null}
      gridRef={gridRef}
      loading={loading}
      loadingText="Loading want types..."
      empty={<EmptyCards kind="nomatch" title="No want types found" hint="Try adjusting your filters" />}
      itemProps={t => ({ 'data-want-type-name': t.name })}
      render={(wantType, selected) => (
        <WantTypeCard wantType={wantType} selected={selected} onView={s_onViewDetails} onDeploy={s_onDeploy} onDownload={s_onDownload} />
      )}
      deps={[]}
    />
  );
};
