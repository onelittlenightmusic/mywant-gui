import React from 'react';
import { AchievementCard } from '@/components/dashboard/AchievementCard';
import { Trophy, Unlock, Lock } from 'lucide-react';
import { Achievement } from '@/types/achievement';
import { classNames } from '@/utils/helpers';
import { TabContent, TabSection, InfoRow, EmptyState, DetailsSidebar, InfoGrid } from './DetailsSidebar';

interface AchievementDetailsSidebarProps {
  achievement: Achievement | null;
  /** Card overlay actions. EntityCard greys out any action with no
   *  handler, so the embedded card needs these to be usable. */
  onUnlock?: (id: string) => void;
  onLock?: (id: string) => void;
  onDelete?: (id: string) => void;
}

/**
 * Everything the achievement card used to spell out inline — description,
 * agent, want, category, awarder, capability, earned date. The card keeps only
 * the medal and its level; actions live in the card's overlay grid.
 */
export const AchievementDetailsSidebar: React.FC<AchievementDetailsSidebarProps> = ({ achievement, onUnlock, onLock, onDelete }) => {
  if (!achievement) {
    return <EmptyState icon={Trophy} message="Select an achievement to view details" />;
  }

  const earnedDate = achievement.earnedAt ? new Date(achievement.earnedAt).toLocaleString() : '—';

  return (
    <DetailsSidebar
      card={
        <AchievementCard
          achievement={achievement}
          selected
          keepFocus
          onUnlock={onUnlock}
          onLock={onLock}
          onDelete={onDelete}
          onView={() => {}}
        />
      }
    >
      <TabContent>
        {achievement.description && (
          <TabSection title="Description">
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
              {achievement.description}
            </p>
          </TabSection>
        )}

        <TabSection title="Awarded">
          <InfoGrid>
            <InfoRow label="Agent" value={<span className="font-mono">{achievement.agentName}</span>} />
            {achievement.wantName && <InfoRow label="Want" value={achievement.wantName} />}
            {achievement.category && <InfoRow label="Category" value={achievement.category} />}
            {achievement.awardedBy && <InfoRow label="Awarded by" value={achievement.awardedBy} />}
            <InfoRow label="Earned" value={earnedDate} />
          </InfoGrid>
        </TabSection>

        {achievement.unlocksCapability && (
          <TabSection title="Capability">
            <div className={classNames(
              'flex items-center gap-1.5 text-xs rounded-sm px-2 py-1.5',
              achievement.unlocked
                ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
                : 'text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800',
            )}>
              {achievement.unlocked
                ? <Unlock className="w-3 h-3 shrink-0" />
                : <Lock className="w-3 h-3 shrink-0" />}
              <span className="font-mono truncate">{achievement.unlocksCapability}</span>
              <span className="ml-auto shrink-0">{achievement.unlocked ? 'unlocked' : 'locked'}</span>
            </div>
          </TabSection>
        )}

        <TabSection title="ID">
          <p className="text-xs text-gray-500 dark:text-gray-500 font-mono break-all">{achievement.id}</p>
        </TabSection>
      </TabContent>
    </DetailsSidebar>
  );
};
