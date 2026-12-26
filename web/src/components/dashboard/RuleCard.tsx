import React from 'react';
import { Medal, Trash2 } from 'lucide-react';
import { AchievementRule, LEVEL_HEX, LEVEL_LABELS } from '@/types/achievement';
import { EntityCard, EntityCardAction, CornerPill } from '@/components/common/EntityCard';
import { entityCardId } from '@/stores/cardOverlayStore';
import { iconEmbossFilter } from './WantCardFace';
import { useDarkMode } from '@/hooks/useDarkMode';

/** What a rule asks for, in a few words: "hotel_agency ×3", "any ×1". */
export function ruleConditionText(rule: AchievementRule): string {
  const c = rule.condition;
  return `${c.agentCapability || c.wantType || 'any'} ×${c.completedCount}`;
}

/**
 * A rule, drawn as the medal it awards — the same shell and face as an
 * achievement card, so the two pages read as one. Grey when the rule is off.
 * What it asks for sits in the corner pill; the rest is in the details panel.
 */
export const RuleCard: React.FC<{
  rule: AchievementRule;
  selected?: boolean;
  keepFocus?: boolean;
  onView: (rule: AchievementRule) => void;
  onDelete?: (id: string) => void;
}> = ({ rule, selected = false, keepFocus, onView, onDelete }) => {
  const isDark = useDarkMode();
  const level = rule.award.level ?? 1;
  const ink = rule.active ? (LEVEL_HEX[level] ?? LEVEL_HEX[1]) : '#94a3b8';
  const actions: EntityCardAction[] = [
    {
      icon: <Trash2 className="w-5 h-5 text-white" />,
      label: 'Delete',
      onClick: () => onDelete?.(rule.id),
      tone: 'danger',
      disabled: !onDelete,
      confirm: true,
    },
  ];
  return (
    <EntityCard
      navId={entityCardId('achievement-rule', rule.id)}
      title={rule.award.title}
      selected={selected}
      keepFocus={keepFocus}
      onView={() => onView(rule)}
      actions={actions}
      iconBadgeColor={ink}
      icon={<Medal style={{ color: ink, filter: iconEmbossFilter(!isDark) }} strokeWidth={1.75} />}
      faceBadges={
        <span className="px-1.5 py-0.5 rounded-full text-[8px] sm:text-[10px] font-semibold" style={{ color: ink, background: `${ink}22` }}>
          {LEVEL_LABELS[level] ?? 'Bronze'}
        </span>
      }
    >
      <CornerPill title="Awarded when this many wants are completed">
        <span className="text-[10px] sm:text-xs font-semibold text-gray-700 dark:text-gray-200 truncate max-w-36">
          {ruleConditionText(rule)}
        </span>
      </CornerPill>
    </EntityCard>
  );
};
