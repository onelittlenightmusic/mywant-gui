import { TagSideways } from '@/components/common/TagSideways';
import React from 'react';
import { SlidersHorizontal, Clock, Tag, Link2, BadgeInfo, ArrowUpFromLine, ArrowDownToLine, Code, BellRing, MessageCircleReply } from 'lucide-react';
import { classNames } from '@/utils/helpers';
import { CountBadge } from '@/components/common/CountBadge';
import { CONTROL_TAB, CONTROL_ICON_CLASS } from '@/design/controls';
import { tabTrayClass, tabClass, tabIconClass, TAB_LABEL, TAB_HOST_ROOM } from '@/design/tabs';
import { useHostTabs, iconName } from '@/lib/nativeHost';
import type { SectionTone } from '@/components/sidebar/want-details/SectionHeading';

export type FormTab = 'name' | 'params' | 'labels' | 'timing' | 'answer' | 'schedule' | 'deps' | 'expose' | 'import' | 'yaml';
export const FORM_TABS: FormTab[] = ['params', 'labels', 'schedule', 'deps', 'expose', 'import', 'name'];
// TIMING and ANSWER are on the Wiring tab now, beside HEAR: what it says, answers and hears, together.
export const SETTINGS_FORM_TABS: FormTab[] = ['params', 'labels', 'schedule', 'deps', 'name', 'yaml'];

/** A tag with a link at its foot, as big as its className makes it. */
const TagLinkIcon: React.FC<{ className?: string; strokeWidth?: number }> = ({ className, strokeWidth }) => (
  <span className={classNames('relative inline-flex items-center justify-center', className)}>
    <Tag className="w-full h-full" strokeWidth={strokeWidth} />
    <Link2 className="absolute -bottom-[15%] -right-[15%] w-[50%] h-[50%]" strokeWidth={strokeWidth} />
  </span>
);

/** Each section's name, icon, and colour (its heading's, SectionHeading). */
export const FORM_TAB_META: Record<FormTab, { label: string; icon: React.ElementType; tone: SectionTone }> = {
  name:     { label: 'Metadata', icon: BadgeInfo, tone: 'indigo' },
  params:   { label: 'Params',   icon: SlidersHorizontal, tone: 'blue' },
  labels:   { label: 'Labels',   icon: TagSideways, tone: 'green' },
  timing:   { label: 'Timing',   icon: BellRing, tone: 'amber' },
  answer:   { label: 'Answer',   icon: MessageCircleReply, tone: 'sky' },
  schedule: { label: 'Schedule', icon: Clock, tone: 'amber' },
  deps:     { label: 'Deps',     icon: TagLinkIcon, tone: 'teal' },
  expose:   { label: 'Expose',   icon: ArrowUpFromLine, tone: 'purple' },
  import:   { label: 'Import',   icon: ArrowDownToLine, tone: 'cyan' },
  yaml:     { label: 'YAML',     icon: Code, tone: 'slate' },
};

export function FormTabBar({
  activeTab,
  onTabChange,
  badges,
  isBottom,
  tabs = FORM_TABS,
}: {
  activeTab: FormTab | 'add';
  onTabChange: (tab: FormTab) => void;
  badges: Partial<Record<FormTab, string | number | null>>;
  isBottom: boolean;
  tabs?: FormTab[];
}) {
  // In a panel the app frames, the app draws these tabs (useHostTabs). Deps'
  // mark is drawn here by hand, so its name is given rather than read off it.
  const hostBox = useHostTabs(
    tabs.map(tab => {
      const badge = badges[tab];
      return {
        id: tab, label: FORM_TAB_META[tab].label,
        icon: tab === 'deps' ? 'Link2' : iconName(FORM_TAB_META[tab].icon as { displayName?: string }, 'Circle'),
        active: activeTab !== 'add' && activeTab === tab,
        count: badge === null || badge === undefined ? undefined : String(badge),
        alert: typeof badge === 'string' && badge.startsWith('★'),
      };
    }),
    id => onTabChange(id as FormTab),
  );
  if (hostBox) return <div ref={hostBox} aria-hidden className={TAB_HOST_ROOM} />;
  return (
    <div className={tabTrayClass(!!isBottom)}>
      {tabs.map(tab => {
        const { label, icon: Icon } = FORM_TAB_META[tab];
        const badge = badges[tab];
        const isActive = activeTab !== 'add' && activeTab === tab;
        const isRequired = typeof badge === 'string' && badge.startsWith('★');
        return (
          <button
            key={tab}
            type="button"
            onClick={() => onTabChange(tab)}
            title={label}
            aria-label={label}
            data-robot-target="settings_subtab"
            data-robot-id={tab}
            className={classNames(
              // One height at every width. It used to be `py-0.5 sm:py-2`,
              // which made the cell 18px tall on a phone and 42px on a desktop
              // — the wrong way round, since the phone is the one being
              // touched. See design/controls.ts.
              CONTROL_TAB,
              tabClass(isActive)
            )}
          >
            <div className="relative">
              <Icon className={classNames(CONTROL_ICON_CLASS.md, 'shrink-0', tabIconClass(isActive))} />
              {badge !== null && (
                <CountBadge
                  // "required, and not filled in" is exactly what the alert
                  // tone means everywhere else; a plain count is info.
                  tone={isRequired ? 'alert' : 'info'}
                  size={14}
                  className="absolute -top-1.5 -right-2"
                >
                  {badge}
                </CountBadge>
              )}
            </div>
            <span className={TAB_LABEL}>
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
