import React, { useState, useEffect, useRef } from 'react';
import { usePanelAtBottom } from '@/hooks/useDisplaySettings';
import { LucideIcon } from 'lucide-react';
import { classNames } from '@/utils/helpers';
import { FIELD_CARD_SURFACE, FIELD_CARD_LABEL } from '@/design/cards';
import { SidebarTabBar, type SidebarTab } from '@/components/common/SidebarTabBar';
import { usePanelTabs } from '@/hooks/usePanelTabs';
import { useSpatialFocusNav } from '@/hooks/useSpatialFocusNav';
import { useSidebarFocusStore } from '@/stores/sidebarFocusStore';

/** A tab of a detail panel (SidebarTabBar's). */
export type TabConfig = SidebarTab;

interface DetailsSidebarProps {
  /** The panel's own card, pinned above the tabs (and above the body when there are none). */
  card?: React.ReactNode;
  /** In place of `card`'s box: a head of the panel's own making (the want panel's name row over its card). */
  header?: React.ReactNode;
  /** Two or more draw the tab bar; one or none draw no bar. */
  tabs?: SidebarTab[];
  defaultTab?: string;
  /** Given, the panel's tab is the caller's state; left out, the panel keeps it. */
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  /** The body, or a function of the open tab. */
  children: React.ReactNode | ((activeTab: string) => React.ReactNode);
  /** Drawn first, under everything (a background picture, its dimming). */
  background?: React.ReactNode;
  /** Over the panel (a confirmation bubble). */
  headerOverlay?: React.ReactNode;
  style?: React.CSSProperties;
  rootRef?: React.MutableRefObject<HTMLDivElement | null>;
  /**
   * The panel's keys, as the want panel has them: being in the panel is held in
   * the sidebar focus store (a focus inside says so); L1/R1 and Tab walk the
   * tabs, the first bumper from outside only coming in (usePanelTabs); the
   * arrows and the stick step between what is in it by where it is
   * (useSpatialFocusNav). False for a panel that wires its own (the want panel).
   */
  keys?: boolean;
  /** The arrows inside off (a form whose arrows belong to its text box). */
  spatial?: boolean;
  bodyRef?: React.Ref<HTMLDivElement>;
  bodyClassName?: string;
  /** False: the body does not scroll — its tabs do, each in its own layer. */
  bodyScroll?: boolean;
  bodyOnKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
}

/**
 * Every detail panel, one shape: the subject's card pinned at the top, the tabs
 * under it when there are two or more, the body scrolling beneath. Pinned, so a
 * long body never carries the card away — it is what the panel is about, and
 * where focus lands when the panel is handed the keys. When the sheet docks to
 * the bottom the body is re-ordered above the tab bar (order-first), the card
 * staying first because it carries the same order.
 */
export const DetailsSidebar: React.FC<DetailsSidebarProps> = ({
  card, header, tabs = [], defaultTab, activeTab: controlledTab, onTabChange, children,
  background, headerOverlay, style, rootRef, bodyRef, bodyClassName, bodyScroll = true, bodyOnKeyDown, keys = true, spatial = true,
}) => {
  const ownRoot = useRef<HTMLDivElement | null>(null);
  const root = rootRef ?? ownRoot;
  const focused = useSidebarFocusStore(st => st.focused);
  const setFocused = useSidebarFocusStore(st => st.setFocused);
  const isBottom = usePanelAtBottom();
  const [ownTab, setOwnTab] = useState(defaultTab || tabs[0]?.id || '');
  useEffect(() => { if (defaultTab) setOwnTab(defaultTab); }, [defaultTab]);
  const controlled = controlledTab !== undefined;
  const activeTab = controlled ? controlledTab : ownTab;
  const handleTabChange = (tabId: string) => {
    if (!controlled) setOwnTab(tabId);
    onTabChange?.(tabId);
  };
  const showTabs = tabs.length > 1;
  usePanelTabs({
    tabs,
    activeTab,
    onTabChange: handleTabChange,
    enabled: keys && showTabs,
    scope: () => root.current,
    focus: { hasFocus: () => focused, takeFocus: () => setFocused(true) },
  });
  useSpatialFocusNav(root, keys && spatial && focused);

  return (
    <div
      ref={root}
      className="h-full flex flex-col relative overflow-hidden"
      style={style}
      // A focus anywhere inside is being in the panel (Tab in, a click on a field).
      onFocus={() => setFocused(true)}
    >
      {background}
      {headerOverlay}
      {(card || header) && (
        <div className={classNames('shrink-0 px-3 pt-2 relative z-10', isBottom ? 'order-first' : '')}>
          {header ?? (
            <div className="h-40" data-sidebar-primary="true" data-free-cursor-item tabIndex={-1}>
              {card}
            </div>
          )}
        </div>
      )}
      {showTabs && (
        <SidebarTabBar tabs={tabs} activeTab={activeTab} onTabChange={handleTabChange} isBottom={isBottom} />
      )}
      <div
        ref={bodyRef}
        className={classNames('flex-1 min-h-0 relative z-10', bodyScroll ? 'overflow-y-auto overflow-x-hidden' : 'overflow-hidden', isBottom ? 'order-first' : '', bodyClassName)}
        onKeyDown={bodyOnKeyDown}
      >
        {typeof children === 'function' ? children(activeTab) : children}
      </div>
    </div>
  );
};

/**
 * A titled block of detail, and a place the roaming cursor can stop.
 *
 * The stop is what makes a panel navigable once it has been handed the keys.
 * Before it, every one of these panels offered the cursor exactly one target —
 * the card embedded at the top — so "go into the panel" arrived somewhere and
 * then had nowhere to go; the stick pushed and the cursor snapped back to the
 * same card. The want panel never had that problem because its field cards are
 * each a stop already (see CardPrimitives' DisplayCard, tagged the same way),
 * and these sections are that panel's read-only equivalent.
 *
 * Tagging the section rather than each row inside it is deliberate. The rows
 * are label/value pairs with nothing to activate, so a stop per row would be a
 * long walk through things that cannot be done anything with; the section is
 * the unit a reader actually moves between. Landing on one clicks it, which
 * does nothing here — the cursor simply parks, which is the highlight.
 */
export const TabSection: React.FC<{
  title: string;
  children: React.ReactNode;
  className?: string;
}> = ({ title, children, className }) => (
  <div
    className={classNames('bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 sm:p-4', className)}
    data-free-cursor-item
  >
    <h4 className="text-sm sm:text-base font-medium text-gray-900 dark:text-white mb-2 sm:mb-3">{title}</h4>
    {children}
  </div>
);

/**
 * Sections, one under another — every panel stacks them in one column (a
 * panel is too narrow for two, and side by side they read as one block).
 * `columns` is kept for the callers that still pass it; it no longer splits.
 */
export const TabGrid: React.FC<{
  children: React.ReactNode;
  columns?: number;
}> = ({ children }) => (
  <div className="space-y-2 sm:space-y-3">{children}</div>
);

export const TabContent: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => (
  <div className="p-3 sm:p-6 space-y-4 sm:space-y-6">
    {children}
  </div>
);

export const EmptyState: React.FC<{
  icon: LucideIcon;
  message: string;
}> = ({ icon: Icon, message }) => (
  <div className="text-center py-6 sm:py-8">
    <Icon className="h-10 w-10 sm:h-12 sm:w-12 text-gray-400 dark:text-gray-600 mx-auto mb-3 sm:mb-4" />
    <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
  </div>
);

/** The values of a section, two to a row — every panel lays its rows out so. */
export const InfoGrid: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <dl className="grid grid-cols-2 gap-2">{children}</dl>
);


export const InfoRow: React.FC<{
  label: string;
  value: React.ReactNode;
}> = ({ label, value }) => (
  // A card of its own, as every value in a panel is (design/cards.ts): its
  // name small above, the value under it — and, as the want panel's field
  // cards are, a place the arrows and the cursor stop at.
  <div className={classNames('flex flex-col gap-1 rounded-lg sm:rounded-xl px-2 py-1.5 min-w-0', FIELD_CARD_SURFACE)} data-free-cursor-item>
    <dt className={FIELD_CARD_LABEL}>{label}</dt>
    <dd className="text-sm font-medium text-slate-900 dark:text-slate-100 wrap-break-word min-w-0">{value}</dd>
  </div>
);