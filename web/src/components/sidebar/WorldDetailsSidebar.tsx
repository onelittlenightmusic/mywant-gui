import React from 'react';
import { WorldCard } from '@/components/dashboard/WorldCard';
import { Check, Layers } from 'lucide-react';
import { WorldSummary } from '@/types/world';
import { CardStatusRow, CardStatusItem } from './CardStatusRow';
import { apiClient } from '@/api/client';
import { TabContent, TabSection, InfoRow, EmptyState, DetailsSidebar, InfoGrid } from './DetailsSidebar';

interface WorldDetailsSidebarProps {
  world: WorldSummary | null;
  /** Card overlay actions. EntityCard greys out any action with no
   *  handler, so the embedded card needs these to be usable. Open is worse
   *  than greyed without one: it stays lit and does nothing. */
  onRefresh?: () => void;
  onOpen?: (world: WorldSummary) => void;
  onExport?: (world: WorldSummary) => void;
  /** In-flight flags, so the embedded card says the same thing the grid's does. */
  opening?: boolean;
  exporting?: boolean;
  busy?: boolean;
}

/**
 * Read-only detail view. Open / Refresh are reached from the world card's
 * overlay grid, so every card action lives in one place regardless of input
 * device (see components/common/EntityCard).
 */
export const WorldDetailsSidebar: React.FC<WorldDetailsSidebarProps> = ({
  world, onRefresh, onOpen, onExport, opening = false, exporting = false, busy = false,
}) => {
  if (!world) {
    return <EmptyState icon={Layers} message="Select a world to view details" />;
  }

  const thumbnailUrl = apiClient.worldThumbnailUrl(world.name, world.thumbnail_at);
  // The card's pill, in words (see components/sidebar/CardStatusRow).
  const pillItems: CardStatusItem[] = world.current
    ? [{ key: 'current', icon: <Check className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" strokeWidth={3} />, label: 'Current world' }]
    : [];

  return (
    <DetailsSidebar
      card={
        <WorldCard
          world={world}
          selected
          keepFocus
          onRefresh={onRefresh}
          onView={() => {}}
          onOpen={(w) => onOpen?.(w)}
          onExport={onExport}
          opening={opening}
          exporting={exporting}
          busy={busy}
        />
      }
    >
      <TabContent>
          {pillItems.length > 0 && <div className="mb-3"><CardStatusRow items={pillItems} /></div>}
          {thumbnailUrl && (
            <img
              src={thumbnailUrl}
              alt={`Canvas of world ${world.name}`}
              className="w-full rounded-lg border border-gray-200 dark:border-gray-700"
            />
          )}

          <TabSection title="World">
            <InfoGrid>
              <InfoRow label="Name" value={<span className="font-mono">{world.name}</span>} />
              <InfoRow label="Wants" value={world.want_count} />
              <InfoRow
                label="Status"
                value={world.current
                  ? <span className="text-primary-600 dark:text-primary-400">Current</span>
                  : 'Saved snapshot'}
              />
              <InfoRow
                label="Modified"
                value={world.modified_at ? new Date(world.modified_at).toLocaleString() : '—'}
              />
            </InfoGrid>
          </TabSection>

          <TabSection title="Storage">
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 font-mono break-all">
              ~/.mywant/worlds/{world.name}.yaml
            </p>
          </TabSection>

          <TabSection title="About">
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
              A world is a named snapshot of the whole want set. Opening a world replaces the
              wants currently running in the engine with the ones stored in this snapshot.
            </p>
          </TabSection>
        </TabContent>
    </DetailsSidebar>
  );
};
