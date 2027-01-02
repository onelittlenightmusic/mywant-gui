import { useWords } from '@/lib/i18n';
import { boardWords } from './dashboard.i18n';
import React from 'react';
import { useNotificationStore } from '@/stores/notificationStore';
import { CountBadge } from '@/components/common/CountBadge';
import { useMyCursorColor } from '@/hooks/useMyCursorColor';
import { useDarkMode } from '@/hooks/useDarkMode';
import { characterBadgeColor } from '@/design/characterColor';
import { useWantAllowsNotification } from '@/utils/wantNotifications';

/**
 * Count badge for a want's unread alerts (notificationStore): nothing at zero or for scenery with `notification:
 * "false"` (useWantAllowsNotification). CountBadge's look in the viewer's character colour at badge weight
 * (characterBadgeColor).
 */
export const WantNotifyBadge: React.FC<{
  wantId: string;
  /** absolute-position (and z-index) supplied by the caller */
  style?: React.CSSProperties;
  size?: number;
}> = ({ wantId, style, size = 18 }) => {
  const tr = useWords(boardWords);
  const count = useNotificationStore((s) => s.counts[wantId] ?? 0);
  const allowed = useWantAllowsNotification(wantId);
  const cursor = useMyCursorColor();
  const isDark = useDarkMode();
  if (count <= 0 || !allowed) return null;
  return (
    <CountBadge
      count={count}
      color={characterBadgeColor(cursor, isDark)}
      surface="board"
      size={size}
      ariaLabel={tr.unreadNotices(count)}
      style={style}
    />
  );
};
