import React from 'react';
import { classNames } from '@/utils/helpers';
import { CONTROL_TAB, CONTROL_ICON_CLASS } from '@/design/controls';
import { tabTrayClass, tabIconClass, TAB_LABEL, TAB_HOST_ROOM, GLASS_TAB_TRAY, glassTabClass, GLASS_TAB_CARD, GLASS_TAB_FACE } from '@/design/tabs';
import { GlassLens } from '@liquid-glass';
import { useHostTabs, iconName } from '@/lib/nativeHost';

/**
 * A detail sheet's tab bar (icon over label, the current one marked), shared by the want and character sheets; beside
 * FormTabBar, not replacing it. Its card is glass (SidebarTabBar, GlassLens).
 */
export function SubTabBar<T extends string>({
  tabs,
  active,
  onChange,
  isBottom = false,
}: {
  tabs: { id: T; label: string; icon: React.ElementType; hasData?: boolean }[];
  active: T;
  onChange: (id: T) => void;
  isBottom?: boolean;
}) {
  // In a panel the app frames, the app draws these tabs (useHostTabs).
  const hostBox = useHostTabs(
    tabs.map(t => ({ id: t.id, label: t.label, icon: iconName(t.icon as { displayName?: string }, 'Circle'), active: t.id === active, dim: !t.hasData && t.id !== active, badge: !!t.hasData && t.id !== active })),
    id => onChange(id as T),
  );
  if (hostBox) return <div ref={hostBox} aria-hidden className={TAB_HOST_ROOM} />;
  return (
    <div role="tablist" data-glass-host className={classNames(tabTrayClass(!!isBottom), GLASS_TAB_TRAY)}>
      <GlassLens value={active} orientation="horizontal" />
      {tabs.map(({ id, label, icon: Icon, hasData }) => {
        const isActive = active === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(id)}
            title={label}
            aria-label={label}
            // A stop like the controls below it, so the arrows can walk up into
            // the tabs and the stick can land on them. A tab bar you can see but
            // not reach is a tab bar that needs a finger.
            data-free-cursor-item
            className={classNames(
              // Same floor as every other tab strip — see design/controls.ts.
              CONTROL_TAB,
              glassTabClass(isActive),
              !hasData && !isActive && 'opacity-40',
            )}
          >
            {isActive && <span data-glass-highlight aria-hidden className={GLASS_TAB_CARD} />}
            <span className={GLASS_TAB_FACE}>
              <div className="relative">
                <Icon className={classNames(CONTROL_ICON_CLASS.md, 'shrink-0', tabIconClass(isActive))} />
                {hasData && !isActive && (
                  <span className="absolute -top-1 -right-1.5 w-1.5 h-1.5 rounded-full bg-blue-400 dark:bg-blue-500" />
                )}
              </div>
              <span className={TAB_LABEL}>
                {label}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
