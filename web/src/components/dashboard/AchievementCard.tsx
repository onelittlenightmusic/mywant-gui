import React from 'react';
import { Trash2, Unlock, Lock, Medal } from 'lucide-react';
import { Achievement, LEVEL_HEX, LEVEL_LABELS } from '@/types/achievement';
import { EntityCard, EntityCardAction, CornerPill } from '@/components/common/EntityCard';
import { entityCardId } from '@/stores/cardOverlayStore';
import { iconEmbossFilter } from './WantCardFace';
import { useDarkMode } from '@/hooks/useDarkMode';

interface AchievementCardProps {
  achievement: Achievement;
  selected?: boolean;
  /** Embedded in a sidebar: do not pull DOM focus (see EntityCard). */
  keepFocus?: boolean;
  onView: (achievement: Achievement) => void;
  onDelete?: (id: string) => void;
  onUnlock?: (id: string) => void;
  onLock?: (id: string) => void;
}

/**
 * The medal itself, on the shared card shell — menu-tinted surface, a
 * left-anchored icon badge, the title beside it. Agent, want, category,
 * capability and earned date all live in the details sidebar; every action is
 * a tile in the card's overlay grid.
 */
export const AchievementCard: React.FC<AchievementCardProps> = ({
  achievement, selected = false, keepFocus, onView, onDelete, onUnlock, onLock,
}) => {
  const isDark = useDarkMode();
  const level = achievement.level ?? 1;
  const levelLabel = LEVEL_LABELS[level] ?? 'Bronze';
  // A locked achievement is drawn in grey rather than faded: fading the card
  // would let the page background bleed through it.
  const ink = achievement.unlocked ? (LEVEL_HEX[level] ?? LEVEL_HEX[1]) : '#94a3b8';

  const actions: EntityCardAction[] = [
    achievement.unlocked
      ? {
          icon: <Unlock className="w-5 h-5 text-white" />,
          label: 'Lock',
          onClick: () => onLock?.(achievement.id),
          tone: 'caution',
          disabled: !onLock,
          title: 'Lock achievement (deactivate capability)',
        }
      : {
          icon: <Lock className="w-5 h-5 text-white" />,
          label: 'Unlock',
          onClick: () => onUnlock?.(achievement.id),
          tone: 'confirm',
          disabled: !onUnlock,
          title: 'Unlock achievement (activate capability)',
        },
    {
      icon: <Trash2 className="w-5 h-5 text-white" />,
      label: 'Delete',
      onClick: () => onDelete?.(achievement.id),
      tone: 'danger',
      disabled: !onDelete,
      confirm: true,
    },
  ];

  return (
    <EntityCard
      navId={entityCardId('achievement', achievement.id)}
      title={achievement.title}
      selected={selected}
      keepFocus={keepFocus}
      onView={() => onView(achievement)}
      actions={actions}
      iconBadgeColor={ink}
      icon={<Medal style={{ color: ink, filter: iconEmbossFilter(!isDark) }} strokeWidth={1.75} />}
      faceBadges={
        <span className="px-1.5 py-0.5 rounded-full text-[8px] sm:text-[10px] font-semibold" style={{ color: ink, background: `${ink}22` }}>
          {levelLabel}
        </span>
      }
    >
      {/* One pill for the card's own state, matching ThingCard's count pill. */}
      {achievement.unlocksCapability && (
        <CornerPill>
          {achievement.unlocked
            ? <Unlock className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500" />
            : <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500 dark:text-gray-400" />}
          <span className="text-[10px] sm:text-xs font-semibold text-gray-700 dark:text-gray-200 truncate max-w-28">
            {achievement.unlocksCapability}
          </span>
        </CornerPill>
      )}
    </EntityCard>
  );
};
